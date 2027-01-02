/* ============================================================================
   SERVICE WORKER（Network-First・同一オリジン限定キャッシュ）
   ============================================================================ */
const CACHE_NAME = "othello-app-v12";

const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.json",
  "./icon.jpg",
  "./data-common.js",
  "./data-block1.js",
  "./data-block2.js",
  "./data-block3.js",
  "./data-block4.js",
  "./data-block5.js",
  "./data-upcoming.js",
  "./book.js",
  "./firebase.js",
  "./stamps.js",
  "./friend-chat.js",
  "./engine.js",
  "./lesson-ui.js",
  "./online.js",
  "./tutorial.js",
  "./kifu-lab.js",
  "./achievements.js",
  "./notifications-feedback.js",
  "./admin.js",
  "./app.js"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const { request } = event;

  // GET以外のリクエストは介入せず素通し
  if (request.method !== "GET") return;

  // 同一オリジン以外（Firebase / Google認証 / Firestore / PeerJS / CDN等）は介入せず素通し
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network-First：オンライン時は常に最新を取得してキャッシュ更新、オフライン時のみキャッシュから返す
  event.respondWith(
    fetch(request)
      .then(response => {
        if (response && response.ok && response.type === "basic") {
          const responseClone = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => cache.put(request, responseClone))
            .catch(() => {});
        }
        return response;
      })
      .catch(() => {
        return caches.match(request).then(cached => {
          if (cached) return cached;
          if (request.mode === "navigate") {
            return caches.match("./index.html");
          }
          return Response.error();
        });
      })
  );
});