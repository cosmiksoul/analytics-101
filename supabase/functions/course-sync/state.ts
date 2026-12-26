// The cloud carries course identifiers and counters only. No text, titles or URLs.
import { awardKey, validAward } from "./awards.js";
const id = "(?:(?:da|bi|de|ml|ai)-[1-9][0-9]?-[1-9][0-9]?|team-[1-6]-[1-3])";
const route = "(?:analyst|product|bi|engineer|science|ai|manager)";
const flag = new RegExp("^(?:done|mark|task)/" + id + "$");
const locationCode = id + "#[a-z0-9-]{0,40}";
const position = new RegExp("^" + locationCode + "$");
const resume = new RegExp("^" + locationCode + "#(?:" + route + ")?$");
const path = new RegExp("^" + route + "$");
const start = new RegExp("^start/" + route + "$");

export function validData(o: unknown): boolean {
  if (typeof o !== "object" || !o || Array.isArray(o) || Object.keys(o).length > 1200) return false;
  const active = (o as Record<string, unknown>).path;
  return Object.entries(o).every(([k, v]) => {
    if (awardKey(k)) return validAward(k, v);
    if (flag.test(k) || /^sql\/[a-z0-9-]{1,28}$/.test(k)) return v === 1;
    if (/^case\/[a-z0-9-]{1,28}$/.test(k)) return Number.isInteger(v) && v > 0 && v <= 100;
    if (start.test(k)) return Number.isInteger(v) && v >= 0 && v < 100;
    if (k === "route") return v === "core" || v === "all";
    if (k === "path") return typeof v === "string" && path.test(v);
    if (k.startsWith("position/")) return typeof active === "string" && k === "position/" + active &&
      typeof v === "string" && position.test(v);
    return k === "last" && typeof v === "string" && resume.test(v);
  });
}
