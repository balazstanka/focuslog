use serde::{Deserialize, Serialize};
use uuid::Uuid;

pub const PROTOCOL_VERSION: u32 = 1;
pub const MAX_APP_NAME_LENGTH: usize = 256;
pub const MAX_TITLE_LENGTH: usize = 1024;

pub type EpochMs = i64;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SessionStatus {
    Running,
    Paused,
    Finished,
    Cancelled,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrackerSession {
    pub id: String,
    pub status: SessionStatus,
    pub planned_end_at: EpochMs,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HandshakeRequest {
    pub protocol_version: u32,
    pub platform: &'static str,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HeartbeatResponse {
    pub server_time: EpochMs,
    pub session: Option<TrackerSession>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HandshakeResponse {
    pub device_id: String,
    #[serde(flatten)]
    pub heartbeat: HeartbeatResponse,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Activity {
    pub id: Uuid,
    pub started_at: EpochMs,
    pub ended_at: EpochMs,
    pub app_name: String,
    pub title: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActivityBatch<'a> {
    pub session_id: &'a str,
    pub activities: &'a [Activity],
}

#[derive(Debug, Deserialize)]
pub struct ActivityBatchResponse {
    pub stored: u32,
}

// The server and the web app know the platforms by Node's names.
pub fn platform_name() -> &'static str {
    match std::env::consts::OS {
        "windows" => "win32",
        "macos" => "darwin",
        other => other,
    }
}
