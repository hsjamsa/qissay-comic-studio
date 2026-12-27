import { useEffect, useState } from "react";
import { choosePictureFile, importPicture, isDesktopApp, readPicture } from "./desktopFiles";

/** Loads a stored picture for display. Returns the picture address, or null if there is none or it could not be read. */
export function usePicture(projectPath: string | null, imageFile?: string): { src: string | null; error: string } {
  const [state, setState] = useState<{ src: string | null; error: string }>({ src: null, error: "" });

  useEffect(() => {
    let cancelled = false;
    setState({ src: null, error: "" });
    if (!projectPath || !imageFile) return;
    readPicture(projectPath, imageFile).then((result) => {
      if (cancelled) return;
      setState(result.ok ? { src: result.value, error: "" } : { src: null, error: result.message });
    });
    return () => {
      cancelled = true;
    };
  }, [projectPath, imageFile]);

  return state;
}

type PictureSlotProps = {
  /** Path of the saved project file. Pictures are stored beside it. Null until the project is saved. */
  projectPath: string | null;
  imageFile?: string;
  onChange: (imageFile: string | undefined) => void;
  /** Used for accessible names, e.g. "Character picture for Mira". */
  label: string;
  /** Shape of the frame: a character sheet portrait, or a wide scene frame. */
  variant: "portrait" | "scene";
};

/** Shows a picture stored in the project's .assets folder, with buttons to choose or remove it. */
export function PictureSlot({ projectPath, imageFile, onChange, label, variant }: PictureSlotProps) {
  const { src, error } = usePicture(projectPath, imageFile);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const shown = message || error;

  async function choose() {
    if (!projectPath) return;
    setBusy(true);
    setMessage("");
    try {
      const picked = await choosePictureFile();
      if (!picked) return;
      const result = await importPicture(projectPath, picked);
      if (result.ok) {
        onChange(result.value);
      } else {
        setMessage(result.message);
      }
    } finally {
      setBusy(false);
    }
  }

  const desktop = isDesktopApp();

  return (
    <div className="picture-slot">
      <div className={`picture-frame ${variant === "portrait" ? "portrait-frame" : "scene-frame"}`} role="img" aria-label={src ? `${label} picture` : `${label}: no picture yet`}>
        {src ? <img src={src} alt="" /> : <span className="picture-empty" aria-hidden="true">◉</span>}
      </div>
      <div className="picture-actions">
        {!desktop ? (
          <p className="field-help">Pictures can be added in the Qissay desktop app.</p>
        ) : !projectPath ? (
          <p className="field-help">Save this project to a file first (Save button). Pictures are stored in a folder next to that file.</p>
        ) : (
          <>
            <button className="quiet-button" type="button" onClick={choose} disabled={busy}>{imageFile ? "Replace picture" : "Add picture"}</button>
            {imageFile && <button className="quiet-button" type="button" onClick={() => onChange(undefined)}>Remove picture</button>}
          </>
        )}
      </div>
      {shown && <p className="field-help picture-error" role="alert">{shown}</p>}
    </div>
  );
}

/** Shows a scene picture filling a storyboard panel. Renders nothing when the panel has no picture. */
export function PanelArt({ projectPath, imageFile }: { projectPath: string | null; imageFile?: string }) {
  const { src } = usePicture(projectPath, imageFile);
  if (!src) return null;
  return <span className="panel-picture"><img src={src} alt="" /></span>;
}
