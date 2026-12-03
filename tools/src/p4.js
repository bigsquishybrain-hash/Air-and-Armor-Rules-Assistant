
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
    "<details class='card' id='optBox'><summary><b>Optional rules and play mode</b> <span class='small muted' id='optN'></span></summary><p class='small muted'>Ticked optional rules count as in play for search, the rule viewer, the turn tracker and Ask. Hidden Mode (45) is the switch at the top.</p><div class='optgrid' id='optG'></div></details>" +
    "<div class='card' id='rtree'></div>";
  function drawTree(){
    var bk = GAME === "VC" ? "<a class='cref' data-page='vc1-1'>Booklet 1 scans</a> <a class='cref' data-page='vc2-1'>Booklet 2 scans</a>" : "<a class='cref' data-page='wz-1'>Page scans</a>";
    $("rtree").innerHTML = "<h2>" + esc(GB[GAME][2]) + " " + bk + "</h2>" + (GAME === "WZ" ? "<p class='small muted'>The 15 Nov 2026 Living Rules: newest and most complete Würzburg book (errata folded in, plus scenario, chart, map and unit errata at the back). Material changes are printed in red in the book and marked with a red bar here.</p>" : "<p class='small muted'>Switch the game at the top to read the Würzburg Living Rules.</p>") +
      treeHtml(R.filter(function(s){ return s.n.indexOf(".") < 0 && !/pb$/.test(s.b); })) + "<p class='small muted'>Scenarios (47), player notes and designer's notes from the Play Booklet are on the Scenarios tab" + (GAME === "VC" ? "; Scenario Play (46) comes from the Play Booklet too." : ". Scenario Play (46) here is the Living Rules version, newer than the Play Booklet's.") + "</p>";
    $("optN").textContent = optCount() + " of 3 on"; $("rWhich").textContent = "Searching: " + GB[GAME][2];
  }
  $("optG").innerHTML = OPTROOTS.map(function(k){ var s = (ALL.VC || []).filter(function(x){ return x.n === k; })[0]; return "<label class='chk small'><input type='checkbox' data-opt='" + k + "'" + (OPT[k] ? " checked" : "") + "> " + k + " " + esc(s ? s.t : k) + "</label>"; }).join("");
  $("optG").addEventListener("change", function(e){ var k = e.target.dataset.opt; if(k){ OPT[k] = e.target.checked; modeChanged(); } });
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
