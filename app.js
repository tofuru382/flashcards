"use strict";
/* =========================================================
   保存（クッキー）
   1カード = "id-状態-覚えた回数-間違えた回数"   状態 0未学習 1まだ 2覚えた
   4KB制限に備えて <教科>_p0, <教科>_p1 ... に分割して保存
   ========================================================= */
const SUBJECT_KEY = document.currentScript.dataset.subject;
const SUBJECT = window.SUBJECTS[SUBJECT_KEY];
const DECKS = SUBJECT.decks;
const CARDS = SUBJECT.cards;
const COOKIE_PREFIX = SUBJECT_KEY + "_p";
const SET_COOKIE = SUBJECT_KEY + "_set";
const LS_KEY = SUBJECT_KEY + "_progress";
const DENSE = !!SUBJECT.dense;          // 語数が多い教科はコンパクト形式で保存
const VOCAB = SUBJECT.type === "vocab";  // 単語帳（例文つき）
const SPEECH = false;                    // 発音ボタン（true にすると表示）
const BACKUP_TAG = SUBJECT_KEY.toUpperCase() + (DENSE ? "2:" : "1:");

document.body.insertAdjacentHTML("afterbegin", `
<!-- ============ HOME ============ -->
<main id="home" class="wrap">
  <header class="top">
    <a class="crumb" href="../">← 教科をえらぶ</a>
    <p id="lead"></p>
    <h1 id="title"></h1>
  </header>

  <section class="overall">
    <div class="nums">
      <div class="big" id="ovKnown">0<small>/ 0 覚えた</small></div>
      <div class="legend"><span><i style="background:var(--ok)"></i>覚えた</span><span><i style="background:var(--mid)"></i>まだ</span><span><i style="background:var(--new)"></i>未学習</span></div>
    </div>
    <div class="bar"><span class="k" id="ovK"></span><span class="m" id="ovM"></span></div>
  </section>

  <div class="resume hidden" id="resume">
    <div class="rt"><small>前回の続き</small><b id="rTitle"></b><span id="rPos"></span></div>
    <div class="rb"><button id="rDrop">やめる</button><button id="rGo" class="go">続きから ›</button></div>
  </div>

  <div class="label">出題するカード</div>
  <div class="seg" id="modeSeg">
    <button data-mode="all">すべて</button>
    <button data-mode="new">未学習</button>
    <button data-mode="todo">覚えてない</button>
    <button data-mode="wrong">間違えた</button>
  </div>
  <div class="toggles">
    <button class="tog" id="tShuffle"><span class="box"></span>シャッフル</button>
    <button class="tog" id="tReverse"><span class="box"></span>答え → 問題</button>
    <button class="tog" id="tRuby"><span class="box"></span>ふりがな</button>
    <button class="tog hidden" id="tHideEx"><span class="box"></span>例文を隠す</button>
  </div>

  <button class="linkbtn hidlink hidden" id="openHidden"></button>

  <div class="label">単元</div>
  <button class="all-btn" id="startAll">全単元まとめて<small id="allCount"></small></button>
  <div class="decks" id="decks"></div>

  <div class="foot">
    <button id="openStats">📊 記録を見る</button>
    <button id="openBackup">💾 バックアップ</button>
    <button id="openReset">↺ リセット</button>
  </div>
  <p class="note">学習記録（覚えた／まだ／間違えた回数）はこの端末のブラウザのクッキーに保存されます。<br>別の端末に移すときは「バックアップ」を使ってください。</p>
</main>

<!-- ============ STUDY ============ -->
<main id="study" class="wrap hidden">
  <div class="sbar">
    <button class="back" id="quit" aria-label="戻る">←</button>
    <div class="t"><b id="sTitle"></b><div class="bar"><span id="sProg"></span></div></div>
    <div class="pos" id="sPos"></div>
  </div>

  <div class="stage">
    <div class="flip" id="flip">
      <div class="face front">
        <div class="tag"><span id="fDeck"></span><span class="st" id="fSt"></span></div>
        <div class="main"><div class="q" id="fQ"></div><div class="ex hidden" id="fEx"></div></div>
        <div class="hint">タップでめくる ／ めくらずに ✕△○ を押してもOK</div>
      </div>
      <div class="face backside">
        <div class="tag"><span id="bDeck"></span><span class="st" id="bSt"></span></div>
        <div class="main">
          <div class="qmini" id="bQ"></div>
          <div class="a" id="bA"></div>
          <div class="n hidden" id="bN"></div>
          <div class="ex hidden" id="bEx"></div>
        </div>
        <div class="meta"><span>✕ 間違えた <b id="bW">0</b>回</span><span>○ 覚えた <b id="bC">0</b>回</span></div>
      </div>
    </div>
  </div>

  <div class="answers" id="answers">
    <button class="ng" data-r="ng"><span class="ic">✕</span>間違えた</button>
    <button class="mid" data-r="mid"><span class="ic">△</span>まだ不安</button>
    <button class="ok" data-r="ok"><span class="ic">○</span>覚えた</button>
  </div>
  <div class="navrow">
    <button id="prevBtn">‹ 前へ</button>
    <button id="hideBtn">隠す</button>
    <button id="nextBtn">次へ ›</button>
  </div>
  <div class="kbd">スペース：めくる ／ 1・2・3：✕△○ ／ 4：隠す ／ ← →：前へ・次へ</div>
</main>

<!-- ============ DONE ============ -->
<main id="done" class="wrap hidden">
  <div class="done">
    <h2>おつかれさま！</h2>
    <p id="dSub" style="color:var(--sub);margin:0"></p>
    <div class="score">
      <div><b style="color:var(--ok)" id="dOk">0</b><span>○ 覚えた</span></div>
      <div><b style="color:var(--mid)" id="dMid">0</b><span>△ まだ不安</span></div>
      <div><b style="color:var(--red)" id="dNg">0</b><span>✕ 間違えた</span></div>
    </div>
    <button class="btn primary" id="retryBoth"></button>
    <button class="btn primary ghost" id="retryNg"></button>
    <button class="btn" id="toHome">単元一覧へ戻る</button>
    <button class="linkbtn" id="backLast">‹ 最後のカードに戻る</button>
  </div>
</main>

<!-- ============ STATS ============ -->
<main id="stats" class="wrap hidden">
  <div class="sbar">
    <button class="back" id="statsBack" aria-label="戻る">←</button>
    <div class="t stats"><h2>学習記録</h2></div>
  </div>
  <div style="display:flex;gap:8px">
    <select id="fDeckSel"></select>
    <select id="fSort">
      <option value="wrong">間違いが多い順</option>
      <option value="status">覚えてない順</option>
      <option value="order">ノート順</option>
      <option value="hidden">隠したカード</option>
    </select>
  </div>
  <div class="list" id="list"></div>
</main>

<!-- dialogs -->
<dialog id="dlgBackup">
  <h3>バックアップ</h3>
  <p>下のコードをコピーして保存しておくと、別の端末やブラウザで記録を復元できます。</p>
  <textarea id="exportBox" readonly></textarea>
  <div class="drow"><button id="copyBtn" class="go">コピー</button></div>
  <p style="margin-top:16px">復元するときは、コードを貼り付けて「復元」を押してください。</p>
  <textarea id="importBox" placeholder="ここにバックアップコードを貼り付け"></textarea>
  <div class="drow"><button id="closeBackup">閉じる</button><button id="importBtn" class="go">復元</button></div>
</dialog>
<dialog id="dlgReset">
  <h3>記録をリセット</h3>
  <p>すべてのカードの「覚えた／まだ／間違えた回数」を消去します。元に戻せません。隠したカードは隠したままです。</p>
  <div class="drow"><button id="cancelReset">やめる</button><button id="doReset" class="danger">リセット</button></div>
</dialog>
<div class="toast" id="toast"></div>

`);
document.title = `${SUBJECT.short}フラッシュカード｜${SUBJECT.name}`;
document.getElementById("lead").textContent = SUBJECT.lead;
document.getElementById("title").innerHTML = SUBJECT.titleHTML;
if (VOCAB) { // 単語帳ではふりがな不要、逆向きの表示名を変える
  document.getElementById("tRuby").classList.add("hidden");
  document.getElementById("tHideEx").classList.remove("hidden");
  document.getElementById("tReverse").lastChild.textContent = "日 → 英";
}
const MAX_AGE = 60 * 60 * 24 * 400; // 約400日（ブラウザ上限）
const CHUNK = 3000;

