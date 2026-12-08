// This small function helps us find an HTML element by its id.
var getElement = function (id) {
    return document.getElementById(id);
};
// These variables hold the information used by the website.
var teams = [];
var popId = null;
var timer;
// Load saved teams from this browser, if there are any.
try {
    teams = JSON.parse(localStorage.getItem("teams")) || [];
} catch (e) {
    // If saved data cannot be read, start with an empty list.
}
if (!teams.length) teams = [
  { id: 1, name: "Red Falcons", score: 42, members: ["Aman", "Simran", "Karan"] },
  { id: 2, name: "Blue Titans", score: 35, members: ["Neha", "Rohit"] },
  { id: 3, name: "Green Mambas", score: 28, members: ["Gurpreet", "Isha", "Dev"] }
];

teams.forEach(function (t) { t.members = t.members.map(function (m) { return typeof m === "string" ? { name: m, email: "", phone: "" } : m; }); });
// Sports that a team can choose from.
var SPORTS = ["Cricket", "Football", "Kabaddi", "Basketball", "Volleyball", "Badminton", "Hockey", "Kho-kho", "Other"];
var matches = [];
try { matches = JSON.parse(localStorage.getItem("matches")) || []; } catch (e) {}
teams.forEach(function (t) { t.sport = t.sport || { 1: "Cricket", 2: "Cricket", 3: "Football" }[t.id] || "Other"; });
function cleanPhone(p) { var d = p.replace(/[^\d+]/g, ""), n = d.replace(/\D/g, ""); return n.length >= 10 && n.length <= 15 ? d : null; }
// Save the team and match information in the browser.
function save() {
    try {
        localStorage.setItem("teams", JSON.stringify(teams));
        localStorage.setItem("matches", JSON.stringify(matches));
    } catch (e) {
        // Saving may fail if browser storage is not available.
    }
}
function esc(s) { var d = document.createElement("div"); d.textContent = s; return d.innerHTML; }
function hue(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
function find(id) { return teams.filter(function (t) { return t.id == id; })[0]; }
function tiles(n) { return String(n).split("").map(function (c) { return '<span class="d">' + c + '</span>'; }).join(""); }
function toast(msg) { var t = getElement("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(timer); timer = setTimeout(function () { t.classList.remove("show"); }, 1800); }

// This function updates the information shown on the page.
function render() {
  var open = {};
  document.querySelectorAll("details[open]").forEach(function (d) { open[d.dataset.id] = true; });
  var ranked = teams.slice().sort(function (a, b) { return b.score - a.score; });
  var max = Math.max.apply(null, ranked.map(function (t) { return t.score; }).concat(1));
  var q = getElement("q").value.trim().toLowerCase(), sort = getElement("sort").value;

  var shown = ranked.filter(function (t) {
    if (getElement("sportFilter").value && t.sport !== getElement("sportFilter").value) return false;
    return !q || t.name.toLowerCase().indexOf(q) > -1 || t.members.map(function (m) { return m.name; }).join(" ").toLowerCase().indexOf(q) > -1;
  });
  if (sort === "name") shown.sort(function (a, b) { return a.name.localeCompare(b.name); });
  if (sort === "members") shown.sort(function (a, b) { return b.members.length - a.members.length; });

  getElement("list").innerHTML = shown.map(function (t) {
    var rank = ranked.indexOf(t) + 1;
    var chips = t.members.map(function (mo, j) { var m = mo.name;
      return '<li><button class="nm" data-act="captain" data-id="' + t.id + '" data-j="' + j + '" title="Tap to make captain">' + (t.captain === m ? '\u2605 ' : '') + esc(m) + '</button><button data-act="delMember" data-id="' + t.id + '" data-j="' + j + '" aria-label="Remove ' + esc(m) + '">×</button></li>';
    }).join("") || '<li><button class="nm" disabled>No players yet</button></li>';
    return '<details class="team r' + rank + '" data-id="' + t.id + '"' + (open[t.id] ? ' open' : '') + '>' +
      '<summary><span class="rank">' + rank + '</span><span class="av" style="--h:' + hue(t.name) + '">' + esc(t.name.slice(0, 2)) + '</span>' +
      '<span class="name">' + esc(t.name) + '<small>' + esc(t.sport || "") + ', ' + t.members.length + ' player' + (t.members.length === 1 ? '' : 's') + (t.captain ? ', captain ' + esc(t.captain) : '') + '</small></span>' +
      '<span class="sc' + (popId === t.id ? ' pop' : '') + '">' + tiles(t.score) + '</span></summary>' +
      '<div class="bar"><i style="width:' + Math.max(0, t.score / max * 100) + '%"></i></div>' +
      '<div class="body"><div class="controls"><span>Score</span>' +
      '<button data-act="score" data-id="' + t.id + '" data-n="-1">−1</button>' +
      '<button data-act="score" data-id="' + t.id + '" data-n="1">+1</button>' +
      '<button data-act="score" data-id="' + t.id + '" data-n="5">+5</button>' +
      '<input type="number" value="' + t.score + '" data-act="setScore" data-id="' + t.id + '" aria-label="Set score">' +
      '<button data-act="rename" data-id="' + t.id + '">Rename</button>' +
      '<button class="remove" data-act="delTeam" data-id="' + t.id + '">Remove team</button></div>' +
      '<ul class="contacts"><li><b>Team contact</b><span>' + esc(t.email || "not given") + ', ' + esc(t.phone || "not given") + '</span><button class="vf' + (t.verified ? ' ok' : '') + '" data-act="verify" data-id="' + t.id + '" data-j="-1">' + (t.verified ? 'Verified' : 'Mark verified') + '</button></li>' + t.members.map(function (mo, j) { return '<li><b>' + esc(mo.name) + '</b><span>' + esc(mo.email || "no email") + ', ' + esc(mo.phone || "no phone") + '</span><button class="vf' + (mo.verified ? ' ok' : '') + '" data-act="verify" data-id="' + t.id + '" data-j="' + j + '">' + (mo.verified ? 'Verified' : 'Mark verified') + '</button></li>'; }).join("") + '</ul>' +
      '<ul class="members">' + chips + '</ul>' +
      '<form class="memberform" data-id="' + t.id + '"><input name="pname" placeholder="Player name" required maxlength="40" aria-label="Player name"><input name="email" type="email" placeholder="Email" required maxlength="80" aria-label="Player email"><input name="phone" type="tel" placeholder="Phone" required maxlength="20" aria-label="Player phone"><button type="submit">Add player</button></form>' +
      '</div></details>';
  }).join("") || '<div class="empty">' + (teams.length ? 'No team or player matches your search.' : 'No teams yet. Add the first one above.') + '</div>';

  var order = [1, 0, 2], sfx = ["st", "nd", "rd"];
  getElement("podium").innerHTML = ranked.length < 3 ? "" : order.map(function (i) {
    var t = ranked[i];
    return '<div class="pod"><small>' + (i + 1) + sfx[i] + '</small><b>' + esc(t.name) + '</b><em>' + t.score + '</em></div>';
  }).join("");

  var items = ranked.map(function (t) { return '<span>' + esc(t.name) + '<b>' + t.score + '</b></span>'; }).join("");
  getElement("ticker").hidden = !ranked.length;
  getElement("track").innerHTML = items + items;

  getElement("s-teams").textContent = teams.length;
  getElement("s-members").textContent = teams.reduce(function (n, t) { return n + t.members.length; }, 0);
  getElement("s-total").textContent = teams.reduce(function (n, t) { return n + t.score; }, 0);
  getElement("s-top").textContent = ranked.length ? ranked[0].name : "–";
  popId = null;
  fillMatch(); renderDash();
  save();
}

// Run this code when the Add Team form is submitted.
getElement("addTeam").addEventListener("submit", function (e) {
  e.preventDefault();
  var f = e.target, name = f.team.value.trim();
  if (teams.some(function (t) { return t.name.toLowerCase() === name.toLowerCase(); })) return toast("A team named " + name + " already exists");
  var ph = cleanPhone(f.phone.value);
  if (!ph) return toast("Enter a valid phone number, 10 to 15 digits");
  teams.push({ id: Date.now(), name: name, sport: f.sport.value, score: Number(f.score.value) || 0, email: f.email.value.trim(), phone: ph, verified: false, members: [] });
  f.reset(); render(); toast(name + " added");
});

// Handle clicks on buttons inside the team list.
getElement("list").addEventListener("click", function (e) {
  var b = e.target.closest("button[data-act]");
  if (!b) return;
  var t = find(b.dataset.id), act = b.dataset.act;
  if (act === "score") { t.score += Number(b.dataset.n); popId = t.id; }
  if (act === "verify") { var o = b.dataset.j < 0 ? t : t.members[b.dataset.j]; o.verified = !o.verified; toast(o.verified ? "Marked as verified" : "Verification removed"); }
  if (act === "captain") { var m = t.members[b.dataset.j].name; t.captain = t.captain === m ? "" : m; toast(t.captain ? m + " is captain" : "Captain cleared"); }
  if (act === "delMember") { if (t.captain === t.members[b.dataset.j].name) t.captain = ""; t.members.splice(b.dataset.j, 1); toast("Player removed"); }
  if (act === "rename") { var n = prompt("New team name", t.name); if (n && n.trim()) t.name = n.trim(); }
  if (act === "delTeam") { if (!confirm("Remove " + t.name + "?")) return; teams = teams.filter(function (x) { return x !== t; }); toast("Team removed"); }
  render();
});
getElement("list").addEventListener("change", function (e) {
  if (e.target.dataset.act !== "setScore") return;
  var t = find(e.target.dataset.id);
  t.score = Number(e.target.value) || 0; popId = t.id; render();
});
getElement("list").addEventListener("submit", function (e) {
  e.preventDefault();
  var f = e.target, t = find(f.dataset.id), ph = cleanPhone(f.phone.value);
  if (!ph) return toast("Enter a valid phone number, 10 to 15 digits");
  t.members.push({ name: f.pname.value.trim(), email: f.email.value.trim(), phone: ph, verified: false }); render(); toast("Player added");
});

// Update the list when the user searches or changes sorting/filtering.
getElement("q").addEventListener("input", render);
getElement("sort").addEventListener("change", render);
getElement("reset").addEventListener("click", function () {
  if (confirm("Delete every team and player?")) { teams = []; matches = []; render(); toast("All records cleared"); }
});
// Make a text backup of the current records.
getElement("backup").addEventListener("click", function () {
  var txt = JSON.stringify({ teams: teams, matches: matches });
  try { navigator.clipboard.writeText(txt).then(function () { toast("Backup copied"); }, function () { prompt("Copy your backup:", txt); }); }
  catch (e) { prompt("Copy your backup:", txt); }
});
// Read backup text and put the saved records back on the page.
getElement("restore").addEventListener("click", function () {
  var txt = prompt("Paste your backup here");
  if (!txt) return;
  try { var d = JSON.parse(txt); if (Array.isArray(d)) d = { teams: d, matches: [] }; if (!Array.isArray(d.teams)) throw 0; teams = d.teams; matches = d.matches || []; teams.forEach(function (t) { t.sport = t.sport || "Other"; t.members = t.members.map(function (m) { return typeof m === "string" ? { name: m, email: "", phone: "" } : m; }); }); render(); toast("Backup restored"); }
  catch (e) { toast("That backup could not be read"); }
});
function opt(v, l, sel) { return '<option value="' + esc(String(v)) + '"' + (sel ? ' selected' : '') + '>' + esc(l) + '</option>'; }
function stat(v, l) { return '<div><strong>' + esc(String(v)) + '</strong><span>' + esc(l) + '</span></div>'; }

// Fill the match form with the available sports, teams and players.
function fillMatch() {
  var sp = getElement("m-sport"), a = getElement("m-a"), b = getElement("m-b"), p = getElement("m-potm");
  if (!sp.options.length) sp.innerHTML = SPORTS.map(function (s) { return opt(s, s); }).join("");
  var keep = { a: a.value, b: b.value, p: p.value };
  var list = teams.filter(function (t) { return t.sport === sp.value; });
  var none = '<option value="">No teams in this sport</option>';
  a.innerHTML = list.map(function (t) { return opt(t.id, t.name, t.id == keep.a); }).join("") || none;
  b.innerHTML = list.map(function (t, i) { return opt(t.id, t.name, keep.b ? t.id == keep.b : i === 1); }).join("") || none;
  var ps = '<option value="">Player of the match: not decided</option>';
  [find(a.value), find(b.value)].forEach(function (t) {
    if (t) t.members.forEach(function (m, j) { ps += opt(t.id + ":" + j, m.name + " (" + t.name + ")", t.id + ":" + j === keep.p); });
  });
  p.innerHTML = ps;
}

// Show match totals and the list of recorded matches.
function renderDash() {
  var aw = {}, sp = {};
  matches.forEach(function (m) { if (m.potm) { var k = m.potm.name + " (" + m.potm.team + ")"; aw[k] = (aw[k] || 0) + 1; } });
  var lead = Object.keys(aw).sort(function (x, y) { return aw[y] - aw[x]; })[0];
  teams.forEach(function (t) { sp[t.sport] = sp[t.sport] || { t: 0, m: 0 }; sp[t.sport].t++; });
  matches.forEach(function (m) { sp[m.sport] = sp[m.sport] || { t: 0, m: 0 }; sp[m.sport].m++; });
  var last = matches[0], w = last ? (last.sa > last.sb ? last.an : last.sb > last.sa ? last.bn : "Draw") : "–";
  getElement("dstats").innerHTML = stat(matches.length, "Matches played") + stat(Object.keys(sp).length, "Sports in play") +
    stat(lead ? lead.split(" (")[0] : "–", lead ? "Player of the match leader, " + aw[lead] + (aw[lead] === 1 ? " award" : " awards") : "Player of the match leader") +
    stat(w, "Winner of the last match");
  getElement("sportChips").innerHTML = Object.keys(sp).map(function (s) {
    return '<span class="chip"><b>' + esc(s) + '</b> ' + sp[s].t + (sp[s].t === 1 ? ' team, ' : ' teams, ') + sp[s].m + (sp[s].m === 1 ? ' match' : ' matches') + '</span>';
  }).join("");
  getElement("matches").innerHTML = matches.length ? matches.map(function (m) {
    return '<article class="match"><div class="mh"><span class="chip">' + esc(m.sport) + '</span><button data-del="' + m.id + '" aria-label="Delete this match">Delete</button></div>' +
      '<div class="mv"><span class="' + (m.sa > m.sb ? 'win' : '') + '">' + esc(m.an) + '</span><span class="ms">' + m.sa + ' : ' + m.sb + '</span><span class="' + (m.sb > m.sa ? 'win' : '') + '">' + esc(m.bn) + '</span></div>' +
      '<p class="potm">Player of the match: ' + (m.potm ? '<b>' + esc(m.potm.name) + '</b> (' + esc(m.potm.team) + ')' : 'not decided') + '</p></article>';
  }).join("") : '<div class="empty">No matches yet. Record the first result above.</div>';
}

getElement("t-sport").innerHTML = '<option value="">Choose sport</option>' + SPORTS.map(function (s) { return opt(s, s); }).join("");
getElement("sportFilter").innerHTML = '<option value="">All sports</option>' + SPORTS.map(function (s) { return opt(s, s); }).join("");
getElement("sportFilter").addEventListener("change", render);
["m-sport", "m-a", "m-b"].forEach(function (id) { getElement(id).addEventListener("change", fillMatch); });

// Run this code when a match result is submitted.
getElement("addMatch").addEventListener("submit", function (e) {
  e.preventDefault();
  var f = e.target, ta = find(f.a.value), tb = find(f.b.value);
  if (!ta || !tb || ta === tb) return toast("Pick two different teams");
  var sa = Number(f.sa.value) || 0, sb = Number(f.sb.value) || 0, pa = 0, pb = 0;
  if (f.award.checked) { if (sa > sb) pa = 3; else if (sb > sa) pb = 3; else { pa = 1; pb = 1; } ta.score += pa; tb.score += pb; }
  var pm = null;
  if (f.potm.value) { var x = f.potm.value.split(":"), pt = find(x[0]); if (pt && pt.members[x[1]]) pm = { name: pt.members[x[1]].name, team: pt.name }; }
  matches.unshift({ id: Date.now(), sport: f.sport.value, an: ta.name, bn: tb.name, a: ta.id, b: tb.id, sa: sa, sb: sb, pa: pa, pb: pb, potm: pm });
  f.sa.value = 0; f.sb.value = 0; popId = null; render(); toast("Match recorded");
});

getElement("matches").addEventListener("click", function (e) {
  var b = e.target.closest("button[data-del]");
  if (!b || !confirm("Delete this match? Table points it added will be taken back.")) return;
  var m = matches.filter(function (x) { return x.id == b.dataset.del; })[0];
  var ta = find(m.a), tb = find(m.b);
  if (ta) ta.score -= m.pa || 0;
  if (tb) tb.score -= m.pb || 0;
  matches = matches.filter(function (x) { return x !== m; });
  render(); toast("Match deleted");
});

// Change the website colour theme.
function setPal(p) {
  document.documentElement.dataset.palette = p;
  document.querySelectorAll(".sw").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.p === p)); });
  try { localStorage.setItem("palette", p); } catch (e) {}
}
document.querySelectorAll(".sw").forEach(function (b) { b.addEventListener("click", function () { setPal(b.dataset.p); toast(b.title + " theme"); }); });
var mode0 = "light";
try { mode0 = localStorage.getItem("mode") || "light"; } catch (e) {}
document.documentElement.dataset.theme = mode0;
var pal0 = "slate";
try { pal0 = localStorage.getItem("palette") || "slate"; } catch (e) {}
setPal(["slate", "plum", "forest", "copper"].indexOf(pal0) > -1 ? pal0 : "slate");

// Switch between light mode and dark mode.
getElement("theme").addEventListener("click", function () {
  var r = document.documentElement, dark = r.dataset.theme ? r.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  r.dataset.theme = dark ? "light" : "dark"; try { localStorage.setItem("mode", r.dataset.theme); } catch (e) {}
});
render();
