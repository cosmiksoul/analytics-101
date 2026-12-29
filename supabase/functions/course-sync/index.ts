import { validData } from "./state.ts";
import { awardKey, mergeAwards, validAward } from "./awards.js";

const url = Deno.env.get("SUPABASE_URL")!;
const admin = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
const mail = Deno.env.get("A101_SMTP_READY") === "true";
const origins = new Set(["https://cosmiksoul.github.io", "http://127.0.0.1:8517", Deno.env.get("A101_ORIGIN") || "https://cosmiksoul.github.io"]);
const utf8 = new TextEncoder();
const random = () => crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
const alias = () => crypto.randomUUID() + "@a101.invalid";
async function digest(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", utf8.encode(value));
  return Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, "0")).join("");
}
class Fault extends Error {
  constructor(public code: string, public status = 400) { super(code); }
}
type Body = Record<string, unknown>;

// Auth's access and refresh tokens never reach the static site. Temporary
// password checks are closed immediately. The course token can only sync progress.
async function call(path: string, payload: Body, token = admin, method = "POST") {
  const service = token === admin;
  const r = await fetch(url + path, {
    method,
    headers: {
      "Content-Type": "application/json", apikey: service ? admin : anon,
      Authorization: "Bearer " + token,
    },
    body: method === "GET" || method === "DELETE" ? undefined : JSON.stringify(payload),
    signal: AbortSignal.timeout(12000),
  });
  const result = await r.text();
  if (r.status === 429) throw new Fault("limit", 429);
  if (!r.ok) {
    if (path === "/auth/v1/token?grant_type=password") throw new Fault("credentials", 403);
    if (path === "/auth/v1/verify") throw new Fault("code", 403);
    if (path === "/auth/v1/user") throw new Fault("mail");
    if (path === "/auth/v1/admin/users" && r.status < 500) throw new Fault("signup");
    throw new Fault("unavailable", 503);
  }
  return result ? JSON.parse(result) : null;
}
const rpc = (op: string, args: Body) => call("/rest/v1/rpc/a101_service", { op, args });
const profile = (op: string, args: Body) => call("/rest/v1/rpc/a101_profile", { op, args });
const rescue = (uid: string, proof: string, issue: boolean) =>
  call("/rest/v1/rpc/a101_rescue", { uid, proof, issue });
const release = (access: string) =>
  call("/auth/v1/logout?scope=local", {}, access).catch(() => undefined);

function password(p: unknown): string {
  if (typeof p !== "string" || p.length < 10 || !p.trim() || utf8.encode(p).length > 72)
    throw new Fault("password");
  return p;
}
function handle(input: unknown) {
  const login = typeof input === "string" ? input.trim().normalize("NFKC").toLowerCase() : "";
  if (!/^[a-zа-яё0-9_-]{3,30}$/.test(login)) throw new Fault("login");
  return login;
}
function otp(input: unknown) {
  const value = typeof input === "string" ? input.replace(/\s/g, "") : "";
  if (!/^\d{6,10}$/.test(value)) throw new Fault("code", 403);
  return value;
}
function email(input: unknown) {
  const value = typeof input === "string" ? input.trim().toLowerCase() : "";
  if (!mail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || value.length > 254 || value.endsWith(".invalid"))
    throw new Fault("mail");
  return value;
}
async function checkLimit(label: string, value: string, max: number) {
  // A short-lived bucket, no IP addresses or handles in the table.
  const bucket = await digest(admin + ":" + label + ":" + value);
  if (!await rpc("limit", { bucket, max })) throw new Fault("limit", 429);
}
async function authorize(login: string, secret: unknown, owner?: string) {
  const account = await rpc("lookup", { login });
  const session = await call("/auth/v1/token?grant_type=password",
    { email: account?.email ?? alias(), password: password(secret) }, anon);
  if (!account || session.user?.id !== account.id || (owner && owner !== account.id)) {
    await release(session.access_token);
    throw new Fault("credentials", 403);
  }
  return session;
}
async function issue(id: string) {
  const token = random();
  const state = await rpc("issue", { id, digest: await digest(token) });
  return { ...state, token, mail };
}
async function reset(id: string, next: string) {
  await call("/auth/v1/admin/users/" + id, { password: next }, admin, "PUT");
  // Invalidate outstanding approvals and disable the optional sign-in method
  // in the same transaction that revokes existing course sessions.
  const revoked = await call("/rest/v1/rpc/a101_student_access", {op:"reset-login", args:{id}});
  if (revoked !== true) throw new Fault("unavailable", 503);
  await rescue(id, await digest(random()), true); // invalidate any previously printed code
  return { ok: true };
}

