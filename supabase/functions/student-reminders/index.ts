// Separate from the administrative webhook. All credentials stay server-side.
const url = Deno.env.get("SUPABASE_URL");
const secret = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
const service = secret || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const webOrigins = new Set(["https://cosmiksoul.github.io","http://127.0.0.1:8517",
  Deno.env.get("A101_ORIGIN") || "https://cosmiksoul.github.io"]);
const maxSize = 16384;
const studentBot = (Deno.env.get("A101_STUDENT_BOT") || "analytics_101_bot").toLowerCase();
type Data = Record<string, unknown>;

async function read(req: Request) {
  const stream = req.body?.getReader();
  if (!stream) throw Error("empty");
  const buf = new Uint8Array(maxSize);
  let size = 0;
  for (;;) {
    const { value, done } = await stream.read();
    if (done) break;
    if (size + value.length > maxSize) {
      await stream.cancel();
      throw Error("size");
    }
    buf.set(value, size);
    size += value.length;
  }
  return JSON.parse(new TextDecoder().decode(buf.subarray(0,size)));
}

async function rpc(name: string, body: Data) {
  if (!service || !url) throw Error("config");
  const response = await fetch(url+"/rest/v1/rpc/a101_student_"+name, {
    method:"POST", redirect:"error", signal:AbortSignal.timeout(10000),
    headers:{"Content-Type":"application/json",apikey:service,
      ...(!secret && {Authorization:"Bearer "+service})},
    body:JSON.stringify(body),
  });
  if (!response.ok) throw Error("service");
  return response.json();
}

async function digest(token: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2,"0")).join("");
}

function fields(input: Data): Data | null {
  const {action, days, time, timezone, enabled, code} = input;
  const n = Object.keys(input).length;
  if (action==="confirm" && n===2 && typeof code==="string" && /^\d{6}$/.test(code)) return {code};
  if (action==="save" && n===5 && typeof enabled==="boolean" &&
      typeof time==="string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) &&
      typeof timezone==="string" && timezone.length<=80 && /^[A-Za-z0-9_+/-]+$/.test(timezone) &&
      Array.isArray(days) && days.length>=1 && days.length<=7 && new Set(days).size===days.length &&
      days.every(d=>Number.isInteger(d) && d>=1 && d<=7)) return {days,time,timezone,enabled};
  return n===1 && typeof action==="string" && ["status","link","test","unlink"].includes(action) ? {} : null;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const headers = new Headers({"Cache-Control":"no-store","Vary":"Origin"});
  const reply = (status: number, value?: Data) => value
    ? Response.json(value,{status,headers}) : new Response(null,{status,headers});
  const hook_key = req.headers.get("x-telegram-bot-api-secret-token");
  const token = req.headers.get("x-course-session");
  if (origin !== null) {
    if (!webOrigins.has(origin) || hook_key !== null) return reply(403);
    headers.set("Access-Control-Allow-Origin",origin);
    headers.set("Access-Control-Allow-Methods","POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers","content-type,x-course-session");
    if (req.method==="OPTIONS") return reply(204);
  }
  if (req.method!=="POST") return reply(405);
  if (origin===null && (!hook_key || !/^[0-9a-f]{32}$/.test(hook_key) || token)) return reply(403);
  if (origin!==null && (!token || !/^[0-9a-f]{64}$/.test(token))) return reply(401,{error:"expired"});
  if (req.headers.get("content-type")?.split(";")[0].trim()!=="application/json") return reply(415);
  if (Number(req.headers.get("content-length"))>maxSize) return reply(413);
  const body = await read(req).catch(()=>null);
  if (!body || typeof body!=="object" || Array.isArray(body)) return reply(400,{error:"invalid"});
  try {
    if (origin===null) {
      const q=body.callback_query, m=q ? q.message : body.message, event_id=body.update_id;
      const from=q ? q.from : m?.from, sender=from?.id;
      if (!Number.isSafeInteger(event_id) || event_id<0 || !Number.isSafeInteger(sender) || sender<=0 ||
          m?.chat?.type!=="private" || m.chat.id!==sender || from.is_bot!==false ||
          m.forward_origin || m.forward_date || m.via_bot || m.sender_chat || m.business_connection_id)
        return reply(200);
      if (q) {
        if (body.message || m.from?.is_bot!==true || typeof m.from.username!=="string" ||
            m.from.username.toLowerCase()!==studentBot ||
            typeof q.id!=="string" || !/^[0-9-]{1,30}$/.test(q.id) ||
            typeof q.data!=="string") return reply(200);
        const sched=/^sched:([0-9a-f]{32}):([a-z][a-z0-9_]{0,17})$/.exec(q.data);
        if (sched) {
          if (!Number.isSafeInteger(m.message_id) || m.message_id<1 || m.message_id>9999999999)
            return reply(200);
          const ticket_code=[sched[1],sched[2],q.id,m.message_id].join(":");
          await rpc("message",{hook_key,sender,event_id,command:"sched",ticket_code});
          return reply(200);
        }
        if (!/^(approve|deny):[0-9a-f]{32}$/.test(q.data)) return reply(200);
        const [command,nonce]=q.data.split(":");
        await rpc("message",{hook_key,sender,event_id,command,ticket_code:nonce+":"+q.id});
        return reply(200);
      }
      if (typeof m.text!=="string") return reply(200);
      const parts=/^\/(start|stop|pause|resume|schedule|continue|transfer)(?:@(\w{5,32}))?(?: ([a-zA-Z0-9_-]{1,64}))?$/.exec(m.text.trim());
      if (!parts || (parts[2] && parts[2].toLowerCase()!==studentBot) ||
          (parts[1]!=="start" && parts[3])) return reply(200);
      await rpc("message",{hook_key,sender,event_id,command:parts[1],ticket_code:parts[3]||""});
      return reply(200);
    }
    const input=fields(body);
    if (!input) return reply(400,{error:"invalid"});
    const result=await rpc("account",{proof:await digest(token!),action:body.action,input});
    const errors:Record<string,number>={expired:401,invalid:400,code:400,linked:409,blocked:409,
      limit:429,unavailable:503,complete:409};
    return reply(result.error ? errors[result.error] || 503 : 200,result);
  } catch {
    return reply(503,origin===null ? undefined : {error:"unavailable"});
  }
});
