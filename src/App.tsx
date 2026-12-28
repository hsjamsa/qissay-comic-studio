import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Autosave } from "./autosave";
import type { AutosaveStatus } from "./autosave";
import { History } from "./history";
import { initialProject } from "./initialProject";
import { adjacentPanelId, deleteDialogueLine, deletePageFromProject, deletePanelFromPage, duplicatePageInProject, duplicatePanelOnPage, MAX_PAGES, MAX_PANELS_PER_PAGE, movePageInProject, movePanelOnPage, readingOrder } from "./comicOperations";
import { loadProject, saveProject } from "./storage";
import { chooseBackupLocation, chooseBackupToRestore, chooseExportFolder, chooseRestoreLocation, chooseSaveLocation, copyPictures, createBackup, isDesktopApp, openProjectFile, restoreBackupTo, writeProjectToPath } from "./desktopFiles";
import { exportWebtoonParts } from "./webtoonExport";
import { PanelArt, PictureSlot } from "./PictureSlot";
import { CharactersPanel, LocationsPanel, StoryPanel } from "./StoryPanels";
import { ReviewPanel } from "./ReviewPanel";
import { reviewProject } from "./review";
import type { ReviewTarget } from "./review";
import type { ComicPage, ComicPanel, ComicProject, DialogueLine } from "./types";

const sections = ["Story", "Pages", "Characters", "Places", "Review"] as const;
type Section = (typeof sections)[number];

function makeId(prefix: string) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`}`;
}

