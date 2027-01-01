const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
});
const validId = id => typeof id === "string" && /^[a-f0-9-]{36}$/i.test(id);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
      if (url.pathname !== "/api/save") return json({ error: "Not found" }, 404);
      if (!env.DB) return json({ error: "D1 binding is not configured" }, 503);
      if (request.method === "GET") {
        const id = url.searchParams.get("playerId");
        if (!validId(id)) return json({ error: "Invalid playerId" }, 400);
        const row = await env.DB.prepare("SELECT save_json, updated_at FROM player_saves WHERE player_id = ?").bind(id).first();
        if (!row) return json({ save: null });
        try { return json({ save: JSON.parse(row.save_json), updatedAt: row.updated_at }); }
        catch { return json({ error: "Stored save is invalid" }, 500); }
      }
      if (request.method === "PUT") {
        let body;
        try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
        if (!validId(body?.playerId)) return json({ error: "Invalid playerId" }, 400);
        if (!body.save || typeof body.save !== "object" || Array.isArray(body.save)) return json({ error: "Invalid save data" }, 400);
        const payload = JSON.stringify(body.save);
        if (payload.length > 16000) return json({ error: "Save data too large" }, 413);
        const now = Date.now();
        await env.DB.prepare("INSERT INTO player_saves (player_id, save_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(player_id) DO UPDATE SET save_json = excluded.save_json, updated_at = excluded.updated_at").bind(body.playerId, payload, now).run();
        return json({ ok: true, updatedAt: now });
      }
      return json({ error: "Method not allowed" }, 405);
    }
    return env.ASSETS.fetch(request);
  }
};