// クッキーは教科のページのフォルダだけに送られるようにする（例：/flashcards/kenpo/）
const COOKIE_PATH = location.pathname.replace(/[^/]*$/, "") || "/";
function setCookie(name, value, maxAge = MAX_AGE, path = COOKIE_PATH) {
  document.cookie = `${name}=${value}; max-age=${maxAge}; path=${path}; SameSite=Lax` + (location.protocol === "https:" ? "; Secure" : "");
}
function getCookie(name) {
  const m = document.cookie.split("; ").find(c => c.startsWith(name + "="));
  return m ? m.slice(name.length + 1) : null;
}

const byId = Object.fromEntries(CARDS.map(c => [c.id, c]));
let P = {}; // id -> {s, c, w}

/* コンパクト形式（DENSE）：カードの並び順に 1枚2文字。
   値 = 状態(0-2) + 3×(覚えた回数 + 36×間違えた回数)  ※回数は35で頭打ち */
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function serializeDense() {
  const pairs = CARDS.map(c => {
    const v = P[c.id];
    const code = v ? v.s + 3 * (Math.min(v.c, 35) + 36 * Math.min(v.w, 35)) : 0;
    return B64[code >> 6] + B64[code & 63];
  });
  while (pairs.length && pairs[pairs.length - 1] === "AA") pairs.pop();
  return pairs.join("");
}
function parseDense(str) {
  const out = {};
  for (let i = 0; i < CARDS.length && 2 * i + 1 < str.length; i++) {
    const hi = B64.indexOf(str[2 * i]), lo = B64.indexOf(str[2 * i + 1]);
    if (hi < 0 || lo < 0) continue;
    const code = hi * 64 + lo;
    if (!code) continue;
    const r = Math.floor(code / 3);
    out[CARDS[i].id] = { s: code % 3, c: r % 36, w: Math.floor(r / 36) };
  }
  return out;
}
function serialize() {
  if (DENSE) return serializeDense();
  return Object.entries(P)
    .filter(([id, v]) => byId[id] && (v.s || v.c || v.w))
    .map(([id, v]) => `${id}-${v.s}-${v.c}-${v.w}`).join(".");
}
function parse(str) {
  const out = {};
  if (!str) return out;
  if (DENSE) return parseDense(str);
  for (const part of str.split(".")) {
    const [id, s, c, w] = part.split("-");
    if (!byId[id]) continue;
    out[id] = { s: +s || 0, c: +c || 0, w: +w || 0 };
  }
  return out;
}
function loadProgress() {
  let s = "", i = 0, v;
  while ((v = getCookie(COOKIE_PREFIX + i)) !== null) { s += v; i++; }
  if (!s) { try { s = localStorage.getItem(LS_KEY) || ""; } catch (e) {} }
  P = parse(s);
}
function saveProgress() {
  const s = serialize();
  let i = 0;
  for (let p = 0; p < s.length; p += CHUNK, i++) setCookie(COOKIE_PREFIX + i, s.slice(p, p + CHUNK));
  for (; i < 20; i++) if (getCookie(COOKIE_PREFIX + i) !== null) setCookie(COOKIE_PREFIX + i, "", 0);
  try {
    localStorage.setItem(LS_KEY, s); // 予備
    localStorage.setItem(SUBJECT_KEY + "_summary", JSON.stringify(counts(CARDS))); // トップページ用
  } catch (e) {}
}
// 以前は path=/ で保存していたので、教科フォルダの path に移し替える
function migrateCookiePath() {
  if (COOKIE_PATH === "/") return;
  const had = getCookie(COOKIE_PREFIX + "0") !== null || getCookie(SET_COOKIE) !== null;
  for (let i = 0; i < 20; i++) setCookie(COOKIE_PREFIX + i, "", 0, "/");
  setCookie(SET_COOKIE, "", 0, "/");
  if (had) saveSettings();
}
/* ---------- 隠したカード ----------
   ✕△○ の記録とは別に保存。隠したカードはどのモードでも出題せず、枚数にも数えない。
   DENSE は並び順のビット列（1文字=6枚）、それ以外は id を「.」でつなぐ */