const profileKey = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const avatars = new Set(["fox", "owl", "cat", "panda", "rabbit", "bear", "penguin", "raccoon"]);
function displayChoices(b: Body) {
  if (b.nickname != null && typeof b.nickname !== "string") throw new Fault("invalid");
  const name = typeof b.nickname === "string" ? b.nickname.normalize("NFC").trim().replace(/ +/g, " ") : "";
  if (name && (!/^[\p{L}\p{N} _-]{1,24}$/u.test(name) || !/[\p{L}\p{N}]/u.test(name))) throw new Fault("invalid");
  if (b.avatar != null && (typeof b.avatar !== "string" || !avatars.has(b.avatar))) throw new Fault("invalid");
  return { nickname: name || null, avatar: b.avatar ?? null };
}

async function processRequest(req: Request, b: Body) {
  const op = b.op;
  if (op === "features") return { mail };
  if (op === "view-profile") {
    if (typeof b.key !== "string" || !profileKey.test(b.key)) throw new Fault("closed", 404);
    const data = await profile(op, { key: b.key });
    if (!data) throw new Fault("closed", 404);
    return {
      badges: data.badges.filter((v: unknown) => typeof v === "string" && validAward("badge/" + v, 1)),
      nickname: data.nickname, avatar: data.avatar
    };
  }
  if (op === "signup" || op === "signin" || op === "recover" || op === "reset" || op === "restore") {
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "shared";
    await checkLimit("ip", ip, 60);
    if (op === "recover" || op === "reset") {
      const address = email(b.email);
      await checkLimit("recovery", address, 8);
      if (op === "recover") {
        await call("/auth/v1/recover", { email: address }, anon).catch(() => undefined);
        return { ok: true };
      }
      const next = password(b.next);
      const s = await call("/auth/v1/verify", { type: "recovery", email: address, token: otp(b.code) }, anon);
      try {
        if (!s?.user?.app_metadata?.a101_login || s.user.email !== address) throw new Fault("code");
        return await reset(s.user.id, next);
      } finally { if (s?.access_token) await release(s.access_token); }
    }
    const login = handle(b.login);
    await checkLimit("login", login, 15);
    if (op === "restore") {
      const next = password(b.next);
      const code = String(b.code || "").replaceAll("-", "").trim().toLowerCase();
      const a = await rpc("lookup", { login });
      if (!a || !/^[0-9a-f]{32}$/.test(code) || !await rescue(a.id, await digest(code), false))
        throw new Fault("code", 403);
      return await reset(a.id, next);
    }
    if (op === "signup") {
      await checkLimit("registration", ip, 10);
      if (await rpc("lookup", { login })) throw new Fault("signup", 409);
      const created = await call("/auth/v1/admin/users", {
        email: alias(), email_confirm: true, password: password(b.password), app_metadata: { a101_login: login },
      });
      return issue(created.id);
    }
    const s = await authorize(login, b.password);
    await release(s.access_token);
    return issue(s.user.id);
  }

  const token = req.headers.get("x-course-session") || "";
  if (!/^[0-9a-f]{64}$/.test(token)) throw new Fault("expired", 401);
  const proof = { digest: await digest(token) };
  if (op === "get-profile" || op === "publish-profile" || op === "update-profile" || op === "hide-profile") {
    const args: Body = { ...proof };
    if (op === "publish-profile") {
      if (typeof b.participation !== "boolean") throw new Fault("invalid");
      Object.assign(args, displayChoices(b), { participation: b.participation });
    } else if (op === "update-profile") {
      if (typeof b.key !== "string" || !profileKey.test(b.key) || !("avatar" in b) || !("nickname" in b))
        throw new Fault("invalid");
      Object.assign(args, displayChoices(b), { key: b.key });
    }
    const settings = await profile(op, args);
    if (!settings) throw new Fault("expired", 401);
    if (op === "update-profile" && !settings.key) throw new Fault("closed", 409);
    return settings;
  }
  if (op === "logout") return { ok: await rpc("revoke", proof) };
  if (op === "write") {
    if (typeof b.version !== "number" || !Number.isSafeInteger(b.version) || b.version < 0 ||
        !validData(b.data)) throw new Fault("invalid");
    const data = b.data as Body;
    if (b.awards !== 1 || b.positions !== 1 || b.signupBadge !== 1) {
      // Old tabs replace the entire snapshot. Preserve fields they cannot see.
      // Keep the submitted version for the atomic CAS, including after this read.
      const current = await rpc("read", proof);
      if (!current) throw new Fault("expired", 401);
      if (b.awards !== 1) {
        for (const k of Object.keys(data)) if (awardKey(k)) delete data[k];
        Object.assign(data, mergeAwards(current.data));
      } else if (b.signupBadge !== 1) {
        delete data["badge/signup"];
        if (current.data["badge/signup"] === 1) data["badge/signup"] = 1;
      }
      if (b.positions !== 1 && typeof data.path === "string") {
        const key = "position/" + data.path;
        delete data[key];
        if (data.path === current.data.path) {
          // Only a new visit within this route supersedes its saved position.
          const last = data.last;
          if (typeof last === "string" && last !== current.data.last && last.endsWith("#" + data.path))
            data[key] = last.slice(0, last.lastIndexOf("#"));
          else if (current.data[key] !== undefined) data[key] = current.data[key];
        }
      }
      if (!validData(data)) throw new Fault("invalid");
    }
    const result = await rpc("write", { ...proof, version: b.version, data });
    if (!result) throw new Fault("expired", 401);
    return result;
  }
  const state = await rpc("read", proof);
  if (!state) throw new Fault("expired", 401);
  if (op === "read") return { ...state, mail };
  await checkLimit("settings", state.id, 12);
  if (op === "telegram-login") {
    if (typeof b.binding !== "string" || !profileKey.test(b.binding) || typeof b.enabled !== "boolean")
      throw new Fault("invalid");
    const checked = b.enabled ? await authorize(state.login, b.password, state.id) : null;
    try {
      const change = await call("/rest/v1/rpc/a101_student_account", {
        action:"login-setting", proof:proof.digest, input:{binding:b.binding, enabled:b.enabled}
      });
      if (change?.error === "expired") throw new Fault("expired", 401);
      if (!change?.ok) throw new Fault("invalid");
      return { ok:true };
    } finally { if (checked) await release(checked.access_token); }
  }
  if (op === "confirm") {
    const address = email(b.email);
    // Verify only the address requested for this device's own account.
    if (state.linked) throw new Fault("linked", 409);
    const user = await call("/auth/v1/admin/users/" + state.id, {}, admin, "GET");
    if (user.id !== state.id || user.new_email !== address || !user.email?.endsWith("@a101.invalid"))
      throw new Fault("code", 403);
    const s = await call("/auth/v1/verify", { email: address, token: otp(b.code), type: "email_change" }, anon);
    try {
      if (s?.user?.id !== state.id || s.user.email !== address) throw new Fault("code");
      return { ok: true };
    } finally { if (s?.access_token) await release(s.access_token); }
  }
  const s = await authorize(state.login, b.password, state.id);
  try {
    if (op === "rescue") {
      const code = random().slice(0, 32);
      await rescue(state.id, await digest(code), true);
      return { code: code.match(/.{4}/g)!.join("-") };
    }
    if (op === "link") {
      if (state.linked || !s.user.email?.endsWith("@a101.invalid")) throw new Fault("linked", 409);
      const address = email(b.email);
      await checkLimit("link", address, 4);
      await call("/auth/v1/user", { email: address }, s.access_token, "PUT");
      return { ok: true };
    }
    if (op === "unlink") {
      if (!state.linked) throw new Fault("mail");
      await call("/auth/v1/admin/users/" + state.id, { email: alias(), email_confirm: true }, admin, "PUT");
      return { ok: true };
    }
    if (op === "delete") {
      await call("/auth/v1/admin/users/" + state.id, {}, admin, "DELETE");
      return { ok: true };
    }
    throw new Fault("invalid");
  } finally { await release(s.access_token); }
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin") || "";
  if (!origins.has(origin)) return new Response(null, { status: 403 });
  const headers = {
    "Access-Control-Allow-Origin": origin, "Vary": "Origin", "Cache-Control": "no-store",
    "Access-Control-Allow-Headers": "content-type,x-course-session",
    "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "600",
  };
  if (req.method === "OPTIONS") return new Response(null, { headers, status: 204 });
  try {
    if (req.method !== "POST" || !req.headers.get("content-type")?.startsWith("application/json"))
      throw new Fault("invalid");
    const raw = await req.text();
    if (raw.length > 48000) throw new Fault("invalid");
    const b = JSON.parse(raw);
    if (!b || typeof b.op !== "string") throw new Fault("invalid");
    const result = await processRequest(req, b);
    // Legacy clients would see every unknown field as a pending deletion.
    if (result?.data && b.positions === 1) result.positions = 1;
    if (result?.data && b.awards === 1 && b.signupBadge === 1) result.signupBadge = 1;
    if (result?.data && b.signupBadge !== 1) delete result.data["badge/signup"];
    if (result?.data && (b.awards !== 1 || b.positions !== 1)) {
      for (const key of Object.keys(result.data)) {
        if ((b.awards !== 1 && awardKey(key)) || (b.positions !== 1 && key.startsWith("position/")))
          delete result.data[key];
      }
    }
    return Response.json(result, { headers });
  } catch (e) {
    const error = e instanceof Fault ? e : new Fault("unavailable", 503);
    return Response.json({ error: error.code }, { status: error.status, headers });
  }
});
