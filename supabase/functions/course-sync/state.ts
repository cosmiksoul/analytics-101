// The cloud carries course identifiers and counters only. No text, titles or URLs.
import { awardKey, validAward } from "./awards.js";
const id = "(?:da|bi|de|ml|ai)-[1-9][0-9]?-[1-9][0-9]?";
const route = "(?:analyst|product|bi|engineer|science|ai|manager)";
const flag = new RegExp("^(?:done|mark|task)/" + id + "$");
const resume = new RegExp("^" + id + "#[a-z0-9-]{0,40}#(?:" + route + ")?$");
const path = new RegExp("^" + route + "$");
const start = new RegExp("^start/" + route + "$");

export function validData(o: unknown): boolean {
  if (typeof o !== "object" || !o || Array.isArray(o) || Object.keys(o).length > 1200) return false;
  return Object.entries(o).every(([k, v]) => {
    if (awardKey(k)) return validAward(k, v);
    if (flag.test(k) || /^sql\/[a-z0-9-]{1,28}$/.test(k)) return v === 1;
    if (/^case\/[a-z0-9-]{1,28}$/.test(k)) return Number.isInteger(v) && v > 0 && v <= 100;
    if (start.test(k)) return Number.isInteger(v) && v >= 0 && v < 100;
    if (k === "route") return v === "core" || v === "all";
    if (k === "path") return typeof v === "string" && path.test(v);
    return k === "last" && typeof v === "string" && resume.test(v);
  });
}
