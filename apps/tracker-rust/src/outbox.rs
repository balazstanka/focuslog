use std::collections::HashSet;
use std::io;
use std::sync::Mutex;

use crate::protocol::Activity;
use crate::recorder::RecordedSegment;
use crate::storage::{read_stored_json, write_stored_json};

const UPLOAD_BATCH_SIZE: usize = 100;

/// Segments waiting for the server. They stay in memory, so a failed write
/// only matters if the tracker also stops.
pub struct Outbox {
    file_name: String,
    pending: Mutex<Vec<RecordedSegment>>,
}

impl Outbox {
    pub fn open(device_id: &str) -> Self {
        let file_name = format!("pending-{device_id}.json");
        let pending = read_stored_json(&file_name).unwrap_or_default();
        Self {
            file_name,
            pending: Mutex::new(pending),
        }
    }

    pub fn count(&self) -> usize {
        self.pending.lock().unwrap().len()
    }

    pub fn add(&self, segment: RecordedSegment) -> io::Result<()> {
        let mut pending = self.pending.lock().unwrap();
        pending.push(segment);
        write_stored_json(&self.file_name, &*pending)
    }

    pub fn next_batch(&self) -> Option<(String, Vec<Activity>)> {
        first_batch(&self.pending.lock().unwrap())
    }

    pub fn remove(&self, activities: &[Activity]) -> io::Result<()> {
        let ids: HashSet<_> = activities.iter().map(|activity| activity.id).collect();
        let mut pending = self.pending.lock().unwrap();
        pending.retain(|segment| !ids.contains(&segment.activity.id));
        write_stored_json(&self.file_name, &*pending)
    }
}

fn first_batch(pending: &[RecordedSegment]) -> Option<(String, Vec<Activity>)> {
    let session_id = &pending.first()?.session_id;
    let activities = pending
        .iter()
        .filter(|segment| segment.session_id == *session_id)
        .take(UPLOAD_BATCH_SIZE)
        .map(|segment| segment.activity.clone())
        .collect();
    Some((session_id.clone(), activities))
}

#[cfg(test)]
mod tests {
    use uuid::Uuid;

    use super::{UPLOAD_BATCH_SIZE, first_batch};
    use crate::protocol::Activity;
    use crate::recorder::RecordedSegment;

    fn segment(session_id: &str) -> RecordedSegment {
        RecordedSegment {
            session_id: session_id.to_owned(),
            activity: Activity {
                id: Uuid::new_v4(),
                started_at: 1,
                ended_at: 2,
                app_name: "Editor".to_owned(),
                title: String::new(),
            },
        }
    }

    #[test]
    fn a_batch_holds_one_session() {
        let pending = [segment("a"), segment("b"), segment("a")];
        let (session_id, activities) = first_batch(&pending).unwrap();
        assert_eq!(session_id, "a");
        assert_eq!(
            activities,
            [pending[0].activity.clone(), pending[2].activity.clone()]
        );
        assert!(first_batch(&[]).is_none());
    }

    #[test]
    fn a_batch_has_a_size_limit() {
        let pending: Vec<_> = (0..=UPLOAD_BATCH_SIZE).map(|_| segment("a")).collect();
        assert_eq!(first_batch(&pending).unwrap().1.len(), UPLOAD_BATCH_SIZE);
    }

    #[test]
    fn stores_the_format_of_the_typescript_tracker() {
        let stored = r#"[{"sessionId":"s","activity":{"id":"5f0f7c1e-7a3c-4b8e-9d55-0d8f3f1b2a11","startedAt":1,"endedAt":2,"appName":"Editor","title":"t"}}]"#;
        let pending: Vec<RecordedSegment> = serde_json::from_str(stored).unwrap();
        assert_eq!(serde_json::to_string(&pending).unwrap(), stored);
    }
}
