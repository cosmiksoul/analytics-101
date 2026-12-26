// Public survey. No account credentials, progress, contact field or read operation.
const origin = "https://cosmiksoul.github.io";
const url = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const utf8 = new TextEncoder();
const key = crypto.subtle.importKey(
  "raw",
  utf8.encode(service),
  { name: "HMAC", hash: "SHA-256" },
  false,
  ["sign", "verify"],
);
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Cache-Control": "no-store",
};
const reply = (status: number, body: object = { ok: false }) => Response.json(body, { status, headers });

async function post(path: string, value: object) {
  return await fetch(url + "/rest/v1/" + path, {
    method: "POST",
    headers: {
      apikey: service,
      Authorization: "Bearer " + service,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(value),
    signal: AbortSignal.timeout(8000),
  });
}

// The signed ticket is bound to the random form id, not a person. It is issued
// only on submit. A retry of the same form cannot create another row.
async function issue(req: Request, id: string) {
  const ip = req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "shared";
  const window = Math.floor(Date.now() / 900000);
  const digest = await crypto.subtle.sign(
    "HMAC",
    await key,
    utf8.encode("survey-limit:" + window + ":" + ip),
  );
  const bucket = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  const limit = await post("rpc/a101_service", { op: "limit", args: { bucket, max: 15 } });
  if (!limit.ok) return reply(503);
  if (await limit.json() !== true) return reply(429);
  const until = Date.now() + 180000;
  const sig = await crypto.subtle.sign("HMAC", await key, utf8.encode("survey:" + id + ":" + until));
  return reply(200, { until, ticket: btoa(String.fromCharCode(...new Uint8Array(sig))) });
}

const fields = [
  "goal",
  "obstacle",
  "experience",
  "useful",
  "idea",
  "priority",
  "payment",
  "monthly_usd",
  "last_free",
  "last_paid",
  "motivator",
];
const allowed = (value: unknown, values: string) =>
  typeof value === "string" && values.split(" ").includes(value);
const past = "finished active partial stopped never skip";
const formats = "video progress trainer contest interview review group own";
const contacts = /@|https?:\/\/|www\.|(?:\d[\s().+-]*){9}/i;
function validate(a: Record<string, unknown>) {
  if (
    !a || Object.keys(a).length !== fields.length || !fields.every((k) => Object.hasOwn(a, k)) ||
    !allowed(a.goal, "first work switch interview interest explore") ||
    !allowed(a.obstacle, "start time theory practice feedback motivation none new other") ||
    !allowed(a.last_free, past) || !allowed(a.last_paid, past) ||
    !allowed(a.motivator, "goal routine feedback deadline group money interest none other not_applicable") ||
    (a.motivator === "not_applicable") !== (a.last_free === "never" && a.last_paid === "never") ||
    (a.last_paid === "never" && a.motivator === "money") ||
    !Array.isArray(a.useful) || a.useful.length > 3 || new Set(a.useful).size !== a.useful.length ||
    (a.useful.length === 0) !== (a.payment === "no_interest") ||
    !a.useful.every((v) => allowed(v, formats)) ||
    typeof a.experience !== "string" || a.experience.length > 400 ||
    typeof a.idea !== "string" || a.idea.length > 200 ||
    a.useful.includes("own") !== Boolean(a.idea.trim()) ||
    (a.experience + a.idea).includes("\0")
  ) return "invalid";
  if (contacts.test(a.experience) || contacts.test(a.idea)) return "contacts";
  if (
    a.priority === null
      ? !allowed(a.payment, "free unsure no_interest")
      : !a.useful.includes(a.priority) || !allowed(a.payment, "month once unknown_price")
  ) return "invalid";
  const price = a.monthly_usd;
  if (
    a.payment === "month"
      ? typeof price !== "number" || price <= 0 ||
        price > 999 || Number(price.toFixed(2)) !== price
      : price !== null
  ) return "invalid";
  return null;
}

Deno.serve(async (req) => {
  if (req.headers.get("origin") !== origin) return reply(403);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return reply(405);
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return reply(415);
  if (Number(req.headers.get("content-length")) > 8192) return reply(413);
  const raw = await req.text().catch(() => "");
  if (utf8.encode(raw).length > 8192) return reply(413);
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return reply(400);
  }
  const { id, ticket, until, answers } = input ?? {};
  if (
    typeof id !== "string" ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)
  ) return reply(400);
  try {
    if (Object.keys(input).length === 1) return await issue(req, id);
    if (
      Object.keys(input).length !== 4 || !Number.isSafeInteger(until) || until < Date.now() ||
      typeof ticket !== "string" || !/^[a-zA-Z0-9+/]{43}=$/.test(ticket) ||
      !await crypto.subtle.verify(
        "HMAC",
        await key,
        Uint8Array.from(atob(ticket), (c) => c.charCodeAt(0)),
        utf8.encode("survey:" + id + ":" + until),
      )
    ) return reply(403);
    const error = validate(answers);
    if (error) return reply(400, { error });
    const result = await post("a101_survey", { id, ...answers });
    if (result.status === 409 && (await result.json()).code === "23505") return reply(200, { ok: true });
    if (!result.ok) return reply(503);
    return reply(201, { ok: true });
  } catch {
    return reply(503);
  }
});
