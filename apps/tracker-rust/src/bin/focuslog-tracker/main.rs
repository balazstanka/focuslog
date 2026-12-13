// A release build opens no console next to the app; a debug build keeps it for println!.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod app;
mod status_icon;

use std::process::ExitCode;

use focuslog_tracker::storage::lock_single_instance;
use slint::{ComponentHandle, PlatformError};

use app::App;

slint::include_modules!();

fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("{error}");
            ExitCode::FAILURE
        }
    }
}

fn run() -> Result<(), PlatformError> {
    let _lock = match lock_single_instance() {
        Ok(Some(lock)) => lock,
        Ok(None) => {
            return show_notice("Focuslog is already running. Look for its icon in the tray.");
        }
        Err(error) => return show_notice(&format!("Could not create the lock file: {error}")),
    };
    let app = App::new()?;
    app.start();
    slint::run_event_loop_until_quit()
}

fn show_notice(message: &str) -> Result<(), PlatformError> {
    let notice = NoticeWindow::new()?;
    notice.set_message(message.into());
    notice.on_acknowledge(|| {
        let _ = slint::quit_event_loop();
    });
    notice.run()
}
