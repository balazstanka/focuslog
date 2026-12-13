use std::fs::{self, File, TryLockError};
use std::io::{self, ErrorKind, Write};
use std::path::{Path, PathBuf};

use serde::Serialize;
use serde::de::DeserializeOwned;

const LOCK_FILE: &str = "tracker.lock";

pub fn read_stored_json<T: DeserializeOwned>(file_name: &str) -> Option<T> {
    let path = storage_dir().join(file_name);
    let result = fs::read(&path).and_then(|content| Ok(serde_json::from_slice(&content)?));
    match result {
        Ok(value) => Some(value),
        Err(error) => {
            if error.kind() != ErrorKind::NotFound {
                eprintln!("Ignoring unreadable {}: {error}", path.display());
            }
            None
        }
    }
}

// Renaming is atomic, so a crash while writing can't leave a half-written file behind.
pub fn write_stored_json(file_name: &str, value: &impl Serialize) -> io::Result<()> {
    let directory = storage_dir();
    let temporary_path = directory.join(format!("{file_name}.tmp"));
    create_private_dir(&directory)?;
    create_private_file(&temporary_path)?.write_all(&serde_json::to_vec(value)?)?;
    fs::rename(temporary_path, directory.join(file_name))
}

/// Returns `None` if another tracker holds the lock. The system releases it
/// when that process ends, even after a crash.
pub fn lock_single_instance() -> io::Result<Option<File>> {
    let directory = storage_dir();
    create_private_dir(&directory)?;
    let file = create_private_file(&directory.join(LOCK_FILE))?;
    match file.try_lock() {
        Ok(()) => Ok(Some(file)),
        Err(TryLockError::WouldBlock) => Ok(None),
        Err(TryLockError::Error(error)) => Err(error),
    }
}

fn storage_dir() -> PathBuf {
    std::env::home_dir().unwrap_or_default().join(".focuslog")
}

#[cfg(unix)]
fn create_private_dir(path: &Path) -> io::Result<()> {
    use std::os::unix::fs::DirBuilderExt;

    fs::DirBuilder::new()
        .recursive(true)
        .mode(0o700)
        .create(path)
}

#[cfg(not(unix))]
fn create_private_dir(path: &Path) -> io::Result<()> {
    fs::create_dir_all(path)
}

fn create_private_file(path: &Path) -> io::Result<File> {
    let mut options = File::options();
    options.write(true).create(true).truncate(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        options.mode(0o600);
    }
    options.open(path)
}
