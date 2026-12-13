use std::sync::atomic::{AtomicI64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

use crate::protocol::EpochMs;

#[derive(Default)]
pub struct ServerClock {
    offset_ms: AtomicI64,
}

impl ServerClock {
    pub fn now(&self) -> EpochMs {
        local_now() + self.offset_ms.load(Ordering::Relaxed)
    }

    pub fn sync_with<T, E>(
        &self,
        request: impl FnOnce() -> Result<T, E>,
        server_time: impl FnOnce(&T) -> EpochMs,
    ) -> Result<T, E> {
        let sent_at = local_now();
        let response = request()?;
        let midpoint = (sent_at + local_now()) / 2;
        let offset = server_time(&response) - midpoint;
        self.offset_ms.store(offset, Ordering::Relaxed);
        Ok(response)
    }
}

fn local_now() -> EpochMs {
    let elapsed = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default();
    elapsed.as_millis() as EpochMs
}
