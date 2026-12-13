use std::fmt;
use std::io;
use std::sync::Mutex;
use std::thread;
use std::time::Duration;

use crate::active_window::{WindowInfo, read_active_window};
use crate::api_client::{ApiClient, ApiError};
use crate::clock::ServerClock;
use crate::outbox::Outbox;
use crate::protocol::{
    Activity, ActivityBatch, HandshakeResponse, HeartbeatResponse, SessionStatus, TrackerSession,
};
use crate::recorder::{RecordedSegment, Recorder};
use crate::settings::{ConnectionSettings, save_connection_settings};
use crate::stop_signal::StopSignal;

const HEARTBEAT_INTERVAL: Duration = Duration::from_secs(10);
const SAMPLE_INTERVAL: Duration = Duration::from_secs(1);
const PERMANENT_REJECTIONS: [u16; 3] = [400, 404, 409];

#[derive(Debug, Clone, PartialEq)]
pub enum Status {
    Waiting,
    Recording,
    Paused,
    Unreachable(String),
}

impl fmt::Display for Status {
    fn fmt(&self, formatter: &mut fmt::Formatter) -> fmt::Result {
        match self {
            Self::Waiting => formatter.write_str("Waiting for a work block to start."),
            Self::Recording => formatter.write_str("The timer is running, recording."),
            Self::Paused => formatter.write_str("The timer is paused."),
            Self::Unreachable(reason) => write!(
                formatter,
                "{reason}. Retrying every {} s.",
                HEARTBEAT_INTERVAL.as_secs()
            ),
        }
    }
}

#[derive(Debug)]
pub enum Event {
    StatusChanged(Status),
    UnsentChanged(usize),
    Message(String),
    /// Something went wrong, but the tracker goes on.
    Problem(String),
}

pub type Reporter<'a> = &'a (dyn Fn(Event) + Sync);

/// Runs until the signal arrives, or until a problem that the user has to fix.
pub fn run_tracker(
    settings: &ConnectionSettings,
    stop: &StopSignal,
    report: Reporter,
) -> Result<(), ApiError> {
    let api = ApiClient::new(settings);
    let clock = ServerClock::default();
    let server = &settings.server;
    report(Event::Message(format!("Connecting to {server}...")));
    let Some(handshake) = wait_for_first_handshake(&api, &clock, stop, report)? else {
        return Ok(());
    };
    if let Err(error) = save_connection_settings(settings) {
        let message = format!("Could not save the connection: {error}");
        report(Event::Problem(message));
    }
    let tracker = Tracker {
        server,
        api,
        clock,
        outbox: Outbox::open(&handshake.device_id),
        recorder: Mutex::default(),
        report,
    };
    tracker.report_unsent();
    tracker.run(handshake.heartbeat, stop)
}

/// Returns `None` if the signal arrived first.
fn wait_for_first_handshake(
    api: &ApiClient,
    clock: &ServerClock,
    stop: &StopSignal,
    report: Reporter,
) -> Result<Option<HandshakeResponse>, ApiError> {
    let mut last_status = None;
    loop {
        match shake_hands(api, clock) {
            Err(error) if error.is_temporary(true) => {
                let status = Status::Unreachable(error.to_string());
                report_status(report, &mut last_status, status);
            }
            result => return result.map(Some),
        }
        if stop.wait(HEARTBEAT_INTERVAL) {
            return Ok(None);
        }
    }
}

struct Tracker<'a> {
    server: &'a str,
    api: ApiClient,
    clock: ServerClock,
    outbox: Outbox,
    recorder: Mutex<Recorder>,
    report: Reporter<'a>,
}

