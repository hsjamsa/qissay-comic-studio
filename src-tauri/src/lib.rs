use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};

/// Largest project file we will read or write (matches the app's 5 MB limit).
const MAX_PROJECT_BYTES: usize = 5 * 1024 * 1024;

/// Checks that a path is a plain `.json` file name with no hidden or traversal tricks.
/// The path always comes from the native "Open" or "Save" dialog, so this is a
/// second safety net, not the only control.
fn validate_project_path(raw: &str) -> Result<PathBuf, String> {
  if raw.is_empty() || raw.len() > 1024 || raw.contains('\0') {
    return Err("That file location is not valid.".into());
  }
  let path = PathBuf::from(raw);
  if !path.is_absolute() {
    return Err("Choose the file from the Save or Open window.".into());
  }
  let has_json_ext = path
    .extension()
    .and_then(|ext| ext.to_str())
    .map(|ext| ext.eq_ignore_ascii_case("json"))
    .unwrap_or(false);
  if !has_json_ext {
    return Err("Project files must end in .json.".into());
  }
  let file_name = path
    .file_name()
    .and_then(|name| name.to_str())
    .ok_or_else(|| "That file name is not valid.".to_string())?;
  if file_name.starts_with('.') {
    return Err("Project file names cannot start with a dot.".into());
  }
  Ok(path)
}

/// Reads a project file the user chose. Returns the raw text; the frontend validates it.
#[tauri::command]
fn read_project_file(path: String) -> Result<String, String> {
  let path = validate_project_path(&path)?;
  let metadata = fs::metadata(&path).map_err(|_| "The file could not be opened.".to_string())?;
  if metadata.len() as usize > MAX_PROJECT_BYTES {
    return Err("This project file is too large to open safely.".into());
  }
  let text = fs::read_to_string(&path).map_err(|_| "The file could not be read as text.".to_string())?;
  Ok(text)
}

/// Writes a project file safely: the new text goes to a temporary file first,
/// the previous version is kept as `<name>.bak`, and only then is the new file put in place.
#[tauri::command]
fn write_project_file(path: String, contents: String) -> Result<(), String> {
  let path = validate_project_path(&path)?;
  if contents.len() > MAX_PROJECT_BYTES {
    return Err("This project is too large to save safely.".into());
  }
  let parent: &Path = path.parent().ok_or_else(|| "That folder is not valid.".to_string())?;
  if !parent.is_dir() {
    return Err("The folder for this file no longer exists.".into());
  }
  let temp_path = path.with_extension("json.tmp");
  {
    let mut file = fs::File::create(&temp_path).map_err(|_| "The file could not be written.".to_string())?;
    file
      .write_all(contents.as_bytes())
      .and_then(|_| file.sync_all())
      .map_err(|_| "The file could not be written.".to_string())?;
  }
  if path.exists() {
    let backup_path = path.with_extension("json.bak");
    fs::copy(&path, &backup_path).map_err(|_| "A backup of the old file could not be made, so nothing was changed.".to_string())?;
  }
  fs::rename(&temp_path, &path).map_err(|_| {
    let _ = fs::remove_file(&temp_path);
    "The file could not be saved. Your previous version is unchanged.".to_string()
  })?;
  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .invoke_handler(tauri::generate_handler![read_project_file, write_project_file])
    .run(tauri::generate_context!())
    .expect("error while running the Qissay desktop app");
}

#[cfg(test)]
mod tests {
  use super::*;

  fn temp_dir(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("qissay-test-{}-{}", name, std::process::id()));
    let _ = fs::remove_dir_all(&dir);
    fs::create_dir_all(&dir).unwrap();
    dir
  }

  #[test]
  fn rejects_non_json_and_relative_paths() {
    assert!(validate_project_path("relative/project.json").is_err());
    let dir = temp_dir("ext");
    assert!(validate_project_path(dir.join("notes.txt").to_str().unwrap()).is_err());
    assert!(validate_project_path(dir.join(".hidden.json").to_str().unwrap()).is_err());
    assert!(validate_project_path(dir.join("ok.JSON").to_str().unwrap()).is_ok());
    assert!(validate_project_path("").is_err());
    assert!(validate_project_path("C:\\x\0.json").is_err());
  }

  #[test]
  fn saves_round_trip_and_keeps_backup() {
    let dir = temp_dir("roundtrip");
    let file = dir.join("book.json");
    let file_str = file.to_str().unwrap().to_string();
    write_project_file(file_str.clone(), "{\"v\":1}".into()).unwrap();
    write_project_file(file_str.clone(), "{\"v\":2}".into()).unwrap();
    assert_eq!(read_project_file(file_str).unwrap(), "{\"v\":2}");
    assert_eq!(fs::read_to_string(dir.join("book.json.bak")).unwrap(), "{\"v\":1}");
    assert!(!dir.join("book.json.tmp").exists());
  }

  #[test]
  fn refuses_missing_folder_and_oversized_content() {
    let dir = temp_dir("guards");
    let missing = dir.join("nope").join("book.json");
    assert!(write_project_file(missing.to_str().unwrap().into(), "{}".into()).is_err());
    let big = "x".repeat(MAX_PROJECT_BYTES + 1);
    assert!(write_project_file(dir.join("big.json").to_str().unwrap().into(), big).is_err());
  }
}
