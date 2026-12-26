import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import { initialProject } from "./initialProject";
import { adjacentPanelId, movePanelOnPage, readingOrder } from "./comicOperations";
import { loadProject, saveProject } from "./storage";
import { chooseSaveLocation, isDesktopApp, openProjectFile, writeProjectToPath } from "./desktopFiles";
import { CharactersPanel, StoryNotesPanel } from "./StoryPanels";
import type { ComicPage, ComicPanel, ComicProject } from "./types";

const sections = ["Story", "Pages", "Characters"] as const;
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
  const [saveState, setSaveState] = useState<"saved" | "error">(initialLoad.error ? "error" : "saved");
  const [saveMessage, setSaveMessage] = useState(initialLoad.error ?? "");
  const [notice, setNotice] = useState(initialLoad.error ?? "");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [filePath, setFilePath] = useState<string | null>(null);
  const desktop = isDesktopApp();

  async function saveToFile(askForLocation: boolean) {
    const path = askForLocation || !filePath ? await chooseSaveLocation(project.title) : filePath;
    if (!path) return;
    const result = await writeProjectToPath(path, project);
    if (result.ok) {
      setFilePath(result.value);
      setNotice(`Saved to ${fileName(result.value)}. The previous version is kept as a .bak backup next to it.`);
    } else {
      setNotice(result.message);
    }
  }

  async function openFromFile() {
    if (!window.confirm("Open a project file? The project on screen will be replaced. Use Save to file first if you want to keep it.")) return;
    const result = await openProjectFile();
    if (!result) return;
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    setProject(result.value.project);
    setActivePageId(result.value.project.pages[0]?.id ?? "");
    setActivePanelId(result.value.project.pages[0]?.panels[0]?.id ?? "");
    setFilePath(result.value.path);
    setNotice(`Opened ${fileName(result.value.path)}.`);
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
    if (initialLoad.error) return;
    const result = saveProject(project);
    if (result.ok) {
      setSaveState("saved");
      setSaveMessage("");
    } else {
      setSaveState("error");
      setSaveMessage(result.message);
      setNotice(result.message);
    }
  }, [project, initialLoad.error]);

  useEffect(() => {
    if (!activePage) return;
    if (!activePage.panels.some((panel) => panel.id === activePanelId)) {
      setActivePanelId(activePage.panels[0]?.id ?? "");
    }
  }, [activePage, activePanelId]);

  function updatePage(pageId: string, update: (page: ComicPage) => ComicPage) {
    setProject((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      pages: current.pages.map((page) => page.id === pageId ? update(page) : page),
    }));
  }

  function updatePanel(panelId: string, update: (panel: ComicPanel) => ComicPanel) {
    if (!activePage) return;
    updatePage(activePage.id, (page) => ({
      ...page,
      panels: page.panels.map((panel) => panel.id === panelId ? update(panel) : panel),
    }));
  }

  function updateDialogue(lineId: string, text: string) {
    if (!activePanel) return;
    updatePanel(activePanel.id, (panel) => ({
      ...panel,
      dialogue: panel.dialogue.map((line) => line.id === lineId ? { ...line, text } : line),
    }));
  }

  function addDialogueLine() {
    if (!activePanel) return;
    updatePanel(activePanel.id, (panel) => ({
      ...panel,
      dialogue: [...panel.dialogue, { id: makeId("line"), speaker: "DIALOGUE", text: "", kind: "speech" }],
    }));
    setNotice("A dialogue line was added to this panel.");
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
    setProject((current) => ({ ...current, updatedAt: new Date().toISOString(), pages: [...current.pages, page] }));
    setActivePageId(page.id);
    setActivePanelId("");
    setActiveSection("Pages");
    setNotice(`Page ${nextNumber} added.`);
  }

  function updateTitle(event: ChangeEvent<HTMLInputElement>) {
    setProject((current) => ({ ...current, title: event.target.value, updatedAt: new Date().toISOString() }));
  }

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
            <span className="rail-icon" aria-hidden="true">{section === "Story" ? "✳" : section === "Pages" ? "▤" : "◉"}</span>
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
            <input id="project-title" className="project-title-input" value={project.title} onChange={updateTitle} aria-label="Comic project title" />
            <span className="project-menu" aria-hidden="true">⌄</span>
          </div>
          <div className="topbar-right">
            <span className={`save-status ${saveState === "error" ? "save-error" : ""}`} role="status" title={saveMessage || undefined} aria-label={saveState === "error" ? saveMessage : "Saved on this device"}>
              <span className="save-dot" aria-hidden="true" />
              {saveState === "saved" ? "Saved on this device" : "Could not save"}
            </span>
            <button className="avatar avatar-small" type="button" title="Local-only project">L</button>
          </div>
        </header>
        {initialLoad.error && <div className="load-warning" role="alert">The browser's saved project could not be opened, so it has been left untouched. Edits in this session cannot be saved. Please copy anything important before closing this page.</div>}

        <div className="workspace-body">
          <section className="page-area" aria-labelledby="page-heading">
            <div className="page-header">
              <div>
                <div className="eyebrow">{project.subtitle}</div>
                <h1 id="page-heading">{activeSection === "Pages" ? activePage?.title ?? "New page" : activeSection === "Story" ? "Story overview" : "Characters"}</h1>
              </div>
              <div className="page-actions">
                {desktop && <button className="quiet-button" type="button" onClick={openFromFile}>Open file</button>}
                {desktop && <button className="quiet-button" type="button" onClick={() => saveToFile(false)}>Save to file</button>}
                {desktop && <button className="quiet-button" type="button" onClick={() => saveToFile(true)}>Save as…</button>}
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
                  <div className="view-tools"><button type="button" aria-label="Zoom out" onClick={() => setNotice("Zoom controls are planned; preview is fitted to this workspace.")}>−</button><span>Fit</span><button type="button" aria-label="Zoom in" onClick={() => setNotice("Zoom controls are planned; preview is fitted to this workspace.")}>＋</button><span className="tool-divider" /><button type="button" aria-label="More page actions" onClick={() => setNotice("Page options are coming in a later pass.")}>•••</button></div>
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
                        <span className="panel-caption">{panel.beat}</span>
                        {panel.dialogue.length > 0 && <span className={`mini-balloon ${panel.dialogue[0].kind === "caption" ? "caption-balloon" : ""}`}>{panel.dialogue[0].text}</span>}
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
                  <StoryNotesPanel notes={project.notes ?? []} onChange={(notes) => setProject((current) => ({ ...current, notes, updatedAt: new Date().toISOString() }))} />
                ) : (
                  <CharactersPanel characters={project.characters ?? []} onChange={(characters) => setProject((current) => ({ ...current, characters, updatedAt: new Date().toISOString() }))} />
                )}
                <button className="quiet-button return-button" type="button" onClick={() => setActiveSection("Pages")}>Go to storyboard →</button>
              </div>
            )}
          </section>

          <aside className="inspector" aria-label="Panel details">
            <div className="inspector-heading"><div><span className="eyebrow">PAGE {String(activePage?.number ?? 1).padStart(2, "0")}</span><h2>Panel details</h2></div><button className="icon-button" type="button" aria-label="More panel actions" onClick={() => setNotice("More panel actions are coming soon.")}>•••</button></div>
            {activePanel ? (
              <>
                <div className="selected-panel-card"><div className={`selected-panel-art panel-${activePanel.tone}`} aria-hidden="true"><span className="scene-sun" /><span className="scene-horizon" /><span className="scene-shape scene-shape-one" /><span className="scene-shape scene-shape-two" /><span className="scene-grain" /></div><div className="selected-card-copy"><span className="eyebrow">PANEL {activePanel.label}</span><p>{activePanel.beat}</p></div></div>
                <div className="inspector-section"><div className="field-heading"><label htmlFor="scene-description">Scene description</label><span>{activePanel.beat.length} characters</span></div><textarea id="scene-description" className="text-field scene-field" value={activePanel.beat} onChange={(event) => updatePanel(activePanel.id, (panel) => ({ ...panel, beat: event.target.value }))} rows={4} /><p className="field-help">What does the reader see in this moment?</p></div>
                <div className="inspector-section dialogue-section"><div className="field-heading"><span>Lettering &amp; dialogue</span><button className="text-link" type="button" onClick={addDialogueLine}>＋ Add line</button></div>{activePanel.dialogue.length === 0 && <p className="empty-dialogue">No dialogue yet. Add a line for speech, narration, or a sound effect.</p>}{activePanel.dialogue.map((line, index) => <div className="dialogue-entry" key={line.id}><div className="speaker-label"><span className="speaker-dot" />{line.speaker}<span className="line-type">{line.kind}</span></div><label className="sr-only" htmlFor={`dialogue-text-${index}`}>{line.speaker} {line.kind} text</label><textarea id={`dialogue-text-${index}`} className="text-field dialogue-field" placeholder="Write dialogue or a caption…" value={line.text} onChange={(event) => updateDialogue(line.id, event.target.value)} rows={3} /></div>)}<p className="field-help">Text stays editable and separate from your artwork.</p></div>
                <div className="inspector-section"><div className="field-heading"><span>Artist's note</span><button className="text-link" type="button" onClick={() => setNotice("Artwork references can be attached in a future iteration.")}>＋ Reference</button></div><div className="artist-note"><span className="note-icon">✳</span><p>{activePanel.artNote}</p><button type="button" aria-label="Edit artist note" onClick={() => { const replacement = window.prompt("Artist's note", activePanel.artNote); if (replacement !== null) updatePanel(activePanel.id, (panel) => ({ ...panel, artNote: replacement })); }}>↗</button></div></div>
                <div className="inspector-section reorder-section"><span className="field-title">Panel order</span><div className="reorder-buttons"><button type="button" onClick={() => movePanel(-1)} disabled={activePage?.panels[0]?.id === activePanel.id}>↑ <span>Move earlier</span></button><button type="button" onClick={() => movePanel(1)} disabled={activePage?.panels[activePage.panels.length - 1]?.id === activePanel.id}>↓ <span>Move later</span></button></div></div>
              </>
            ) : (
              <div className="no-selection"><span>▤</span><h3>No panel selected</h3><p>Add a panel or choose one on the page to edit its story beat and dialogue.</p><button className="primary-button" type="button" onClick={addPanel}>＋ Add panel</button></div>
            )}
            <div className="inspector-bottom"><span className="privacy-icon">◈</span><span><b>Your story stays yours.</b><br />This prototype stores work in this browser only.</span></div>
          </aside>
        </div>

        <footer className="app-footer"><div><span className="footer-logo">P.</span><span>QISSAY</span><span className="footer-separator">·</span><span>DEVELOPMENT DRAFT</span></div><div><span className="footer-live-dot" />Your work is stored on this device <span className="footer-separator">·</span><button type="button" onClick={() => setNotice("A browser save is not a backup. Export and recovery tools are planned before this prototype should be trusted with valuable work.")}>About local saving</button></div></footer>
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
  return path.split(/[\/]/).pop() ?? path;
}
