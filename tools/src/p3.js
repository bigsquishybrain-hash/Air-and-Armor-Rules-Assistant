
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
