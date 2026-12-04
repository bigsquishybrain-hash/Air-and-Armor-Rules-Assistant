/* Air & Armor Rules Assistant (V Corps + Wurzburg). Plain JS, no build step.
   Data: data/rules.js (AA_RULES.VC = V Corps rule booklets 1-2, AA_RULES.WZ = Wurzburg Living Rules 11-15-26), data/charts.js (AA_CHARTS),
   data/books.js (page-scan books), data/sop.js (AA_SOP from the shared Sequences Cards). app.js is assembled from tools/src/p*.js. */
(function(){
"use strict";
var VERSION = "1.2.0";
var D = document, ALL = window.AA_RULES || {VC: [], WZ: []}, CH = window.AA_CHARTS || [], SOP = window.AA_SOP || {phases: [], segments: [], ops: []}, BK = window.AA_BOOKS || {};
function $(id){ return D.getElementById(id); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
var store = {
  get: function(k, d){ try{ var v = localStorage.getItem("aara:" + k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } },
  set: function(k, v){ try{ localStorage.setItem("aara:" + k, JSON.stringify(v)); }catch(e){} }
};
function d10(){ var a = new Uint32Array(1); try{ crypto.getRandomValues(a); }catch(e){ a[0] = Math.floor(Math.random() * 4294967296); } return a[0] % 10 + 1; }
function num(v, d){ var n = parseFloat(v); return isFinite(n) ? n : (d || 0); }
function sgn(n){ return n > 0 ? "+" + n : String(n); }
function fr(n){ n = +(+n).toFixed(3); var w = Math.floor(n), f = +(n - w).toFixed(3); var s = {0.25: "¼", 0.5: "½", 0.75: "¾"}[f]; return s ? (w ? w : "") + s : String(n); }
$("ver").textContent = "v" + VERSION;
var CHB = {}; CH.forEach(function(c){ CHB[c.id] = c; });

/* ---------- which game, play mode, optional rules ---------- */
var GAMES = [["VC", "V Corps", "V Corps Rule Booklets 1-2 (2025)"], ["WZ", "Würzburg", "Würzburg Living Rules (15 Nov 2026)"]];
var GB = {}; GAMES.forEach(function(g){ GB[g[0]] = g; });
var GAME = store.get("game", "VC"); if(!GB[GAME]) GAME = "VC";
var HIDDEN = store.get("hidden", false);
var OPT = store.get("opt", {"42": true, "43": true, "44": true});
var OPTROOTS = ["42", "43", "44"];
var R = [], BYN = {};
function setRules(){ R = ALL[GAME] || []; BYN = {}; R.forEach(function(s, i){ s.i = i; BYN[s.n] = s; }); RIDX = null; }
var RIDX = null;
function under(n, roots){ return roots.some(function(r){ return n === r || n.indexOf(r + ".") === 0; }); }
function optKey(n){ for(var i = 0; i < OPTROOTS.length; i++){ var r = OPTROOTS[i]; if(n === r || n.indexOf(r + ".") === 0) return r; } return null; }
function inPlay(n){ var k = optKey(n); if(k && !OPT[k]) return false; if(!HIDDEN && under(n, ["45"])) return false; return true; }
function whyNot(n){ var k = optKey(n); if(k && !OPT[k]) return "optional rule " + k + " is switched off"; if(!HIDDEN && under(n, ["45"])) return "it is Hidden Mode play and the game is set to Open Mode"; return ""; }
function tagHtml(n){ var k = optKey(n); return (k ? "<span class='tag opt'>Optional</span>" : "") + (under(n, ["45"]) ? "<span class='tag adv'>Hidden Mode</span>" : "") + (/^ERR/.test(n) ? "<span class='tag'>Errata</span>" : ""); }
function optCount(){ return OPTROOTS.filter(function(k){ return OPT[k]; }).length; }
function gameText(){ return GB[GAME][1]; }
var MODEW = [];
function modeChanged(){ store.set("game", GAME); store.set("hidden", HIDDEN); store.set("opt", OPT); setRules(); drawScSel(); optLabel(); MODEW.forEach(function(f){ try{ f(); }catch(e){} }); }
setRules();
$("mGame").innerHTML = GAMES.map(function(g){ return "<option value='" + g[0] + "'" + (g[0] === GAME ? " selected" : "") + ">" + esc(g[1]) + "</option>"; }).join("");
$("mGame").onchange = function(){ GAME = this.value; $("drawer").hidden = true; modeChanged(); };
function drawScSel(){ var sc = R.filter(function(s){ return /^47\.\d+$/.test(s.n); }), cur = store.get("scen_" + GAME, "");
  $("scSel").innerHTML = "<option value=''>None picked</option>" + sc.map(function(s){ return "<option value='" + s.n + "'>" + esc(s.t) + "</option>"; }).join("");
  $("scSel").value = sc.some(function(s){ return s.n === cur; }) ? cur : ""; }
$("scSel").onchange = function(){ store.set("scen_" + GAME, this.value); if(this.value) openRule(this.value); };
drawScSel();
$("mHidden").checked = HIDDEN; $("mHidden").onchange = function(){ HIDDEN = this.checked; modeChanged(); };
function optLabel(){ $("mOpt").textContent = "Optional rules: " + (optCount() ? optCount() + " of 3 on" : "none"); }
var OPTNAME = {"42": "Overrun", "43": "Close Attack", "44": "Poison Gas"};
$("optG").innerHTML = "<div class='small muted'>Ticked rules count as in play for search, the rule viewer, the turn tracker and Ask.</div>" +
  OPTROOTS.map(function(k){ return "<label class='chk small'><input type='checkbox' data-opt='" + k + "'" + (OPT[k] ? " checked" : "") + "> <span><b>" + k + "</b> " + OPTNAME[k] + " <a href='#' data-read='" + k + "'>read</a></span></label>"; }).join("");
$("optG").addEventListener("change", function(e){ var k = e.target.dataset.opt; if(k){ OPT[k] = e.target.checked; modeChanged(); } });
$("optG").addEventListener("click", function(e){ var a = e.target.closest("[data-read]"); if(a){ e.preventDefault(); $("optDD").open = false; openRule(a.dataset.read); } });
D.addEventListener("click", function(e){ var dd = $("optDD"); if(dd.open && !e.target.closest("#optDD")) dd.open = false; });
optLabel();

/* ---------- rule refs ---------- */
function refA(n, label){ var ok = !!BYN[n]; return "<a class='ref" + (ok ? "" : " dead") + "' data-r='" + esc(n) + "'>" + esc(label || n) + "</a>"; }
function chartA(id, label){ var c = CHB[id]; if(!c) return ""; return "<a class='cref' data-c='" + esc(id) + "'>&#9638; " + esc(label || c.t) + "</a>"; }
function refs(list){ return (list || []).map(function(n){ return refA(n); }).join(" "); }
function linkText(t){
  var h = esc(t);
  /* "rule 6.3.4.1", "see 11.3", "(9.5.2.1, 9.6.1)", "[15.8]", "rules 9.7 and 9.8" */
  h = h.replace(/(\b(?:[Rr]ules?|[Ss]ee|[Cc]ases?|per|under|in|of)\s+|[(\[]\s?|,\s|\band\s|\bor\s)(\d{1,3}(?:\.\d{1,2}){1,5}|\d{1,3}(?=\s?[)\]]))(?![\d:]|\.\d)/g, function(m, pre, n){ var k = n.replace(/\.0$/, ""); return BYN[k] && (n.indexOf(".") > 0 || /rule|case|\(|\[/i.test(pre)) ? pre + refA(k, n) : m; });
  return h;
}
var BOOKN = {vc1: "V Corps Rule Booklet 1", vc2: "V Corps Rule Booklet 2", vcpb: "V Corps Play Booklet", wz: "Würzburg Living Rules", wzpb: "Würzburg Play Booklet", ct: "Charts & Tables Booklet", seq: "Sequences Cards"};
function pageKey(s){ return s.b + "-" + s.p; }
function pageLab(s){ return BOOKN[s.b] + ", PDF p." + s.p; }
D.addEventListener("click", function(e){
  var a = e.target.closest("a.ref"); if(a && a.dataset.r){ e.preventDefault(); openRule(a.dataset.r); return; }
  var c = e.target.closest("a.cref,[data-c]"); if(c && c.dataset.c){ e.preventDefault(); openChart(c.dataset.c); return; }
  var pg = e.target.closest("[data-page]"); if(pg){ e.preventDefault(); openPage(pg.dataset.page); return; }
});

/* ---------- tabs ---------- */
var TABS = {}, built = {};
function show(tab){
  if(!$("p-" + tab)) tab = "turn";
  Array.prototype.forEach.call(D.querySelectorAll("#tabs button"), function(b){ b.setAttribute("aria-selected", b.dataset.tab === tab ? "true" : "false"); });
  Array.prototype.forEach.call(D.querySelectorAll(".panel"), function(p){ p.hidden = p.id !== "p-" + tab; });
  if(!built[tab] && TABS[tab]){ built[tab] = 1; TABS[tab]($("p-" + tab)); }
  store.set("tab", tab); window.scrollTo(0, 0);
}
$("tabs").addEventListener("click", function(e){ var b = e.target.closest("button"); if(b) show(b.dataset.tab); });

/* ---------- header die + dice log ---------- */
var LOG = [];
function logRoll(what, val){ LOG.unshift({t: new Date().toLocaleTimeString([], {hour: "2-digit", minute: "2-digit", second: "2-digit"}), w: what, v: val}); LOG = LOG.slice(0, 80); var l = $("diceLog"); if(l) l.innerHTML = logHtml(); }
function logHtml(){ return LOG.length ? LOG.map(function(x){ return "<div><span class='muted'>" + x.t + "</span> &nbsp;" + esc(x.w) + ": <b>" + esc(x.v) + "</b></div>"; }).join("") : "<span class='muted'>No rolls yet.</span>"; }
function spin(el, v){ el.textContent = v; el.classList.remove("roll"); void el.offsetWidth; el.classList.add("roll"); }
$("hdrDie").addEventListener("click", function(){ var v = d10(); spin($("hdrDieVal"), v); logRoll("1d10", v); });

/* ---------- drawer: rule text ---------- */
var HIST = [];
function kids(n){ var out = [], s = BYN[n]; if(!s) return out; for(var i = s.i + 1; i < R.length; i++){ var k = R[i]; if(k.n.indexOf(n + ".") !== 0) break; out.push(k); } return out; }
function paraHtml(p, i, s){ var c = []; if(/^(Example|EXAMPLE|Design Note|Designer'?s [Nn]ote|Player Note|Note:|NOTE|Play [Nn]ote|Picture #)/.test(p)) c.push("ex"); if(s && s.chg && s.chg.indexOf(i) >= 0) c.push("chg"); return "<p" + (c.length ? " class='" + c.join(" ") + "'" : "") + ">" + linkText(p) + "</p>"; }
function sectionHtml(s, deep){
  var h = "<div class='rt'>" + s.x.map(function(p, i){ return paraHtml(p, i, s); }).join("");
  var ks = kids(s.n);
  if(ks.length){
    if(deep) ks.forEach(function(k){ h += "<div class='sub'><h4>" + refA(k.n) + " " + esc(k.t) + (inPlay(k.n) ? "" : " <span class='tag'>not in play</span>") + "</h4>" + k.x.map(function(p, i){ return paraHtml(p, i, k); }).join("") + "</div>"; });
    else h += "<h4>Sections</h4><ul>" + ks.filter(function(k){ return k.n.split(".").length === s.n.split(".").length + 1; }).map(function(k){ return "<li>" + refA(k.n) + " " + esc(k.t) + "</li>"; }).join("") + "</ul>";
  }
  return h + "</div>";
}
function chartsFor(n){ return CH.filter(function(c){ return c.r.some(function(r){ return r === n || n.indexOf(r + ".") === 0; }); }); }
function openRule(n, noHist){
  var s = BYN[n]; if(!s) return;
  var cur = $("drawer").dataset.n; if(!noHist && cur && cur !== n && !$("drawer").hidden) HIST.push(cur);
  $("drawer").dataset.n = n; $("drTitle").textContent = (/^ERR/.test(s.n) ? "" : s.n + " ") + s.t + " · " + gameText();
  var parent = /^\d/.test(s.n) && s.n.indexOf(".") > 0 ? s.n.replace(/\.\d+$/, "") : null, deep = kids(n).length <= 14;
  $("drBody").innerHTML = "<div class='row small' style='margin-bottom:6px'>" + (parent ? "Up: " + refA(parent, parent + " " + (BYN[parent] ? BYN[parent].t : "")) : "") +
    " <a class='cref' data-page='" + pageKey(s) + "'>" + pageLab(s) + "</a>" + chartsFor(n).map(function(c){ return chartA(c.id); }).join("") + tagHtml(n) + "</div>" +
    (inPlay(n) ? "" : "<div class='banner'>Not in play: " + esc(whyNot(n)) + ".</div>") +
    (s.err ? "<div class='errbox'><b>Scenario errata (Würzburg Living Rules, Nov 2026)</b> " + refA("ERR-S", "all scenario errata") + s.err.map(function(p){ return "<div>" + linkText(p) + "</div>"; }).join("") + "</div>" : "") + (s.chg ? "<div class='small muted'>Red-bar paragraphs are printed in red in the Living Rules: material changes from the original Würzburg booklet.</div>" : "") + sectionHtml(s, deep);
  $("drBack").hidden = !HIST.length; $("drawer").hidden = false; $("drBody").scrollTop = 0;
}
$("drClose").addEventListener("click", function(){ $("drawer").hidden = true; HIST = []; });
$("drBack").addEventListener("click", function(){ var n = HIST.pop(); if(n) openRule(n, true); });

/* ---------- floating image viewer (charts and page scans): drag, resize, zoom; scrolls vertically ---------- */
var V = {s: 1, list: null, idx: 0, fit: true, built: null};
var PGMAX = {}, PGNAME = {}, PGSZ = {};
Object.keys(BK).forEach(function(k){ PGMAX[k] = BK[k].n; PGNAME[k] = BOOKN[k] + ", page "; PGSZ[k] = [BK[k].w, BK[k].h]; });
function pad3(n){ return n < 10 ? "00" + n : n < 100 ? "0" + n : "" + n; }
function pad2(n){ return n < 10 ? "0" + n : "" + n; }
function vImgs(){ return V.list ? Array.prototype.slice.call($("vPages").children) : [$("vImg")]; }
function vNat(){ if(V.list) return PGSZ[V.list]; var im = $("vImg"); return im.naturalWidth ? [im.naturalWidth, im.naturalHeight] : null; }
function vApply(){ var n = vNat(); if(!n) return; var w = Math.round(n[0] * V.s);
  vImgs().forEach(function(im){ im.style.width = w + "px"; if(V.list) im.style.height = Math.round(w * PGSZ[V.list][1] / PGSZ[V.list][0]) + "px"; else im.style.height = "auto"; }); }
/* fit to WIDTH, never the whole image: tall charts scroll vertically */
function vFitZ(){ var b = $("vBody"), n = vNat(); return Math.min(V.list ? 2 : 1.5, (b.clientWidth - (V.list ? 12 : 4)) / n[0]); }
function vFit(){ if(!vNat()) return; var b = $("vBody"), top = V.list ? curPageFrac() : null; V.s = vFitZ(); V.fit = true; vApply(); if(top) b.scrollTop = pageTop(top[0]) + top[1] * pageH(); }
function vZoom(f, cx, cy){ var b = $("vBody"); if(!vNat()) return; V.fit = false;
  var px = cx == null ? b.clientWidth / 2 : cx, py = cy == null ? b.clientHeight / 2 : cy;
  var ux = (b.scrollLeft + px) / V.s, uy = (b.scrollTop + py) / V.s, ns = Math.max(.1, Math.min(8, V.s * f));
  V.s = ns; vApply(); b.scrollLeft = ux * ns - px; b.scrollTop = uy * ns - py; }
function vPlace(){ var w = $("viewer"); if(w.dataset.placed) return; var ww = Math.min(900, innerWidth - 16), hh = Math.min(Math.round(innerHeight * .76), innerHeight - 16);
  w.style.width = ww + "px"; w.style.height = hh + "px"; w.style.left = Math.max(8, (innerWidth - ww) / 2) + "px"; w.style.top = Math.max(8, (innerHeight - hh) / 4) + "px"; w.dataset.placed = 1; }
function vMode(pages){ $("vImg").hidden = pages; $("vPages").hidden = !pages; $("vBody").classList.toggle("pages", pages); $("vPrev").hidden = $("vNext").hidden = !pages; }
function vOpen(src, title, foot){ vPlace(); V.fit = true; V.list = null; vMode(false); var im = $("vImg"); im.onload = function(){ vFit(); $("vBody").scrollTop = 0; $("vBody").scrollLeft = 0; }; im.src = src; $("vTitle").textContent = title; $("vFoot").innerHTML = foot || ""; $("viewer").hidden = false; if(im.complete && im.naturalWidth) vFit(); }
function openChart(id){ var c = CHB[id]; if(!c) return; vOpen("charts/" + id + ".webp", c.t, (c.r.length ? "Rules: " + refs(c.r) : "") + " <span class='muted small'>Scroll for more. Ctrl+wheel or pinch to zoom.</span>"); }
function pageH(){ return Math.round(PGSZ[V.list][0] * V.s * PGSZ[V.list][1] / PGSZ[V.list][0]) + 8; }
function pageTop(i){ var k = $("vPages").children[i - 1]; return k ? k.offsetTop : 0; }
function curPageFrac(){ var b = $("vBody"), h = pageH(), t = b.scrollTop + 1, i = Math.min(PGMAX[V.list], Math.floor(t / h) + 1); return [i, (t - pageTop(i)) / h]; }
function pageTitle(){ $("vTitle").textContent = PGNAME[V.list] + V.idx + " of " + PGMAX[V.list]; }
function openPage(key){ var m = /^([a-z0-9]+)-(\d+)$/.exec(key); if(!m || !PGMAX[m[1]]) return;
  vPlace(); var list = m[1], max = PGMAX[list], pg = Math.max(1, Math.min(max, +m[2]));
  if(V.built !== list){ var h = ""; for(var i = 1; i <= max; i++) h += "<img loading='lazy' decoding='async' alt='" + PGNAME[list] + i + "' data-pg='" + i + "' src='pages/" + list + "-" + pad3(i) + ".webp'>"; $("vPages").innerHTML = h; V.built = list; }
  V.list = list; V.idx = pg; vMode(true); $("vFoot").innerHTML = "<span class='muted'>Scroll on through the whole book. Ctrl+wheel or pinch to zoom.</span>"; $("viewer").hidden = false;
  V.s = vFitZ(); V.fit = true; vApply(); pageTitle(); $("vBody").scrollLeft = 0; $("vBody").scrollTop = pageTop(pg); }
function gotoPage(d){ if(!V.list) return; V.idx = Math.max(1, Math.min(PGMAX[V.list], curPageFrac()[0] + d)); $("vBody").scrollTop = pageTop(V.idx); pageTitle(); }
$("vPrev").onclick = function(){ gotoPage(-1); }; $("vNext").onclick = function(){ gotoPage(1); };
$("vBody").addEventListener("scroll", function(){ if(!V.list) return; var i = curPageFrac()[0]; if(i !== V.idx){ V.idx = i; pageTitle(); } }, {passive: true});
$("vClose").onclick = function(){ $("viewer").hidden = true; $("vImg").removeAttribute("src"); };
$("vFit").onclick = vFit; $("vIn").onclick = function(){ vZoom(1.4); }; $("vOut").onclick = function(){ vZoom(1 / 1.4); };
$("vFoot").addEventListener("click", function(e){ if(e.target.closest("a.ref")) $("viewer").hidden = true; });
(function(){
  var b = $("vBody"), pts = {}, pan = null, pinch = null;
  b.addEventListener("wheel", function(e){ if(!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); var r = b.getBoundingClientRect(); vZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, {passive: false});
  b.addEventListener("pointerdown", function(e){ pts[e.pointerId] = e; var p = Object.keys(pts).map(function(k){ return pts[k]; });
    if(p.length === 2){ pinch = Math.hypot(p[0].clientX - p[1].clientX, p[0].clientY - p[1].clientY); pan = null; return; }
    if(e.pointerType === "mouse"){ pan = {x: e.clientX, y: e.clientY, l: b.scrollLeft, t: b.scrollTop}; try{ b.setPointerCapture(e.pointerId); }catch(er){} b.style.cursor = "grabbing"; } });
  b.addEventListener("pointermove", function(e){ if(pts[e.pointerId]) pts[e.pointerId] = e; var p = Object.keys(pts).map(function(k){ return pts[k]; });
    if(pinch && p.length === 2){ var d = Math.hypot(p[0].clientX - p[1].clientX, p[0].clientY - p[1].clientY), r = b.getBoundingClientRect(); if(d > 0){ vZoom(d / pinch, (p[0].clientX + p[1].clientX) / 2 - r.left, (p[0].clientY + p[1].clientY) / 2 - r.top); pinch = d; } return; }
    if(pan){ b.scrollLeft = pan.l - (e.clientX - pan.x); b.scrollTop = pan.t - (e.clientY - pan.y); } });
  function up(e){ delete pts[e.pointerId]; if(Object.keys(pts).length < 2) pinch = null; pan = null; b.style.cursor = ""; }
  b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
  b.addEventListener("dblclick", function(e){ var r = b.getBoundingClientRect(); vZoom(2, e.clientX - r.left, e.clientY - r.top); });
  window.addEventListener("resize", function(){ if(!$("viewer").hidden && V.fit) vFit(); });
  if(window.ResizeObserver) new ResizeObserver(function(){ if(!$("viewer").hidden && V.fit) vFit(); }).observe(b);
  var w = $("viewer"), hd = w.querySelector(".vh"), dr = null, rs = null;
  hd.addEventListener("pointerdown", function(e){ if(e.target.closest("button,a")) return; dr = {x: e.clientX, y: e.clientY, l: w.offsetLeft, t: w.offsetTop}; try{ hd.setPointerCapture(e.pointerId); }catch(er){} });
  hd.addEventListener("pointermove", function(e){ if(!dr) return; w.style.left = Math.min(innerWidth - 80, Math.max(80 - w.offsetWidth, dr.l + e.clientX - dr.x)) + "px"; w.style.top = Math.min(innerHeight - 40, Math.max(0, dr.t + e.clientY - dr.y)) + "px"; });
  hd.addEventListener("pointerup", function(){ dr = null; }); hd.addEventListener("pointercancel", function(){ dr = null; });
  var g = $("vGrip");
  g.addEventListener("pointerdown", function(e){ e.stopPropagation(); rs = {x: e.clientX, y: e.clientY, w: w.offsetWidth, h: w.offsetHeight}; try{ g.setPointerCapture(e.pointerId); }catch(er){} });
  g.addEventListener("pointermove", function(e){ if(!rs) return; w.style.width = Math.max(240, rs.w + e.clientX - rs.x) + "px"; w.style.height = Math.max(170, rs.h + e.clientY - rs.y) + "px"; });
  g.addEventListener("pointerup", function(){ rs = null; }); g.addEventListener("pointercancel", function(){ rs = null; });
  D.addEventListener("keydown", function(e){ if(e.key === "Escape"){ if(!$("viewer").hidden) $("vClose").click(); else if(!$("drawer").hidden) $("drClose").click(); } });
})();
function confirmBox(msg){ try{ return window.confirm(msg); }catch(e){ return true; } }
function pillOut(ok, txt){ return "<span class='pill' style='font-size:.85rem;" + (ok === true ? "background:var(--good);color:#fff;border-color:var(--good)" : ok === false ? "background:var(--bad);color:#fff;border-color:var(--bad)" : "background:var(--warn);color:#fff;border-color:var(--warn)") + "'>" + txt + "</span>"; }

/* =================== TURN: Sequence of Play, Activation Cycle, Operation Cycles (Sequences Cards 1-2) =================== */
function stepOK(x){ if(x.opt && !OPT[x.opt]) return false; if(x.hid && !HIDDEN) return false; return true; }
function whoPill(w){ return w === "wp" ? "<span class='pill wp who'>WP</span>" : w === "nato" ? "<span class='pill nato who'>NATO</span>" : ""; }
TABS.turn = function(el){
  var P = SOP.phases, SG = SOP.segments, OPS = SOP.ops;
  var st = store.get("turn", {gt: 1, stage: 0, done: {}, seg: 0, segdone: {}, op: "hasty", opdone: [], cyc: 1, init: null});
  function save(){ store.set("turn", st); }
  function segs(){ return SG.filter(function(s){ return stepOK(s); }); }
  function list(items, key, dmap){
    var done = dmap[key] || [], h = "<ul class='steps'>";
    items.forEach(function(x, i){ if(!stepOK(x)) return; var ck = done.indexOf(i) >= 0;
      h += "<li class='" + (ck ? "chk" : "") + "'><input type='checkbox' data-k='" + key + "' data-i='" + i + "'" + (ck ? " checked" : "") + " aria-label='done'><div><div class='st'>" + whoPill(x.who) +
        (x.opt ? "<span class='pill opt who'>optional " + x.opt + "</span>" : "") + (x.hid ? "<span class='pill who'>Hidden Mode</span>" : "") + linkText(x.t) + "</div><div class='tools'>" + refs(x.r) +
        (x.dice === "init" ? " <button class='btn sm' data-init='1'>Roll initiative</button> <span data-out='init'>" + (st.init ? esc(st.init) : "") + "</span>" : "") + "</div></div></li>"; });
    return h + "</ul>";
  }
  function opCard(){
    var ops = OPS.filter(function(o){ return stepOK(o); }), O = OPS.filter(function(o){ return o.id === st.op; })[0];
    if(!O || !stepOK(O)){ O = ops[0]; st.op = O.id; }
    var h = "<div class='card'><h2>Operation cycle " + refs(O.r) + " " + chartA(O.c, "card") + " " + chartA("operations-summary-chart", "Operations Summary") + "</h2><div class='opsel'>" +
      ops.map(function(o){ return "<button class='btn sm" + (o.id === O.id ? " on" : "") + "' data-op='" + o.id + "'>" + esc(o.name) + "</button>"; }).join("") + "</div>";
    if(GAME === "WZ" && O.id === "close") h += "<div class='banner'>Würzburg Living Rules (Nov 2026): a Close Attack is a variant of an <b>Assault</b>, not a Hasty Attack, and masked units can't take part " + refA("43") + " " + refA("43.1") + ". The Sequences Card still prints the old Hasty Attack wording.</div>";
    if(GAME === "WZ" && O.id === "hasty") h += "<div class='banner'>Würzburg Living Rules: leg and motorized (truck) infantry can't take part in Hasty Attacks " + refA("13.3.1") + ".</div>";
    h += "<ul class='steps'>";
    O.steps.forEach(function(x, i){ var ck = st.opdone.indexOf(i) >= 0;
      h += "<li class='" + (ck ? "chk" : "") + "'><input type='checkbox' data-op-i='" + i + "'" + (ck ? " checked" : "") + " aria-label='done'><div><div class='st'><b>" + esc(x[0]) + ".</b> " + linkText(x[1]) + "</div><div class='tools'>" + refs(x[2]) +
        (/Fire Step|Point-Blank/.test(x[0]) ? " <button class='btn sm' data-go='fire'>Fire combat calculator</button>" : "") + "</div></div></li>"; });
    return h + "</ul><div class='row'><button class='btn sm' id='opClear'>Clear this operation</button></div></div>";
  }
  function render(){
    var S = P[st.stage];
    var h = "<div class='card'><div class='turnbar'><span class='big'>Game Turn " + st.gt + "</span>" +
      "<button class='btn sm' id='gtMinus'>&minus;</button><button class='btn sm' id='gtPlus'>+</button>" +
      "<span class='spacer'></span><span class='small muted'>" + esc(gameText()) + " · " + (HIDDEN ? "Hidden Mode" : "Open Mode") + "</span></div>" +
      "<div class='rail'>" + P.map(function(s, i){ return "<button data-st='" + i + "' class='" + (i === st.stage ? "on" : i < st.stage ? "done" : "") + "'><b>" + (i + 1) + "</b><span>" + esc(s.name.replace(/ Phase$/, "").replace("Warsaw Pact", "WP")) + "</span></button>"; }).join("") + "</div></div>";
    h += "<div class='card'><h2>" + esc(S.name) + " " + refs(S.r) + "</h2>" + (S.note ? "<p class='small muted'>" + esc(S.note) + "</p>" : "") +
      "<div>" + (S.c || []).map(function(c){ return chartA(c); }).join("") + "</div>" + list(S.steps, S.id, st.done);
    h += "<div class='row' style='margin-top:12px'><button class='btn' id='stPrev'" + (st.stage === 0 && st.gt === 1 ? " disabled" : "") + ">&larr; Back</button><span class='spacer'></span>" +
      "<button class='btn primary' id='stNext'>" + (st.stage === P.length - 1 ? "Start turn " + (st.gt + 1) + " &rarr;" : "Next: " + esc(P[st.stage + 1].name) + " &rarr;") + "</button></div></div>";
    if(S.cycle){
      var ss = segs(); if(st.seg >= ss.length) st.seg = 0; var G = ss[st.seg];
      h += "<div class='card'><div class='turnbar'><h2 style='margin:0'>Activation Cycle " + st.cyc + " " + refA("10") + " " + chartA("activation-cycle-summary", "card") + "</h2><span class='spacer'></span><button class='btn sm' id='cycNew'>Next Activation Cycle</button></div>" +
        "<div class='rail'>" + ss.map(function(s, i){ return "<button data-seg='" + i + "' class='" + (i === st.seg ? "on" : i < st.seg ? "done" : "") + "'><b>" + (i + 1) + "</b><span>" + esc(s.name.replace(/ Segment$/, "")) + "</span></button>"; }).join("") + "</div>" +
        "<h3>" + esc(G.name) + " " + refs(G.r) + " " + (G.c || []).map(function(c){ return chartA(c); }).join("") + "</h3>" + list(G.steps, G.id, st.segdone) +
        "<div class='row'><button class='btn sm' id='segPrev'" + (st.seg ? "" : " disabled") + ">&larr; Segment</button><span class='spacer'></span>" + (st.seg < ss.length - 1 ? "<button class='btn sm primary' id='segNext'>Next: " + esc(ss[st.seg + 1].name) + " &rarr;</button>" : "<button class='btn sm primary' id='cycNew2'>Cycle done: next Activation Cycle &rarr;</button>") + "</div>" +
        "<p class='small muted'>Eligible in a WP division's cycle: the division, its superior army / front base, independent regiments attached to it " + refs(["7.1.2", "12.5.2", "12.5.3"]) + ". In a NATO brigade's cycle: the brigade, the superior division and corps bases, independent battalions attached to it " + refs(["7.2.1", "12.8.1", "12.8.2", "12.8.3"]) + ".</p></div>";
      if(G.ops) h += opCard();
    }
    if(S.id === "res") h += opCard();
    h += "<div class='card small muted'>The Sequences Cards are the same for V Corps and Würzburg. Tick steps as you go; the tracker remembers where you are on this device. Hidden Mode steps show only with Hidden Mode on; optional-rule steps hide when that rule is off. " +
      "<a class='cref' data-page='seq-1'>Sequences Card scans</a> <button class='btn sm' id='turnReset'>Reset tracker</button></div>";
    el.innerHTML = h;
  }
  el.addEventListener("click", function(e){
    var t = e.target.closest("button,input"); if(!t) return;
    if(t.dataset.st != null){ st.stage = +t.dataset.st; save(); render(); return; }
    if(t.dataset.seg != null){ st.seg = +t.dataset.seg; save(); render(); return; }
    if(t.dataset.op){ if(st.op !== t.dataset.op){ st.op = t.dataset.op; st.opdone = []; } save(); render(); return; }
    if(t.id === "gtMinus"){ st.gt = Math.max(1, st.gt - 1); save(); render(); return; }
    if(t.id === "gtPlus"){ st.gt++; save(); render(); return; }
    if(t.id === "stNext"){ if(st.stage < P.length - 1) st.stage++; else { st.stage = 0; st.gt++; st.done = {}; st.cyc = 1; st.seg = 0; st.segdone = {}; st.opdone = []; st.init = null; } save(); render(); window.scrollTo(0, 0); return; }
    if(t.id === "stPrev"){ if(st.stage > 0) st.stage--; else if(st.gt > 1){ st.gt--; st.stage = P.length - 1; } save(); render(); return; }
    if(t.id === "segNext"){ st.seg++; save(); render(); return; }
    if(t.id === "segPrev"){ st.seg = Math.max(0, st.seg - 1); save(); render(); return; }
    if(t.id === "cycNew" || t.id === "cycNew2"){ st.cyc++; st.seg = 0; st.segdone = {}; st.opdone = []; save(); render(); return; }
    if(t.id === "opClear"){ st.opdone = []; save(); render(); return; }
    if(t.id === "turnReset"){ if(confirmBox("Reset the turn tracker to turn 1?")){ st = {gt: 1, stage: 0, done: {}, seg: 0, segdone: {}, op: "hasty", opdone: [], cyc: 1, init: null}; save(); render(); } return; }
    if(t.dataset.go){ show(t.dataset.go); return; }
    if(t.dataset.init){ var v = d10(); st.init = "Rolled " + v + ": " + (v % 2 ? "WP" : "NATO") + " has the initiative"; save(); logRoll("Initiative", v + " (" + (v % 2 ? "WP" : "NATO") + ")");
      Array.prototype.forEach.call(el.querySelectorAll("[data-out='init']"), function(o){ o.textContent = st.init; }); return; }
    if(t.type === "checkbox" && t.dataset.k){ var m = st.stage >= 0 && P.some(function(p){ return p.id === t.dataset.k; }) ? st.done : st.segdone, d = m[t.dataset.k] = m[t.dataset.k] || [], i = +t.dataset.i, k = d.indexOf(i);
      if(t.checked && k < 0) d.push(i); if(!t.checked && k >= 0) d.splice(k, 1); save(); t.closest("li").classList.toggle("chk", t.checked); return; }
    if(t.type === "checkbox" && t.dataset.opI != null){ var j = +t.dataset.opI, q = st.opdone.indexOf(j); if(t.checked && q < 0) st.opdone.push(j); if(!t.checked && q >= 0) st.opdone.splice(q, 1); save(); t.closest("li").classList.toggle("chk", t.checked); }
  });
  render(); MODEW.push(render);
};

/* =================== FIRE COMBAT (18.2, 18.3, 23.1, 23.2, 23.3) =================== */
function hitMod(d){ return d <= 1 ? -3 : d === 2 ? -2 : d <= 4 ? -1 : d <= 6 ? 0 : d <= 8 ? 1 : d === 9 ? 2 : 3; }
var MULT = [["1", "×1 (no effect)"], ["2", "×2 (D, doubled)"], ["0.5", "×½ (H, halved)"], ["0.25", "×¼ (Q, quartered)"], ["0.125", "×⅛ (H + Q)"], ["4", "×4 (D + D)"], ["0", "Prohibited (P / N/A)"]];
TABS.fire = function(el){
  var st = store.get("fire", {kind: "off", att: [{n: "Unit 1", a: 4, s: 3, m: "1"}], def: [{n: "Defender 1", d: 3, s: 2}], die: "", retreat: false});
  function save(){ store.set("fire", st); }
  function sel(v, attrs){ return "<select " + attrs + ">" + MULT.map(function(o){ return "<option value='" + o[0] + "'" + (o[0] === String(v) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"; }
  function render(){
    var strike = st.kind === "strike";
    var h = "<div class='grid'><div class='card'><h2>Firing units " + refA("18.2") + " " + chartA("fire-effects-chart", "Fire Effects") + chartA("combat-results-table", "CRT") + "</h2>" +
      "<div class='row'><label class='f'>Type of fire<select id='fKind'>" + [["off", "Offensive Fire"], ["def", "Defensive Fire"], ["inf", "Infiltration Fire"], ["ret", "Retreat Fire"], ["pb", "Point-Blank Fire (Overrun / Close Attack)"], ["strike", "Fire Strike"]].map(function(o){ return "<option value='" + o[0] + "'" + (o[0] === st.kind ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label></div>" +
      "<table class='calc'><tr><th>Unit</th><th>Attack</th><th>Steps</th><th>Fire Effects</th><th></th></tr>" +
      st.att.map(function(u, i){ return "<tr><td><input data-a='n' data-i='" + i + "' value='" + esc(u.n) + "' style='width:110px'></td><td><input type='number' min='0' step='0.5' data-a='a' data-i='" + i + "' value='" + u.a + "'></td><td><input type='number' min='0' data-a='s' data-i='" + i + "' value='" + u.s + "'></td><td>" + sel(u.m, "data-a='m' data-i='" + i + "'") + "</td><td><button class='btn sm' data-delA='" + i + "'>&times;</button></td></tr>"; }).join("") +
      "</table><div class='row' style='margin-top:6px'><button class='btn sm' id='addA'>+ Firing unit</button></div>" +
      "<p class='small muted'>Basic Fire Strength = Attack Strength × steps (artillery, air and helicopter units: their Fire Strength). Pick the combined Fire Effects multiplier from the Fire Effects Chart; effects are cumulative" + (st.kind === "pb" ? ". Point-Blank Fire is at <b>double</b> Fire Strength: include the ×2" : "") + (strike ? ". Fire Strikes use the Indirect and Air &amp; AH columns" : "") + ".</p></div>";
    h += "<div class='card'><h2>Target hex " + refA(strike ? "23.2" : "18.3") + "</h2><table class='calc'><tr><th>Unit</th><th>Adj. Defense</th><th>Steps</th><th></th></tr>" +
      st.def.map(function(u, i){ return "<tr><td><input data-d='n' data-i='" + i + "' value='" + esc(u.n) + "' style='width:110px'></td><td><input type='number' min='0' data-d='d' data-i='" + i + "' value='" + u.d + "'></td><td><input type='number' min='0' data-d='s' data-i='" + i + "' value='" + u.s + "'></td><td><button class='btn sm' data-delD='" + i + "'>&times;</button></td></tr>"; }).join("") +
      "</table><div class='row' style='margin-top:6px'><button class='btn sm' id='addD'>+ Defending unit</button>" + (st.kind === "off" ? "<label class='chk'><input type='checkbox' id='fRet'" + (st.retreat ? " checked" : "") + "> Defender elects to retreat " + refA("18.3.2") + "</label>" : "") + "</div>" +
      "<p class='small muted'>Adjusted Defense Strength per the Terrain Effects Chart and the Fire Effects Chart defense modifiers. " + chartA("terrain-effects-chart", "TEC") + "</p></div></div>";
    h += "<div class='card'><h2>Resolve</h2><div class='row'><label class='f'>Die roll (1-10, blank = roll)<input type='number' min='1' max='10' id='fDie' value='" + esc(st.die) + "'></label><button class='btn primary' id='fRoll'>Roll d10 and resolve</button><button class='btn' id='fCalc'>Resolve with this roll</button></div><div id='fOut' style='margin-top:10px'></div></div>";
    el.innerHTML = h;
  }
  function resolve(die){
    var strike = st.kind === "strike", tot = 0, lines = [];
    st.att.forEach(function(u){ var b = num(u.a) * num(u.s), m = num(u.m, 1); tot += b * m; lines.push(esc(u.n) + ": " + fr(num(u.a)) + " × " + num(u.s) + " = " + fr(b) + (m !== 1 ? " × " + fr(m) + " = " + fr(b * m) : "")); });
    var total = Math.floor(tot + 1e-9), eff = Math.floor(total / 2), hm = hitMod(die), hits = Math.max(0, eff + hm);
    var h = "<div class='small'>" + lines.join("<br>") + "</div><p>Total Fire Strength <b>" + total + "</b> (from " + fr(tot) + ", round down) → Effective Fire Strength <b>" + eff + "</b> (÷2, round down). " +
      "Die <span class='die'>" + die + "</span> Hit Modifier <b>" + sgn(hm) + "</b> → <span class='pill' style='font-size:1rem'>Hit Total " + hits + "</span></p>";
    var units = st.def.map(function(u){ return {n: u.n, d: num(u.d), s: Math.max(0, Math.round(num(u.s))), lost: 0}; }).filter(function(u){ return u.s > 0; });
    var bal = hits, log = [];
    if(st.kind === "off" && st.retreat && units.length){ var sd = Math.max.apply(null, units.map(function(u){ return u.d; })); bal = Math.max(0, bal - sd); log.push("Retreat elected: subtract the strongest unit's Adjusted Defense Strength " + sd + " → balance " + bal + " " + refA("18.3.2")); }
    var guard = 0;
    while(units.some(function(u){ return u.s > 0; }) && guard++ < 200){
      var live = units.filter(function(u){ return u.s > 0; });
      var tgtD = strike ? Math.min.apply(null, live.map(function(u){ return u.d; })) : Math.max.apply(null, live.map(function(u){ return u.d; }));
      if(bal < tgtD) break;
      var cands = live.filter(function(u){ return u.d === tgtD; }), u = cands[0];
      u.s--; u.lost++; bal -= u.d;
      log.push((cands.length > 1 ? "Tie at " + tgtD + " (attacker chooses): " : "") + esc(u.n) + " loses a step (" + (strike ? "weakest" : "strongest") + ", ADS " + u.d + ") → balance " + bal + (u.s ? "" : ", eliminated"));
    }
    h += "<h3>Step losses " + refA(strike ? "23.2" : "18.3") + "</h3>" + (log.length ? "<ol class='small'>" + log.map(function(x){ return "<li>" + x + "</li>"; }).join("") + "</ol>" : "<p class='small'>No step losses.</p>") +
      "<p class='small'>Leftover Hits: " + bal + " (ignored).</p>";
    if(strike){ var dis = units.filter(function(u){ return u.s > 0 && u.d <= hits; }); h += "<p class='small'><b>Disruption " + refA("23.3") + ":</b> " + (dis.length ? dis.map(function(u){ return esc(u.n); }).join(", ") + " get a Disrupted Marker (ADS ≤ " + hits + " original Hits)." : "no surviving unit is disrupted.") + " " + chartA("disruption-effects-chart", "Disruption Effects") + "</p>"; }
    else h += "<p class='small muted'>Attacker breaks ties unless a covering unit applies " + refA("18.4") + "; see the 18.3.5.5 exception. The calculator takes the first tied unit: swap the order if the attacker picks another.</p>";
    if(st.kind === "off" && st.retreat) h += "<p class='small'>Then retreat the defenders in the Retreat Step " + refA("18.4") + " " + chartA("retreat-priorities-chart", "Retreat Priorities") + "; Retreat Fire if they enter an EZOC " + refA("18.9") + ".</p>";
    $("fOut").innerHTML = h; logRoll("Fire combat d10", die + " → " + hits + " hits");
  }
  el.addEventListener("input", function(e){ var t = e.target, i = +t.dataset.i;
    if(t.dataset.a){ st.att[i][t.dataset.a] = t.dataset.a === "n" || t.dataset.a === "m" ? t.value : num(t.value); save(); }
    if(t.dataset.d){ st.def[i][t.dataset.d] = t.dataset.d === "n" ? t.value : num(t.value); save(); }
    if(t.id === "fDie"){ st.die = t.value; save(); } });
  el.addEventListener("change", function(e){ var t = e.target; if(t.id === "fKind"){ st.kind = t.value; save(); render(); } if(t.id === "fRet"){ st.retreat = t.checked; save(); } if(t.dataset.a === "m"){ st.att[+t.dataset.i].m = t.value; save(); } });
  el.addEventListener("click", function(e){ var t = e.target.closest("button"); if(!t) return;
    if(t.id === "addA"){ st.att.push({n: "Unit " + (st.att.length + 1), a: 4, s: 1, m: "1"}); save(); render(); }
    if(t.id === "addD"){ st.def.push({n: "Defender " + (st.def.length + 1), d: 3, s: 1}); save(); render(); }
    if(t.dataset.dela != null){ st.att.splice(+t.dataset.dela, 1); save(); render(); }
    if(t.dataset.deld != null){ st.def.splice(+t.dataset.deld, 1); save(); render(); }
    if(t.id === "fRoll"){ var v = d10(); st.die = ""; save(); resolve(v); }
    if(t.id === "fCalc"){ var d = Math.round(num($("fDie").value, 0)); if(d >= 1 && d <= 10) resolve(d); else { var v2 = d10(); resolve(v2); } }
  });
  render();
};

/* =================== RULES =================== */
var RIDX = null;
function rankRules(q, filt, list){
  var idx = list ? list.map(function(s){ return {s: s, t: (s.n + " " + s.t).toLowerCase(), x: s.x.join(" ").toLowerCase()}; }) : (RIDX || (RIDX = R.map(function(s){ return {s: s, t: (s.n + " " + s.t).toLowerCase(), x: s.x.join(" ").toLowerCase()}; })));
  q = q.toLowerCase(); var words = q.split(/\s+/).filter(function(w){ return w.length > 1 || /\d/.test(w); }), hits = [];
  if(!words.length) return hits;
  idx.forEach(function(e){
    if(filt && !filt(e.s)) return;
    var sc = 0, miss = 0; words.forEach(function(w){ var inT = e.t.indexOf(w) >= 0, c = e.x.split(w).length - 1; if(inT) sc += 10; sc += Math.min(c, 8); if(c === 0 && !inT) miss++; });
    if(miss > Math.floor(words.length / 3)) return; sc -= miss * 6;
    if(e.t.indexOf(q) >= 0) sc += 25; if(e.s.n === q) sc += 100; if(sc > 0) hits.push({e: e, sc: sc});
  });
  hits.sort(function(a, b){ return b.sc - a.sc || a.e.s.i - b.e.s.i; });
  return hits;
}
function resHtml(hits, words){
  return hits.slice(0, 40).map(function(hh){
    var s = hh.e.s, txt = s.x.join(" "), lo = txt.toLowerCase(), i = lo.indexOf(words[0]), sn = i < 0 ? txt.slice(0, 160) : (i > 60 ? "…" : "") + txt.slice(Math.max(0, i - 60), i + 140);
    sn = esc(sn); words.forEach(function(w){ sn = sn.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); });
    return "<div class='res" + (inPlay(s.n) ? "" : " off") + "' data-n='" + s.n + "'><div class='t'>" + s.n + " " + esc(s.t) + tagHtml(s.n) + " <span class='small muted'>p." + s.p + "</span></div><div class='small'>" + sn + "…</div></div>";
  }).join("");
}
function treeHtml(tops, cls){
  return tops.map(function(t){
    return "<details class='ch'" + (cls && cls(t) ? " open" : "") + "><summary class='" + (inPlay(t.n) ? "" : "off") + "'>" + esc((/^ERR/.test(t.n) ? "" : t.n + ". ") + t.t) + tagHtml(t.n) + "</summary><ul>" + [t].concat(kids(t.n)).map(function(k){ var d = k.n.split(".").length - 1; return "<li data-r='" + k.n + "' class='" + (inPlay(k.n) ? "" : "off") + "' style='padding-left:" + (d * 14) + "px'><b>" + k.n + "</b> " + esc(k.t) + "" + "</li>"; }).join("") + "</ul></details>";
  }).join("");
}
TABS.rules = function(el){
  el.innerHTML = "<div class='card'><input type='search' id='rq' placeholder='Search the rules, e.g. infiltration fire, shatter, 18.3.2' autocomplete='off'>" +
    "<div class='row small' style='margin-top:6px'><label class='chk'><input type='checkbox' id='rAll'> Include rules not in play</label><span class='muted' id='rWhich'></span></div><div id='rres' style='margin-top:8px'></div></div>" +
    "<div class='card' id='rtree'></div>";
  function drawTree(){
    var bk = GAME === "VC" ? "<a class='cref' data-page='vc1-1'>Booklet 1 scans</a> <a class='cref' data-page='vc2-1'>Booklet 2 scans</a>" : "<a class='cref' data-page='wz-1'>Page scans</a>";
    $("rtree").innerHTML = "<h2>" + esc(GB[GAME][2]) + " " + bk + "</h2>" + (GAME === "WZ" ? "<p class='small muted'>The 15 Nov 2026 Living Rules: newest and most complete Würzburg book (errata folded in, plus scenario, chart, map and unit errata at the back). Material changes are printed in red in the book and marked with a red bar here.</p>" : "<p class='small muted'>Switch the game at the top to read the Würzburg Living Rules.</p>") +
      treeHtml(R.filter(function(s){ return s.n.indexOf(".") < 0 && !/pb$/.test(s.b); })) + "<p class='small muted'>Scenarios (47), player notes and designer's notes from the Play Booklet are on the Scenarios tab" + (GAME === "VC" ? "; Scenario Play (46) comes from the Play Booklet too." : ". Scenario Play (46) here is the Living Rules version, newer than the Play Booklet's.") + "</p>";
    $("rWhich").textContent = "Searching: " + GB[GAME][2];
  }
  $("rtree").addEventListener("click", function(e){ var li = e.target.closest("li[data-r]"); if(li) openRule(li.dataset.r); });
  var tm = null;
  $("rq").addEventListener("input", function(){ clearTimeout(tm); tm = setTimeout(search, 120); });
  $("rAll").addEventListener("change", search);
  $("rres").addEventListener("click", function(e){ var r = e.target.closest(".res"); if(r) openRule(r.dataset.n); });
  function search(){
    var q = $("rq").value.trim().toLowerCase(), o = $("rres"), all = $("rAll").checked; store.set("rq", q);
    if(q.length < 2){ o.innerHTML = ""; return; }
    var qn = q.replace(/\.$/, "").replace(/\.0$/, ""); if(/^\d{1,2}(\.\d{1,2})*$/.test(qn) && BYN[qn]){ openRule(qn); }
    var hits = rankRules(q, function(s){ return all || inPlay(s.n); }), words = q.split(/\s+/).filter(Boolean);
    o.innerHTML = hits.length ? "<div class='small muted'>" + hits.length + " section" + (hits.length === 1 ? "" : "s") + (all ? "" : " in play") + "</div>" + resHtml(hits, words) : "<p class='muted'>Nothing found" + (all ? "" : " in play") + ". Try fewer words" + (all ? "" : ", or tick Include rules not in play") + ".</p>";
  }
  drawTree(); MODEW.push(drawTree); MODEW.push(search);
  var last = store.get("rq", ""); if(last){ $("rq").value = last; search(); }
};

/* =================== ASK =================== */
var CHAT = [], SAMPLE = null, ABUSY = false;
function apiKey(){ try{ return ["aara", "lbra", "twra", "rsra", "nwra", "trlra", "gcacwra", "gtsra", "ocsra", "bcsra", "aslra"].map(function(p){ return localStorage.getItem(p + ":apikey"); }).filter(Boolean)[0] || ""; }catch(e){ return ""; } }
function mdHtml(t){
  var lines = String(t).split(/\n/), out = [], inL = false;
  function fmt(s){ return s.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>"); }
  lines.forEach(function(l){ var m = l.match(/^\s*[-*•]\s+(.*)$/);
    if(m){ if(!inL){ out.push("<ul>"); inL = true; } out.push("<li>" + fmt(m[1]) + "</li>"); return; }
    if(inL){ out.push("</ul>"); inL = false; } if(l.trim()) out.push("<p>" + fmt(l.replace(/^#+\s*/, "")) + "</p>"); });
  if(inL) out.push("</ul>"); return out.join("");
}
function findChart(q){ q = String(q).toLowerCase(); return CH.filter(function(c){ return c.id === q || c.t.toLowerCase() === q; })[0] || CH.filter(function(c){ return (c.t + " " + c.id).toLowerCase().indexOf(q) >= 0; })[0]; }
function citeChip(c){
  c = String(c).trim(); var m;
  if(BYN[c]) return refA(c);
  if(BYN[c.replace(/\.0$/, "")]) return refA(c.replace(/\.0$/, ""), c);
  if((m = /^chart\s+(.+)$/i.exec(c))){ var ch = findChart(m[1]); if(ch) return chartA(ch.id, ch.t); }
  return null;
}
function answerHtml(text){
  var keep = [];
  var t = esc(String(text)).replace(/\[([^\]\n]{1,90})\]/g, function(m, inner){
    var parts = inner.replace(/&amp;/g, "&").split(/\s*[;,]\s*/), any = false;
    var out = parts.map(function(p){ var h = citeChip(p); if(h){ any = true; return h; } return esc(p); });
    if(!any) return m; keep.push(out.join(" ")); return "\u0001" + (keep.length - 1) + "\u0001";
  });
  return mdHtml(t).replace(/\u0001(\d+)\u0001/g, function(m, i){ return keep[+i]; });
}
function ruleObj(cite, n){
  cite = String(cite || "").trim().replace(/^\[|\]$/g, "");
  var r = BYN[cite.replace(/\.$/, "").replace(/\.0$/, "")];
  if(!r) return {cite: cite, note: "No such case in the " + gameText() + " rules. Use search_rules."};
  var ks = kids(r.n), body = (r.err ? "SCENARIO ERRATA (Living Rules Nov 2026, overrides the Play Booklet): " + r.err.join(" ") + "\n\n" : "") + r.x.map(function(p, i){ return (r.chg && r.chg.indexOf(i) >= 0 ? "[CHANGED] " : "") + p; }).join("\n");
  if(ks.length && ks.length <= 14) body += "\n\n" + ks.map(function(k){ return k.n + " " + k.t + ": " + k.x.join("\n"); }).join("\n\n");
  var o = {cite: r.n, title: r.t, source: pageLab(r), text: body.slice(0, n), subsections: ks.length ? ks.slice(0, 40).map(function(k){ return k.n + " " + k.t + (inPlay(k.n) ? "" : " (not in play)"); }) : undefined,
    charts: chartsFor(r.n).map(function(c){ return c.t; }) };
  if(!inPlay(r.n)) o.note = "NOT IN PLAY: " + whyNot(r.n) + ".";
  return o;
}
function searchAll(q, n){
  var hits = rankRules(q, function(s){ return inPlay(s.n); }).slice(0, n).map(function(h){ return ruleObj(h.e.s.n, 1500); });
  var notInPlay = rankRules(q, function(s){ return !inPlay(s.n); }).slice(0, 3).map(function(h){ return {cite: h.e.s.n, title: h.e.s.t, why: whyNot(h.e.s.n)}; });
  return {rules: hits, not_in_play_matches: notInPlay};
}
function directSample(msgs, opts){
  var key = apiKey(); if(!key) return Promise.reject({code: "no_key", message: "Add your Anthropic API key below first."});
  var model = ($("apiModel") && $("apiModel").value) || "claude-sonnet-5-5";
  var tools = opts.tools.map(function(t){ return {name: t.name, description: t.description, input_schema: t.inputSchema}; });
  var convo = msgs.map(function(m){ return {role: m.role, content: m.content}; }), text = "", rounds = 0;
  function call(){
    return fetch("https://api.anthropic.com/v1/messages", {method: "POST",
      headers: {"content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true"},
      body: JSON.stringify({model: model, max_tokens: 2000, tools: tools, messages: convo})})
    .then(function(r){ return r.json().then(function(j){ if(!r.ok) throw {code: r.status === 429 ? "rate_limited" : "api", message: (j.error && j.error.message) || ("HTTP " + r.status)}; return j; }); })
    .then(function(j){
      var parts = j.content || [], uses = parts.filter(function(c){ return c.type === "tool_use"; });
      text = parts.filter(function(c){ return c.type === "text"; }).map(function(c){ return c.text; }).join("\n").trim() || text;
      if(j.stop_reason !== "tool_use" || !uses.length || ++rounds > 8) return {text: text};
      if(text && opts.onText) opts.onText({text: text});
      convo.push({role: "assistant", content: parts});
      convo.push({role: "user", content: uses.map(function(u){ var t = opts.tools.filter(function(x){ return x.name === u.name; })[0], out;
        try{ out = t ? t.execute(u.input || {}) : {error: "unknown tool"}; }catch(e){ out = {error: String(e && e.message || e)}; }
        return {type: "tool_result", tool_use_id: u.id, content: JSON.stringify(out)}; })});
      return call();
    });
  }
  return call();
}
TABS.ask = function(el){
  el.innerHTML = "<div class='card'><h2>Ask the rules</h2><p class='small muted' id='askInfo'></p><div class='thread' id='askThread'></div>" +
    "<form id='askF'><textarea class='ask' id='askQ' placeholder='Ask a rules question… (Ctrl/Cmd+Enter to send)' aria-label='Your question'></textarea>" +
    "<div class='row' style='margin-top:8px'><button class='btn primary' id='askB'>Ask</button><button type='button' class='btn sm' id='askClr'>New conversation</button>" +
    "<label class='chk'><input type='checkbox' id='askGrump'> Grumpy grognard voice</label></div></form><div class='row' id='askEx' style='margin-top:10px'></div>" +
    "<p class='small muted' id='askNote'></p>" +
    "<details id='apiBox' style='margin-top:8px'><summary class='small' style='cursor:pointer'>Claude API key (needed outside the Claude app)</summary>" +
    "<div class='row' style='margin-top:8px'><label class='f' style='flex:1 1 260px'>Anthropic API key<input type='password' id='apiKey' autocomplete='off' placeholder='sk-ant-...'></label>" +
    "<label class='f'>Model<select id='apiModel'><option value='claude-sonnet-5-5'>Sonnet 5.5 (fast, cheap)</option><option value='claude-opus-5-5'>Opus 5.5 (smartest)</option><option value='claude-haiku-5-5'>Haiku 5.5 (cheapest)</option></select></label>" +
    "<button type='button' class='btn sm' id='apiSave' style='margin-top:14px'>Save</button></div>" +
    "<p class='small muted' id='apiMsg'>Kept only in this browser on this device and sent only to api.anthropic.com. Each question bills your Anthropic account a few cents. A key saved in any of the other rules assistants on this site is reused.</p></details></div>";
  function info(){
    var opts = OPTROOTS.filter(function(k){ return OPT[k]; });
    $("askInfo").innerHTML = "Answers come only from the " + esc(GB[GAME][2]) + " (" + (HIDDEN ? "Hidden" : "Open") + " Mode, optional rules on: " + (opts.length ? opts.join(", ") : "none") + "). Change the game, mode and optional rules at the top.";
    var ex = [(GAME === "VC" ? "What are the special rules for Movement to Contact?" : "What changed in the Race for the Bridges reinforcements?"), "How are Hits absorbed in fire combat, and when can the defender retreat?", "When does Infiltration Fire happen?", "What can react into an Objective hex, and what does it cost NATO?", "How does a regiment shatter?", "Who can observe for a Fire Call?"];
    $("askEx").innerHTML = ex.map(function(q){ return "<button class='pillbtn' type='button' data-q='" + esc(q) + "'>" + esc(q) + "</button>"; }).join(" ");
  }
  info(); MODEW.push(info);
  function draw(){
    $("askThread").innerHTML = CHAT.map(function(m){
      if(m.role === "user") return "<div class='qq'>" + esc(m.content) + "</div>";
      return "<div class='aa rt" + (m.err ? " err" : "") + "'>" + (m.content ? answerHtml(m.content) : "<p class='muted'>Checking the rules…</p>") +
        (m.used && m.used.length ? "<p class='small muted'>Looked up: " + m.used.slice(0, 16).map(function(r){ return citeChip(r) || esc(r); }).join(" ") + "</p>" : "") + "</div>";
    }).join("");
  }
  function ask(){
    var q = $("askQ").value.trim(); if(!q || ABUSY) return;
    if(!SAMPLE && !apiKey()){ $("askNote").textContent = "Add your Anthropic API key below to use Ask here. Everything else works without it."; $("apiBox").open = true; return; }
    var run = SAMPLE || directSample; ABUSY = true; $("askB").disabled = true; $("askQ").value = "";
    CHAT.push({role: "user", content: q}); var ans = {role: "assistant", content: "", used: []}; CHAT.push(ans); draw();
    var opts = OPTROOTS.filter(function(k){ return OPT[k]; }).map(function(k){ return k + " " + (BYN[k] ? BYN[k].t : ""); });
    var tr = store.get("turn", null), g = GB[GAME];
    var brief = "You are the rules referee for Compass Games' Air & Armor series (Bruce Maxwell): grand-tactical NATO vs Warsaw Pact, Cold War gone hot. Game being played: " + g[1] + ". Source: the " + g[2] + "; cite its Cases in square brackets like [18.3.2]." + " The Play Booklet's scenarios (47.x, e.g. [47.3.6.2]), player notes (48), designer's and developer's notes (49-51) and TO&E notes are included." + (GAME === "WZ" ? " Paragraphs prefixed [CHANGED] are material changes printed in red in the Living Rules; Scenario Play (46) comes from the Living Rules (newer than the 2023 Play Booklet); scenario errata from the Living Rules is attached to the 47.x case it amends and overrides the Play Booklet; errata sections are cited as [ERR-S] scenario, [ERR-C] charts & tables, [ERR-M] map, [ERR-U] units." : "") + " Ten-sided die (1-10).\n" +
      "Play mode: " + (HIDDEN ? "Hidden Mode (45.0 applies)" : "Open Mode (45.0 Hidden Mode rules do not apply)") + ". Optional rules in play: " + (opts.length ? opts.join("; ") : "none") + ".\n" +
      (tr ? "Turn tracker: Game Turn " + tr.gt + ".\n" : "") +
      "Charts are images on the Charts tab (shared by V Corps and Würzburg); you cannot read them except the CRT (d10: 1 -3, 2 -2, 3-4 -1, 5-6 0, 7-8 +1, 9 +2, 10 +3), which the app's fire calculator uses. When an answer needs a chart value, name the chart, e.g. [chart Terrain Effects Chart].\n" +
      "Answer ONLY from what your tools return. Search first; search again with other words or case numbers if needed; use get_rule for full text and subsections.\n" +
      "Rules marked NOT IN PLAY don't apply; if the answer needs one, say what to switch on.\n" +
      "Cite each case in square brackets with its exact number. If the rules don't settle it, say so; never invent a ruling.\n" +
      "Text was extracted from the PDFs and may have small glitches (tables, examples with pictures); numbers and wording are the book's.\n" +
      "Format: the ruling in one or two sentences, then short bullets with reasoning and citations. No preamble." +
      ($("askGrump").checked ? "\nVoice: a cantankerous, profane, snarky old grognard, but the ruling and citations stay exact." : "");
    var msgs = CHAT.slice(0, -1).filter(function(x){ return x.content; }).map(function(x, i, arr){ return {role: x.role, content: x.role === "user" && i === arr.length - 1 ? brief + "\n\nQuestion: " + x.content : x.content}; });
    function note(r){ if(r && ans.used.indexOf(r) < 0) ans.used.push(r); }
    var tools = [
      {name: "search_rules", description: "Search the Air & Armor rules in play for the game being played by words or case number. Returns up to 8 cases (cite, title, text, subsections, charts, notes) and cases that matched but are not in play.",
        inputSchema: {type: "object", properties: {query: {type: "string"}}, required: ["query"]},
        execute: function(x){ var r = searchAll(String(x.query || ""), 8); r.rules.forEach(function(y){ note(y.cite); }); return r; }},
      {name: "get_rule", description: "Full text of one case by cite (e.g. 18.3.2, 13.4, ERR-C). Says if a rule is not in play.",
        inputSchema: {type: "object", properties: {cite: {type: "string"}}, required: ["cite"]},
        execute: function(x){ var r = ruleObj(x.cite, 7000); if(!/^No /.test(r.note || "")) note(r.cite); return r; }},
      {name: "list_charts", description: "List the chart images (title, related rules) so you can point the player at the right one.",
        inputSchema: {type: "object", properties: {}},
        execute: function(){ return CH.map(function(c){ return {title: c.t, rules: c.r}; }); }}
    ];
    run(msgs, {tools: tools, cache: false, modelTier: "default", onText: function(x){ ans.content = x.text; draw(); }})
      .then(function(r){ ans.content = (r && r.text) || ans.content || "No answer came back."; })
      .catch(function(err){ ans.err = true; ans.content = err && err.code === "rate_limited" ? "Too many questions too fast. Give it a minute." : err && err.code === "not_granted" ? "Ask needs your OK to use Claude in this page." : err && err.code === "no_key" ? err.message : "That failed: " + ((err && err.message) || "unknown error"); })
      .then(function(){ ABUSY = false; $("askB").disabled = false; draw(); });
  }
  $("askF").addEventListener("submit", function(e){ e.preventDefault(); ask(); });
  $("askQ").addEventListener("keydown", function(e){ if(e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask(); });
  $("askClr").onclick = function(){ CHAT = []; draw(); };
  $("askGrump").checked = store.get("grump", true); $("askGrump").onchange = function(){ store.set("grump", this.checked); };
  $("askEx").addEventListener("click", function(e){ var b = e.target.closest("[data-q]"); if(b){ $("askQ").value = b.getAttribute("data-q"); $("askQ").focus(); } });
  $("apiKey").value = apiKey();
  try{ $("apiModel").value = localStorage.getItem("aara:apimodel") || "claude-sonnet-5-5"; }catch(e){}
  $("apiSave").onclick = function(){ try{ localStorage.setItem("aara:apikey", $("apiKey").value.trim()); localStorage.setItem("aara:apimodel", $("apiModel").value); }catch(e){} $("apiMsg").textContent = $("apiKey").value.trim() ? "Saved on this device." : "Key removed."; $("askNote").textContent = ""; };
  $("askNote").textContent = SAMPLE ? "" : apiKey() ? "Using your saved API key." : "Outside the Claude app, Ask needs your Anthropic API key (below). Everything else works without it.";
  draw();
};
(function hook(tries){
  if(window.claude && typeof window.claude.use === "function"){ window.claude.use("sample").then(function(s){ SAMPLE = s || null; if(s && $("askNote")) $("askNote").textContent = ""; }).catch(function(){}); }
  else if(tries < 40) setTimeout(function(){ hook(tries + 1); }, 250);
})(0);

/* =================== SCENARIOS (Play Booklet) =================== */
TABS.scen = function(el){
  el.innerHTML = "<div class='card'><h2>Scenarios <span id='scBk'></span></h2><p class='small muted' id='scInfo'></p>" +
    "<input type='search' id='sq' placeholder='Search the Play Booklet, e.g. victory conditions, reinforcements, Fulda' autocomplete='off'><div id='sres' style='margin-top:8px'></div></div><div class='card' id='ptree'></div>";
  function draw(){
    var pb = GAME === "VC" ? "vcpb" : "wzpb";
    $("scBk").innerHTML = "<a class='cref' data-page='" + pb + "-1'>Play Booklet scans</a>";
    $("scInfo").innerHTML = GAME === "VC" ? "V Corps Play Booklet: Scenario Play " + refA("46") + ", the 12 scenarios, player notes and the designers' notes. Setup lists read better on the page scans; every section has a page link." :
      "Würzburg Play Booklet (Mar 2023): the 12 scenarios, player notes, designer's notes, TO&E notes. Scenario errata from the Nov 2026 Living Rules shows in a box on the case it fixes " + refA("ERR-S", "all scenario errata") + "; Scenario Play " + refA("46") + " is the Living Rules version.";
    var sc = R.filter(function(s){ return /^47\.\d+$/.test(s.n); }), rest = R.filter(function(s){ return /pb$/.test(s.b) && s.n.indexOf(".") < 0 && s.n !== "47"; });
    $("ptree").innerHTML = "<h2>The scenarios</h2>" + treeHtml(sc) + "<h2 style='margin-top:14px'>Rest of the Play Booklet</h2>" + treeHtml(rest);
  }
  $("ptree").addEventListener("click", function(e){ var li = e.target.closest("li[data-r]"); if(li) openRule(li.dataset.r); });
  $("sres").addEventListener("click", function(e){ var r = e.target.closest(".res"); if(r) openRule(r.dataset.n); });
  function search(){ var q = $("sq").value.trim().toLowerCase(); if(q.length < 2){ $("sres").innerHTML = ""; return; }
    var hits = rankRules(q, function(s){ return /pb$/.test(s.b) || /^4[67]/.test(s.n) || s.n === "ERR-S"; }); $("sres").innerHTML = hits.length ? resHtml(hits, q.split(/\s+/)) : "<p class='muted'>Nothing found.</p>"; }
  $("sq").addEventListener("input", search);
  draw(); MODEW.push(draw); MODEW.push(search);
};

/* =================== CHARTS =================== */
TABS.charts = function(el){
  el.innerHTML = "<div class='card row'><input type='search' id='cq' placeholder='Filter charts, e.g. CRT, terrain, flak, 18.4' style='flex:1;min-width:200px'><span class='small muted'>Charts &amp; Tables Booklet and Sequences Cards: the same for V Corps and Würzburg. <a class='cref' data-page='ct-1'>Booklet scans</a> <a class='cref' data-page='seq-1'>Sequences Card scans</a></span></div><div id='cgrid'></div>";
  function card(c){ return "<div class='ccard' data-c='" + c.id + "'><img loading='lazy' src='charts/" + c.id + ".webp' alt='" + esc(c.t) + "'><div>" + esc(c.t) + "<small>" + (c.r.length ? "[" + c.r.join("] [") + "]" : "") + "</small></div></div>"; }
  function draw(){ var q = $("cq").value.trim().toLowerCase(), f = CH.filter(function(c){ return !q || (c.t + " " + c.id + " " + c.r.join(" ")).toLowerCase().indexOf(q) >= 0; });
    var a = f.filter(function(c){ return c.seq; }), b = f.filter(function(c){ return !c.seq; });
    $("cgrid").innerHTML = (a.length ? "<h3>Sequences Cards</h3><div class='cgrid'>" + a.map(card).join("") + "</div>" : "") + (b.length ? "<h3>Charts &amp; Tables Booklet</h3><div class='cgrid'>" + b.map(card).join("") + "</div>" : "") + (f.length ? "" : "<p class='muted'>No chart matches.</p>"); }
  $("cq").addEventListener("input", draw); draw();
};

/* =================== DICE =================== */
function rollN(n){ var a = []; for(var i = 0; i < n; i++) a.push(d10()); return a; }
TABS.dice = function(el){
  el.innerHTML = "<div class='grid'><div class='card'><h2>Dice</h2><p class='small muted'>Air &amp; Armor uses ten-sided dice read 1-10 (a 0 counts as 10). The box has a red and a green d10.</p>" +
    "<div class='row'><button class='btn primary' data-d='1'>1d10</button><button class='btn' data-d='2'>Red + green d10</button><button class='btn' data-d='i'>Initiative</button></div>" +
    "<div class='dice-big' id='dShow' style='margin-top:14px'></div></div><div class='card'><h2>Roll log</h2><div class='log' id='diceLog'>" + logHtml() + "</div></div></div>";
  el.addEventListener("click", function(e){ var b = e.target.closest("[data-d]"); if(!b) return; var k = b.dataset.d, o = $("dShow");
    if(k === "1"){ var v = d10(); o.innerHTML = "<span class='die'>" + v + "</span>"; logRoll("1d10", v); }
    if(k === "2"){ var r = d10(), g = d10(); o.innerHTML = "<span class='die' style='background:#b3261e;color:#fff'>" + r + "</span><span class='die' style='background:#2b7a4b;color:#fff'>" + g + "</span>"; logRoll("Red / green d10", r + " / " + g); }
    if(k === "i"){ var w = d10(); o.innerHTML = "<span class='die'>" + w + "</span><span class='big'>" + (w % 2 ? "WP" : "NATO") + " wins</span>"; logRoll("Initiative", w + " (" + (w % 2 ? "WP" : "NATO") + ")"); }
    Array.prototype.forEach.call(o.querySelectorAll(".die"), function(d){ d.classList.add("roll"); });
  });
};

/* =================== ABOUT =================== */
TABS.about = function(el){
  el.innerHTML = "<div class='card'><h2>About</h2><p>A table-side helper for Compass Games' <b>Air &amp; Armor</b> series: <b>V Corps</b> (2025) and <b>Würzburg</b> (Designer's Signature Edition, Living Rules of 15 Nov 2026). A turn tracker that walks the Sequences Cards (phases, Activation Cycle segments, every operation cycle), a fire combat calculator (Fire Strength, CRT, step losses, disruption), the Charts &amp; Tables Booklet and Sequences Cards as chart snips, both rulebooks as searchable text with page scans, and Ask.</p>" +
    "<p>The game picker at the top switches the rulebook: V Corps uses its two Rule Booklets; Würzburg uses the newest Living Rules (errata folded in, red-bar paragraphs are material changes). The charts and Sequences Cards are shared by both. The older Würzburg Living Rules v1.1 (Nov 2024) is superseded and left out. If the app and the book disagree, the book wins.</p>" +
    "<h3>Install it</h3><ul><li><b>iPad / iPhone:</b> open in Safari, tap Share, then <i>Add to Home Screen</i>.</li><li><b>Android:</b> open in Chrome, menu, <i>Install app</i>.</li><li><b>Windows:</b> open in Edge or Chrome and click the install icon in the address bar.</li></ul>" +
    "<p>Once installed it works offline and picks up new versions by itself. <button class='btn sm' id='offline'>Download every page scan for offline now</button> <span id='offMsg' class='small muted'></span></p>" +
    "<h3>Theme</h3><div class='row'><button class='btn sm' data-theme='auto'>Match device</button><button class='btn sm' data-theme='light'>Light</button><button class='btn sm' data-theme='dark'>Dark</button></div>" +
    "<p class='small muted' style='margin-top:14px'>Rules and charts © Compass Games; Air &amp; Armor designed by Bruce Maxwell. This is an unofficial player tool. Version " + VERSION + ".</p></div>";
  el.addEventListener("click", function(e){
    var t = e.target.closest("[data-theme]"); if(t){ var v = t.dataset.theme; if(v === "auto") D.documentElement.removeAttribute("data-theme"); else D.documentElement.setAttribute("data-theme", v); store.set("theme", v); }
    if(e.target.id === "offline"){ var files = CH.map(function(c){ return "charts/" + c.id + ".webp"; });
      Object.keys(PGMAX).forEach(function(k){ for(var i = 1; i <= PGMAX[k]; i++) files.push("pages/" + k + "-" + pad3(i) + ".webp"); });
      var n = 0; $("offMsg").textContent = "Fetching " + files.length + " files…";
      Promise.all(files.map(function(f){ return fetch(f).then(function(){ n++; $("offMsg").textContent = n + " of " + files.length; }, function(){}); })).then(function(){ $("offMsg").textContent = "Done: " + n + " of " + files.length + " files saved for offline use."; }); }
  });
};

/* ---------- boot ---------- */
(function(){ var t = store.get("theme", "auto"); if(t === "light" || t === "dark") D.documentElement.setAttribute("data-theme", t); })();
show(store.get("tab", "turn"));
if("serviceWorker" in navigator && location.protocol !== "file:"){ window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").then(function(r){ try{ r.update(); }catch(e){} }).catch(function(){}); });
  var hadSW = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", function(){ if(hadSW && !reloaded){ reloaded = true; location.reload(); } }); }
window.AAApp = {openRule: openRule, openChart: openChart, show: show};
})();
