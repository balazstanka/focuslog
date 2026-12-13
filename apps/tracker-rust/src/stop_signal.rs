use std::sync::{Arc, Condvar, Mutex};
use std::time::Duration;

#[derive(Clone, Default)]
pub struct StopSignal {
    state: Arc<(Mutex<bool>, Condvar)>,
}

impl StopSignal {
    pub fn stop(&self) {
        let (is_stopped, changed) = &*self.state;
        *is_stopped.lock().unwrap() = true;
        changed.notify_all();
    }

    /// Returns early, with `true`, when the signal arrives.
    pub fn wait(&self, duration: Duration) -> bool {
        let (is_stopped, changed) = &*self.state;
        let guard = is_stopped.lock().unwrap();
        let (guard, _) = changed
            .wait_timeout_while(guard, duration, |is_stopped| !*is_stopped)
            .unwrap();
        *guard
    }
}
