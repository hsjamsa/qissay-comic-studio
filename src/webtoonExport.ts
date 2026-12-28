import { readPicture, saveExportPart } from "./desktopFiles";
import { buildStripScenes, partFileName, splitIntoParts, STRIP_WIDTH } from "./webtoonLayout";
import type { StripScene } from "./webtoonLayout";
import type { ComicProject } from "./types";

const PADDING = 60;
const TEXT_WIDTH = STRIP_WIDTH - PADDING * 2;
const BODY_FONT = "400 30px 'Noto Sans', 'Segoe UI', Arial, sans-serif";
const LABEL_FONT = "600 24px 'Noto Sans', 'Segoe UI', Arial, sans-serif";
const LINE_HEIGHT = 44;

/** Breaks text into lines that fit the given width. Works for Urdu too, since it breaks on spaces. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** Draws one part of the strip onto a canvas and returns the PNG bytes. */
async function drawPart(scenes: StripScene[], projectPath: string, warnings: string[]): Promise<Uint8Array> {
  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) throw new Error("This computer cannot draw the export image.");
  measure.font = BODY_FONT;

  // Lay out each scene first so the canvas can be sized to fit.
  type Block = { scene: StripScene; image: HTMLImageElement | null; textLines: string[]; label: string };
  const blocks: Block[] = [];
  for (const scene of scenes) {
    let image: HTMLImageElement | null = null;
    if (scene.imageFile) {
      const picture = await readPicture(projectPath, scene.imageFile);
      image = picture.ok ? await loadImage(picture.value) : null;
      if (!image) warnings.push(`A picture for page ${scene.pageNumber}, panel ${scene.panelIndex} could not be included.`);
    }
    const textLines: string[] = [];
    if (scene.beat.trim()) textLines.push(...wrap(measure, scene.beat, TEXT_WIDTH));
    for (const line of scene.lines) {
      // Speech shows the speaker's name; captions and sound effects are shown as written.
      const prefix = line.kind === "speech" ? `${line.speaker}: ` : "";
      textLines.push(...wrap(measure, `${prefix}${line.text}`, TEXT_WIDTH));
    }
    blocks.push({ scene, image, textLines, label: `Page ${scene.pageNumber} · Panel ${scene.panelIndex}` });
  }

  const blockHeight = (block: Block) => {
    const picture = block.image ? Math.round(TEXT_WIDTH * (block.image.naturalHeight / block.image.naturalWidth)) + 24 : 0;
    return PADDING / 2 + LINE_HEIGHT + picture + block.textLines.length * LINE_HEIGHT + PADDING;
  };
  const height = Math.max(PADDING * 2, blocks.reduce((sum, block) => sum + blockHeight(block), PADDING));

  const canvas = document.createElement("canvas");
  canvas.width = STRIP_WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This computer cannot draw the export image.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#1d1d1f";
  ctx.textBaseline = "top";

  let y = PADDING;
  for (const block of blocks) {
    ctx.font = LABEL_FONT;
    ctx.fillStyle = "#6b6b72";
    ctx.fillText(block.label, PADDING, y);
    y += LINE_HEIGHT;
    if (block.image) {
      const drawHeight = Math.round(TEXT_WIDTH * (block.image.naturalHeight / block.image.naturalWidth));
      ctx.drawImage(block.image, PADDING, y, TEXT_WIDTH, drawHeight);
      y += drawHeight + 24;
    }
    ctx.font = BODY_FONT;
    ctx.fillStyle = "#1d1d1f";
    for (const line of block.textLines) {
      ctx.direction = /[\u0600-\u06FF]/.test(line) ? "rtl" : "ltr";
      ctx.textAlign = ctx.direction === "rtl" ? "right" : "left";
      const x = ctx.direction === "rtl" ? STRIP_WIDTH - PADDING : PADDING;
      ctx.fillText(line, x, y);
      y += LINE_HEIGHT;
    }
    ctx.direction = "ltr";
    ctx.textAlign = "left";
    y += PADDING / 2;
  }

  const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The image could not be made.");
  return new Uint8Array(await blob.arrayBuffer());
}

export type ExportResult = { ok: true; files: string[]; warnings: string[] } | { ok: false; message: string };

/** Exports the comic as one or more PNG webtoon parts in the chosen folder. Existing files are never replaced. */
export async function exportWebtoonParts(project: ComicProject, projectPath: string, folder: string): Promise<ExportResult> {
  const scenes = buildStripScenes(project.pages);
  if (scenes.length === 0) return { ok: false, message: "There are no scenes to export yet. Add a page with a panel first." };
  const parts = splitIntoParts(scenes);
  const warnings: string[] = [];
  const files: string[] = [];
  const separator = folder.includes("\\") ? "\\" : "/";
  for (let index = 0; index < parts.length; index += 1) {
    const path = `${folder.replace(/[\\/]+$/, "")}${separator}${partFileName(project.title, index, parts.length)}`;
    const bytes = await drawPart(parts[index], projectPath, warnings);
    const saved = await saveExportPart(path, bytes);
    if (!saved.ok) return { ok: false, message: `${saved.message} ${files.length} of ${parts.length} parts were saved before this.` };
    files.push(path);
  }
  return { ok: true, files, warnings };
}
