use std::cell::{Cell, RefCell};
use std::rc::Rc;
use std::thread;

use chrono::Local;
use focuslog_tracker::engine::{Event, Status, run_tracker};
use focuslog_tracker::settings::{
    ConnectionOptions, ConnectionSettings, DEFAULT_SERVER, read_saved_settings,
    resolve_connection_settings,
};
use focuslog_tracker::stop_signal::StopSignal;
use slint::{CloseRequestResponse, ComponentHandle, PlatformError, SharedString, Weak};

use crate::status_icon::draw_status_icon;
use crate::{Indicator, MainWindow, TrayIcon, View};

pub struct App {
    window: MainWindow,
    tray: TrayIcon,
    has_tray: bool,
    running_tracker: RefCell<Option<StopSignal>>,
    is_quitting: Cell<bool>,
}

impl App {
    pub fn new() -> Result<Rc<Self>, PlatformError> {
        let window = MainWindow::new()?;
        let tray = TrayIcon::new()?;
        window.set_version(env!("CARGO_PKG_VERSION").into());
        let has_tray = tray.show().is_ok();
        let app = Rc::new(Self {
            window,
            tray,
            has_tray,
            running_tracker: RefCell::default(),
            is_quitting: Cell::default(),
        });
        app.connect_callbacks();
        Ok(app)
    }

    /// With a known key the app starts in the tray; otherwise it asks for one.
    pub fn start(&self) {
        match resolve_connection_settings(ConnectionOptions::default()) {
            Ok(settings) => self.start_tracker(settings),
            Err(_) => {
                self.show_connect_form("");
                self.open_window();
            }
        }
        if !self.has_tray {
            self.open_window();
        }
    }

    fn connect_callbacks(self: &Rc<Self>) {
        let app = Rc::downgrade(self);
        let with_app = move |action: fn(&Self)| {
            let app = app.clone();
            move || {
                if let Some(app) = app.upgrade() {
                    action(&app);
                }
            }
        };
        self.window.on_connect(with_app(Self::connect));
        self.window.on_disconnect(with_app(Self::disconnect));
        self.tray.on_open(with_app(Self::open_window));
        self.tray.on_quit(with_app(Self::quit));

        let app = Rc::downgrade(self);
        self.window.on_tracker_finished(move |error| {
            if let Some(app) = app.upgrade() {
                app.finish_tracker(&error);
            }
        });

        let app = Rc::downgrade(self);
        self.window.window().on_close_requested(move || {
            if let Some(app) = app.upgrade()
                && !app.has_tray
            {
                app.quit();
            }
            CloseRequestResponse::HideWindow
        });
    }

    fn connect(&self) {
        let options = ConnectionOptions {
            server: read_input(&self.window.get_server_input()),
            key: read_input(&self.window.get_key_input()),
        };
        match resolve_connection_settings(options) {
            Ok(settings) => self.start_tracker(settings),
            Err(error) => self.window.set_connect_error(error.into()),
        }
    }

    fn disconnect(&self) {
        self.stop_tracker();
    }

    fn quit(&self) {
        self.is_quitting.set(true);
        if !self.stop_tracker() {
            quit_event_loop();
        }
    }

    fn open_window(&self) {
        let window = self.window.window();
        window.set_minimized(false);
        if let Err(error) = self.window.show() {
            eprintln!("Could not open the window: {error}");
        }
    }

    fn start_tracker(&self, settings: ConnectionSettings) {
        let stop = StopSignal::default();
        self.running_tracker.replace(Some(stop.clone()));
        self.window.set_server(settings.server.as_str().into());
        self.window.set_problem(SharedString::new());
        self.window.set_unsent_count(0);
        self.window.set_is_stopping(false);
        self.window.set_main_view(View::Status);
        show_indicator(
            &self.window,
            &self.tray,
            Indicator::Waiting,
            "Connecting...",
        );
        self.window.set_detail(SharedString::new());

        let window = self.window.as_weak();
        let tray = self.tray.as_weak();
        thread::spawn(move || {
            let report = |event| show_event(&window, &tray, event);
            let error = match run_tracker(&settings, &stop, &report) {
                Ok(()) => String::new(),
                Err(error) => error.to_string(),
            };
            let _ = window.upgrade_in_event_loop(move |window| {
                window.invoke_tracker_finished(error.into());
            });
        });
    }