const HID_COOKIE = SUBJECT_KEY + "_hid";
let H = new Set();
const isHidden = id => H.has(id);
const visible = cards => cards.filter(c => !H.has(c.id));
function serializeHidden() {
  if (!DENSE) return [...H].join(".");
  let out = "";
  for (let i = 0; i < CARDS.length; i += 6) {
    let v = 0;
    for (let j = 0; j < 6; j++) if (CARDS[i + j] && H.has(CARDS[i + j].id)) v |= 1 << j;
    out += B64[v];
  }
  return out.replace(/A+$/, "");
}
function parseHidden(str) {
  if (!DENSE) return new Set((str || "").split(".").filter(id => byId[id]));
  const out = new Set();
  [...(str || "")].forEach((ch, i) => {
    const v = B64.indexOf(ch);
    for (let j = 0; v > 0 && j < 6; j++) if (v >> j & 1 && CARDS[i * 6 + j]) out.add(CARDS[i * 6 + j].id);
  });
  return out;
}
function loadHidden() {
  let s = getCookie(HID_COOKIE);
  if (s === null) { try { s = localStorage.getItem(HID_COOKIE); } catch (e) {} }
  H = parseHidden(s);
}
function saveHidden() {
  const s = serializeHidden();
  setCookie(HID_COOKIE, s, s ? MAX_AGE : 0);
  try { localStorage.setItem(HID_COOKIE, s); } catch (e) {}
  saveProgress(); // トップページ用の集計も更新
}
function setHidden(id, on) { on ? H.add(id) : H.delete(id); saveHidden(); }
const prog = id => P[id] || { s: 0, c: 0, w: 0 };

