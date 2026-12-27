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

/// Largest picture we will copy, read or send to the screen.
const MAX_IMAGE_BYTES: u64 = 10 * 1024 * 1024;

/// The folder that holds pictures for a project: `<name>.assets` next to `<name>.json`.
fn assets_dir_for(project: &Path) -> Result<PathBuf, String> {
  let stem = project
    .file_stem()
    .and_then(|s| s.to_str())
    .ok_or_else(|| "That file name is not valid.".to_string())?;
  Ok(project.with_file_name(format!("{}.assets", stem)))
}

/// Returns the picture type for a PNG, JPG, WebP or GIF file name.
fn image_kind(name: &str) -> Option<&'static str> {
  let ext = Path::new(name).extension()?.to_str()?.to_ascii_lowercase();
  match ext.as_str() {
    "png" => Some("png"),
    "jpg" | "jpeg" => Some("jpeg"),
    "webp" => Some("webp"),
    "gif" => Some("gif"),
    _ => None,
  }
}

/// Only plain names like `img-1a2b.png` are accepted, so a picture name can never point outside the folder.
fn is_safe_asset_name(name: &str) -> bool {
  !name.is_empty()
    && name.len() <= 100
    && !name.starts_with('.')
    && name.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.')
    && image_kind(name).is_some()
}

/// Checks the first bytes of a file so a renamed non-picture is refused.
fn matches_image_signature(bytes: &[u8], kind: &str) -> bool {
  match kind {
    "png" => bytes.starts_with(&[0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A]),
    "jpeg" => bytes.starts_with(&[0xFF, 0xD8, 0xFF]),
    "gif" => bytes.starts_with(b"GIF87a") || bytes.starts_with(b"GIF89a"),
    "webp" => bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP",
    _ => false,
  }
}

fn mime_for(kind: &str) -> &'static str {
  match kind {
    "png" => "image/png",
    "jpeg" => "image/jpeg",
    "webp" => "image/webp",
    _ => "image/gif",
  }
}

fn base64_encode(input: &[u8]) -> String {
  const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let mut out = String::with_capacity(input.len().div_ceil(3) * 4);
  for chunk in input.chunks(3) {
    let b0 = chunk[0] as u32;
    let b1 = *chunk.get(1).unwrap_or(&0) as u32;
    let b2 = *chunk.get(2).unwrap_or(&0) as u32;
    let n = (b0 << 16) | (b1 << 8) | b2;
    out.push(TABLE[((n >> 18) & 63) as usize] as char);
    out.push(TABLE[((n >> 12) & 63) as usize] as char);
    out.push(if chunk.len() > 1 { TABLE[((n >> 6) & 63) as usize] as char } else { '=' });
    out.push(if chunk.len() > 2 { TABLE[(n & 63) as usize] as char } else { '=' });
  }
  out
}

/// Copies a picture the user chose into the project's `.assets` folder. Returns the new file name.
#[tauri::command]
fn import_image(project_path: String, source_path: String) -> Result<String, String> {
  let project = validate_project_path(&project_path)?;
  let kind = image_kind(&source_path).ok_or_else(|| "Choose a PNG, JPG, WebP or GIF picture.".to_string())?;
  let source = PathBuf::from(&source_path);
  let metadata = fs::metadata(&source).map_err(|_| "The picture could not be opened.".to_string())?;
  if !metadata.is_file() || metadata.len() > MAX_IMAGE_BYTES {
    return Err("Pictures must be a single file under 10 MB.".into());
  }
  let bytes = fs::read(&source).map_err(|_| "The picture could not be read.".to_string())?;
  if !matches_image_signature(&bytes, kind) {
    return Err("That file does not look like a valid picture, so nothing was added.".into());
  }
  let parent = project.parent().ok_or_else(|| "That folder is not valid.".to_string())?;
  if !parent.is_dir() {
    return Err("The folder for this project no longer exists.".into());
  }
  let dir = assets_dir_for(&project)?;
  fs::create_dir_all(&dir).map_err(|_| "The pictures folder could not be created.".to_string())?;
  let nanos = std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)
    .map(|d| d.as_nanos())
    .unwrap_or(0);
  let ext = if kind == "jpeg" { "jpg" } else { kind };
  let name = format!("img-{:x}-{:x}.{}", nanos, std::process::id(), ext);
  fs::write(dir.join(&name), &bytes).map_err(|_| "The picture could not be saved.".to_string())?;
  Ok(name)
}

