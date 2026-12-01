// タブレット版の Web Worker: Pyodide でツールの Python を動かす(tablet/index.html が module の Worker として起動する)。
//
// - Pyodide は公式の CDN から読み込む(自分の Pages からは配らない。版は PYODIDE_VERSION で決め打ち。314 からは ES モジュール)
// - ツールのファイルは app.zip(build/make_tablet.py が作る)を /app に展開する。版の印は app.json の sha(控えを避ける)
// - データ置き場 /data は IndexedDB(IDBFS)。起動時に読み込み、要求のたびに少し待ってから保存する(SYNC_DELAY_MS)
// - Python の取得は同期 XHR(tablet/webnet)。そのため Python は Worker の中で動かす(画面のスレッドでは同期 XHR でバイナリを受けられない)
// - 画面とのやり取り: {id, kind: "ui"} → 画面の1枚の HTML / {id, kind: "api", method, url, headers, body} → {status, ctype, body}
//   失敗は {id, error}。起動の進み具合は {kind: "progress", step}、起動できたら {kind: "ready", note}

const PYODIDE_VERSION = "314.0.3";
const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const APP_DIR = "/app";
const DATA_DIR = "/data";
const SYNC_DELAY_MS = 500;

let py = null;
let app = null;
let syncTimer = null;
const booting = boot();

function progress(step) { self.postMessage({ kind: "progress", step }); }

function syncfs(populate) {
  return new Promise((resolve, reject) => py.FS.syncfs(populate, err => (err ? reject(err) : resolve())));
}

// 書き込みのあと、少し待ってから IndexedDB に保存する(続けて来た要求は1回にまとめる)
function scheduleSync() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { syncfs(false).catch(err => console.warn("syncfs", err)); }, SYNC_DELAY_MS);
}

async function loadAppFiles() {
  const base = new URL("./", self.location.href);
  const manifest = await (await fetch(new URL("app.json", base), { cache: "no-store" })).json();
  const res = await fetch(new URL(`app.zip?v=${manifest.sha}`, base));
  if (!res.ok) throw new Error(`app.zip: HTTP ${res.status}`);
  py.unpackArchive(await res.arrayBuffer(), "zip", { extractDir: APP_DIR });
}

async function boot() {
  progress("pyodide");
  const { loadPyodide } = await import(`${PYODIDE_URL}pyodide.mjs`);
  py = await loadPyodide({ indexURL: PYODIDE_URL });
  progress("files");
  await loadAppFiles();
  progress("data");
  py.FS.mkdirTree(DATA_DIR);
  py.FS.mount(py.FS.filesystems.IDBFS, {}, DATA_DIR);
  await syncfs(true);
  progress("python");
  py.runPython(`import sys\nif ${JSON.stringify(APP_DIR)} not in sys.path: sys.path.insert(0, ${JSON.stringify(APP_DIR)})`);
  app = py.pyimport("tablet.app");
  const pagesUrl = new URL("./", self.location.href).href;
  const info = app.boot(DATA_DIR, pagesUrl).toJs({ dict_converter: Object.fromEntries });
  await syncfs(false);
  self.postMessage({ kind: "ready", note: info.note || null });
}

function runApi(msg) {
  const body = msg.body ? msg.body : null;  // ArrayBuffer か null
  const out = app.handle_js(msg.method, msg.url, msg.headers || {}, body);
  scheduleSync();
  return { status: out.status, ctype: out.ctype, body: out.body };
}

self.onmessage = async event => {
  const msg = event.data || {};
  try {
    await booting;
    if (msg.kind === "ui") {
      self.postMessage({ id: msg.id, html: app.ui_html() });
    } else if (msg.kind === "api") {
      const res = runApi(msg);
      const copy = res.body.slice();  // Python の持ち物を写してから渡す
      self.postMessage({ id: msg.id, status: res.status, ctype: res.ctype, body: copy.buffer }, [copy.buffer]);
    }
  } catch (err) {
    self.postMessage({ id: msg.id, error: String(err && err.message || err) });
  }
};

booting.catch(err => self.postMessage({ kind: "failed", error: String(err && err.message || err) }));