let S = { mode: "all", shuffle: true, reverse: false, ruby: true, hideEx: false };
function loadSettings() {
  const v = getCookie(SET_COOKIE);
  if (!v) return;
  const [m, sh, rv, rb, hx] = v.split("-");
  if (["all", "new", "todo", "wrong"].includes(m)) S.mode = m;
  S.shuffle = sh === "1"; S.reverse = rv === "1"; S.ruby = rb !== "0"; S.hideEx = hx === "1";
}
function saveSettings() { setCookie(SET_COOKIE, `${S.mode}-${S.shuffle ? 1 : 0}-${S.reverse ? 1 : 0}-${S.ruby ? 1 : 0}-${S.hideEx ? 1 : 0}`); }

/* ========================================================= */
const $ = id => document.getElementById(id);
const deckOf = id => DECKS.find(d => d.id === id);
const ST_LABEL = ["未学習", "まだ", "覚えた"];
function show(screen) {
  for (const s of ["home", "study", "done", "stats"]) $(s).classList.toggle("hidden", s !== screen);
  window.scrollTo(0, 0);
}
function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 1800);
}
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
/* ふりがな：データ中の {用語|よみ} を <ruby> にする。
   問題文中の用語（3文字以上）には、答えに付けたよみを自動で付ける（漢字の読みデッキは除く） */
const RUBY_RE = /\{([^|{}]+)\|([^{}]+)\}/g;
const plain = s => String(s).replace(RUBY_RE, "$1");
const DICT = (() => {
  const m = new Map();
  for (const c of CARDS) {
    if (deckOf(c.d).kanji) continue;
    for (const [, b, r] of String(c.a).matchAll(RUBY_RE)) if (b.length >= 3 && !m.has(b)) m.set(b, r);
  }
  return [...m].sort((a, b) => b[0].length - a[0].length);
})();
function autoRuby(text) {
  if (text.includes("{")) return text;
  const tokens = [];
  for (const [b, r] of DICT) {
    if (!text.includes(b)) continue;
    text = text.split(b).join(`\u0000${tokens.length}\u0000`);
    tokens.push(`{${b}|${r}}`);
  }
  return text.replace(/\u0000(\d+)\u0000/g, (_, i) => tokens[i]);
}
function fmt(text, deck) { // deck を渡すと問題文として扱う
  let t = String(text);
  if (deck && !deck.kanji) t = autoRuby(t);
  return esc(t)
    .replace(RUBY_RE, (_, b, r) => `<ruby>${b}<rt>${r}</rt></ruby>`)
    .replace(/〔〕/g, '<span class="blank">？</span>');
}

function counts(cards) {
  let k = 0, m = 0;
  const vis = visible(cards);
  for (const c of vis) { const s = prog(c.id).s; if (s === 2) k++; else if (s === 1) m++; }
  return { k, m, n: vis.length, h: cards.length - vis.length };
}
function setBar(kEl, mEl, r) {
  kEl.style.width = (r.k / (r.n || 1) * 100) + "%";
  mEl.style.width = (r.m / (r.n || 1) * 100) + "%";
}
// 未学習 = 一度も ✕△○ を押していないカード（「次へ」で飛ばしただけのものも含む）
const untouched = id => { const p = prog(id); return !p.s && !p.c && !p.w; };
// 単元のカード（ids があればその並び、なければ単元番号で）
function deckCards(d) {
  return d.ids ? d.ids.map(id => byId[id]).filter(Boolean) : CARDS.filter(c => c.d === d.id);
}
// 単元グループの折りたたみ（最初は先頭のグループだけ開く）
const FOLD_KEY = SUBJECT_KEY + "_fold";
function loadFold() {
  try { const v = JSON.parse(localStorage.getItem(FOLD_KEY)); if (Array.isArray(v)) return new Set(v); } catch (e) {}
  const groups = [...new Set(DECKS.map(d => d.group).filter(Boolean))];
  return new Set(groups.slice(1));
}
function saveFold(f) { try { localStorage.setItem(FOLD_KEY, JSON.stringify([...f])); } catch (e) {} }
function filterCards(cards) {
  cards = visible(cards);
  if (S.mode === "new") return cards.filter(c => untouched(c.id));
  if (S.mode === "todo") return cards.filter(c => prog(c.id).s !== 2);
  if (S.mode === "wrong") return cards.filter(c => prog(c.id).w > 0);
  return cards;
}

