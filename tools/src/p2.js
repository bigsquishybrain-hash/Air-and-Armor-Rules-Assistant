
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
