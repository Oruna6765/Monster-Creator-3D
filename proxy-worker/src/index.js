const ALLOWED_HOSTS = new Set([
  "example.com",
  "www.example.com",
]);

function isAllowedUrl(value) {
  let target;
  try {
    target = new URL(value);
  } catch {
    return null;
  }

  if (target.protocol !== "https:") return null;
  if (target.username || target.password) return null;
  if (!ALLOWED_HOSTS.has(target.hostname.toLowerCase())) return null;
  if (target.port && target.port !== "443") return null;

  return target;
}

function page() {
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Private Web Viewer</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center;
      padding: 24px; background: #101522; color: #f4f6fb;
      font: 16px system-ui, sans-serif; }
    main { width: min(680px, 100%); padding: 28px; border: 1px solid #30394d;
      border-radius: 18px; background: #192235; }
    h1 { margin-top: 0; }
    form { display: flex; gap: 10px; }
    input { flex: 1; min-width: 0; padding: 13px; border-radius: 9px;
      border: 1px solid #46516a; background: #0f1727; color: white; }
    button { padding: 13px 18px; border: 0; border-radius: 9px;
      background: #477bff; color: white; font-weight: 700; }
    p { color: #b8c2d8; line-height: 1.6; }
  </style>
</head>
<body>
  <main>
    <h1>Private Web Viewer</h1>
    <p>許可されたHTTPSサイトを取得して表示します。</p>
    <form action="/view" method="get">
      <input name="url" type="url" placeholder="https://example.com" required>
      <button type="submit">開く</button>
    </form>
  </main>
</body>
</html>`;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method !== "GET") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    if (url.pathname === "/") {
      return new Response(page(), {
        headers: { "Content-Type": "text/html; charset=UTF-8" },
      });
    }

    if (url.pathname !== "/view") {
      return new Response("Not Found", { status: 404 });
    }

    const raw = url.searchParams.get("url");
    if (!raw) return new Response("URLを入力してください", { status: 400 });

    const target = isAllowedUrl(raw);
    if (!target) {
      return new Response(
        "このURLは許可されていません。HTTPSかつ許可済みドメインを指定してください。",
        { status: 403 },
      );
    }

    try {
      const upstream = await fetch(target.toString(), {
        method: "GET",
        redirect: "manual",
        headers: { "User-Agent": "PrivateWebViewer/1.0" },
        signal: AbortSignal.timeout(10000),
      });

      // Redirects are not followed, preventing an allowlisted host from
      // redirecting the Worker to an unapproved destination.
      if (upstream.status >= 300 && upstream.status < 400) {
        return new Response("転送先URLはこの試作版では開けません。", {
          status: 502,
        });
      }

      const contentType = upstream.headers.get("content-type") || "";
      if (!contentType.toLowerCase().includes("text/html")) {
        return new Response("この試作版はHTMLページのみ表示できます。", {
          status: 415,
        });
      }

      return new Response(await upstream.text(), {
        status: upstream.status,
        headers: {
          "Content-Type": "text/html; charset=UTF-8",
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "sandbox; default-src https: data:; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'",
          "Cache-Control": "no-store",
        },
      });
    } catch {
      return new Response("接続に失敗しました。時間をおいて再試行してください。", {
        status: 502,
      });
    }
  },
};
