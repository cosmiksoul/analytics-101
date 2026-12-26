// Read-only rendering for public shares. Neither sessions nor private account rows are accepted.
import { Resvg, initWasm } from "npm:@resvg/resvg-wasm@2.6.2";
import { collectionCard, portraits } from "./art.js";
import { fonts } from "./fonts.js";
import { badgeCodes } from "./catalog.js";

const endpoint = Deno.env.get("SUPABASE_URL")! + "/rest/v1/rpc/a101_profile";
const admin = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const routes = /\/collection-card\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/(summary\.json|card\.png)$/;
const headers = {
  "Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff",
  "Referrer-Policy":"no-referrer", "X-Robots-Tag":"noindex, nofollow, noarchive",
  "Access-Control-Allow-Origin":"*"
};
async function hash(data: ArrayBuffer) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return Array.from(digest, b => b.toString(16).padStart(2, "0")).join("");
}

let engine: Promise<void> | null = null;
const fontBuffers = fonts.map(text=>Uint8Array.from(atob(text), c=>c.charCodeAt(0)));
async function setup() {
  // Fetch only the fixed, pinned renderer once per worker. No profile data goes to the CDN.
  const source = "https://cdn.jsdelivr.net/npm/@resvg/resvg-wasm@2.6.2/index_bg.wasm";
  const res = await fetch(source, {redirect:"error", signal:AbortSignal.timeout(7000)});
  if (!res.ok) throw Error("renderer");
  const bytes = await res.arrayBuffer();
  if (await hash(bytes) !== "22bf6e9f9a100d972da0411a69c5ba504367fc1fa87b3b64e3f35e53926d2d70") throw Error("renderer");
  await initWasm(bytes);
}
async function png(info: {nickname: string; avatar: string; count: number; total: number}) {
  await (engine ??= setup().catch(err=>{engine=null;throw err;}));
  const svg = collectionCard({...info,avatarSvg:portraits.icon(info.avatar)});
  const renderer = new Resvg(svg, {font:{fontBuffers,defaultFontFamily:"Onest"}});
  try {
    const image = renderer.render();
    try {return image.asPng().slice().buffer;}
    finally {image.free();}
  } finally {renderer.free();}
}

Deno.serve(async (req:Request) => {
  const fail=(status:number)=>new Response(null,{status,headers});
  if (req.method !== "GET" && req.method !== "HEAD") return fail(405);
  const match = new URL(req.url).pathname.match(routes);
  if (!match) return fail(404);
  const [,key,asset] = match;
  try {
    // The existing RPC filters out survey and consent unless the owner chose to show them.
    const response = await fetch(endpoint,{
      method:"POST", headers:{apikey:admin,Authorization:"Bearer "+admin,"Content-Type":"application/json"},
      body:JSON.stringify({op:"view-profile",args:{key}}),redirect:"error",signal:AbortSignal.timeout(5000)
    });
    if (!response.ok) return fail(503);
    const profile = await response.json();
    if (!profile) return fail(404);
    const nickname = typeof profile.nickname==="string" ? profile.nickname : "";
    const avatar = Object.hasOwn(portraits.names, profile.avatar) ? profile.avatar : "";
    const count = new Set(profile.badges.filter((badge:string)=>badgeCodes.has(badge))).size;
    const info = {nickname,avatar,count,total:badgeCodes.size};
    if (asset === "summary.json") {
      const revision = new TextEncoder().encode(JSON.stringify([1,key,info]));
      const version = (await hash(revision.buffer)).slice(0,12);
      return new Response(req.method==="HEAD"?null:JSON.stringify({...info,version}),
        {headers:{...headers,"Content-Type":"application/json; charset=utf-8"}});
    }
    return new Response(req.method==="HEAD"?null:await png(info),{
      headers:{...headers,"Content-Type":"image/png","Content-Disposition":'inline; filename="analytics-101.png"'}
    });
  } catch {return fail(503);}
});
