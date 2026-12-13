use std::path::Path;

use crate::protocol::{MAX_APP_NAME_LENGTH, MAX_TITLE_LENGTH};

const UNKNOWN_APP_NAME: &str = "Unknown";

#[derive(Debug, Clone, PartialEq)]
pub struct WindowInfo {
    pub app_name: String,
    pub title: String,
}

pub fn read_active_window() -> Result<Option<WindowInfo>, String> {
    let window = x_win::get_active_window().map_err(|error| error.to_string())?;
    // x-win answers with an empty window when none is active.
    if window.info.process_id == 0 {
        return Ok(None);
    }
    let mut app_name = to_storable_text(read_app_name(&window), MAX_APP_NAME_LENGTH);
    if app_name.is_empty() {
        app_name = UNKNOWN_APP_NAME.to_owned();
    }
    let title = to_storable_text(&read_title(window), MAX_TITLE_LENGTH);
    Ok(Some(WindowInfo { app_name, title }))
}

// x-win leaves the name empty for a program without a description.
fn read_app_name(window: &x_win::WindowInfo) -> &str {
    if !window.info.name.is_empty() {
        return &window.info.name;
    }
    Path::new(&window.info.path)
        .file_name()
        .and_then(|name| name.to_str())
        .unwrap_or_default()
}

// x-win cuts titles at 254 characters on Windows.
#[cfg(windows)]
fn read_title(window: x_win::WindowInfo) -> String {
    use windows_sys::Win32::UI::WindowsAndMessaging::GetWindowTextW;

    let mut buffer = [0u16; MAX_TITLE_LENGTH + 1];
    let handle = window.id as usize as *mut core::ffi::c_void;
    // SAFETY: the length matches the buffer, and Windows accepts a stale window handle.
    let length = unsafe { GetWindowTextW(handle, buffer.as_mut_ptr(), buffer.len() as i32) };
    if length <= 0 {
        return window.title;
    }
    String::from_utf16_lossy(&buffer[..length as usize])
}

#[cfg(not(windows))]
fn read_title(window: x_win::WindowInfo) -> String {
    window.title
}

// Postgres rejects NUL characters, which would block every later upload.
// The server counts the length in UTF-16 units, like JavaScript.
fn to_storable_text(text: &str, max_length: usize) -> String {
    let mut length = 0;
    text.chars()
        .filter(|character| *character != '\0')
        .take_while(|character| {
            length += character.len_utf16();
            length <= max_length
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::to_storable_text;

    #[test]
    fn limits_the_length_in_utf16_units() {
        assert_eq!(to_storable_text("a\0bc", 3), "abc");
        assert_eq!(to_storable_text("árvíz", 3), "árv");
        assert_eq!(to_storable_text("a🦀b", 3), "a🦀");
        assert_eq!(to_storable_text("ab🦀", 3), "ab");
    }
}
