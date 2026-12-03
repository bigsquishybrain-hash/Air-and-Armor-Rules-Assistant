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
function modeChanged(){ store.set("game", GAME); store.set("hidden", HIDDEN); store.set("opt", OPT); setRules(); optLabel(); MODEW.forEach(function(f){ try{ f(); }catch(e){} }); }
setRules();
$("mGame").innerHTML = GAMES.map(function(g){ return "<option value='" + g[0] + "'" + (g[0] === GAME ? " selected" : "") + ">" + esc(g[1]) + "</option>"; }).join("");
$("mGame").onchange = function(){ GAME = this.value; $("drawer").hidden = true; modeChanged(); };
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
