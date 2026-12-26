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

function safeFileName(title: string): string {
  const cleaned = title.replace(/[\/:*?"<>|\u0000-\u001f]/g, "").trim().slice(0, 80);
  return cleaned || "Untitled comic";
}

function messageFrom(error: unknown): string {
  return typeof error === "string" ? error : "The file could not be handled. Your existing file is unchanged.";
}