impl Tracker<'_> {
    fn run(&self, first_contact: HeartbeatResponse, stop: &StopSignal) -> Result<(), ApiError> {
        let result = thread::scope(|scope| {
            scope.spawn(|| self.sample_until(stop));
            let result = self.poll_until(first_contact, stop);
            stop.stop();
            result
        });
        self.store(self.recorder.lock().unwrap().stop());
        let is_connected = result?;
        if is_connected {
            self.upload_remaining();
        }
        Ok(())
    }

    /// Returns whether the server was reachable at the end.
    fn poll_until(
        &self,
        first_contact: HeartbeatResponse,
        stop: &StopSignal,
    ) -> Result<bool, ApiError> {
        let mut last_status = None;
        let mut is_connected = true;
        let mut contact = Ok(first_contact);
        self.report_connected();
        loop {
            let result = contact.and_then(|heartbeat| {
                let status = describe_session(heartbeat.session.as_ref());
                self.store(self.recorder.lock().unwrap().set_session(heartbeat.session));
                report_status(self.report, &mut last_status, status);
                self.upload()
            });
            if let Err(error) = result {
                if !error.is_temporary(false) {
                    return Err(error);
                }
                is_connected = false;
                let status = Status::Unreachable(error.to_string());
                report_status(self.report, &mut last_status, status);
            }
            if stop.wait(HEARTBEAT_INTERVAL) {
                return Ok(is_connected);
            }
            contact = self.contact_server(&mut is_connected);
        }
    }

    // Reconnecting repeats the handshake, because the server may have been updated meanwhile.
    fn contact_server(&self, is_connected: &mut bool) -> Result<HeartbeatResponse, ApiError> {
        if *is_connected {
            return self
                .clock
                .sync_with(|| self.api.heartbeat(), |response| response.server_time);
        }
        let handshake = shake_hands(&self.api, &self.clock)?;
        *is_connected = true;
        self.report_connected();
        Ok(handshake.heartbeat)
    }

    fn sample_until(&self, stop: &StopSignal) {
        let mut last_problem = None;
        while !stop.wait(SAMPLE_INTERVAL) {
            let is_recording = self.is_recording();
            let window = if is_recording {
                self.read_window(&mut last_problem)
            } else {
                None
            };
            // The session can change while the window is being read; the recorder checks it again.
            let closed = self
                .recorder
                .lock()
                .unwrap()
                .take_sample(window, self.clock.now());
            self.store(closed);
        }
    }

    fn is_recording(&self) -> bool {
        self.recorder.lock().unwrap().is_recording(self.clock.now())
    }

    fn read_window(&self, last_problem: &mut Option<String>) -> Option<WindowInfo> {
        match read_active_window() {
            Ok(window) => {
                *last_problem = None;
                window
            }
            Err(problem) => {
                if last_problem.as_ref() != Some(&problem) {
                    self.report_problem(format!("Could not read the active window: {problem}"));
                    *last_problem = Some(problem);
                }
                None
            }
        }
    }

    fn store(&self, segment: Option<RecordedSegment>) {
        let Some(segment) = segment else {
            return;
        };
        self.report_save_problem(self.outbox.add(segment));
        self.report_unsent();
    }

    fn upload(&self) -> Result<(), ApiError> {
        while let Some((session_id, activities)) = self.outbox.next_batch() {
            self.upload_batch(&session_id, &activities)?;
            self.report_save_problem(self.outbox.remove(&activities));
            self.report_unsent();
        }
        Ok(())
    }

    fn upload_batch(&self, session_id: &str, activities: &[Activity]) -> Result<(), ApiError> {
        let count = activities.len();
        let batch = ActivityBatch {
            session_id,
            activities,
        };
        match self.api.upload_activities(&batch) {
            Ok(response) => {
                let stored = response.stored;
                self.log(format!(
                    "Sent {count} segments, the server stored {stored}."
                ));
                Ok(())
            }
            Err(ApiError::Rejected { status, message })
                if PERMANENT_REJECTIONS.contains(&status) =>
            {
                self.report_problem(format!(
                    "The server refused {count} segments, dropping them: {message}"
                ));
                Ok(())
            }
            Err(error) => Err(error),
        }
    }

    fn upload_remaining(&self) {
        if let Err(error) = self.upload() {
            self.report_problem(format!(
                "Keeping unsent segments for the next start: {error}"
            ));
        }
    }

    fn report_connected(&self) {
        self.log(format!("Connected to {}.", self.server));
    }

    fn report_unsent(&self) {
        (self.report)(Event::UnsentChanged(self.outbox.count()));
    }

    fn report_save_problem(&self, result: io::Result<()>) {
        if let Err(error) = result {
            self.report_problem(format!("Could not save unsent segments: {error}"));
        }
    }

    fn report_problem(&self, problem: String) {
        (self.report)(Event::Problem(problem));
    }

    fn log(&self, message: String) {
        (self.report)(Event::Message(message));
    }
}

fn shake_hands(api: &ApiClient, clock: &ServerClock) -> Result<HandshakeResponse, ApiError> {
    clock.sync_with(
        || api.handshake(),
        |response| response.heartbeat.server_time,
    )
}

fn report_status(report: Reporter, last_status: &mut Option<Status>, status: Status) {
    if last_status.as_ref() != Some(&status) {
        *last_status = Some(status.clone());
        report(Event::StatusChanged(status));
    }
}

fn describe_session(session: Option<&TrackerSession>) -> Status {
    match session.map(|session| session.status) {
        Some(SessionStatus::Running) => Status::Recording,
        Some(SessionStatus::Paused) => Status::Paused,
        _ => Status::Waiting,
    }
}
