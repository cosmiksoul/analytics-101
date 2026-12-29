// The request body never enters the database. Ignore other chats and commands.
const url = Deno.env.get("SUPABASE_URL");
const secret = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
const service = secret || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const maxBytes = 16384;
const reply = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

async function readUpdate(req: Request) {
  const stream = req.body?.getReader();
  if (!stream) throw Error("empty request");
  const buffer = new Uint8Array(maxBytes);
  let size = 0;
  while (true) {
    const { done, value } = await stream.read();
    if (done) break;
    if (size + value.length > maxBytes) {
      await stream.cancel();
      throw Error("large request");
    }
    buffer.set(value, size);
    size += value.length;
  }
  return JSON.parse(new TextDecoder().decode(buffer.subarray(0,size)));
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return reply(405);
  const hook_secret = req.headers.get("X-Telegram-Bot-Api-Secret-Token");
  if (!hook_secret || !/^[0-9a-f]{32}$/.test(hook_secret)) return reply(403);
  if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply(415);
  if (Number(req.headers.get("content-length")) > maxBytes) return reply(413);
  const update = await readUpdate(req).catch(() => null);
  if (!update || typeof update !== "object") return reply(400);
  const m = update.message, event_id = update.update_id, sender = m?.from?.id;
  if (
    !Number.isSafeInteger(event_id) || event_id < 0 || !Number.isSafeInteger(sender) || sender <= 0 ||
    m?.chat?.type !== "private" || m.chat.id !== sender || m.from.is_bot !== false ||
    m.forward_origin || m.forward_date || m.via_bot || m.sender_chat || m.business_connection_id ||
    typeof m.text !== "string" || !/^\/stats(?:@course_stat_bot)?$/i.test(m.text.trim())
  ) return reply(200);
  if (!url || !service) return reply(503);
  try {
    // The RPC checks the secret and chat together, deduplicates and replies only
    // to the stored destination. Telegram gets no metrics in the HTTP response.
    const response = await fetch(url + "/rest/v1/rpc/a101_telegram_stats", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: service,
        ...(!secret && { Authorization: "Bearer " + service }),
      },
      body: JSON.stringify({ hook_secret, sender, event_id }),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    await response.body?.cancel();
    return reply(response.ok ? 200 : 503);
  } catch {
    return reply(503);
  }
});
