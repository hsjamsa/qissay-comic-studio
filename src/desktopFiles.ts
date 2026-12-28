import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import { parseProject } from "./storage";
import type { ComicProject } from "./types";

/** True only inside the Qissay desktop app; in a normal browser file saving is unavailable. */
export function isDesktopApp(): boolean {
  return "__TAURI_INTERNALS__" in window;
}

export type FileResult<T> = { ok: true; value: T } | { ok: false; message: string };

/** Asks the user where to save. Returns the chosen path, or null if the user cancelled. */
export async function chooseSaveLocation(suggestedName: string): Promise<string | null> {
  const path = await save({
    defaultPath: `${safeFileName(suggestedName)}.json`,
    filters: [{ name: "Qissay project", extensions: ["json"] }],
  });
  return path ?? null;
}

export async function writeProjectToPath(path: string, project: ComicProject): Promise<FileResult<string>> {
  try {
    await invoke("write_project_file", { path, contents: JSON.stringify(project, null, 2) });
    return { ok: true, value: path };
  } catch (error) {
    return { ok: false, message: messageFrom(error) };
  }
}

/** Lets the user pick a project file and reads it. Returns null if the user cancelled. */
export async function openProjectFile(): Promise<FileResult<{ path: string; project: ComicProject }> | null> {
  const picked = await open({
    multiple: false,
    directory: false,
    filters: [{ name: "Qissay project", extensions: ["json"] }],
  });
  if (!picked || typeof picked !== "string") return null;
  try {
    const raw = await invoke<string>("read_project_file", { path: picked });
    const project = parseProject(raw);
    if (!project) {
      return { ok: false, message: "That file is not a Qissay project, so nothing was opened or changed." };
    }
    return { ok: true, value: { path: picked, project } };
  } catch (error) {
    return { ok: false, message: messageFrom(error) };
  }
}

/** Lets the user pick a picture. Returns its full path, or null if cancelled. */
export async function choosePictureFile(): Promise<string | null> {
  const picked = await open({
    multiple: false,
    directory: false,
    filters: [{ name: "Picture", extensions: ["png", "jpg", "jpeg", "webp", "gif"] }],
  });
  return typeof picked === "string" ? picked : null;
}

/** Copies a picture into the project's pictures folder. Returns the stored file name. */
export async function importPicture(projectPath: string, sourcePath: string): Promise<FileResult<string>> {
  try {
    const name = await invoke<string>("import_image", { projectPath, sourcePath });
    return { ok: true, value: name };
  } catch (error) {
    return { ok: false, message: messageFrom(error) };
  }
}

/** Loads a stored picture as an address the screen can show. */
export async function readPicture(projectPath: string, fileName: string): Promise<FileResult<string>> {
  try {
    const url = await invoke<string>("read_image", { projectPath, fileName });
    return { ok: true, value: url };
  } catch (error) {
    return { ok: false, message: messageFrom(error) };
  }
}

/** Copies pictures when a project is saved under a new name. */
export async function copyPictures(fromProject: string, toProject: string): Promise<FileResult<void>> {
  try {
    await invoke("copy_project_assets", { fromProject, toProject });
    return { ok: true, value: undefined };
  } catch (error) {
    return { ok: false, message: messageFrom(error) };
  }
}

/** Asks where to save a backup. Returns the chosen path, or null if cancelled. */
export async function chooseBackupLocation(suggestedName: string): Promise<string | null> {
  const path = await save({
    defaultPath: `${safeFileName(suggestedName)} backup.json`,
    filters: [{ name: "Qissay backup", extensions: ["json"] }],
  });
  return path ?? null;
}

/** Makes one backup file with the project and all its pictures. The project file is not changed. */
export async function createBackup(projectPath: string, backupPath: string, project: ComicProject): Promise<FileResult<string>> {
  try {
    await invoke("create_backup", { projectPath, backupPath, contents: JSON.stringify(project, null, 2) });
    return { ok: true, value: backupPath };
  } catch (error) {
    return { ok: false, message: messageFrom(error) };
  }
}

/** Lets the user pick a backup and checks it. Returns the project inside, or null if cancelled. Nothing is written. */
export async function chooseBackupToRestore(): Promise<FileResult<{ path: string; project: ComicProject }> | null> {
  const picked = await open({
    multiple: false,
    directory: false,
    filters: [{ name: "Qissay backup", extensions: ["json"] }],
  });
  if (!picked || typeof picked !== "string") return null;
  try {
    const raw = await invoke<string>("read_backup_file", { backupPath: picked });
    const project = parseProject(raw);
    if (!project) {
      return { ok: false, message: "That backup does not contain a valid project, so nothing was restored." };
    }
    return { ok: true, value: { path: picked, project } };
  } catch (error) {
    return { ok: false, message: messageFrom(error) };
  }
}

/** Restores a checked backup into a new project file chosen by the user. Never overwrites. */
export async function restoreBackupTo(backupPath: string, projectPath: string): Promise<FileResult<string>> {
  try {
    await invoke("restore_backup_to", { backupPath, projectPath });
    return { ok: true, value: projectPath };
  } catch (error) {
    return { ok: false, message: messageFrom(error) };
  }
}

/** Asks where to restore to. Returns the chosen path, or null if cancelled. */
export async function chooseRestoreLocation(suggestedName: string): Promise<string | null> {
  const path = await save({
    defaultPath: `${safeFileName(suggestedName)} restored.json`,
    filters: [{ name: "Qissay project", extensions: ["json"] }],
  });
  return path ?? null;
}

function safeFileName(title: string): string {
  const cleaned = title.replace(/[\/:*?"<>|\u0000-\u001f]/g, "").trim().slice(0, 80);
  return cleaned || "Untitled comic";
}

function messageFrom(error: unknown): string {
  return typeof error === "string" ? error : "The file could not be handled. Your existing file is unchanged.";
}

/** Saves one exported webtoon part as a PNG. Refuses to overwrite. Returns the saved path. */
export async function saveExportPart(path: string, pngBytes: Uint8Array): Promise<FileResult<string>> {
  try {
    let binary = "";
    for (let i = 0; i < pngBytes.length; i += 0x8000) binary += String.fromCharCode(...pngBytes.subarray(i, i + 0x8000));
    await invoke("save_export_png", { path, dataBase64: btoa(binary) });
    return { ok: true, value: path };
  } catch (error) {
    return { ok: false, message: messageFrom(error) };
  }
}

/** Asks where to save the webtoon export. Returns a folder path, or null if cancelled. */
export async function chooseExportFolder(): Promise<string | null> {
  const folder = await open({ directory: true, multiple: false });
  return typeof folder === "string" ? folder : null;
}
