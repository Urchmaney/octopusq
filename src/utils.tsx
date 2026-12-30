import clsx, { ClassValue } from "clsx";
import { Point, Rect } from "./core";
import { twMerge } from "tailwind-merge";

export function toScreenCoords(x: number, y: number, scale: number, scrollElement: HTMLElement | null, canvas: HTMLCanvasElement | null): [number, number] {
  if (!scrollElement || !canvas) return [0, 0]
  var rect = canvas.getBoundingClientRect();
  
  let wx = x * scale + rect.left + scrollElement.scrollLeft;
  let wy = y * scale + rect.top + scrollElement.scrollTop;
  return [wx, wy];
}

export function toCanvasCoords(canvas: HTMLCanvasElement | null, pageX: number, pageY: number, scale: number): Point {
  if (!canvas) return Point.zero;

  const rect = canvas.getBoundingClientRect();
  let x = (pageX - rect.left) / scale;
  let y = (pageY - rect.top) / scale;
  return new Point(x, y);
}

export function canvasRect(canvas: HTMLCanvasElement): Rect {
  const rect = canvas.getBoundingClientRect();
  return new Rect(rect.x, rect.y, rect.width, rect.height)
}


export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function extractPreview(content: string): string {
  if (!content) return "";
  try {
    const blocks = JSON.parse(content);
    if (!Array.isArray(blocks)) return "";
    const parts: string[] = [];

    const visit = (block: unknown) => {
      if (!block || typeof block !== "object") return;
      const record = block as { content?: unknown; children?: unknown };
      if (typeof record.content === "string") {
        parts.push(record.content);
      } else if (Array.isArray(record.content)) {
        for (const inline of record.content) {
          if (
            inline &&
            typeof inline === "object" &&
            typeof (inline as { text?: unknown }).text === "string"
          ) {
            parts.push((inline as { text: string }).text);
          }
        }
      }
      if (Array.isArray(record.children)) {
        record.children.forEach(visit);
      }
    };

    blocks.forEach(visit);
    return parts.join(" ").replace(/\s+/g, " ").trim();
  } catch {
    return "";
  }
}

export function debounce(fn: Function, delay: number) {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: any) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      fn(...args);
    }, delay);
  };
}
