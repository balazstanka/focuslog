use std::env;
use std::io;

use serde::{Deserialize, Serialize};

use crate::server_url::parse_server_url;
use crate::storage::{read_stored_json, write_stored_json};

pub const DEFAULT_SERVER: &str = "http://localhost:3000";
const CONFIG_FILE: &str = "config.json";

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectionSettings {
    pub server: String,
    pub api_key: String,
}

#[derive(Debug, Default, PartialEq)]
pub struct ConnectionOptions {
    pub server: Option<String>,
    pub key: Option<String>,
}

impl ConnectionOptions {
    fn or(self, fallback: Self) -> Self {
        Self {
            server: self.server.or(fallback.server),
            key: self.key.or(fallback.key),
        }
    }
}

/// An option wins over the environment, which wins over the saved connection.
pub fn resolve_connection_settings(
    options: ConnectionOptions,
) -> Result<ConnectionSettings, String> {
    let environment = ConnectionOptions {
        server: read_variable("FOCUSLOG_SERVER"),
        key: read_variable("FOCUSLOG_API_KEY"),
    };
    complete_settings(options.or(environment), read_saved_settings())
}

pub fn read_saved_settings() -> Option<ConnectionSettings> {
    read_stored_json(CONFIG_FILE)
}

pub fn save_connection_settings(settings: &ConnectionSettings) -> io::Result<()> {
    write_stored_json(CONFIG_FILE, settings)
}

fn complete_settings(
    options: ConnectionOptions,
    saved: Option<ConnectionSettings>,
) -> Result<ConnectionSettings, String> {
    let saved_server = saved.as_ref().map(|saved| saved.server.as_str());
    let address = options.server.as_deref().or(saved_server);
    let server = parse_server_url(address.unwrap_or(DEFAULT_SERVER))?;
    // A saved key is a secret of the server it was saved with; never send it to another one.
    let saved_key = saved
        .filter(|saved| saved.server == server)
        .map(|saved| saved.api_key);
    let api_key = options.key.or(saved_key).ok_or_else(|| {
        format!(
            "No API key found for {server}. Add this computer on the Devices page of the web app \
             to get one."
        )
    })?;
    if !api_key
        .chars()
        .all(|character| character.is_ascii_graphic())
    {
        return Err("The API key contains a space or another invalid character.".to_owned());
    }
    Ok(ConnectionSettings { server, api_key })
}

fn read_variable(name: &str) -> Option<String> {
    env::var(name).ok().filter(|value| !value.is_empty())
}

#[cfg(test)]
mod tests {
    use super::{ConnectionOptions, ConnectionSettings, complete_settings};

    fn settings(server: &str, api_key: &str) -> ConnectionSettings {
        ConnectionSettings {
            server: server.to_owned(),
            api_key: api_key.to_owned(),
        }
    }

    fn options(server: Option<&str>, key: Option<&str>) -> ConnectionOptions {
        ConnectionOptions {
            server: server.map(str::to_owned),
            key: key.map(str::to_owned),
        }
    }

    #[test]
    fn reuses_the_saved_connection() {
        let saved = settings("http://a:3000", "flog_a");
        for server in [None, Some("a")] {
            let completed = complete_settings(options(server, None), Some(saved.clone()));
            assert_eq!(completed, Ok(saved.clone()));
        }
    }

    #[test]
    fn never_sends_the_saved_key_to_another_server() {
        let saved = settings("http://a:3000", "flog_a");
        assert!(complete_settings(options(Some("b"), None), Some(saved)).is_err());
    }

    #[test]
    fn given_options_win() {
        let saved = settings("http://a:3000", "flog_a");
        let completed = complete_settings(options(Some("b"), Some("flog_b")), Some(saved));
        assert_eq!(completed, Ok(settings("http://b:3000", "flog_b")));
    }

    #[test]
    fn rejects_a_key_that_cannot_be_a_header() {
        assert!(complete_settings(options(None, Some("flog_ a\n")), None).is_err());
    }
}
