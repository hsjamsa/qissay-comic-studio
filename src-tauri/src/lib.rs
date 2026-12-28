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
  write_text_atomic(&path, &contents, MAX_PROJECT_BYTES)
}

/// Shared safe writer: temporary file first, previous version kept as `.bak`, then swap in.
fn write_text_atomic(path: &Path, contents: &str, max_bytes: usize) -> Result<(), String> {
  if contents.len() > max_bytes {
    return Err("This file is too large to save safely.".into());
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

/// Largest backup file we will create or read (project plus all pictures).
const MAX_BACKUP_BYTES: u64 = 512 * 1024 * 1024;
/// Version marker stored in every backup file. Restore refuses anything else.
const BACKUP_FORMAT: u64 = 1;

fn base64_decode(input: &str) -> Option<Vec<u8>> {
  let bytes = input.as_bytes();
  if bytes.len() % 4 != 0 {
    return None;
  }
  let value = |c: u8| -> Option<u32> {
    match c {
      b'A'..=b'Z' => Some((c - b'A') as u32),
      b'a'..=b'z' => Some((c - b'a' + 26) as u32),
      b'0'..=b'9' => Some((c - b'0' + 52) as u32),
      b'+' => Some(62),
      b'/' => Some(63),
      _ => None,
    }
  };
  let mut out = Vec::with_capacity(bytes.len() / 4 * 3);
  for (index, chunk) in bytes.chunks(4).enumerate() {
    let last = index == bytes.len() / 4 - 1;
    let pad = chunk.iter().rev().take_while(|&&c| c == b'=').count();
    if pad > 2 || (pad > 0 && !last) {
      return None;
    }
    let mut n: u32 = 0;
    for &c in &chunk[..4 - pad] {
      n = (n << 6) | value(c)?;
    }
    n <<= 6 * pad as u32;
    out.push((n >> 16) as u8);
    if pad < 2 {
      out.push((n >> 8) as u8);
    }
    if pad < 1 {
      out.push(n as u8);
    }
  }
  Some(out)
}

/// Writes one backup file: the project text plus every valid picture from the project's `.assets` folder.
#[tauri::command]
fn create_backup(project_path: String, backup_path: String, contents: String) -> Result<(), String> {
  let project = validate_project_path(&project_path)?;
  let backup = validate_project_path(&backup_path)?;
  if backup == project {
    return Err("Choose a different file name for the backup, so the project is not replaced.".into());
  }
  let project_value: serde_json::Value = serde_json::from_str(&contents).map_err(|_| "The project could not be read, so no backup was made.".to_string())?;
  let mut pictures = Vec::new();
  let dir = assets_dir_for(&project)?;
  if dir.is_dir() {
    let entries = fs::read_dir(&dir).map_err(|_| "The pictures could not be read.".to_string())?;
    for entry in entries {
      let entry = entry.map_err(|_| "The pictures could not be read.".to_string())?;
      let name = entry.file_name().to_string_lossy().to_string();
      if !is_safe_asset_name(&name) || !entry.path().is_file() {
        continue;
      }
      let bytes = fs::read(entry.path()).map_err(|_| "A picture could not be read, so no backup was made.".to_string())?;
      let kind = image_kind(&name).unwrap_or("png");
      if !matches_image_signature(&bytes, kind) {
        continue;
      }
      pictures.push(serde_json::json!({ "name": name, "data": base64_encode(&bytes) }));
    }
  }
  let backup_value = serde_json::json!({
    "qissayBackup": BACKUP_FORMAT,
    "createdAt": now_seconds(),
    "project": project_value,
    "pictures": pictures,
  });
  let text = serde_json::to_string(&backup_value).map_err(|_| "The backup could not be built.".to_string())?;
  if text.len() as u64 > MAX_BACKUP_BYTES {
    return Err("This project is too large to back up in one file.".into());
  }
  write_text_atomic(&backup, &text, MAX_BACKUP_BYTES as usize)
}

fn now_seconds() -> String {
  std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)
    .map(|d| d.as_secs().to_string())
    .unwrap_or_else(|_| "0".to_string())
}

/// Reads and fully checks a backup file. Returns the project text. Nothing is written.
fn load_backup(backup_path: &str) -> Result<(String, Vec<(String, Vec<u8>)>), String> {
  let backup = validate_project_path(backup_path)?;
  let metadata = fs::metadata(&backup).map_err(|_| "The backup file could not be opened.".to_string())?;
  if metadata.len() > MAX_BACKUP_BYTES {
    return Err("This backup file is too large to restore safely.".into());
  }
  let text = fs::read_to_string(&backup).map_err(|_| "The backup file could not be read as text.".to_string())?;
  let value: serde_json::Value = serde_json::from_str(&text).map_err(|_| "This is not a Qissay backup file, so nothing was restored.".to_string())?;
  if value.get("qissayBackup").and_then(|v| v.as_u64()) != Some(BACKUP_FORMAT) {
    return Err("This backup was made by a different version of Qissay, so nothing was restored.".into());
  }
  let project = value.get("project").filter(|p| p.is_object()).ok_or_else(|| "The backup has no project inside, so nothing was restored.".to_string())?;
  let project_text = serde_json::to_string(project).map_err(|_| "The project in the backup could not be read.".to_string())?;
  let mut pictures = Vec::new();
  for item in value.get("pictures").and_then(|p| p.as_array()).ok_or_else(|| "The backup's pictures list is damaged, so nothing was restored.".to_string())? {
    let name = item.get("name").and_then(|n| n.as_str()).unwrap_or("");
    let data = item.get("data").and_then(|d| d.as_str()).unwrap_or("");
    if !is_safe_asset_name(name) {
      return Err("A picture in the backup has an unsafe name, so nothing was restored.".into());
    }
    let bytes = base64_decode(data).ok_or_else(|| "A picture in the backup is damaged, so nothing was restored.".to_string())?;
    if bytes.len() as u64 > MAX_IMAGE_BYTES {
      return Err("A picture in the backup is too large, so nothing was restored.".into());
    }
    let kind = image_kind(name).unwrap_or("png");
    if !matches_image_signature(&bytes, kind) {
      return Err("A picture in the backup is not a valid picture, so nothing was restored.".into());
    }
    pictures.push((name.to_string(), bytes));
  }
  Ok((project_text, pictures))
}

/// Checks a backup and returns its project text. Used before the user picks a new location.
#[tauri::command]
fn read_backup_file(backup_path: String) -> Result<String, String> {
  load_backup(&backup_path).map(|(project_text, _)| project_text)
}

/// Restores a backup into a NEW project file and its pictures folder. Refuses to overwrite anything.
#[tauri::command]
fn restore_backup_to(backup_path: String, project_path: String) -> Result<(), String> {
  let project = validate_project_path(&project_path)?;
  if project.exists() {
    return Err("A file with that name already exists. Choose a new name, so nothing is overwritten.".into());
  }
  let dir = assets_dir_for(&project)?;
  if dir.exists() {
    return Err("A pictures folder with that name already exists. Choose a new name, so nothing is overwritten.".into());
  }
  let (project_text, pictures) = load_backup(&backup_path)?;
  if !project.parent().map(|p| p.is_dir()).unwrap_or(false) {
    return Err("The folder for this file no longer exists.".into());
  }
  if !pictures.is_empty() {
    fs::create_dir_all(&dir).map_err(|_| "The pictures folder could not be created.".to_string())?;
    for (name, bytes) in &pictures {
      if fs::write(dir.join(name), bytes).is_err() {
        let _ = fs::remove_dir_all(&dir);
        return Err("A picture could not be restored, so nothing was restored.".into());
      }
    }
  }
  if let Err(message) = write_text_atomic(&project, &project_text, MAX_PROJECT_BYTES) {
    let _ = fs::remove_dir_all(&dir);
    return Err(message);
  }
  Ok(())
}

/// Largest exported image part we will write (a 940 px wide part is far smaller than this).
const MAX_EXPORT_BYTES: usize = 20 * 1024 * 1024;

/// Saves one exported webtoon part as a PNG. Only `.png` names are accepted and an existing file is never replaced.
#[tauri::command]
fn save_export_png(path: String, data_base64: String) -> Result<(), String> {
  if path.is_empty() || path.len() > 1024 || path.contains(' ') {
    return Err("That file location is not valid.".into());
  }
  let target = PathBuf::from(&path);
  if !target.is_absolute() {
    return Err("Choose the file from the Save window.".into());
  }
  let is_png = target.extension().and_then(|e| e.to_str()).map(|e| e.eq_ignore_ascii_case("png")).unwrap_or(false);
  if !is_png {
    return Err("Exported parts must be PNG files.".into());
  }
  if target.exists() {
    return Err("A file with that name already exists. Choose a new name, so nothing is overwritten.".into());
  }
  let parent = target.parent().ok_or_else(|| "That folder is not valid.".to_string())?;
  if !parent.is_dir() {
    return Err("The folder for this file no longer exists.".into());
  }
  let bytes = base64_decode(&data_base64).ok_or_else(|| "The image could not be prepared.".to_string())?;
  if bytes.len() > MAX_EXPORT_BYTES || !matches_image_signature(&bytes, "png") {
    return Err("The image could not be saved.".into());
  }
  fs::write(&target, &bytes).map_err(|_| "The image could not be written.".to_string())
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
    .invoke_handler(tauri::generate_handler![read_project_file, write_project_file, import_image, read_image, copy_project_assets, create_backup, read_backup_file, restore_backup_to, save_export_png])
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
  fn export_png_refuses_bad_names_and_overwrites() {
    let dir = temp_dir("export");
    let png = base64_encode(&[0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3]);
    let good = dir.join("part 1.png").to_str().unwrap().to_string();
    assert!(save_export_png(dir.join("a.json").to_str().unwrap().into(), png.clone()).is_err());
    assert!(save_export_png("relative.png".into(), png.clone()).is_err());
    assert!(save_export_png(good.clone(), "!!!".into()).is_err());
    assert!(save_export_png(good.clone(), base64_encode(b"not a png")).is_err());
    assert!(save_export_png(good.clone(), png.clone()).is_ok());
    assert!(save_export_png(good, png).is_err());
  }

  #[test]
  fn base64_decode_reverses_encode() {
    for sample in [&b""[..], &b"a"[..], &b"ab"[..], &b"abc"[..], &b"hello world!"[..]] {
      assert_eq!(base64_decode(&base64_encode(sample)).unwrap(), sample);
    }
    assert!(base64_decode("!!!!").is_none());
    assert!(base64_decode("abc").is_none());
  }

  #[test]
  fn backup_round_trip_restores_project_and_pictures() {
    let dir = temp_dir("backup");
    let project = dir.join("book.json");
    let project_str = project.to_str().unwrap().to_string();
    let project_json = "{\"schemaVersion\":1,\"title\":\"Book\"}";
    write_project_file(project_str.clone(), project_json.into()).unwrap();
    let mut png = vec![0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
    png.extend_from_slice(&[7u8; 40]);
    let source = dir.join("face.png");
    fs::write(&source, &png).unwrap();
    let name = import_image(project_str.clone(), source.to_str().unwrap().into()).unwrap();
    // A non-picture dropped into the folder must not be backed up.
    fs::write(dir.join("book.assets").join("junk.png"), b"not a picture").unwrap();

    let backup = dir.join("book-backup.json");
    let backup_str = backup.to_str().unwrap().to_string();
    create_backup(project_str.clone(), backup_str.clone(), project_json.into()).unwrap();
    let text = fs::read_to_string(&backup).unwrap();
    assert!(text.contains("\"qissayBackup\":1"));
    assert!(!text.contains("junk.png"));

    let restored_text = read_backup_file(backup_str.clone()).unwrap();
    assert!(restored_text.contains("\"title\":\"Book\""));

    let restored = dir.join("restored.json");
    let restored_str = restored.to_str().unwrap().to_string();
    restore_backup_to(backup_str.clone(), restored_str.clone()).unwrap();
    assert!(restored.exists());
    assert!(read_image(restored_str.clone(), name).is_ok());
    // Restoring never overwrites an existing project.
    assert!(restore_backup_to(backup_str, restored_str).is_err());
  }

  #[test]
  fn restore_refuses_damaged_or_foreign_backups() {
    let dir = temp_dir("badbackup");
    let target = dir.join("out.json").to_str().unwrap().to_string();
    let not_backup = dir.join("plain.json");
    fs::write(&not_backup, "{\"schemaVersion\":1}").unwrap();
    assert!(restore_backup_to(not_backup.to_str().unwrap().into(), target.clone()).is_err());
    let wrong_version = dir.join("v9.json");
    fs::write(&wrong_version, "{\"qissayBackup\":9,\"project\":{},\"pictures\":[]}").unwrap();
    assert!(restore_backup_to(wrong_version.to_str().unwrap().into(), target.clone()).is_err());
    let bad_picture = dir.join("badpic.json");
    fs::write(&bad_picture, "{\"qissayBackup\":1,\"project\":{},\"pictures\":[{\"name\":\"../x.png\",\"data\":\"AAAA\"}]}").unwrap();
    assert!(restore_backup_to(bad_picture.to_str().unwrap().into(), target.clone()).is_err());
    let fake_image = dir.join("fakeimg.json");
    fs::write(&fake_image, "{\"qissayBackup\":1,\"project\":{},\"pictures\":[{\"name\":\"a.png\",\"data\":\"aGVsbG8=\"}]}").unwrap();
    assert!(restore_backup_to(fake_image.to_str().unwrap().into(), target.clone()).is_err());
    assert!(!dir.join("out.json").exists());
    assert!(!dir.join("out.assets").exists());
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
