// Browser-only. Telegram callbacks and account configuration use student-reminders.
const url = Deno.env.get("SUPABASE_URL");
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
const service = secretKey || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const mail = Deno.env.get("A101_SMTP_READY") === "true";
const origins = new Set(["https://cosmiksoul.github.io", "http://127.0.0.1:8517",
  Deno.env.get("A101_ORIGIN") || "https://cosmiksoul.github.io"]);
const maxPayload = 2 * 1024 * 1024; // base64 characters, including IV and authentication tag
const maxBody = maxPayload + 1024;
type Data = Record<string, unknown>;
const uuid = (x: unknown) => typeof x === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const proofIsValid = (x: unknown): x is string => typeof x === "string" && /^[0-9a-f]{64}$/.test(x);
const hex = (bytes: Uint8Array) => Array.from(bytes, x => x.toString(16).padStart(2,"0")).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))));
}

// Bound chunked uploads too. Small poll requests need only a few hundred bytes.
async function read(req: Request) {
  const stream = req.body?.getReader();
  if (!stream) return null;
  const decoder = new TextDecoder("utf-8",{fatal:true});
  let size = 0, raw = "";
  for (;;) {
    const {value, done} = await stream.read();
    if (done) break;
    size += value.length;
    if (size > maxBody) {
      await stream.cancel();
      throw new RangeError("size");
    }
    raw += decoder.decode(value,{stream:true});
  }
  return JSON.parse(raw + decoder.decode());
}

async function rpc(op: string, args: Data) {
  const response = await fetch(url+"/rest/v1/rpc/a101_student_access", {
    method:"POST", redirect:"error", signal:AbortSignal.timeout(12000),
    headers:{"Content-Type":"application/json",apikey:service,
      ...(!secretKey && {Authorization:"Bearer "+service})},
    body:JSON.stringify({op,args}),
  });
  if (response.status===429) return {error:"limit"};
  if (!response.ok) throw Error("service");
  return response.json();
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const headers = new Headers({"Cache-Control":"no-store","Vary":"Origin"});
  const reply = (value: Data) => Response.json({ok:true,...value},{headers});
  const fail = (status: number,error="invalid") => Response.json({ok:false,error},{status,headers});
  if (!origin || !origins.has(origin)) return fail(403);
  headers.set("Access-Control-Allow-Origin",origin);
  headers.set("Access-Control-Allow-Methods","POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers","content-type");
  headers.set("Access-Control-Max-Age","600");
  if (req.method==="OPTIONS") return new Response(null,{status:204,headers});
  if (req.method!=="POST") return fail(405);
  if (req.headers.get("content-type")?.split(";")[0].trim()!=="application/json") return fail(415);
  if (Number(req.headers.get("content-length"))>maxBody) return fail(413,"too_large");
  let input: Data;
  try { input = await read(req); }
  catch (e) { return e instanceof RangeError ? fail(413,"too_large") : fail(400); }
  if (!input || typeof input!=="object" || Array.isArray(input)) return fail(400);
  if (!url || !service) return fail(503,"unavailable");

  try {
    const {action,requestId,secret,id,proof,payload} = input;
    const n = Object.keys(input).length;
    const args: Data = {};
    let credential = "";
    if (action==="login-start" && n===1) {
      credential = random();
      args.digest = await digest(credential);
    } else if ((action==="login-poll" || action==="login-cancel") && n===3 &&
        uuid(requestId) && proofIsValid(secret)) {
      args.requestId = requestId;
      args.digest = await digest(secret);
      if (action==="login-poll") {
        // Only a consumed approval stores this hash as a device session.
        credential = random();
        args.sessionDigest = await digest(credential);
      }
    } else if (action==="transfer-create" && n===3 && proofIsValid(proof) && typeof payload==="string") {
      if (payload.length>maxPayload) return fail(413,"too_large");
      if (payload.length<40 || payload.length%4!==0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) return fail(400);
      args.proof = proof;
      args.payload = payload;
    } else if ((action==="transfer-take" || action==="transfer-cancel") && n===3 &&
        uuid(id) && proofIsValid(proof)) {
      args.id = id;
      args.proof = proof;
    } else return fail(400);

    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "shared";
    args.bucket = await digest(service+":student-access:"+ip);
    const result = await rpc(action,args);
    if (result?.ok!==true) {
      if (result?.error==="limit") return fail(429,"limit");
      if (result?.error==="invalid") return fail(400);
      if (result?.error==="too_large") return fail(413,"too_large");
      return fail(503,"unavailable");
    }
    // Never forward arbitrary RPC fields, including account data on pending polls.
    if (action==="login-start") return reply({requestId:result.requestId,secret:credential,
      url:result.url,matchCode:result.matchCode,expires:result.expires});
    if (action==="login-poll") {
      const {status,id,login,linked,version,data} = result;
      if (["pending","denied","expired"].includes(status)) return reply({status});
      if (status!=="approved" || !uuid(id) || !login || !data || !Number.isSafeInteger(version))
        return fail(503,"unavailable");
      return reply({status,id,login,linked,version,data,token:credential,mail,positions:1,signupBadge:1});
    }
    if (action==="transfer-create") return reply({id:result.id,url:result.url,expires:result.expires});
    if (action==="transfer-take") return reply({payload:result.payload});
    return reply({});
  } catch {
    return fail(503,"unavailable");
  }
});
