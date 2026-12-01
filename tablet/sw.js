// タブレット版の Service Worker(2026-11-29。計画は Project の claude/tablet_sw_handoff.md)
// 目的: 一度開いていれば、電波が無くても起動して取得済みのデータで使えるようにする(ホーム画面に追加 = manifest.webmanifest)
// 受け持つのは分かるものだけ(routeOf)。ほかは respondWith を呼ばずに素通しする:
// - 画面の外枠(index.html・worker.js・manifest・アイコン)と app.json: ネットが先・だめなら控え(更新がすぐ届く)
// - app.zip?v=<印>: 控えが先(同じ印 = 同じ中身)。新しい印の zip を控えたら、古い印の控えは消す
// - Pyodide(CDN の …/pyodide/v<版>/full/…): 控えが先。版は URL から読む(版は tablet/worker.js の PYODIDE_VERSION の1か所)。別の版の控えは消す
// - データ更新の取得・World State・/api(Worker の中の bridge)は受け持たない(データは IndexedDB にある。二重に持たない)
// 画面は srcdoc の iframe の中なので、/builder や画像はこの Service Worker の範囲外(bridge で動く)
// Node から読んでも動くように、イベントの登録は self があるときだけ(tests/test_tablet_app の ServiceWorkerTest)
"use strict";

const SHELL_CACHE = "wfp-shell-v1";      // 画面の外枠と app.json(ネットが先)
const ZIP_CACHE = "wfp-app";             // app.zip(控えが先・印ごと)
const PYODIDE_CACHE = "wfp-pyodide";     // Pyodide(控えが先・版ごと)
const KEEP_CACHES = [SHELL_CACHE, ZIP_CACHE, PYODIDE_CACHE];  // activate でこれ以外の wfp- のキャッシュを消す
const CACHE_PREFIX = "wfp-";
// install のときに控える外枠(範囲 = このファイルのフォルダからの相対)
const SHELL_FILES = ["./", "index.html", "worker.js", "manifest.webmanifest",
  "icons/icon_192.png", "icons/icon_512.png", "icons/apple_180.png"];
// ネットが先のファイル(範囲からの相対パス。"" は範囲のいちばん上 = index.html)
const NETWORK_FIRST = new Set(["", "index.html", "worker.js", "manifest.webmanifest", "app.json"]);
const ICON_DIR = "icons/";
const APP_ZIP = "app.zip";
const PYODIDE_PATTERN = /^https:\/\/cdn\.jsdelivr\.net\/pyodide\/v([^/]+)\/full\//;
const NETWORK_TIMEOUT_MS = 6000;         // ネットが先のとき、これより遅ければ控えを使う(電波が弱いとき)

/** 要求の振り分け: "network-first" / "cache-first-zip" / "cache-first-pyodide" / null(受け持たない) */
function routeOf(url, scopeUrl, method) {
  if (method && method !== "GET") return null;
  const target = new URL(url);
  const pyodide = pyodideVersion(target.href);
  if (pyodide) return "cache-first-pyodide";
  const scope = new URL(scopeUrl);
  if (target.origin !== scope.origin || !target.pathname.startsWith(scope.pathname)) return null;
  const rel = target.pathname.slice(scope.pathname.length);
  if (rel === APP_ZIP) return "cache-first-zip";
  if (NETWORK_FIRST.has(rel) || (rel.startsWith(ICON_DIR) && rel.endsWith(".png"))) return "network-first";
  return null;
}

/** Pyodide の CDN の URL なら版(URL の v の後ろ)、ほかは null */
function pyodideVersion(url) {
  const m = PYODIDE_PATTERN.exec(url);
  return m ? m[1] : null;
}

/** ネットが先: 取れたら控えを新しくして返す。取れない・遅いときは控え(無ければネットの失敗をそのまま) */
async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  const key = request.url.split("?")[0];  // app.json?… なども同じ控えにする
  try {
    const res = await withTimeout(fetch(request), NETWORK_TIMEOUT_MS);
    if (res.ok) await cache.put(key, res.clone());
    return res;
  } catch (err) {
    const saved = await cache.match(key);
    if (saved) return saved;
    throw err;
  }
}

/** 控えが先: 控えがあれば返す。無ければ取って控え、同じ種類の古い控え(drop が true を返すもの)を消す */
async function cacheFirst(request, cacheName, drop) {
  const cache = await caches.open(cacheName);
  const saved = await cache.match(request.url);
  if (saved) return saved;
  const res = await fetch(request);
  if (res.ok) {
    await cache.put(request.url, res.clone());
    for (const old of await cache.keys()) if (old.url !== request.url && drop(old.url)) await cache.delete(old);
  }
  return res;
}

/** 古い控えか: app.zip は印(?v=)が違うもの、Pyodide は版が違うもの */
function staleZip(current) { return url => url !== current && new URL(url).pathname.endsWith("/" + APP_ZIP); }
function stalePyodide(current) { const ver = pyodideVersion(current); return url => pyodideVersion(url) !== ver; }

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(v => { clearTimeout(timer); resolve(v); }, e => { clearTimeout(timer); reject(e); });
  });
}

function handleFetch(event) {
  const request = event.request;
  const route = routeOf(request.url, self.registration.scope, request.method);
  if (route === "network-first") event.respondWith(networkFirst(request));
  else if (route === "cache-first-zip") event.respondWith(cacheFirst(request, ZIP_CACHE, staleZip(request.url)));
  else if (route === "cache-first-pyodide") event.respondWith(cacheFirst(request, PYODIDE_CACHE, stalePyodide(request.url)));
}

async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);
  // 1つ取れなくても(アイコンが無いなど)ほかは控える
  await Promise.all(SHELL_FILES.map(async file => {
    const url = new URL(file, self.registration.scope).href;
    try { const res = await fetch(url, { cache: "no-cache" }); if (res.ok) await cache.put(url, res); } catch (e) { /* 次に開いたときに控える */ }
  }));
}

async function dropOldCaches() {
  for (const name of await caches.keys()) {
    if (name.startsWith(CACHE_PREFIX) && !KEEP_CACHES.includes(name)) await caches.delete(name);
  }
}

if (typeof self !== "undefined" && self.addEventListener) {
  self.addEventListener("install", event => { event.waitUntil(precacheShell().then(() => self.skipWaiting())); });
  self.addEventListener("activate", event => { event.waitUntil(dropOldCaches().then(() => self.clients.claim())); });
  self.addEventListener("fetch", handleFetch);
}