/* ---------- HOME ---------- */
function renderHome() {
  renderResume();
  const all = counts(CARDS);
  $("ovKnown").innerHTML = `${all.k}<small>/ ${all.n} 覚えた</small>`;
  setBar($("ovK"), $("ovM"), all);
  document.querySelectorAll("#modeSeg button").forEach(b => b.classList.toggle("on", b.dataset.mode === S.mode));
  $("tShuffle").classList.toggle("on", S.shuffle);
  $("tReverse").classList.toggle("on", S.reverse);
  $("tRuby").classList.toggle("on", S.ruby);
  $("tHideEx").classList.toggle("on", S.hideEx);
  document.body.classList.toggle("noruby", !S.ruby);

  $("openHidden").classList.toggle("hidden", !H.size);
  $("openHidden").textContent = `隠したカード ${H.size}枚を見る・戻す ›`;

  const allN = filterCards(CARDS).length;
  $("allCount").textContent = `${allN}枚`;
  $("startAll").disabled = !allN;
  $("startAll").style.opacity = allN ? 1 : .5;

  const box = $("decks"); box.innerHTML = "";
  const fold = loadFold();
  let group = null;
  for (const d of DECKS) {
    if (d.group && d.group !== group) {
      group = d.group;
      const g = group, cnt = DECKS.filter(x => x.group === g).length;
      const h = document.createElement("button");
      h.className = "label grp" + (fold.has(g) ? " folded" : "");
      h.innerHTML = `<span class="arw">${fold.has(g) ? "▸" : "▾"}</span>${esc(g)}<small>${cnt}単元</small>`;
      h.onclick = () => { fold.has(g) ? fold.delete(g) : fold.add(g); saveFold(fold); renderHome(); };
      box.appendChild(h);
    }
    if (d.group && fold.has(d.group)) continue;
    const cards = deckCards(d);
    const r = counts(cards), n = filterCards(cards).length;
    const b = document.createElement("button");
    b.className = "deck"; b.disabled = !n;
    b.innerHTML = `<div class="sub">${esc(d.sub)}</div><div class="name">${esc(d.name)}</div>
      <div class="row"><div class="bar"><span class="k" style="width:${r.k / (r.n || 1) * 100}%"></span><span class="m" style="width:${r.m / (r.n || 1) * 100}%"></span></div>
      <div class="cnt">${r.k}/${r.n}${S.mode !== "all" ? `・出題${n}` : ""}</div></div>
      ${!n ? `<div class="empty">${{ new: "全部1回はやった！", todo: "全部覚えた！", wrong: "間違えたカードなし" }[r.n ? S.mode : ""] || "全部隠した"}</div>` : ""}`;
    b.onclick = () => startSession(cards, (d.group ? d.sub.split("：")[0] + " " : "") + d.name);
    box.appendChild(b);
  }
}
document.querySelectorAll("#modeSeg button").forEach(b => b.onclick = () => { S.mode = b.dataset.mode; saveSettings(); renderHome(); });
$("tShuffle").onclick = () => { S.shuffle = !S.shuffle; saveSettings(); renderHome(); };
$("tReverse").onclick = () => { S.reverse = !S.reverse; saveSettings(); renderHome(); };
$("tRuby").onclick = () => { S.ruby = !S.ruby; saveSettings(); renderHome(); };
$("tHideEx").onclick = () => { S.hideEx = !S.hideEx; saveSettings(); renderHome(); };
$("startAll").onclick = () => startSession(CARDS, "全単元");

/* ---------- STUDY ----------
   1周で終了。res[i] = その回の i 枚目の回答（null=未回答）。
   同じカードに答え直したときは snap[i]（最初に答える前の記録）に戻してから反映する */
let Q = [], qi = 0, title = "", res = [], snap = [], flipped = false;
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- 途中から再開 ----------
   出題中の並び・位置・回答をこの端末に保存（localStorage）。1周終えると消す */