/// Returns a picture from the project's `.assets` folder as a data address the screen can show.
#[tauri::command]
fn read_image(project_path: String, file_name: String) -> Result<String, String> {
  let project = validate_project_path(&project_path)?;
  if !is_safe_asset_name(&file_name) {
    return Err("That picture reference is not valid.".into());
  }
  let path = assets_dir_for(&project)?.join(&file_name);
  let metadata = fs::metadata(&path).map_err(|_| "This picture is missing from the .assets folder next to the project.".to_string())?;
  if metadata.len() > MAX_IMAGE_BYTES {
    return Err("This picture is too large to show.".into());
  }
  let bytes = fs::read(&path).map_err(|_| "This picture could not be read.".to_string())?;
  let kind = image_kind(&file_name).ok_or_else(|| "That picture type is not supported.".to_string())?;
  if !matches_image_signature(&bytes, kind) {
    return Err("This picture file is damaged or is not a picture.".into());
  }
  Ok(format!("data:{};base64,{}", mime_for(kind), base64_encode(&bytes)))
}

/// When a project is saved under a new name, its pictures are copied along with it.
#[tauri::command]
fn copy_project_assets(from_project: String, to_project: String) -> Result<(), String> {
  let from = validate_project_path(&from_project)?;
  let to = validate_project_path(&to_project)?;
  let from_dir = assets_dir_for(&from)?;
  let to_dir = assets_dir_for(&to)?;
  if from_dir == to_dir || !from_dir.is_dir() {
    return Ok(());
  }
  fs::create_dir_all(&to_dir).map_err(|_| "The pictures folder could not be created.".to_string())?;
  let entries = fs::read_dir(&from_dir).map_err(|_| "The pictures could not be read.".to_string())?;
  for entry in entries {
    let entry = entry.map_err(|_| "The pictures could not be read.".to_string())?;
    let name = entry.file_name().to_string_lossy().to_string();
    if !is_safe_asset_name(&name) || !entry.path().is_file() {
      continue;
    }
    fs::copy(entry.path(), to_dir.join(&name)).map_err(|_| "Some pictures could not be copied to the new location.".to_string())?;
  }
  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .invoke_handler(tauri::generate_handler![read_project_file, write_project_file, import_image, read_image, copy_project_assets])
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
  fn picture_import_read_and_copy_round_trip() {
    let dir = temp_dir("pictures");
    let project = dir.join("book.json");
    let project_str = project.to_str().unwrap().to_string();
    write_project_file(project_str.clone(), "{\"v\":1}".into()).unwrap();
    // A tiny real PNG signature followed by padding.
    let mut png = vec![0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
    png.extend_from_slice(&[0u8; 16]);
    let source = dir.join("face.png");
    fs::write(&source, &png).unwrap();
    let name = import_image(project_str.clone(), source.to_str().unwrap().into()).unwrap();
    assert!(is_safe_asset_name(&name));
    let shown = read_image(project_str.clone(), name.clone()).unwrap();
    assert!(shown.starts_with("data:image/png;base64,"));

    let fake = dir.join("fake.png");
    fs::write(&fake, b"not a picture at all").unwrap();
    assert!(import_image(project_str.clone(), fake.to_str().unwrap().into()).is_err());
    assert!(read_image(project_str.clone(), "../book.json".into()).is_err());

    let copy_dir = dir.join("copy");
    fs::create_dir_all(&copy_dir).unwrap();
    let copy_str = copy_dir.join("new.json").to_str().unwrap().to_string();
    copy_project_assets(project_str.clone(), copy_str.clone()).unwrap();
    assert!(read_image(copy_str, name).is_ok());
  }

  #[test]
  fn refuses_missing_folder_and_oversized_content() {
    let dir = temp_dir("guards");
    let missing = dir.join("nope").join("book.json");
    assert!(write_project_file(missing.to_str().unwrap().into(), "{}".into()).is_err());
    let big = "x".repeat(MAX_PROJECT_BYTES + 1);
    assert!(write_project_file(dir.join("big.json").to_str().unwrap().into(), big).is_err());
  }

  #[test]
  fn base64_matches_known_values() {
    assert_eq!(base64_encode(b"Man"), "TWFu");
    assert_eq!(base64_encode(b"Ma"), "TWE=");
    assert_eq!(base64_encode(b"M"), "TQ==");
  }

  #[test]
  fn only_plain_picture_names_are_safe() {
    assert!(is_safe_asset_name("img-1f-2a.png"));
    assert!(is_safe_asset_name("sheet.JPG"));
    assert!(!is_safe_asset_name("../secret.png"));
    assert!(!is_safe_asset_name("sub/pic.png"));
    assert!(!is_safe_asset_name(".hidden.png"));
    assert!(!is_safe_asset_name("notes.txt"));
  }

  #[test]
  fn checks_picture_signatures() {
    assert!(matches_image_signature(&[0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A, 0], "png"));
    assert!(!matches_image_signature(b"hello world", "png"));
    assert!(!matches_image_signature(b"hello", "jpeg"));
  }
}
