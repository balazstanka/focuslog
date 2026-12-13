use url::Url;

const DEFAULT_PORT: u16 = 3000;

pub fn parse_server_url(address: &str) -> Result<String, String> {
    let address = address.trim();
    let has_scheme = has_http_scheme(address);
    if !has_scheme && address.contains("://") {
        return Err(format!("\"{address}\" is not an http or https address."));
    }
    let candidate = if has_scheme {
        address.to_owned()
    } else {
        format!("http://{address}")
    };
    let invalid = || format!("\"{address}\" is not a valid server address.");
    let mut url = Url::parse(&candidate).map_err(|_| invalid())?;
    if !has_scheme && !has_explicit_port(address) {
        url.set_port(Some(DEFAULT_PORT)).map_err(|()| invalid())?;
    }
    let server = url.origin().ascii_serialization() + url.path();
    Ok(server.trim_end_matches('/').to_owned())
}

fn has_http_scheme(address: &str) -> bool {
    let lowercase = address.to_ascii_lowercase();
    lowercase.starts_with("http://") || lowercase.starts_with("https://")
}

// The URL parser drops port 80 as the default one, so the text has to be checked.
fn has_explicit_port(address: &str) -> bool {
    let authority = address.split('/').next().unwrap_or(address);
    authority.rsplit_once(':').is_some_and(|(_, port)| {
        !port.is_empty() && port.chars().all(|character| character.is_ascii_digit())
    })
}

#[cfg(test)]
mod tests {
    use super::parse_server_url;

    #[test]
    fn completes_short_addresses() {
        for (address, expected) in [
            ("192.168.1.50", "http://192.168.1.50:3000"),
            ("localhost", "http://localhost:3000"),
            ("localhost:8080", "http://localhost:8080"),
            ("example.com:80", "http://example.com"),
            ("example.com/focus/", "http://example.com:3000/focus"),
            ("[::1]", "http://[::1]:3000"),
            ("[::1]:4000", "http://[::1]:4000"),
            ("https://Focus.Example.com/", "https://focus.example.com"),
            ("HTTP://localhost", "http://localhost"),
            (" localhost ", "http://localhost:3000"),
        ] {
            let server = parse_server_url(address);
            assert_eq!(server.as_deref(), Ok(expected), "{address}");
        }
    }

    #[test]
    fn rejects_other_schemes_and_nonsense() {
        for address in ["ftp://example.com", "", "not a host", "http://"] {
            assert!(parse_server_url(address).is_err(), "{address}");
        }
    }
}