    /// Returns false if no tracker is running. The last segments still go up,
    /// so the tracker ends later, in `finish_tracker`.
    fn stop_tracker(&self) -> bool {
        let running_tracker = self.running_tracker.borrow();
        let Some(stop) = running_tracker.as_ref() else {
            return false;
        };
        stop.stop();
        self.window.set_is_stopping(true);
        self.window
            .set_detail("Sending the last segments...".into());
        show_indicator(
            &self.window,
            &self.tray,
            Indicator::Waiting,
            "Disconnecting...",
        );
        true
    }

    fn finish_tracker(&self, error: &str) {
        self.running_tracker.take();
        if self.is_quitting.get() {
            quit_event_loop();
            return;
        }
        self.show_connect_form(error);
        if !error.is_empty() {
            self.open_window();
        }
    }

    fn show_connect_form(&self, error: &str) {
        let saved = read_saved_settings();
        self.window.set_has_saved_key(saved.is_some());
        let server = saved.map_or(DEFAULT_SERVER.to_owned(), |saved| saved.server);
        if self.window.get_server_input().is_empty() {
            self.window.set_server_input(server.into());
        }
        self.window.set_key_input(SharedString::new());
        self.window.set_connect_error(error.into());
        self.window.set_main_view(View::Connect);
        self.window.set_is_about_open(false);
        show_indicator(
            &self.window,
            &self.tray,
            Indicator::Offline,
            "Not connected",
        );
    }
}

fn show_event(window: &Weak<MainWindow>, tray: &Weak<TrayIcon>, event: Event) {
    let tray = tray.clone();
    let _ = window.upgrade_in_event_loop(move |window| match event {
        Event::StatusChanged(status) => {
            let Some(tray) = tray.upgrade() else {
                return;
            };
            // The last heartbeat may still report a status after Disconnect.
            if window.get_is_stopping() {
                return;
            }
            let (indicator, headline, detail) = describe_status(&status);
            show_indicator(&window, &tray, indicator, headline);
            window.set_detail(detail.into());
        }
        Event::UnsentChanged(count) => window.set_unsent_count(count as i32),
        Event::Problem(problem) => {
            let time = Local::now().format("%H:%M");
            window.set_problem(format!("{time} {problem}").into());
        }
        Event::Message(_) => {}
    });
}

fn describe_status(status: &Status) -> (Indicator, &'static str, String) {
    match status {
        Status::Waiting => (
            Indicator::Waiting,
            "Ready",
            "Recording starts with your next work block.".to_owned(),
        ),
        Status::Recording => (
            Indicator::Recording,
            "Recording",
            "Your work block is running.".to_owned(),
        ),
        Status::Paused => (
            Indicator::Paused,
            "Paused",
            "Nothing is recorded until you resume the timer.".to_owned(),
        ),
        Status::Unreachable(_) => (Indicator::Problem, "Server unreachable", status.to_string()),
    }
}

fn show_indicator(window: &MainWindow, tray: &TrayIcon, indicator: Indicator, headline: &str) {
    let icon = draw_status_icon(indicator);
    window.set_status_icon(icon.clone());
    window.set_headline(headline.into());
    tray.set_status_icon(icon);
    tray.set_headline(headline.into());
}

fn read_input(text: &str) -> Option<String> {
    let text = text.trim();
    (!text.is_empty()).then(|| text.to_owned())
}

fn quit_event_loop() {
    // Fails only when the loop has already ended.
    let _ = slint::quit_event_loop();
}
