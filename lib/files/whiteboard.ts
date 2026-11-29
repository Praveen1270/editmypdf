export const MAX_STROKES = 1000;
export const MAX_STROKE_POINTS = 4096;
export const MAX_BOARD_POINTS = 80000;

export interface Stroke {
  points: { x: number; y: number }[];
  color: string;
  size: number;
  eraser: boolean;
}
type BoardMessage = {type:"clear"} | {type:"stroke"; stroke:Stroke} | {type:"state"; strokes:Stroke[]};

function record(input: unknown): input is Record<string,unknown> {
  return typeof input === "object" && input !== null;
}

function bounded(value: unknown, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function stroke(input: unknown): input is Stroke {
  return record(input) && Array.isArray(input.points) && input.points.length > 0 && input.points.length <= MAX_STROKE_POINTS
    && typeof input.eraser === "boolean" && typeof input.color === "string" && /^#[\da-f]{6}$/i.test(input.color)
    && bounded(input.size,1,20) && input.points.every(p => record(p) && bounded(p.x,0,800) && bounded(p.y,0,500));
}

export function readBoardMessage(input: unknown): BoardMessage {
  if (record(input)) {
    if (input.type === "clear") return {type:"clear"};
    if (input.type === "stroke" && stroke(input.stroke)) return {type:"stroke", stroke:input.stroke};
    if (input.type === "state" && Array.isArray(input.strokes) && input.strokes.length <= MAX_STROKES) {
      let count = 0;
      for (const item of input.strokes) {
        if (!stroke(item) || (count += item.points.length) > MAX_BOARD_POINTS) throw new Error("Invalid shared board.");
      }
      return {type:"state",strokes:input.strokes};
    }
  }
  throw new Error("Invalid whiteboard message.");
}
