import { InvalidCursor } from "../common/problem/domain-errors";

export interface CursorPosition {
  startsAt: string;
  id: string;
}

export function encodeCursor(pos: CursorPosition): string {
  return Buffer.from(`${pos.startsAt}|${pos.id}`, "utf8").toString("base64url");
}

export function decodeCursor(raw: string): CursorPosition {
  const parts = Buffer.from(raw, "base64url").toString("utf8").split("|");
  const [startsAt, id] = parts;
  if (parts.length !== 2 || !startsAt || !id) throw new InvalidCursor(raw);
  return { startsAt, id };
}
