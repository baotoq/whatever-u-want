const BUILD = "__BUILD__";
const SHELL = `wuw-shell-${BUILD}`;
const STATIC = `wuw-static-${BUILD}`;
const SHELL_ROUTES = [
  "/",
  "/place",
  "/pick",
  "/signin",
  "/missed",
  "/history",
  "/places/new",
  "/removed",
  "/tags",
  "/share",
  "/nearby",
];
const SHARE_CACHE = "wuw-share";
const SHARE_ENTRY = "/__share";
const SHELL_FILES = ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL);
      const statics = new Set();
      for (const route of SHELL_ROUTES) {
        const res = await fetch(route, { cache: "no-store", credentials: "omit" });
        if (!res.ok) continue;
        const html = await res.clone().text();
        await shell.put(route, res);
        for (const m of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)) statics.add(m[1]);
      }
      await Promise.all(SHELL_FILES.map((file) => shell.add(file).catch(() => undefined)));
      const staticCache = await caches.open(STATIC);
      await Promise.all([...statics].map((file) => staticCache.add(file).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL, STATIC, SHARE_CACHE]);
      for (const key of await caches.keys()) {
        if (key.startsWith("wuw-") && !keep.has(key)) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

async function shellPage(request, path) {
  const cache = await caches.open(SHELL);
  const cached = await cache.match(path);
  const fresh = fetch(request)
    .then((res) => {
      if (res.ok && res.type === "basic" && !res.redirected) void cache.put(path, res.clone());
      return res;
    })
    .catch(() => undefined);
  if (cached) return cached;
  return (await fresh) ?? (await cache.match("/")) ?? Response.error();
}

async function otherPage(request) {
  try {
    return await fetch(request);
  } catch {
    return (await caches.match("/", { cacheName: SHELL })) ?? Response.error();
  }
}

async function staticFile(request) {
  const cache = await caches.open(STATIC);
  const cached = await cache.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok) void cache.put(request, res.clone());
  return res;
}

async function receiveShare(request) {
  const form = await request.formData();
  const field = (name) => {
    const value = form.get(name);
    return typeof value === "string" ? value : "";
  };
  const share = { title: field("title"), text: field("text"), url: field("url"), receivedAt: Date.now() };
  const cache = await caches.open(SHARE_CACHE);
  await cache.put(SHARE_ENTRY, new Response(JSON.stringify(share), { headers: { "Content-Type": "application/json" } }));
  return Response.redirect(new URL("/share", self.location.origin).href, 303);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.method === "POST" && url.pathname === "/share") {
    event.respondWith(receiveShare(request));
    return;
  }
  if (request.method !== "GET") return;

  if (request.mode === "navigate") {
    event.respondWith(SHELL_ROUTES.includes(url.pathname) ? shellPage(request, url.pathname) : otherPage(request));
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(staticFile(request));
    return;
  }
  if (SHELL_FILES.includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname, { cacheName: SHELL }).then((hit) => hit ?? fetch(request)));
  }
});