const SES_KEY = SUBJECT_KEY + "_session";
function saveSession() {
  try {
    localStorage.setItem(SES_KEY, JSON.stringify({ ids: Q.map(c => c.id), qi, res, snap, title, at: Date.now() }));
  } catch (e) {}
}
function clearSession() { try { localStorage.removeItem(SES_KEY); } catch (e) {} }
function loadSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SES_KEY));
    if (!s || !Array.isArray(s.ids)) return null;
    // データが変わって無くなったカードは除く（回答も一緒に）
    const keep = s.ids.map((id, i) => byId[id] ? i : -1).filter(i => i >= 0);
    if (!keep.length) return null;
    return {
      Q: keep.map(i => byId[s.ids[i]]),
      res: keep.map(i => (s.res || [])[i] || null),
      snap: keep.map(i => (s.snap || [])[i] || null),
      qi: Math.min(Math.max(0, s.qi | 0), keep.length - 1),
      title: s.title || "",
    };
  } catch (e) { return null; }
}
function renderResume() {
  const s = loadSession();
  $("resume").classList.toggle("hidden", !s);
  if (!s) return;
  const done = s.res.filter(Boolean).length;
  $("rTitle").textContent = s.title;
  $("rPos").textContent = `${s.qi + 1}枚目から（${s.Q.length}枚中 ${done}枚回答済み）`;
}
$("rGo").onclick = () => {
  const s = loadSession(); if (!s) return renderResume();
  Q = s.Q; res = s.res; snap = s.snap; qi = s.qi; title = s.title;
  show("study"); renderCard();
};
$("rDrop").onclick = () => { clearSession(); renderResume(); };

