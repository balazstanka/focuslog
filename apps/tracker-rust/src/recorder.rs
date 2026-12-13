use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::active_window::WindowInfo;
use crate::protocol::{Activity, EpochMs, SessionStatus, TrackerSession};

// Long segments are cut so that a crash loses little and data arrives while working.
const MAX_SEGMENT_MS: EpochMs = 5 * 60_000;
// A longer gap between samples means the computer was asleep.
const MAX_SAMPLE_GAP_MS: EpochMs = 10_000;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecordedSegment {
    pub session_id: String,
    pub activity: Activity,
}

/// Every method that can close a segment returns the closed one.
#[derive(Default)]
pub struct Recorder {
    session: Option<TrackerSession>,
    segment: Option<Activity>,
}

impl Recorder {
    pub fn is_recording(&self, now: EpochMs) -> bool {
        self.session.as_ref().is_some_and(|session| {
            session.status == SessionStatus::Running && now < session.planned_end_at
        })
    }

    #[must_use]
    pub fn set_session(&mut self, next: Option<TrackerSession>) -> Option<RecordedSegment> {
        let continues = matches!(
            (&self.session, &next),
            (Some(current), Some(next))
                if next.status == SessionStatus::Running && next.id == current.id
        );
        let closed = if continues {
            None
        } else {
            self.close_segment()
        };
        self.session = next;
        closed
    }

    #[must_use]
    pub fn take_sample(
        &mut self,
        window: Option<WindowInfo>,
        now: EpochMs,
    ) -> Option<RecordedSegment> {
        let Some(window) = window.filter(|_| self.is_recording(now)) else {
            return self.close_segment();
        };
        if let Some(segment) = &mut self.segment
            && now - segment.ended_at <= MAX_SAMPLE_GAP_MS
        {
            segment.ended_at = segment.ended_at.max(now);
            if is_same_window(segment, &window) && now - segment.started_at < MAX_SEGMENT_MS {
                return None;
            }
        }
        let closed = self.close_segment();
        self.segment = Some(Activity {
            id: Uuid::new_v4(),
            started_at: now,
            ended_at: now,
            app_name: window.app_name,
            title: window.title,
        });
        closed
    }

    #[must_use]
    pub fn stop(&mut self) -> Option<RecordedSegment> {
        self.set_session(None)
    }

    fn close_segment(&mut self) -> Option<RecordedSegment> {
        let activity = self.segment.take()?;
        let session = self.session.as_ref()?;
        (activity.ended_at > activity.started_at).then(|| RecordedSegment {
            session_id: session.id.clone(),
            activity,
        })
    }
}

fn is_same_window(segment: &Activity, window: &WindowInfo) -> bool {
    segment.app_name == window.app_name && segment.title == window.title
}

#[cfg(test)]
mod tests {
    use super::{MAX_SEGMENT_MS, Recorder};
    use crate::active_window::WindowInfo;
    use crate::protocol::{EpochMs, SessionStatus, TrackerSession};

    const START: EpochMs = 1_000_000;
    const PLANNED_END: EpochMs = START + 60 * 60_000;

    fn session(id: &str, status: SessionStatus) -> Option<TrackerSession> {
        Some(TrackerSession {
            id: id.to_owned(),
            status,
            planned_end_at: PLANNED_END,
        })
    }

    fn window(title: &str) -> Option<WindowInfo> {
        Some(WindowInfo {
            app_name: "Editor".to_owned(),
            title: title.to_owned(),
        })
    }

    fn running_recorder() -> Recorder {
        let mut recorder = Recorder::default();
        let closed = recorder.set_session(session("a", SessionStatus::Running));
        assert!(closed.is_none());
        recorder
    }

    #[test]
    fn closes_the_segment_when_the_window_changes() {
        let mut recorder = running_recorder();
        assert!(recorder.take_sample(window("one"), START).is_none());
        assert!(recorder.take_sample(window("one"), START + 1_000).is_none());
        let closed = recorder.take_sample(window("two"), START + 2_000).unwrap();
        assert_eq!(closed.session_id, "a");
        assert_eq!(closed.activity.title, "one");
        assert_eq!(closed.activity.started_at, START);
        assert_eq!(closed.activity.ended_at, START + 2_000);
    }

    #[test]
    fn cuts_long_segments() {
        let mut recorder = running_recorder();
        let closed: Vec<_> = (0..=MAX_SEGMENT_MS / 1_000)
            .filter_map(|second| recorder.take_sample(window("one"), START + second * 1_000))
            .collect();
        assert_eq!(closed.len(), 1);
        assert_eq!(closed[0].activity.ended_at, START + MAX_SEGMENT_MS);
    }

    #[test]
    fn leaves_sleep_out_of_every_segment() {
        let mut recorder = running_recorder();
        let _ = recorder.take_sample(window("one"), START);
        let _ = recorder.take_sample(window("one"), START + 1_000);
        let closed = recorder.take_sample(window("one"), START + 60_000).unwrap();
        assert_eq!(closed.activity.ended_at, START + 1_000);
        let closed = recorder.take_sample(window("two"), START + 61_000).unwrap();
        assert_eq!(closed.activity.started_at, START + 60_000);
    }

    #[test]
    fn records_nothing_while_paused() {
        let mut recorder = running_recorder();
        let _ = recorder.take_sample(window("one"), START);
        let _ = recorder.take_sample(window("one"), START + 1_000);
        let closed = recorder.set_session(session("a", SessionStatus::Paused));
        assert_eq!(closed.unwrap().activity.ended_at, START + 1_000);
        assert!(recorder.take_sample(window("one"), START + 2_000).is_none());
        assert!(recorder.take_sample(window("two"), START + 3_000).is_none());
        assert!(recorder.stop().is_none());
    }

    #[test]
    fn stops_at_the_planned_end() {
        let mut recorder = running_recorder();
        let _ = recorder.take_sample(window("one"), PLANNED_END - 2_000);
        let _ = recorder.take_sample(window("one"), PLANNED_END - 1_000);
        let closed = recorder.take_sample(window("one"), PLANNED_END).unwrap();
        assert_eq!(closed.activity.ended_at, PLANNED_END - 1_000);
        assert!(
            recorder
                .take_sample(window("two"), PLANNED_END + 1_000)
                .is_none()
        );
        assert!(recorder.stop().is_none());
    }

    #[test]
    fn a_new_session_gets_its_own_segment() {
        let mut recorder = running_recorder();
        let _ = recorder.take_sample(window("one"), START);
        let _ = recorder.take_sample(window("one"), START + 1_000);
        let closed = recorder.set_session(session("b", SessionStatus::Running));
        assert_eq!(closed.unwrap().session_id, "a");
        let _ = recorder.take_sample(window("one"), START + 2_000);
        let _ = recorder.take_sample(window("one"), START + 3_000);
        assert_eq!(recorder.stop().unwrap().session_id, "b");
    }
}