function App() {
  const [initialLoad] = useState(() => loadProject());
  const [project, setProject] = useState<ComicProject>(() => initialLoad.project ?? structuredClone(initialProject));
  const [activePageId, setActivePageId] = useState(project.pages[0]?.id ?? "");
  const [activePanelId, setActivePanelId] = useState(project.pages[0]?.panels[0]?.id ?? "");
  const [activeSection, setActiveSection] = useState<Section>("Pages");
  const [saveStatus, setSaveStatus] = useState<{ status: AutosaveStatus; message: string }>({ status: "off", message: "" });
  const [notice, setNotice] = useState(initialLoad.error ?? "");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [filePath, setFilePath] = useState<string | null>(null);
  const desktop = isDesktopApp();
  const autosaveRef = useRef<Autosave<ComicProject> | null>(null);
  if (!autosaveRef.current) {
    autosaveRef.current = new Autosave<ComicProject>({
      write: async (snapshot, path) => {
        const result = await writeProjectToPath(path, snapshot);
        return result.ok ? { ok: true } : { ok: false, message: result.message };
      },
      onStatus: (status, message) => setSaveStatus({ status, message }),
    });
  }
  const autosave = autosaveRef.current;
  const projectRef = useRef(project);
  projectRef.current = project;
  const notifiedProjectRef = useRef(project);
  const undoHistoryRef = useRef<History<ComicProject> | null>(null);
  if (!undoHistoryRef.current) undoHistoryRef.current = new History<ComicProject>(project);
  const undoHistory = undoHistoryRef.current;
  const [historyButtons, setHistoryButtons] = useState({ canUndo: false, canRedo: false });

  function syncHistoryButtons() {
    setHistoryButtons({ canUndo: undoHistory.canUndo, canRedo: undoHistory.canRedo });
  }

  /** Every project change goes through here so it can be undone. Same key = typing that merges into one step. */
  function commitProject(update: (current: ComicProject) => ComicProject, coalesceKey?: string) {
    const current = projectRef.current;
    const next = update(current);
    if (next === current) return;
    projectRef.current = next;
    undoHistory.record(next, coalesceKey);
    syncHistoryButtons();
    setProject(next);
  }

  function restoreSnapshot(snapshot: ComicProject, message: string) {
    projectRef.current = snapshot;
    if (!snapshot.pages.some((page) => page.id === activePageId)) {
      setActivePageId(snapshot.pages[0]?.id ?? "");
      setActivePanelId(snapshot.pages[0]?.panels[0]?.id ?? "");
    }
    setProject(snapshot);
    syncHistoryButtons();
    setNotice(message);
  }

  function undoEdit() {
    if (previewOpen) return;
    const snapshot = undoHistory.undo();
    if (!snapshot) {
      setNotice("Nothing to undo.");
      return;
    }
    restoreSnapshot(snapshot, "Undone.");
  }

  function redoEdit() {
    if (previewOpen) return;
    const snapshot = undoHistory.redo();
    if (!snapshot) {
      setNotice("Nothing to redo.");
      return;
    }
    restoreSnapshot(snapshot, "Redone.");
  }

  async function saveToFile(askForLocation: boolean) {
    let path = autosave.targetPath;
    if (askForLocation || !path) {
      path = await chooseSaveLocation(projectRef.current.title);
      if (!path) return;
    }
    const previousPath = autosave.targetPath;
    if (previousPath && previousPath !== path) {
      // Saving under a new name: carry the pictures along so the new file can show them.
      const copied = await copyPictures(previousPath, path);
      if (!copied.ok) setNotice(copied.message);
    }
    const pending = autosave.saveTo(path, projectRef.current);
    setFilePath(path);
    const result = await pending;
    if (result.ok) {
      setNotice(`Saved to ${fileName(path)}. The previous version is kept as a .bak backup next to it.`);
    } else {
      setNotice(result.message);
    }
  }

  async function backUpProject() {
    const projectPath = autosave.targetPath;
    if (!projectPath) {
      setNotice("Save the project to a file first, then make a backup.");
      return;
    }
    const flushed = await autosave.flush();
    if (!flushed.ok) {
      setNotice(`Could not save the project before backing up. ${flushed.message}`);
      return;
    }
    const backupPath = await chooseBackupLocation(projectRef.current.title);
    if (!backupPath) return;
    const result = await createBackup(projectPath, backupPath, projectRef.current);
    setNotice(result.ok ? `Backup saved to ${fileName(backupPath)}. It holds the story and all pictures.` : result.message);
  }

  async function exportWebtoon() {
    const projectPath = autosave.targetPath;
    if (!projectPath) {
      setNotice("Save the project to a file first, then export.");
      return;
    }
    const flushed = await autosave.flush();
    if (!flushed.ok) {
      setNotice(`Could not save the project before exporting. ${flushed.message}`);
      return;
    }
    const folder = await chooseExportFolder();
    if (!folder) return;
    setNotice("Exporting webtoon parts…");
    const result = await exportWebtoonParts(projectRef.current, projectPath, folder);
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    const warning = result.warnings.length ? ` ${result.warnings.join(" ")}` : "";
    setNotice(`Exported ${result.files.length} webtoon ${result.files.length === 1 ? "part" : "parts"} to the folder you chose.${warning}`);
  }

  async function restoreFromBackup() {
    const picked = await chooseBackupToRestore();
    if (!picked) return;
    if (!picked.ok) {
      setNotice(picked.message);
      return;
    }
    const restoredPath = await chooseRestoreLocation(picked.value.project.title);
    if (!restoredPath) return;
    const result = await restoreBackupTo(picked.value.path, restoredPath);
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    setNotice(`Restored to ${fileName(restoredPath)}. Use Open file to work on it. Your current project was not changed.`);
  }

  async function openFromFile() {
    if (autosave.hasTarget()) {
      if (autosave.hasUnsavedChanges()) {
        if (!window.confirm("Open another project file? Your latest changes to the current file will be saved first.")) return;
        const flushed = await autosave.flush();
        if (!flushed.ok) {
          setNotice(`Could not save the current project, so nothing was opened. ${flushed.message}`);
          return;
        }
      }
    } else if (!window.confirm("Open a project file? The project on screen will be replaced. Use Save first if you want to keep it.")) {
      return;
    }
    const result = await openProjectFile();
    if (!result) return;
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    autosave.loadSaved(result.value.path, result.value.project);
    undoHistory.reset(result.value.project);
    projectRef.current = result.value.project;
    syncHistoryButtons();
    setProject(result.value.project);
    setActivePageId(result.value.project.pages[0]?.id ?? "");
    setActivePanelId(result.value.project.pages[0]?.panels[0]?.id ?? "");
    setFilePath(result.value.path);
    setNotice(`Opened ${fileName(result.value.path)}. Changes now save automatically to this file.`);
  }

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const activePageIndex = project.pages.findIndex((page) => page.id === activePageId);
  const activePage = project.pages[activePageIndex] ?? project.pages[0];
  const activePanel = activePage?.panels.find((panel) => panel.id === activePanelId) ?? activePage?.panels[0];
  const panelCount = useMemo(() => project.pages.reduce((total, page) => total + page.panels.length, 0), [project.pages]);

  useEffect(() => {
    if (notifiedProjectRef.current === project) return;
    notifiedProjectRef.current = project;
    autosave.notify(project);
  }, [autosave, project]);

  useEffect(() => {
    if (initialLoad.error) return;
    const result = saveProject(project);
    if (!result.ok) setNotice(result.message);
  }, [project, initialLoad.error]);

  useEffect(() => {
    if (!desktop) {
      function handleBeforeUnload(event: BeforeUnloadEvent) {
        if (!autosave.hasUnsavedChanges()) return;
        event.preventDefault();
        event.returnValue = "";
      }
      window.addEventListener("beforeunload", handleBeforeUnload);
      return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }
    let cancelled = false;
    let unlisten: (() => void) | undefined;
    const appWindow = getCurrentWindow();
    void appWindow.onCloseRequested(async (event) => {
      autosave.notify(projectRef.current);
      if (!autosave.hasTarget()) {
        if (!window.confirm("Close Qissay? This project has not been saved to a file yet. Choose Cancel to go back and use Save.")) {
          event.preventDefault();
        }
        return;
      }
      if (!autosave.hasUnsavedChanges()) return;
      event.preventDefault();
      const result = await autosave.flush();
      if (result.ok) {
        await appWindow.destroy();
      } else {
        setNotice(`Qissay could not save your latest changes, so the window is still open. ${result.message}`);
      }
    }).then((stop) => {
      if (cancelled) stop();
      else unlisten = stop;
    }).catch(() => {
      // If the window API cannot be reached, closing behaves as before.
    });
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [autosave, desktop]);

  useEffect(() => {
    if (!activePage) return;
    if (!activePage.panels.some((panel) => panel.id === activePanelId)) {
      setActivePanelId(activePage.panels[0]?.id ?? "");
    }
  }, [activePage, activePanelId]);

  function updatePage(pageId: string, update: (page: ComicPage) => ComicPage, coalesceKey?: string) {
    commitProject((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      pages: current.pages.map((page) => page.id === pageId ? update(page) : page),
    }), coalesceKey);
  }

  function updatePanel(panelId: string, update: (panel: ComicPanel) => ComicPanel, coalesceKey?: string) {
    if (!activePage) return;
    updatePage(activePage.id, (page) => ({
      ...page,
      panels: page.panels.map((panel) => panel.id === panelId ? update(panel) : panel),
    }), coalesceKey);
  }

  function updateDialogue(lineId: string, text: string) {
    if (!activePanel) return;
    updatePanel(activePanel.id, (panel) => ({
      ...panel,
      dialogue: panel.dialogue.map((line) => line.id === lineId ? { ...line, text } : line),
    }), `dialogue:${lineId}`);
  }

  function updateDialogueField(lineId: string, patch: Partial<DialogueLine>) {
    if (!activePanel) return;
    updatePanel(activePanel.id, (panel) => ({
      ...panel,
      dialogue: panel.dialogue.map((line) => line.id === lineId ? { ...line, ...patch } : line),
    }));
  }

  function removeDialogueLine(lineId: string) {
    if (!activePanel) return;
    updatePanel(activePanel.id, (panel) => deleteDialogueLine(panel, lineId));
    setNotice("Dialogue line deleted. Press Ctrl+Z to bring it back.");
  }

  function duplicatePanel() {
    if (!activePage || !activePanel) return;
    if (activePage.panels.length >= MAX_PANELS_PER_PAGE) {
      setNotice(`A page can hold up to ${MAX_PANELS_PER_PAGE} panels.`);
      return;
    }
    const index = activePage.panels.findIndex((panel) => panel.id === activePanel.id);
    const updated = duplicatePanelOnPage(activePage, activePanel.id, makeId);
    updatePage(activePage.id, () => updated);
    setActivePanelId(updated.panels[index + 1]?.id ?? activePanel.id);
    setNotice("Panel duplicated.");
  }

  function removePanel() {
    if (!activePage || !activePanel) return;
    const remaining = deletePanelFromPage(activePage, activePanel.id);
    const index = activePage.panels.findIndex((panel) => panel.id === activePanel.id);
    const nextPanel = remaining.panels[Math.min(index, remaining.panels.length - 1)];
    updatePage(activePage.id, (page) => deletePanelFromPage(page, activePanel.id));
    setActivePanelId(nextPanel?.id ?? "");
    setNotice("Panel deleted. Press Ctrl+Z to bring it back.");
  }

  function updatePageMeta(pageId: string, patch: Partial<ComicPage>) {
    updatePage(pageId, (page) => ({ ...page, ...patch }), `page:${pageId}:${Object.keys(patch).join(",")}`);
  }

  function movePage(direction: -1 | 1) {
    if (!activePage) return;
    commitProject((current) => ({ ...current, pages: movePageInProject(current.pages, activePage.id, direction) }));
  }

  function duplicatePage() {
    if (!activePage) return;
    if (project.pages.length >= MAX_PAGES) {
      setNotice(`A project can hold up to ${MAX_PAGES} pages.`);
      return;
    }
    const index = project.pages.findIndex((page) => page.id === activePage.id);
    const pages = duplicatePageInProject(project.pages, activePage.id, makeId);
    const copy = pages[index + 1];
    commitProject((current) => ({ ...current, pages: duplicatePageInProject(current.pages, activePage.id, makeId) }));
    if (copy) {
      setActivePageId(copy.id);
      setActivePanelId(copy.panels[0]?.id ?? "");
    }
    setNotice("Page duplicated.");
  }

  function removePage() {
    if (!activePage) return;
    if (project.pages.length <= 1) {
      setNotice("A project keeps at least one page.");
      return;
    }
    const index = project.pages.findIndex((page) => page.id === activePage.id);
    const remaining = deletePageFromProject(project.pages, activePage.id);
    const fallback = remaining[Math.min(index, remaining.length - 1)];
    commitProject((current) => ({ ...current, pages: deletePageFromProject(current.pages, activePage.id) }));
    setActivePageId(fallback.id);
    setActivePanelId(fallback.panels[0]?.id ?? "");
    setNotice("Page deleted. Press Ctrl+Z to bring it back.");
  }

  function addDialogueLine() {
    if (!activePanel) return;
    updatePanel(activePanel.id, (panel) => ({
      ...panel,
      dialogue: [...panel.dialogue, { id: makeId("line"), speaker: "DIALOGUE", text: "", kind: "speech" }],
    }));
    setNotice("A dialogue line was added to this panel.");
  }

  const reviewResult = useMemo(() => reviewProject(project), [project]);

  function goToReviewItem(target: ReviewTarget) {
    setActiveSection(target.section);
    if (target.pageId) {
      setActivePageId(target.pageId);
      setActivePanelId(target.panelId ?? project.pages.find((page) => page.id === target.pageId)?.panels[0]?.id ?? "");
    }
  }

  function selectPage(page: ComicPage) {
    setActivePageId(page.id);
    setActivePanelId(page.panels[0]?.id ?? "");
    setActiveSection("Pages");
  }

  function addPanel() {
    if (!activePage) return;
    const panel: ComicPanel = {
      id: makeId("panel"),
      label: String(activePage.panels.length + 1).padStart(2, "0"),
      beat: "Describe what the reader sees in this moment.",
      artNote: "Add a note for the artist, if you have one.",
      dialogue: [],
      tone: "blue",
      layout: "square",
    };
    updatePage(activePage.id, (page) => ({ ...page, panels: [...page.panels, panel] }));
    setActivePanelId(panel.id);
    setNotice("Panel added to the end of this page.");
  }

  function movePanel(direction: -1 | 1) {
    if (!activePage || !activePanel) return;
    const from = activePage.panels.findIndex((panel) => panel.id === activePanel.id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= activePage.panels.length) return;
    updatePage(activePage.id, (page) => movePanelOnPage(page, activePanel.id, direction));
    setNotice(`Panel moved to position ${to + 1}.`);
  }

  function addPage() {
    const nextNumber = project.pages.length + 1;
    const page: ComicPage = {
      id: makeId("page"),
      number: nextNumber,
      title: "Untitled page",
      panels: [],
    };
    commitProject((current) => ({ ...current, updatedAt: new Date().toISOString(), pages: [...current.pages, page] }));
    setActivePageId(page.id);
    setActivePanelId("");
    setActiveSection("Pages");
    setNotice(`Page ${nextNumber} added.`);
  }

  function updateTitle(event: ChangeEvent<HTMLInputElement>) {
    commitProject((current) => ({ ...current, title: event.target.value, updatedAt: new Date().toISOString() }), "title");
  }

  useEffect(() => {
    function handleUndoShortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      const isUndo = key === "z" && !event.shiftKey;
      const isRedo = key === "y" || (key === "z" && event.shiftKey);
      if (!isUndo && !isRedo) return;
      if (previewOpen) return;
      event.preventDefault();
      if (isUndo) undoEdit();
      else redoEdit();
    }
    window.addEventListener("keydown", handleUndoShortcut);
    return () => window.removeEventListener("keydown", handleUndoShortcut);
  });

  useEffect(() => {
    function handlePanelNavigation(event: KeyboardEvent) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (!activePage || activeSection !== "Pages" || activePage.panels.length < 2) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      const direction = event.key === "ArrowLeft" ? -1 : 1;
      const nextId = adjacentPanelId(activePage, activePanel?.id ?? "", direction);
      if (nextId === activePanel?.id) return;
      event.preventDefault();
      setActivePanelId(nextId);
      requestAnimationFrame(() => {
        [...document.querySelectorAll<HTMLButtonElement>("[data-panel-id]")]
          .find((button) => button.dataset.panelId === nextId)?.focus();
      });
    }
    window.addEventListener("keydown", handlePanelNavigation);
    return () => window.removeEventListener("keydown", handlePanelNavigation);
  }, [activePage, activePanel?.id, activeSection]);

  const statusLabel = saveStatus.status === "off"
    ? (desktop ? "Not saved to a file yet" : "Browser draft only")
    : saveStatus.status === "saving"
      ? "Saving…"
      : saveStatus.status === "saved"
        ? (filePath ? `Saved to ${fileName(filePath)}` : "Saved to file")
        : "Could not save";
  const statusDetail = saveStatus.status === "error"
    ? saveStatus.message || "The project file could not be saved."
    : saveStatus.status === "off"
      ? (desktop ? "Not saved to a file yet. Use Save to choose where this project is stored on your computer." : "This browser demo keeps a draft in this browser only. Saving to a project file is available in the desktop app.")
      : saveStatus.status === "saving"
        ? "Writing your latest changes to the project file."
        : filePath
          ? `Autosaves to ${filePath}`
          : "Saved to the project file.";

  return (
    <div className="app-shell">
      <aside className="rail" aria-label="Main navigation">
        <a className="brand-mark" href="#workspace" aria-label="Panel & Page home">P<span>.</span></a>
        <div className="rail-divider" />
        {sections.map((section) => (
          <button
            className={`rail-button ${activeSection === section ? "is-active" : ""}`}
            type="button"
            key={section}
            aria-current={activeSection === section ? "page" : undefined}
            onClick={() => setActiveSection(section)}
          >
            <span className="rail-icon" aria-hidden="true">{section === "Story" ? "✳" : section === "Pages" ? "▤" : section === "Characters" ? "◉" : section === "Places" ? "⌂" : "✓"}</span>
            <span>{section}</span>
          </button>
        ))}
        <div className="rail-spacer" />
        <div className="avatar" aria-label="Local workspace">L</div>
      </aside>

      <main className="workspace" id="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <span className="breadcrumb-mark">P.</span>
            <span className="breadcrumb-slash">/</span>
            <label className="project-title-label" htmlFor="project-title">Project title</label>
            <input dir="auto" id="project-title" className="project-title-input" value={project.title} onChange={updateTitle} aria-label="Comic project title" />
            <span className="project-menu" aria-hidden="true">⌄</span>
          </div>
          <div className="topbar-right">
            <div className="history-buttons" role="group" aria-label="Undo and redo">
              <button className="quiet-button" type="button" onClick={undoEdit} disabled={!historyButtons.canUndo} title="Undo (Ctrl+Z)" aria-keyshortcuts="Control+Z">↶ Undo</button>
              <button className="quiet-button" type="button" onClick={redoEdit} disabled={!historyButtons.canRedo} title="Redo (Ctrl+Y)" aria-keyshortcuts="Control+Y">↷ Redo</button>
            </div>
            <span className={`save-status ${saveStatus.status === "error" ? "save-error" : saveStatus.status === "saving" ? "save-saving" : saveStatus.status === "off" ? "save-off" : ""}`} role="status" title={statusDetail} aria-label={`${statusLabel}. ${statusDetail}`}>
              <span className="save-dot" aria-hidden="true" />
              {statusLabel}
            </span>
            <button className="avatar avatar-small" type="button" title="Local-only project">L</button>
          </div>
        </header>
        {initialLoad.error && <div className="load-warning" role="alert">The browser's saved draft could not be opened, so it has been left untouched. Saving to a project file still works.{desktop ? "" : " Copy anything important before closing this page."}</div>}

        <div className="workspace-body">
          <section className="page-area" aria-labelledby="page-heading">
            <div className="page-header">
              <div>
                <div className="eyebrow">{project.subtitle}</div>
                {activeSection === "Pages" && activePage ? <label className="sr-only" htmlFor="page-title">Page title</label> : null}<h1 id="page-heading">{activeSection === "Pages" && activePage ? <input dir="auto" id="page-title" className="page-title-input" value={activePage.title} onChange={(event) => updatePageMeta(activePage.id, { title: event.target.value })} /> : activeSection === "Story" ? "Story overview" : activeSection === "Pages" ? "New page" : activeSection === "Places" ? "Places" : activeSection === "Review" ? "Review" : "Characters"}</h1>
              </div>
              <div className="page-actions">
                {desktop && <button className="quiet-button" type="button" onClick={openFromFile}>Open file</button>}
                {desktop && <button className="quiet-button" type="button" onClick={() => saveToFile(false)}>Save</button>}
                {desktop && <button className="quiet-button" type="button" onClick={() => saveToFile(true)}>Save as…</button>}
                {desktop && <button className="quiet-button" type="button" onClick={exportWebtoon}>Export webtoon…</button>}
                {desktop && <button className="quiet-button" type="button" onClick={backUpProject}>Back up…</button>}
                {desktop && <button className="quiet-button" type="button" onClick={restoreFromBackup}>Restore from backup…</button>}
                <button className="quiet-button" type="button" onClick={() => setPreviewOpen(true)}>▷ <span>Preview</span></button>
                <button className="primary-button" type="button" onClick={addPage}>＋ <span>New page</span></button>
              </div>
            </div>

            <div className="story-progress" aria-label={`${project.pages.length} pages and ${panelCount} panels in this draft`}>
              <div className="progress-copy"><span>ISSUE OUTLINE</span><span>{project.pages.length} pages <i>·</i> {panelCount} panels</span></div>
              <div className="progress-track"><span style={{ width: `${Math.min(100, Math.max(14, project.pages.length * 18))}%` }} /></div>
              <div className="progress-steps"><span className="step-done">Story</span><span className="step-active">Storyboard</span><span>Artwork</span><span>Lettering</span></div>
            </div>

            {activeSection === "Pages" && activePage && (
              <nav className="page-tabs" aria-label="Choose page">
                {project.pages.map((page, index) => (
                  <button key={page.id} type="button" className={`page-tab ${page.id === activePage.id ? "page-tab-active" : ""}`} aria-current={page.id === activePage.id ? "page" : undefined} onClick={() => selectPage(page)}>
                    Page {index + 1}<span>{page.title}</span>
                  </button>
                ))}
              </nav>
            )}

            {activeSection === "Pages" && activePage ? (
              <>
                <div className="canvas-toolbar">
                  <div className="canvas-label"><span className="page-number">{String(activePage.number).padStart(2, "0")}</span><span>PAGE {String(activePage.number).padStart(2, "0")}</span><span className="muted-dot">·</span><span>{activePage.panels.length} panels</span></div>
                  <div className="view-tools page-actions" role="group" aria-label="Page actions"><button type="button" onClick={() => movePage(-1)} disabled={activePage.number <= 1}>↑ Earlier</button><button type="button" onClick={() => movePage(1)} disabled={activePage.number >= project.pages.length}>↓ Later</button><span className="tool-divider" /><button type="button" onClick={duplicatePage}>Duplicate</button><button type="button" onClick={removePage} disabled={project.pages.length <= 1}>Delete page</button></div>
                </div>

                <div className="board-scroll">
                  <div className="comic-page" role="group" aria-label={`Page ${activePage.number} storyboard with ${activePage.panels.length} panels`}>
                    {activePage.panels.length === 0 ? (
                      <div className="empty-page"><span className="empty-icon">▤</span><h2>This page is a blank canvas</h2><p>Add a panel to start planning the story beat by beat.</p><button className="primary-button" type="button" onClick={addPanel}>＋ Add first panel</button></div>
                    ) : activePage.panels.map((panel, index) => (
                      <button
                        type="button"
                        key={panel.id}
                        className={`comic-panel panel-${panel.tone} panel-${panel.layout} ${activePanel?.id === panel.id ? "panel-selected" : ""}`}
                        data-panel-id={panel.id}
                        aria-pressed={activePanel?.id === panel.id}
                        aria-label={`Panel ${index + 1}: ${panel.beat}`}
                        onClick={() => setActivePanelId(panel.id)}
                      >
                        <span className="panel-index">{String(index + 1).padStart(2, "0")}</span>
                        <span className="panel-scene" aria-hidden="true">
                          <span className="scene-sun" />
                          <span className="scene-horizon" />
                          <span className="scene-shape scene-shape-one" />
                          <span className="scene-shape scene-shape-two" />
                          <span className="scene-shape scene-shape-three" />
                          <span className="scene-grain" />
                        </span>
                        <PanelArt projectPath={filePath} imageFile={panel.imageFile} />
                        <span dir="auto" className="panel-caption">{panel.beat}</span>
                        {panel.dialogue.length > 0 && <span className="mini-balloon-stack">{panel.dialogue.filter((line) => line.text.trim()).map((line) => <span key={line.id} className={`mini-balloon ${line.kind === "caption" ? "caption-balloon" : ""}`}>{line.kind === "sfx" ? line.text : `${line.speaker ? `${line.speaker}: ` : ""}${line.text}`}</span>)}</span>}
                      </button>
                    ))}
                    {activePage.panels.length > 0 && <button className="add-panel-tile" type="button" onClick={addPanel}><span>＋</span><b>Add a panel</b><small>Continue the sequence</small></button>}
                  </div>
                </div>

                <div className="page-footer"><span><kbd>←</kbd><kbd>→</kbd> Move panel focus</span><span>Reading order <b>↘</b></span><span>Local project</span></div>
              </>
            ) : (
              <div className="record-view">
                {activeSection === "Story" ? (
                  <StoryPanel notes={project.notes ?? []} onChangeNotes={(notes, coalesceKey) => commitProject((current) => ({ ...current, notes, updatedAt: new Date().toISOString() }), coalesceKey)} beats={project.beats ?? []} onChangeBeats={(beats, coalesceKey) => commitProject((current) => ({ ...current, beats, updatedAt: new Date().toISOString() }), coalesceKey)} />
                ) : activeSection === "Review" ? (
                  <ReviewPanel result={reviewResult} onGoTo={goToReviewItem} />
                ) : activeSection === "Places" ? (
                  <LocationsPanel locations={project.locations ?? []} projectPath={filePath} onChange={(locations, coalesceKey) => commitProject((current) => ({ ...current, locations, updatedAt: new Date().toISOString() }), coalesceKey)} />
                ) : (
                  <CharactersPanel characters={project.characters ?? []} projectPath={filePath} onChange={(characters, coalesceKey) => commitProject((current) => ({ ...current, characters, updatedAt: new Date().toISOString() }), coalesceKey)} />
                )}
                <button className="quiet-button return-button" type="button" onClick={() => setActiveSection("Pages")}>Go to storyboard →</button>
              </div>
            )}
          </section>

          <aside className="inspector" aria-label="Panel details">
            <div className="inspector-heading"><div><span className="eyebrow">PAGE {String(activePage?.number ?? 1).padStart(2, "0")}</span><h2>Panel details</h2></div></div>
            {activePanel ? (
              <>
                <div className="selected-panel-card"><div className={`selected-panel-art panel-${activePanel.tone}`} aria-hidden="true">{activePanel.imageFile && <PanelArt projectPath={filePath} imageFile={activePanel.imageFile} />}<span className="scene-sun" /><span className="scene-horizon" /><span className="scene-shape scene-shape-one" /><span className="scene-shape scene-shape-two" /><span className="scene-grain" /></div><div className="selected-card-copy"><span className="eyebrow">PANEL {activePanel.label}</span><p>{activePanel.beat}</p></div></div>
                <div className="inspector-section"><div className="field-heading"><span>Scene picture</span></div><PictureSlot projectPath={filePath} imageFile={activePanel.imageFile} label={`Scene picture for panel ${activePanel.label}`} variant="scene" onChange={(imageFile) => updatePanel(activePanel.id, (panel) => ({ ...panel, imageFile }))} /></div>
                <div className="inspector-section"><div className="field-heading"><label htmlFor="scene-description">Scene description</label><span>{activePanel.beat.length} characters</span></div><textarea dir="auto" id="scene-description" className="text-field scene-field" value={activePanel.beat} onChange={(event) => updatePanel(activePanel.id, (panel) => ({ ...panel, beat: event.target.value }), `beat:${activePanel.id}`)} rows={4} /><p className="field-help">What does the reader see in this moment?</p></div>
                <div className="inspector-section dialogue-section"><div className="field-heading"><span>Lettering &amp; dialogue</span><button className="text-link" type="button" onClick={addDialogueLine}>＋ Add line</button></div>{activePanel.dialogue.length === 0 && <p className="empty-dialogue">No dialogue yet. Add a line for speech, narration, or a sound effect.</p>}{activePanel.dialogue.map((line, index) => <div className="dialogue-entry" key={line.id}><div className="dialogue-controls"><label className="speaker-caption" htmlFor={`dialogue-speaker-${index}`}>Speaker</label><input dir="auto" id={`dialogue-speaker-${index}`} className="text-field speaker-input" placeholder="Speaker name (e.g. MAYA)" title="Type the character's name here" value={line.speaker} onChange={(event) => updateDialogueField(line.id, { speaker: event.target.value })} /><label className="sr-only" htmlFor={`dialogue-kind-${index}`}>Line type</label><select id={`dialogue-kind-${index}`} className="text-field" value={line.kind} onChange={(event) => updateDialogueField(line.id, { kind: event.target.value as DialogueLine["kind"] })}><option value="speech">Speech</option><option value="caption">Caption</option><option value="sfx">Sound effect</option></select><button className="text-link" type="button" onClick={() => removeDialogueLine(line.id)} aria-label={`Delete ${line.speaker} line`}>Delete</button></div><label className="sr-only" htmlFor={`dialogue-text-${index}`}>{line.speaker} {line.kind} text</label><textarea dir="auto" id={`dialogue-text-${index}`} className="text-field dialogue-field" placeholder="Write dialogue or a caption…" value={line.text} onChange={(event) => updateDialogue(line.id, event.target.value)} rows={3} /></div>)}<p className="field-help">Text stays editable and separate from your artwork.</p></div>
                <div className="inspector-section"><div className="field-heading"><label htmlFor="panel-beat">Story beat</label></div><select id="panel-beat" className="text-field" value={activePanel.beatId ?? ""} onChange={(event) => updatePanel(activePanel.id, (panel) => ({ ...panel, beatId: event.target.value || undefined }))}><option value="">Not linked to a beat</option>{(project.beats ?? []).map((beat, index) => <option key={beat.id} value={beat.id}>{`${index + 1}. ${beat.title || "Untitled beat"}`}</option>)}</select><p className="field-help">{(project.beats ?? []).length === 0 ? "Add beats in the Story tab to link scenes to your outline." : "Which step of the story outline this scene covers."}</p></div>
                <div className="inspector-section"><div className="field-heading"><label htmlFor="artist-note">Artist's note</label></div><textarea dir="auto" id="artist-note" className="text-field" value={activePanel.artNote} onChange={(event) => updatePanel(activePanel.id, (panel) => ({ ...panel, artNote: event.target.value }), `artnote:${activePanel.id}`)} rows={3} placeholder="Note for the artist" /></div>
                <div className="inspector-section"><div className="field-heading"><label htmlFor="panel-tone">Colour tone</label></div><select id="panel-tone" className="text-field" value={activePanel.tone} onChange={(event) => updatePanel(activePanel.id, (panel) => ({ ...panel, tone: event.target.value as ComicPanel["tone"] }))}><option value="blue">Blue</option><option value="rose">Rose</option><option value="gold">Gold</option><option value="mint">Mint</option></select><div className="field-heading"><label htmlFor="panel-layout">Panel shape</label></div><select id="panel-layout" className="text-field" value={activePanel.layout} onChange={(event) => updatePanel(activePanel.id, (panel) => ({ ...panel, layout: event.target.value as ComicPanel["layout"] }))}><option value="wide">Wide</option><option value="square">Square</option><option value="tall">Tall</option></select></div>
                <div className="inspector-section reorder-section"><span className="field-title">Panel order</span><div className="reorder-buttons"><button type="button" onClick={() => movePanel(-1)} disabled={activePage?.panels[0]?.id === activePanel.id}>↑ <span>Move earlier</span></button><button type="button" onClick={() => movePanel(1)} disabled={activePage?.panels[activePage.panels.length - 1]?.id === activePanel.id}>↓ <span>Move later</span></button></div><div className="reorder-buttons"><button type="button" onClick={duplicatePanel}>Duplicate panel</button><button type="button" onClick={removePanel}>Delete panel</button></div></div>
              </>
            ) : (
              <div className="no-selection"><span>▤</span><h3>No panel selected</h3><p>Add a panel or choose one on the page to edit its story beat and dialogue.</p><button className="primary-button" type="button" onClick={addPanel}>＋ Add panel</button></div>
            )}
            <div className="inspector-bottom"><span className="privacy-icon">◈</span><span><b>Your story stays yours.</b><br />{desktop ? "Autosaves to your project file on this computer after your first save." : "Browser demo: this draft is kept in this browser only."}</span></div>
          </aside>
        </div>

        <footer className="app-footer"><div><span className="footer-logo">P.</span><span>QISSAY</span><span className="footer-separator">·</span><span>DEVELOPMENT DRAFT</span></div><div><span className="footer-live-dot" />{desktop ? "Autosaves to your project file once you save or open one" : "Browser demo: draft kept in this browser only"}</div></footer>
      </main>
      {previewOpen && (
        <div className="reader-overlay" role="dialog" aria-modal="true" aria-labelledby="reader-heading" onKeyDown={(event) => { if (event.key === "Escape") setPreviewOpen(false); }}>
          <header className="reader-bar">
            <h2 id="reader-heading">Reading preview</h2>
            <button className="quiet-button" type="button" onClick={() => setPreviewOpen(false)} autoFocus>Close preview</button>
          </header>
          <main className="reader-strip" aria-label="Pages in reading order">
            {readingOrder(project.pages).length === 0 && <p>No panels yet. Add a page to see the preview.</p>}
            {readingOrder(project.pages).map((step) => (
              <section className="reader-panel" key={step.panelId} aria-label={`Page ${step.pageNumber}, panel ${step.panelIndex}`}>
                <p className="reader-meta">Page {step.pageNumber} · {step.pageTitle} · Panel {step.panelIndex}</p>
                <p className="reader-beat">{step.beat}</p>
                {step.dialogue.map((line) => (
                  <p className={`reader-line reader-${line.kind}`} key={line.id}><strong>{line.speaker}:</strong> {line.text}</p>
                ))}
              </section>
            ))}
          </main>
        </div>
      )}
      <div className="toast-region" role="status" aria-live="polite" aria-atomic="true">{notice}</div>
    </div>
  );
}

export default App;

function fileName(path: string): string {
  return path.split(/[\\/]/).pop() || path;
}
