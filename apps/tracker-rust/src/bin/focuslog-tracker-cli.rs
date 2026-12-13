use std::process::ExitCode;

use chrono::Local;
use focuslog_tracker::engine::{Event, run_tracker};
use focuslog_tracker::settings::{ConnectionOptions, resolve_connection_settings};
use focuslog_tracker::stop_signal::StopSignal;
use focuslog_tracker::storage::lock_single_instance;

const USAGE: &str = "Usage: focuslog-tracker-cli [-s <server>] [-k <key>]

  -s, --server <address>  Focuslog server: an IP address, a host name or a full URL
  -k, --key <key>         API key of this device, from the Devices page of the web app
  -h, --help              Show this help

Without http:// or https:// the address means http, on port 3000 unless it has a port.
The tracker remembers the server and the key after the first successful connection.";

#[derive(Debug, PartialEq)]
enum Command {
    Help,
    Track(ConnectionOptions),
}

fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("{message}");
            ExitCode::FAILURE
        }
    }
}

fn run() -> Result<(), String> {
    let options = match parse_arguments(std::env::args().skip(1))? {
        Command::Help => {
            println!("{USAGE}");
            return Ok(());
        }
        Command::Track(options) => options,
    };
    let settings = resolve_connection_settings(options)?;
    let _lock = lock_single_instance()
        .map_err(|error| format!("Could not create the lock file: {error}"))?
        .ok_or("The tracker is already running on this computer.")?;
    let stop = StopSignal::default();
    let handler_stop = stop.clone();
    ctrlc::set_handler(move || handler_stop.stop()).map_err(|error| error.to_string())?;
    run_tracker(&settings, &stop, &print_event).map_err(|error| error.to_string())
}

fn print_event(event: Event) {
    let message = match event {
        Event::StatusChanged(status) => status.to_string(),
        Event::Message(message) | Event::Problem(message) => message,
        Event::UnsentChanged(_) => return,
    };
    println!("[{}] {message}", Local::now().format("%H:%M:%S"));
}

fn parse_arguments(arguments: impl Iterator<Item = String>) -> Result<Command, String> {
    let mut options = ConnectionOptions::default();
    let mut arguments = arguments;
    while let Some(argument) = arguments.next() {
        let (name, inline_value) = match argument.split_once('=') {
            Some((name, value)) => (name, Some(value.to_owned())),
            None => (argument.as_str(), None),
        };
        let target = match name {
            "-h" | "-help" | "--help" => return Ok(Command::Help),
            "-s" | "-server" | "--server" => &mut options.server,
            "-k" | "-key" | "--key" => &mut options.key,
            _ => return Err(format!("Unknown option: {name}\n\n{USAGE}")),
        };
        let value = inline_value
            .or_else(|| arguments.next())
            .filter(|value| !value.is_empty() && !value.starts_with('-'))
            .ok_or_else(|| format!("{name} needs a value."))?;
        *target = Some(value);
    }
    Ok(Command::Track(options))
}

#[cfg(test)]
mod tests {
    use super::{Command, ConnectionOptions, parse_arguments};

    fn parse(line: &str) -> Result<Command, String> {
        parse_arguments(line.split_whitespace().map(str::to_owned))
    }

    #[test]
    fn accepts_every_spelling() {
        for line in [
            "-s host -k flog_a",
            "-server host -key flog_a",
            "--server=host --key=flog_a",
        ] {
            let expected = ConnectionOptions {
                server: Some("host".to_owned()),
                key: Some("flog_a".to_owned()),
            };
            assert_eq!(parse(line), Ok(Command::Track(expected)), "{line}");
        }
        assert_eq!(parse("-help"), Ok(Command::Help));
    }

    #[test]
    fn rejects_missing_values_and_unknown_options() {
        for line in ["-s", "-s -k flog_a", "--port 1"] {
            assert!(parse(line).is_err(), "{line}");
        }
    }
}
