// Aggregate counters only. No account lookup, cookies, IP processing or custom logging.
const origin = "https://cosmiksoul.github.io";
const url = Deno.env.get("SUPABASE_URL")!;
const publishable = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}").default;
const secret = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
const service = secret || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const cors = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, apikey",
  "Access-Control-Max-Age": "3600",
  "Cache-Control": "no-store",
};
const reply = (status: number) => new Response(null, { status, headers: cors });

// Each digit is the number of published lessons in a chapter. The test compares
// the expanded allowlist with engine/course.json. No titles or paths in the API.
const sizes = {
  da: "445335344353",
  bi: "345444444443",
  de: "245454454444443",
  ml: "345554444554363",
  ai: "3445454444444443",
  team: "333333",
};
const lessons = new Set<string>();
for (const [module, chapters] of Object.entries(sizes)) {
  [...chapters].forEach((n, i) => {
    for (let j = 1; j <= Number(n); j++) lessons.add(module + "-" + (i + 1) + "-" + j);
  });
}
const allowed = new Set([
  "day",
  "month",
  "signup",
  "start",
  "open",
  "end",
  "done",
  "reach1",
  "reach3",
  "reach5",
  "reach10",
  "reach20",
  "reach50",
]);

async function read(req: Request) {
  const stream = req.body?.getReader();
  if (!stream) return null;
  const bytes = new Uint8Array(192);
  let length = 0;
  while (true) {
    const { done, value } = await stream.read();
    if (done) break;
    if (length + value.length > bytes.length) {
      await stream.cancel();
      return null;
    }
    bytes.set(value, length);
    length += value.length;
  }
  const input = JSON.parse(new TextDecoder().decode(bytes.subarray(0, length)));
  if (!input || Object.keys(input).some((k) => k !== "lesson" && k !== "metrics")) return null;
  const { metrics, lesson } = input;
  if (
    !Array.isArray(metrics) || !metrics.length || metrics.length > 6 ||
    new Set(metrics).size !== metrics.length || !metrics.every((v) => allowed.has(v))
  ) return null;
  const hasLesson = metrics.some((k) => ["open", "end", "done"].includes(k));
  if (hasLesson ? !lessons.has(lesson) : lesson !== undefined) return null;
  const levels = metrics.filter((k) => k.startsWith("reach"));
  if (
    (metrics.includes("signup") && metrics.length !== 1) ||
    (metrics.includes("start") && !metrics.includes("reach1")) ||
    levels.length > 1 || (levels.length && !metrics.includes("open")) ||
    (metrics.includes("month") && !metrics.includes("day"))
  ) return null;
  return { metrics, lesson_id: lesson ?? "" };
}

// Shared per-worker ceiling for accidental loops, not a per-person identifier.
let minute = -1, hits = 0;
Deno.serve(async (req) => {
  if (req.headers.get("origin") !== origin) return reply(403);
  if (req.method === "OPTIONS") return reply(204);
  if (req.method !== "POST") return reply(405);
  if (!publishable || !service) return reply(503);
  if (req.headers.get("apikey") !== publishable) return reply(401);
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return reply(415);
  if (Number(req.headers.get("content-length")) > 192) return reply(413);
  const now = Math.floor(Date.now() / 60000);
  if (minute !== now) {
    minute = now;
    hits = 0;
  }
  if (++hits > 300) return reply(429);
  const value = await read(req).catch(() => null);
  if (!value) return reply(400);
  try {
    const response = await fetch(url + "/rest/v1/rpc/a101_count", {
      method: "POST",
      headers: {
        apikey: service,
        ...(!secret && { Authorization: "Bearer " + service }),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(value),
      signal: AbortSignal.timeout(4000),
    });
    await response.body?.cancel();
    return reply(response.ok ? 204 : 503);
  } catch {
    return reply(503);
  }
});