function startSession(cards, name, raw = false) {
  let list = raw ? visible(cards) : filterCards(cards).slice();
  if (!list.length) return toast("出題するカードがありません");
  if (S.mode === "wrong" && !raw) list.sort((a, b) => prog(b.id).w - prog(a.id).w);
  if (S.shuffle) shuffle(list);
  Q = list; qi = 0; title = name;
  res = new Array(Q.length).fill(null); snap = new Array(Q.length).fill(null);
  show("study"); renderCard(); saveSession();
}
function renderCard() {
  const c = Q[qi], p = prog(c.id), d = deckOf(c.d);
  flipped = false;
  const fl = $("flip");
  fl.style.transition = "none"; fl.classList.remove("turned"); void fl.offsetWidth; fl.style.transition = "";

  $("sTitle").textContent = title;
  $("sPos").textContent = `${qi + 1} / ${Q.length}`;
  $("sProg").style.width = (qi / Q.length * 100) + "%";
  for (const k of ["f", "b"]) {
    $(k + "Deck").textContent = VOCAB ? `${d.sub.split("：")[0]} No.${c.no}` : d.name;
    const st = $(k + "St"); st.className = "st s" + p.s; st.textContent = ST_LABEL[p.s];
  }
  const qHTML = VOCAB ? wordHTML(c.q) : fmt(c.q, d), aHTML = fmt(c.a);
  const fq = $("fQ");
  fq.innerHTML = S.reverse ? aHTML : qHTML;
  fq.className = "q" + (d.kanji && !S.reverse ? " kanji" : "") + (VOCAB && !S.reverse ? " vocab" : "");
  $("bQ").innerHTML = S.reverse ? aHTML : qHTML;
  const ba = $("bA");
  ba.innerHTML = S.reverse ? qHTML : aHTML;
  ba.className = "a" + (plain(S.reverse ? c.q : c.a).length > 22 ? " small" : "") + (VOCAB && S.reverse ? " vocab" : "");
  // 例文：表面には英文（日本語→英語のときは和訳だけ）、裏面には英文と和訳
  const enHTML = c.ex ? `<p class="en">${esc(c.ex).replace(/\[([^\]]+)\]/g, "<b>$1</b>")}${sayBtn(c.ex.replace(/[\[\]]/g, ""), "例文を読み上げ")}</p>` : "";
  const jaHTML = c.exj ? `<p class="ja">${esc(c.exj)}</p>` : "";
  const fx = $("fEx"), bx = $("bEx");
  fx.classList.toggle("hidden", !c.ex);
  fx.innerHTML = S.reverse ? jaHTML : enHTML;
  if (S.hideEx) fx.classList.add("hidden"); // 例文を隠す：表面だけ隠し、裏面では見られる
  bx.classList.toggle("hidden", !c.ex);
  bx.innerHTML = enHTML + jaHTML;
  $("bN").textContent = c.n || "";
  $("bN").classList.toggle("hidden", !c.n);
  $("bW").textContent = p.w; $("bC").textContent = p.c;
  document.querySelectorAll("#answers button").forEach(b => b.classList.toggle("chosen", b.dataset.r === res[qi]));
  $("hideBtn").textContent = isHidden(c.id) ? "隠すのをやめる" : "隠す";
  $("hideBtn").classList.toggle("on", isHidden(c.id));
  $("prevBtn").disabled = qi === 0;
  $("nextBtn").textContent = qi === Q.length - 1 ? "終わる ›" : "次へ ›";
}
function flip() {
  flipped = !flipped;
  $("flip").classList.toggle("turned", flipped);
}
$("flip").onclick = e => {
  const say = e.target.closest(".say");
  if (say) { speak(say.dataset.say); return; } // 発音ボタンではめくらない
  flip();
};
/* ---------- 発音（ブラウザの読み上げ機能） ---------- */
function sayBtn(text, label) {
  return SPEECH ? `<button class="say" data-say="${esc(text)}" aria-label="${label}">🔊</button>` : "";
}
function wordHTML(w) {
  return `<span class="word">${esc(w)}</span>${sayBtn(w, "発音を聞く")}`;
}
function speak(text) {
  try {
    const t = String(text).replace(/\(.*?\)|[～~]/g, " ").replace(/\b(A|B)\b/g, "").replace(/\s+/g, " ").trim();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = "en-US"; u.rate = 0.9;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { toast("この端末では読み上げが使えません"); }
}

function answer(r) {
  const c = Q[qi];
  if (res[qi]) { // 答え直し：この周で付けた分を取り消す
    if (snap[qi]) P[c.id] = { ...snap[qi] }; else delete P[c.id];
  } else {
    snap[qi] = P[c.id] ? { ...P[c.id] } : null;
  }
  const p = { ...prog(c.id) };
  if (r === "ok") { p.s = 2; p.c++; }
  else if (r === "mid") { p.s = 1; }
  else { p.s = 1; p.w++; }
  P[c.id] = p; saveProgress();
  res[qi] = r;
  go(1);
}
function go(delta) {
  const n = qi + delta;
  if (n < 0) return;
  if (n >= Q.length) return finish();
  qi = n; renderCard(); saveSession();
}
document.querySelectorAll("#answers button").forEach(b => b.onclick = e => { e.stopPropagation(); answer(b.dataset.r); });
// 隠す：✕△○ の記録は変えずに、次から出題しないようにする
function toggleHide() {
  const id = Q[qi].id;
  if (isHidden(id)) { setHidden(id, false); renderCard(); toast("また出題されます"); }
  else { setHidden(id, true); go(1); toast("隠しました（次から出ません）"); }
}
$("hideBtn").onclick = toggleHide;
$("prevBtn").onclick = () => go(-1);
$("nextBtn").onclick = () => go(1);

function finish() {
  const cnt = { ok: 0, mid: 0, ng: 0 };
  res.forEach(r => r && cnt[r]++);
  const answered = cnt.ok + cnt.mid + cnt.ng, hid = Q.filter(c => isHidden(c.id)).length,
    skipped = Q.filter((c, i) => !res[i] && !isHidden(c.id)).length;
  $("sProg").style.width = "100%";
  $("dOk").textContent = cnt.ok; $("dMid").textContent = cnt.mid; $("dNg").textContent = cnt.ng;
  $("dSub").textContent = `${title}・${Q.length}枚を1周` + (skipped ? `（${skipped}枚は未回答）` : "") + (hid ? `・${hid}枚を隠した` : "");
  const both = Q.filter((c, i) => (res[i] === "ng" || res[i] === "mid") && !isHidden(c.id));
  const ng = Q.filter((c, i) => res[i] === "ng" && !isHidden(c.id));
  const base = title.replace(/（もう一周.*$/, "");
  $("retryBoth").classList.toggle("hidden", !both.length);
  $("retryBoth").textContent = `✕と△だけもう一周（${both.length}枚）`;
  $("retryBoth").onclick = () => startSession(both, base + "（もう一周：✕△）", true);
  $("retryNg").classList.toggle("hidden", !ng.length || ng.length === both.length);
  $("retryNg").textContent = `✕だけもう一周（${ng.length}枚）`;
  $("retryNg").onclick = () => startSession(ng, base + "（もう一周：✕）", true);
  clearSession();
  show("done");
}
$("backLast").onclick = () => { qi = Q.length - 1; show("study"); renderCard(); saveSession(); };
$("quit").onclick = () => { saveSession(); renderHome(); show("home"); toast("次は「続きから」で再開できます"); };
$("toHome").onclick = () => { renderHome(); show("home"); };

document.addEventListener("keydown", e => {
  if ($("study").classList.contains("hidden")) return;
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); }
  else if (e.key === "1") answer("ng");
  else if (e.key === "2") answer("mid");
  else if (e.key === "3") answer("ok");
  else if (e.key === "4") toggleHide();
  else if (e.key === "ArrowLeft") go(-1);
  else if (e.key === "ArrowRight") go(1);
  else if (e.key === "Escape") { renderHome(); show("home"); }
});

