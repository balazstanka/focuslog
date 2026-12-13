use std::fmt;
use std::time::Duration;

use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use ureq::Agent;
use ureq::tls::{RootCerts, TlsConfig};

use crate::protocol::{
    ActivityBatch, ActivityBatchResponse, HandshakeRequest, HandshakeResponse, HeartbeatResponse,
    PROTOCOL_VERSION, platform_name,
};
use crate::settings::ConnectionSettings;

const REQUEST_TIMEOUT: Duration = Duration::from_secs(5);
// Node closes idle connections after 5 seconds; reusing one at that moment would fail.
const MAX_IDLE_CONNECTION_AGE: Duration = Duration::from_secs(3);
const HTTP_UNAUTHORIZED: u16 = 401;
const HTTP_TOO_MANY_REQUESTS: u16 = 429;

#[derive(Debug)]
pub enum ApiError {
    Unreachable(String),
    NotFocuslog(String),
    Rejected { status: u16, message: String },
}

impl ApiError {
    pub fn is_temporary(&self, is_first_contact: bool) -> bool {
        match self {
            Self::Unreachable(_) => true,
            Self::NotFocuslog(_) => !is_first_contact,
            Self::Rejected { status, .. } => *status == HTTP_TOO_MANY_REQUESTS,
        }
    }
}

impl fmt::Display for ApiError {
    fn fmt(&self, formatter: &mut fmt::Formatter) -> fmt::Result {
        match self {
            Self::Rejected {
                status: HTTP_UNAUTHORIZED,
                message,
            } => write!(
                formatter,
                "Authentication failed: {message}. The key is wrong or its device was deleted. \
                 Create a new one on the Devices page of the web app."
            ),
            Self::Unreachable(message)
            | Self::NotFocuslog(message)
            | Self::Rejected { message, .. } => formatter.write_str(message),
        }
    }
}

#[derive(Deserialize)]
struct ErrorBody {
    #[serde(rename = "statusCode")]
    _status_code: u16,
    message: serde_json::Value,
}

pub struct ApiClient {
    agent: Agent,
    server: String,
    authorization: String,
}

impl ApiClient {
    pub fn new(settings: &ConnectionSettings) -> Self {
        let tls = TlsConfig::builder()
            .root_certs(RootCerts::PlatformVerifier)
            .build();
        let config = Agent::config_builder()
            .tls_config(tls)
            .timeout_global(Some(REQUEST_TIMEOUT))
            .max_idle_age(MAX_IDLE_CONNECTION_AGE)
            .http_status_as_error(false)
            .max_redirects(0)
            .build();
        Self {
            agent: config.into(),
            server: settings.server.clone(),
            authorization: format!("Bearer {}", settings.api_key),
        }
    }

    pub fn handshake(&self) -> Result<HandshakeResponse, ApiError> {
        let request = HandshakeRequest {
            protocol_version: PROTOCOL_VERSION,
            platform: platform_name(),
        };
        self.post("handshake", &request)
    }

    pub fn heartbeat(&self) -> Result<HeartbeatResponse, ApiError> {
        self.post("heartbeat", &serde_json::json!({}))
    }

    pub fn upload_activities(
        &self,
        batch: &ActivityBatch,
    ) -> Result<ActivityBatchResponse, ApiError> {
        self.post("activities", batch)
    }

    fn post<T: DeserializeOwned>(&self, path: &str, body: &impl Serialize) -> Result<T, ApiError> {
        let server = &self.server;
        let url = format!("{server}/api/tracker/{path}");
        let unreachable = |error| {
            let reason = describe_network_error(error);
            ApiError::Unreachable(format!("Cannot reach {server}: {reason}"))
        };
        let mut response = self
            .agent
            .post(&url)
            .header("Authorization", &self.authorization)
            .send_json(body)
            .map_err(unreachable)?;
        let status = response.status();
        if status.is_server_error() {
            let status = status.as_u16();
            return Err(ApiError::Unreachable(format!(
                "{server} answered with status {status}"
            )));
        }
        if status.is_redirection() {
            let location = response.headers().get("location");
            let target = location
                .and_then(|value| value.to_str().ok())
                .unwrap_or("another address");
            return Err(ApiError::NotFocuslog(format!(
                "{server} redirects to {target}. Use the final address instead."
            )));
        }
        let content = response.body_mut().read_to_vec().map_err(unreachable)?;
        if !status.is_success() {
            return Err(self.to_rejection(status.as_u16(), &content));
        }
        serde_json::from_slice(&content).map_err(|_| self.not_focuslog())
    }

    fn to_rejection(&self, status: u16, content: &[u8]) -> ApiError {
        let Ok(body) = serde_json::from_slice::<ErrorBody>(content) else {
            return self.not_focuslog();
        };
        let message = match body.message {
            serde_json::Value::String(message) => message,
            other => other.to_string(),
        };
        ApiError::Rejected { status, message }
    }

    fn not_focuslog(&self) -> ApiError {
        ApiError::NotFocuslog(format!(
            "{} answered, but it isn't a Focuslog server with tracker support. Check the address.",
            self.server
        ))
    }
}

fn describe_network_error(error: ureq::Error) -> String {
    match error {
        ureq::Error::Io(error) => error.to_string(),
        other => other.to_string(),
    }
}