/* ---------- STATS ---------- */
function renderStats() {
  const dsel = $("fDeckSel").value, sort = $("fSort").value;
  let list = dsel === "all" ? CARDS.slice() : deckCards(DECKS.find(d => d.id === dsel));
  const order = new Map(CARDS.map((c, i) => [c.id, i]));
  if (sort === "wrong") list.sort((a, b) => prog(b.id).w - prog(a.id).w || order.get(a.id) - order.get(b.id));
  if (sort === "status") list.sort((a, b) => ((prog(a.id).s + 2) % 3) - ((prog(b.id).s + 2) % 3) || prog(b.id).w - prog(a.id).w);
  if (sort === "hidden") list = list.filter(c => isHidden(c.id));
  if (!list.length) { $("list").innerHTML = `<p class="note">隠したカードはありません</p>`; return; }
  $("list").innerHTML = list.map(c => {
    const p = prog(c.id);
    return `<div class="item"><span class="st s${p.s}">${ST_LABEL[p.s]}</span>
      <div><div class="qq">${fmt(c.q, deckOf(c.d))}</div><div class="aa">${fmt(c.a)}</div></div>
      <div class="cc"><span class="w">✕${p.w}</span><br>○${p.c}${isHidden(c.id) ? `<br><button class="unhide" data-id="${c.id}">戻す</button>` : ""}</div></div>`;
  }).join("");
}
$("fDeckSel").innerHTML = `<option value="all">全単元</option>` + DECKS.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join("");
$("fDeckSel").onchange = renderStats; $("fSort").onchange = renderStats;
$("list").onclick = e => {
  const b = e.target.closest(".unhide");
  if (b) { setHidden(b.dataset.id, false); renderStats(); toast("また出題されます"); }
};
$("openHidden").onclick = () => { $("fDeckSel").value = "all"; $("fSort").value = "hidden"; renderStats(); show("stats"); };
$("openStats").onclick = () => {
  if ($("fSort").value === "hidden") $("fSort").value = "wrong";
  renderStats(); show("stats"); };
$("statsBack").onclick = () => { renderHome(); show("home"); };

/* ---------- BACKUP / RESET ---------- */
$("openBackup").onclick = () => { $("exportBox").value = BACKUP_TAG + (serialize() || "(記録なし)") + (H.size ? "~" + serializeHidden() : ""); $("importBox").value = ""; $("dlgBackup").showModal(); };
$("closeBackup").onclick = () => $("dlgBackup").close();
$("copyBtn").onclick = async () => {
  try { await navigator.clipboard.writeText($("exportBox").value); toast("コピーしました"); }
  catch (e) { $("exportBox").select(); document.execCommand("copy"); toast("コピーしました"); }
};
$("importBtn").onclick = () => {
  const v = $("importBox").value.trim().replace(/^[A-Z]+\d:/, "");
  const [rec, hid] = v.split("~"); // ~ の後ろは隠したカード（前のコードには無いので、そのときは今のまま）
  const data = parse(rec), hidden = hid === undefined ? null : parseHidden(hid);
  if (!Object.keys(data).length && !(hidden && hidden.size)) return toast("コードが読み取れませんでした");
  P = data; if (hidden) H = hidden; saveHidden(); $("dlgBackup").close(); renderHome(); toast(`${Object.keys(data).length}枚分の記録を復元しました`);
};
$("openReset").onclick = () => $("dlgReset").showModal();
$("cancelReset").onclick = () => $("dlgReset").close();
$("doReset").onclick = () => { P = {}; saveProgress(); $("dlgReset").close(); renderHome(); toast("記録をリセットしました"); };

/* ---------- init ---------- */
loadProgress(); loadHidden(); loadSettings(); migrateCookiePath(); saveProgress(); renderHome();
