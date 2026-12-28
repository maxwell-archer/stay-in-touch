/* Screens, sheets and saving. Rules live in logic.js; DATA is always "Sunday's build plus your taps". */
var BASE = __DATA__;
var WEEKLY = __WEEKLY__;
var PICKS = __PICKS__, BUILT = "__BUILT__", L = Logic(__CONFIG__);
var RINGS = L.RINGS, CAP = L.CAP, urgent = L.urgent, shown = L.shown;
var $ = function (id) { return document.getElementById(id); };
var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

// ---------- icons, dates, words ----------
var P = {
  reply: '<polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>',
  check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  down: '<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  text: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  email: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  alert: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>'
};
var ic = function (k) { return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + (P[k] || P.help) + '</svg>'; };
var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var bp = BUILT.split("-").map(Number), bDay = bp[2] + " " + MON[bp[1] - 1], bDow = DOW[new Date(bp[0], bp[1] - 1, bp[2]).getDay()];
var fdate = function (iso) { if (!iso) return ""; var d = iso.split("-"); return +d[2] + " " + MON[+d[1] - 1] + (+d[0] !== bp[0] ? " " + d[0] : ""); };
var today = function () { return L.localDay(new Date()); };
var days = function (n) { return n + (n === 1 ? " day" : " days"); };
var bare = function (n) { return n.replace(/\s*\(.*\)$/, ""); }, first = function (n) { return bare(n).split(" ")[0]; };
var initials = function (n) { return (n.replace(/\(.*?\)/g, "").trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0] || ""; }).join("") || "?").toUpperCase(); };
var chName = { text: "Text", whatsapp: "WhatsApp", call: "Call", email: "Email", calendar: "Calendar", voice: "Voice memo", inperson: "In person", other: "Another app", logged: "Logged" };
var chIcon = { text: "text", whatsapp: "text", call: "phone", email: "email", calendar: "calendar", voice: "mic", inperson: "users", other: "text", logged: "check" };
var ST = { turn: ["Your turn", "reply", "b-turn"], live: ["In touch", "check", "b-live"], drifting: ["Slipping", "down", "b-drifting"], dormant: ["Gone quiet", "moon", "b-dormant"], nodata: ["Not found", "help", "b-nodata"] };
var pbadge = function (p) {
  var s = shown(p), d = ST[s] || ST.nodata;
  return urgent(p) ? '<span class="badge b-urgent">' + ic("alert") + d[0] + ' · ' + (s === "turn" ? p.since_me : p.days) + ' d</span>' : '<span class="badge ' + d[2] + '">' + ic(d[1]) + d[0] + '</span>';
};
var wrote = function (ch) { return ch === "whatsapp" ? "WhatsApped you" : "Texted you"; };
var reason = function (p, brief) {
  if (p.state === "nodata") return "I can't find them in your texts, email or calendar yet.";
  if (p.turn) return wrote(p.turn_channel) + " " + fdate(p.turn_date) + (p.since_me === null || (brief && urgent(p)) ? "." : ". " + days(p.since_me) + " since you were in touch.");
  return (chName[p.channel] || "Last talked") + " " + fdate(p.last) + ", " + (p.days === 0 && p.last >= BUILT ? "since Sunday" : days(p.days) + " ago") + ".";
};
var inRing = function (r) { return DATA.filter(function (p) { return p.ring === r; }); };
var row = function (p) {
  return '<button class="prow' + (urgent(p) ? " is-urgent" : "") + '" data-act="person" data-name="' + esc(p.name) + '" data-k="p:' + esc(p.name) + '"><span class="avatar" aria-hidden="true">' + esc(initials(p.name)) + '</span><span class="prow__name">' + esc(p.name) + '</span><span class="prow__meta">' + esc(reason(p, true)) + '</span><span class="prow__state">' + pbadge(p) + '</span></button>';
};
var rows = function (list) { return '<div class="rows">' + list.map(function (p) { try { return row(p); } catch (e) { console.error("Skipped a row", e); return ""; } }).join("") + '</div>'; };

// ---------- state ----------
var DATA = BASE.map(function (b) { return L.derive(b, null, { built: BUILT, today: today() }); });
var ACT = {}, byKey = {}, extras = [], recent = [], store = "loading", DB = null;   // store: loading | ready | failed | off
BASE.forEach(function (b, i) { byKey[L.slug(b.name)] = i; });
var find = function (n) { return DATA[byKey[L.slug(n)]]; };
var setAct = function (k, a) {
  if (a) ACT[k] = a; else delete ACT[k];
  var i = byKey[k]; if (i !== undefined) DATA[i] = L.derive(BASE[i], ACT[k], { built: BUILT, today: today() });
};
var guard = function (fn) { try { return fn(); } catch (e) { console.error("A section didn't load", e); } };

// ---------- saving ----------
var timed = function (p, ms) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no({ code: "timeout" }); }, ms); })]); };
var saver = L.makeSaver({
  sleep: function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); },
  write: function (k, doc) { var ref = DB.doc("actions/" + k); return timed(doc ? ref.set(Object.assign({}, doc, { at: new Date().toISOString() })) : ref.delete(), 10000); },
  onState: function (n) { clearTimeout(savedT); $("save").textContent = n ? "Saving…" : "Saved"; if (!n) savedT = setTimeout(function () { $("save").textContent = ""; }, 2000); }
}), savedT = null;
var commit = function (k, doc, retry) {
  if (store === "off") return;
  saver.save(k, doc).then(function (r) {
    if (r.ok) return;
    $("save").textContent = "";
    recent = recent.filter(function (e) { return e.k !== k; });
    setAct(k, r.fallback); render(true);
    toast(r.error && r.error.code === "quota_exceeded" ? "Couldn't save that. Storage is full." : "Couldn't save that, so I put it back.", retry, "Try again");
  });
};
/* Every change goes through here: show it now, save it, and keep a way back. */
var change = function (name, edit, msg) {
  if (store === "loading") return toast("One sec, still loading your saved taps.");
  if (store === "failed") return toast("I can't save until your earlier taps load.", loadTaps, "Try again");
  var k = L.slug(name), prev = ACT[k] ? L.clone(ACT[k]) : null, next = edit(prev ? L.clone(prev) : { name: name }), entry = { k: k, name: name, prev: prev, msg: msg };
  setAct(k, next); recent.unshift(entry); recent = recent.slice(0, 20);
  render(true);
  commit(k, next, function () { change(name, edit, msg); });
  toast(msg, function () { undo(entry); }, "Undo");
};
var undo = function (entry) {
  entry = entry || recent[0]; if (!entry) return toast("Nothing to undo.");
  var newest = recent.filter(function (e) { return e.k === entry.k; })[0]; if (newest !== entry) return;
  recent = recent.filter(function (e) { return e !== entry; });
  setAct(entry.k, entry.prev); render(true);
  commit(entry.k, entry.prev, function () { setAct(entry.k, entry.prev); render(true); commit(entry.k, entry.prev); });
  toast("Undone.");
};
var loadTaps = function () {
  store = "loading"; notices();
  var c = window.claude;
  if (!c || !c.use) { store = "off"; notices(); render(); return; }
  timed(c.use("db").then(function (db) { if (!db) throw { code: "unavailable" }; DB = db; return db.collection("actions").get(); }), 12000).then(function (snap) {
    snap.docs.forEach(function (d) { guard(function () { var v = d.data(); if (v && v.name) { v = L.clone(v); saver.confirm(d.id, v); setAct(d.id, v); } }); });
    store = "ready";
  }).catch(function (e) { console.error("Saved taps didn't load", e); store = "failed"; }).then(function () { notices(); render(true); });
};

// ---------- notices + toast ----------
var notices = function () {
  var out = [], age = L.dayDiff(BUILT, today());
  if (age >= 8) out.push('<div class="notice"><div class="wrap"><span><b>Last updated ' + days(age) + ' ago.</b> A Sunday update was missed, so anyone you\'ve talked to since ' + bDay + ' may look quieter than they are.</span></div></div>');
  if (store === "failed") out.push('<div class="notice"><div class="wrap"><span><b>I couldn\'t load your saved taps.</b> You\'re seeing Sunday\'s version.</span><button class="btn btn--quiet" data-act="reload">Try again</button></div></div>');
  if (store === "off") out.push('<div class="notice"><div class="wrap"><span>This is a preview. Taps won\'t be saved.</span></div></div>');
  $("notices").innerHTML = out.join("");
};
var toastFn = null, toastT = null;
var toast = function (msg, fn, label) {
  toastFn = fn || null; $("toastText").textContent = msg; $("toastBtn").hidden = !fn; $("toastBtn").textContent = label || "Undo";
  $("toast").hidden = false; hold();
};
var hold = function () { clearTimeout(toastT); toastT = setTimeout(function () { if ($("toast").matches(":hover, :focus-within")) return hold(); $("toast").hidden = true; }, 6000); };

// ---------- screens ----------
var count = function (r) { var a = inRing(r), live = a.filter(function (p) { return p.state === "live"; }).length; return { live: live, all: a.length, pct: a.length ? Math.round(live / a.length * 100) : 0, urgent: a.filter(urgent).length }; };
var calm = function (icon, title, text, btn) { return '<div class="calm">' + ic(icon) + '<h3>' + title + '</h3>' + (text ? '<p class="small ink2">' + text + '</p>' : '') + (btn || '') + '</div>'; };
var peopleList = function () {
  var list = DATA.filter(function (p) { return view.ring === "All" ? L.inRings(p) : p.ring === view.ring; });
  list = view.q ? L.search(list, view.q) : list.sort(function (a, b) { return RINGS.indexOf(a.ring) - RINGS.indexOf(b.ring) || a.name.localeCompare(b.name); });
  $("screenMeta").textContent = list.length === 1 ? "1 person" : list.length + " people";
  if (list.length) return rows(list);
  return view.q ? calm("search", "No one called \u201c" + esc(view.q) + "\u201d" + (view.ring === "All" ? "" : " in " + view.ring), "Try part of a first or last name.", '<button class="btn" data-act="clearq">Clear search</button>') : calm("users", "Nobody here yet", "People you move to this ring will show up here.");
};
var screens = {
  rings: function () {
    var only = view.ring !== "All" ? view.ring : null, pool = L.needsYou(DATA, only), limit = view.all || only ? pool.length : 12;
    return ["Rings", bDay, '<div class="splash" role="group" aria-label="Filter by ring">' + RINGS.map(function (r) {
      var c = count(r);
      return '<button class="sring" data-act="ring" data-ring="' + r + '" data-k="r:' + r + '" aria-pressed="' + (only === r) + '"><span class="sring__name">' + r + '</span><span class="sring__pct">' + c.pct + '%</span><span class="sring__line"><i style="width:' + c.pct + '%"></i></span><span class="sring__meta">' + c.live + ' of ' + c.all + ' in touch</span>' + (c.urgent ? '<span class="sring__urgent">' + ic("alert") + c.urgent + ' been a while</span>' : '') + '</button>';
    }).join("") + '</div>' +
      '<div class="head"><h3>' + (only ? "Who needs you in " + only : "Who needs you") + '</h3><span class="cap ink3 mono">' + (pool.length === 1 ? "1 person" : pool.length + " people") + '</span></div>' +
      (pool.length ? rows(pool.slice(0, limit)) : calm("check", only ? "You're in touch with everyone in " + only : "No one needs you right now", "Enjoy it.")) +
      (pool.length > limit ? '<div><button class="btn" data-act="all" data-k="all">Show all ' + pool.length + '</button></div>' : '') +
      '<p class="cap ink3">Counts texts, WhatsApp, calls, email, calendar and what you log. I can\'t see Slack, social DMs, or time together nobody texted about.</p>'];
  },
  week: function () {
    var w = L.week(DATA, PICKS, extras), body = "";
    if (!w.items.length) body = calm("check", "No one needs you this week", "Nobody's waiting on a reply.");
    else body = '<div class="stack-sm" role="status"><span class="small"><b>' + w.done + ' of ' + w.goal + '</b> done this week</span><div class="track"><i style="transform:scaleX(' + (w.done / w.goal) + ')"></i></div></div>' +
      w.items.map(function (p) {
        var n = esc(p.name), at = ' data-name="' + n + '"', b = BASE[byKey[L.slug(p.name)]];
        if (w.isDone(p)) return '<article class="pick is-done"><div class="pick__top"><h3 tabindex="-1" data-k="h:' + n + '">' + n + '</h3><span class="donemark">' + ic("check") + 'Done</span></div>' + (p.last >= BUILT && p.channel !== b.channel ? '<p class="small ink2">' + chName[p.channel] + ', ' + fdate(p.last) + '</p>' : '') + '</article>';
        return '<article class="pick' + (urgent(p) ? " is-urgent" : "") + '"><div class="pick__top"><h3 tabindex="-1" data-k="h:' + n + '">' + n + '</h3>' + pbadge(p) + '</div><p class="small ink2">' + reason(p) + ' <span class="ring">' + p.ring + '</span></p>' +
          '<div class="actions"><button class="btn btn--primary" data-act="done"' + at + ' data-k="d:' + n + '">Mark done</button><button class="btn" data-act="log" data-mode="reply"' + at + ' data-k="l:' + n + '">Replied another way</button><button class="btn btn--quiet" data-act="snooze"' + at + ' data-k="s:' + n + '">Snooze 2 weeks</button></div></article>';
      }).join("");
    if (w.complete) body += calm("check", w.goal === 3 ? "That's your three" : w.goal === 1 ? "That's everyone" : "That's all " + w.goal, w.queue.length ? w.queue.length + (w.queue.length === 1 ? " other person is" : " others are") + " waiting, whenever you feel like it." : "Nobody else is waiting. Enjoy it.", w.queue.length ? '<button class="btn" data-act="more" data-k="more">Show me one more</button>' : '');
    else if (w.queue.length) body += '<p class="small ink2">' + w.queue.length + ' more waiting. They can hold until these are done.</p>';
    if (recent.length) body += '<div><button class="btn btn--quiet" data-act="recent" data-k="recent">' + ic("undo") + 'Recent changes</button></div>';
    return ["This week", bDow + " " + bDay, body];
  },
  people: function () {
    return ["People", "", '<div class="field">' + ic("search") + '<input id="q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Search people" placeholder="Search by name" value="' + esc(view.q || "") + '"></div>' +
      '<div class="scroll-x"><div class="seg" role="group" aria-label="Filter by ring">' + ["All"].concat(RINGS).map(function (r) { return '<button data-act="filter" data-ring="' + r + '" data-k="f:' + r + '" aria-pressed="' + (r === view.ring) + '">' + r + '</button>'; }).join("") + '</div></div><div id="plist">' + peopleList() + '</div>'];
  },
  report: function () {
    var s = L.summary(DATA), room = CAP.Inner - inRing("Inner").length, lost = DATA.filter(function (p) { return L.inRings(p) && p.state === "nodata"; }).length;
    return ["Report", "Emailed monthly", '<div class="email"><div class="email__meta"><span>To <b>maxwell@archerroad.co</b></span><span>Subject <b>Stay in Touch · ' + MONTHS[bp[1] - 1] + ' ' + bp[0] + '</b></span></div><p><b>Where things stand as of ' + bDay + '.</b></p>' +
      '<table class="dt"><thead><tr><th>Ring</th><th class="n">In touch</th><th class="n">Share</th></tr></thead><tbody>' + RINGS.map(function (r) { var c = count(r); return '<tr><td>' + r + '</td><td class="n">' + c.live + ' of ' + c.all + '</td><td class="n">' + c.pct + '%</td></tr>'; }).join("") + '</tbody></table>' +
      '<ul><li>' + (s.waiting === 1 ? "1 person is" : s.waiting + " people are") + ' waiting on a reply from you.</li>' + (room > 0 ? '<li>You have room for ' + room + ' more in your Inner ring.</li>' : '') + (lost ? '<li>I couldn\'t find ' + lost + ' of your people anywhere. Worth checking their contact cards.</li>' : '') + '</ul>' +
      '<p>Did you see anyone in person this month who isn\'t in here? Just reply with their name.</p></div>'];
  },
  person: function () {
    var p = find(view.name); if (!p) return ["Person", "", calm("help", "I can't find that person", "They may have been renamed since Sunday.", '<button class="btn" data-act="back">Back</button>')];
    var n = esc(p.name), note = "", grp = p.group !== null && p.group <= 14 ? "You were both in a group chat " + (p.group === 0 ? "on Sunday" : days(p.group) + " before Sunday") + "." : "";
    if (p.turn) note = '<div class="callout' + (urgent(p) ? " is-urgent" : "") + '"><b>' + (urgent(p) ? "Your turn, and it's been a while" : "Your turn") + '</b><span>' + reason(p) + '</span></div>';
    else if (urgent(p)) note = '<div class="callout is-urgent"><b>It\'s been a while</b><span>' + days(p.days) + ' since you two talked one-on-one. ' + grp + '</span></div>';
    else if ((p.state === "dormant" || p.state === "drifting") && grp) note = '<div class="callout"><b>Around, just not one-on-one</b><span>' + grp + '</span></div>';
    else if (p.state === "nodata") note = '<div class="callout"><b>I can\'t find them</b><span>Nothing in your texts, email or calendar matches this name. Check their contact card, or log it when you talk.</span></div>';
    var ks = Object.keys(p.channels || {}).sort(function (a, b) { return p.channels[b] < p.channels[a] ? -1 : 1; });
    return [esc(bare(p.name)), "", '<div><button class="btn btn--quiet" data-act="back">' + ic("back") + 'Back</button></div><div class="actions">' + pbadge(p) + '<span class="ring">' + (L.inRings(p) ? p.ring + " ring" : "Out of rings") + '</span>' + (p.snoozed ? '<span class="ring">Snoozed until ' + fdate(ACT[L.slug(p.name)].snoozeUntil) + '</span>' : '') + '</div>' + note +
      '<div class="actions"><button class="btn btn--primary" data-act="log" data-mode="' + (p.turn ? "reply" : "log") + '" data-name="' + n + '" data-k="l:' + n + '">Log contact</button>' + (p.turn ? '<button class="btn" data-act="done" data-name="' + n + '" data-k="d:' + n + '">Mark done</button>' : '') + '<button class="btn" data-act="move" data-name="' + n + '" data-k="m:' + n + '">Change ring</button>' + (p.snoozed ? '<button class="btn btn--quiet" data-act="wake" data-name="' + n + '" data-k="w:' + n + '">End snooze</button>' : '') + '</div>' +
      '<dl class="kv"><dt>Last talked</dt><dd>' + (p.last ? chName[p.channel] + ', ' + fdate(p.last) : "Not that I can see") + '</dd><dt>You reached out</dt><dd>' + (p.since_me === null ? "Not that I can see" : fdate(L.addDays(BUILT, -p.since_me))) + '</dd><dt>How you talk</dt><dd>' + (ks.length ? '<span class="chips">' + ks.map(function (k) { return '<span class="chip">' + ic(chIcon[k]) + (chName[k] || k) + ' · ' + fdate(p.channels[k]) + '</span>'; }).join("") + '</span>' : "Nothing yet") + '</dd>' +
      '<dt>Lately feels like</dt><dd>' + (p.seen ? (p.seen === "none" ? "Out of touch" : p.seen + " ring") : "Hard to say") + '</dd></dl>'];
  }
};

// ---------- moving around ----------
var TABS = { rings: ["Rings", "target"], week: ["This week", "calendar"], people: ["People", "users"], report: ["Report", "chart"] };
var view = { page: "rings", ring: "All", q: "" };
var render = function (keep) {
  var onApp = view.page !== "overview", focusKey = keep && document.activeElement && document.activeElement.getAttribute("data-k"), y = window.scrollY;
  $("page-app").hidden = !onApp; $("page-overview").hidden = onApp;
  var mark = function (el, on) { if (on) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current"); };
  document.querySelectorAll("[data-page]").forEach(function (a) { mark(a, (a.dataset.page === "overview") === !onApp); });
  document.querySelectorAll(".tab").forEach(function (t) { mark(t, t.dataset.tab === (view.page === "person" ? view.from : view.page)); });
  if (!onApp) { renderOverview(); if (keep) window.scrollTo(0, y); return; }
  if (store === "loading" && !DB && !keep) return;
  if (keep && view.page === "people" && document.activeElement === $("q")) { $("plist").innerHTML = peopleList(); return; }
  try {
    $("screenMeta").textContent = "";
    var out = (screens[view.page] || screens.rings)();
    $("screenTitle").innerHTML = out[0]; if (out[1]) $("screenMeta").textContent = out[1]; $("screen").innerHTML = out[2];
  } catch (e) {
    console.error("Screen failed", e);
    $("screen").innerHTML = calm("alert", "This screen hit a snag", "Your saved taps are safe.", '<div class="actions"><button class="btn" data-act="again">Try again</button><button class="btn btn--quiet" data-act="tab" data-tab="rings">Go to Rings</button></div>');
  }
  if (!keep) return;
  window.scrollTo(0, y);
  if (focusKey) focusOn(focusKey) || focusOn("h:" + focusKey.slice(2)) || $("screenTitle").focus({ preventScroll: true });
};
var focusOn = function (k) { var el = document.querySelector('[data-k="' + (window.CSS && CSS.escape ? CSS.escape(k) : k) + '"]'); if (el) el.focus({ preventScroll: true }); return !!el; };
var hist = function (fn, v) { try { history[fn](v, "", "#" + v.page); return true; } catch (e) { return false; } };
var go = function (v) {
  v = Object.assign({ ring: "All", q: "" }, v);
  view.y = window.scrollY; view.k = document.activeElement && document.activeElement.getAttribute("data-k");
  hist("replaceState", view); v.depth = (view.depth || 0) + 1; v.prev = Object.assign({}, view, { prev: null });
  view = v; hist("pushState", v); render(); window.scrollTo(0, 0);
  (v.page === "overview" ? $("ovHead") : $("screenTitle")).focus({ preventScroll: true });
};
var arrive = function (v) { view = v; render(); window.scrollTo(0, v.y || 0); if (!(v.k && focusOn(v.k))) $(v.page === "overview" ? "ovHead" : "screenTitle").focus({ preventScroll: true }); };
var back = function () {
  var here = view, to = view.prev || { page: view.from || "rings", ring: "All", q: "" };
  if (view.depth) { try { history.back(); } catch (e) {} setTimeout(function () { if (view === here) arrive(to); }, 300); } else { hist("replaceState", to); arrive(to); }
};
window.addEventListener("popstate", function (e) { closeSheets(); if (e.state && e.state.page) arrive(e.state); else fromHash(); });
var fromHash = function () { var h = location.hash.slice(1); view = { page: h === "overview" || TABS[h] ? h : "rings", ring: "All", q: "", depth: 0 }; hist("replaceState", view); render(); };

// ---------- sheets ----------
var opener = null;
var openSheet = function (d) { opener = document.activeElement && document.activeElement.getAttribute("data-k"); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); };
var closeSheets = function () { document.querySelectorAll("dialog[open]").forEach(function (d) { if (d.close) d.close(); else d.removeAttribute("open"); }); };
document.querySelectorAll("dialog").forEach(function (d) {
  d.addEventListener("click", function (e) { if (e.target === d) closeSheets(); });
  d.addEventListener("close", function () { if (opener) focusOn(opener); });
});
var sheet = function (title, html) { $("sheetTitle").textContent = title; $("sheetBody").innerHTML = html; openSheet($("sheet")); };
var opt = function (name, value, label, on, extra) { return '<label class="opt"><input type="radio" name="' + name + '" value="' + value + '"' + (on ? " checked" : "") + '>' + label + (extra ? '<span class="cap">' + extra + '</span>' : '') + '</label>'; };
var logSheet = function (name, mode) {
  var p = find(name), t = today(), y = L.addDays(t, -1);
  sheet((mode === "reply" ? "How'd you reply to " : "How'd you connect with ") + first(name) + "?", '<fieldset><legend class="vh">How</legend><div class="opts">' + ["voice", "call", "inperson", "other"].map(function (c, i) { return opt("ch", c, ic(chIcon[c]) + chName[c], i === 0); }).join("") + '</div></fieldset>' +
    '<fieldset><legend>When?</legend><div class="opts opts--3">' + opt("day", t, "Today", true) + opt("day", y, "Yesterday") + opt("day", "pick", "Earlier") + '</div><div class="field" id="dayField" hidden><input type="date" id="day" aria-label="Date" max="' + t + '" min="' + L.addDays(t, -365) + '"></div></fieldset>' +
    '<p class="err" id="logErr" role="alert" hidden></p><button class="btn btn--primary" data-act="savelog" data-name="' + esc(name) + '" data-mode="' + mode + '" data-since="' + (p.turn ? p.turn_date : "") + '">Log it</button>');
};
var saveLog = function (b) {
  var q = function (n) { return ($("sheetBody").querySelector('[name="' + n + '"]:checked') || {}).value; }, ch = q("ch"), d = q("day"), t = today(), err = "";
  if (d === "pick") d = $("day").value;
  if (!/^\d{4}-\d\d-\d\d$/.test(d || "")) err = "Pick a day first."; else if (d > t) err = "That day hasn't happened yet."; else if (b.dataset.mode === "reply" && b.dataset.since && d < b.dataset.since) err = first(b.dataset.name) + " wrote on " + fdate(b.dataset.since) + ". Pick that day or later.";
  if (err) { $("logErr").innerHTML = ic("alert") + esc(err); $("logErr").hidden = false; if (!$("dayField").hidden) $("day").focus(); return; }
  closeSheets();
  change(b.dataset.name, function (a) { return L.addLog(a, ch, d); }, "Got it. " + chName[ch] + " with " + first(b.dataset.name) + ", " + (d === t ? "today" : d === L.addDays(t, -1) ? "yesterday" : fdate(d)) + ".");
};
var moveSheet = function (name) {
  var p = find(name);
  sheet("Where does " + first(name) + " belong?", '<fieldset><legend class="vh">Ring</legend><div class="opts opts--1">' + RINGS.concat(["Out"]).map(function (r) {
    var n = inRing(r).length; return opt("ring", r, r === "Out" ? "Out of rings" : r, p.ring === r, r === "Out" ? "" : n + " of " + CAP[r] + (n >= CAP[r] && p.ring !== r ? " · full" : ""));
  }).join("") + '</div></fieldset><button class="btn btn--primary" data-act="savering" data-name="' + esc(name) + '">Save</button>');
};
var saveRing = function (name) {
  var r = $("sheetBody").querySelector('[name="ring"]:checked').value; closeSheets(); if (r === find(name).ring) return;
  var over = CAP[r] && inRing(r).length >= CAP[r] ? " That's over your " + CAP[r] + "." : "";
  change(name, function (a) { a.ring = r; return a; }, first(name) + " is " + (r === "Out" ? "out of your rings" : "in " + r + " now") + "." + over);
};
var recentSheet = function () {
  var seen = {};
  sheet("Recent changes", recent.length ? '<ul class="recent">' + recent.map(function (e, i) { var top = !seen[e.k]; seen[e.k] = 1; return '<li><span>' + esc(e.msg) + '</span>' + (top ? '<button class="btn" data-act="undoat" data-i="' + i + '" aria-label="Undo: ' + esc(e.msg) + '">Undo</button>' : '') + '</li>'; }).join("") + '</ul><p class="cap ink3">Since you opened the page.</p>' : '<p class="small ink2">Nothing changed since you opened the page.</p>');
};

// ---------- find anyone ----------
var hits = [], at = 0, who = null;
var openFind = function () { if ($("find").open) return; closeSheets(); who = null; $("fq").value = ""; drawFind(); openSheet($("find")); $("fq").focus(); };
var drawFind = function () {
  var q = $("fq").value.trim(); at = 0;
  if (who) hits = [["person", "Open " + first(who), "users"], ["log", "Log contact", "check"], ["move", "Change ring", "target"]].map(function (x) { return { act: x[0], label: x[1], icon: x[2] }; }).filter(function (h) { return !q || h.label.toLowerCase().indexOf(q.toLowerCase()) >= 0; });
  else {
    var goTo = Object.keys(TABS).map(function (t) { return { act: "tab", tab: t, label: "Go to " + TABS[t][0], icon: TABS[t][1] }; }).concat([{ act: "tab", tab: "overview", label: "Go to Overview", icon: "chart" }, { act: "recent", label: "Recent changes", icon: "undo" }]);
    hits = q ? L.search(DATA, q).slice(0, 8).map(function (p) { return { p: p }; }).concat(goTo.filter(function (g) { return g.label.toLowerCase().indexOf(q.toLowerCase()) >= 0; })) : L.week(DATA, PICKS, extras).items.map(function (p) { return { p: p }; }).concat(goTo);
  }
  $("fq").placeholder = who ? "What about " + first(who) + "?" : "Find someone";
  $("found").innerHTML = hits.map(function (h, i) { return '<li role="option" id="f' + i + '" data-i="' + i + '" aria-selected="' + (i === 0) + '">' + (h.p ? '<b>' + esc(h.p.name) + '</b>' + pbadge(h.p) : ic(h.icon) + h.label) + '</li>'; }).join("") || '<li class="ink2">No one called \u201c' + esc(q) + '\u201d.</li>';
  $("foundN").textContent = hits.length ? hits.length + " results" : "No results"; aim(0);
};
var aim = function (i) {
  if (!hits.length) return $("fq").removeAttribute("aria-activedescendant");
  at = (i + hits.length) % hits.length;
  $("found").querySelectorAll("li").forEach(function (li, j) { li.setAttribute("aria-selected", j === at); });
  $("fq").setAttribute("aria-activedescendant", "f" + at); $("f" + at).scrollIntoView({ block: "nearest" });
};
var choose = function (i) {
  var h = hits[i]; if (!h) return;
  if (h.p) { who = h.p.name; $("fq").value = ""; drawFind(); $("fq").focus(); return; }
  var name = who; opener = null; closeSheets();
  if (h.act === "person") go({ page: "person", name: name, from: view.page === "person" ? view.from : TABS[view.page] ? view.page : "rings" });
  else if (h.act === "log") logSheet(name, find(name).turn ? "reply" : "log"); else if (h.act === "move") moveSheet(name); else if (h.act === "recent") recentSheet(); else go({ page: h.tab });
};
$("fq").addEventListener("input", drawFind);
$("fq").addEventListener("keydown", function (e) {
  if (e.key === "ArrowDown") { e.preventDefault(); aim(at + 1); } else if (e.key === "ArrowUp") { e.preventDefault(); aim(at - 1); }
  else if (e.key === "Enter") { e.preventDefault(); choose(at); } else if (e.key === "Backspace" && who && !$("fq").value) { who = null; drawFind(); }
});
$("found").addEventListener("click", function (e) { var li = e.target.closest("[data-i]"); if (li) choose(+li.dataset.i); });

// ---------- taps, typing, keys ----------
var acts = {
  tab: function (b) { closeSheets(); go({ page: b.dataset.tab }); },
  person: function (b) { go({ page: "person", name: b.dataset.name, from: view.page }); },
  back: back, find: openFind, reload: loadTaps, recent: recentSheet, close: closeSheets, again: function () { render(true); },
  ring: function (b) { view.ring = view.ring === b.dataset.ring ? "All" : b.dataset.ring; hist("replaceState", view); render(true); },
  filter: function (b) { view.ring = b.dataset.ring; hist("replaceState", view); render(true); },
  all: function () { view.all = true; render(true); },
  clearq: function () { view.q = ""; render(true); $("q").focus(); },
  more: function () { var w = L.week(DATA, PICKS, extras); if (w.queue[0]) { extras.push(w.queue[0].name); render(true); focusOn("h:" + w.queue[0].name); } },
  done: function (b) { var n = b.dataset.name; change(n, function (a) { a.done = today(); return a; }, "Nice. " + first(n) + " is off the list."); },
  snooze: function (b) { var n = b.dataset.name, u = L.addDays(today(), 14); change(n, function (a) { a.snoozeUntil = u; return a; }, first(n) + " can wait until " + fdate(u) + "."); },
  wake: function (b) { var n = b.dataset.name; change(n, function (a) { delete a.snoozeUntil; return a; }, first(n) + " is back."); },
  log: function (b) { logSheet(b.dataset.name, b.dataset.mode); }, savelog: saveLog,
  move: function (b) { moveSheet(b.dataset.name); }, savering: function (b) { saveRing(b.dataset.name); },
  undoat: function (b) { var e = recent[+b.dataset.i]; closeSheets(); undo(e); }
};
document.addEventListener("click", function (e) {
  var pg = e.target.closest("[data-page]"); if (pg) { e.preventDefault(); return go({ page: pg.dataset.page === "overview" ? "overview" : "rings" }); }
  var b = e.target.closest("[data-act]"); if (b && acts[b.dataset.act]) acts[b.dataset.act](b);
});
$("toastBtn").addEventListener("click", function () { var f = toastFn; toastFn = null; $("toast").hidden = true; if (f) f(); });
document.addEventListener("input", function (e) { if (e.target.id === "q") { view.q = e.target.value; hist("replaceState", view); $("plist").innerHTML = peopleList(); } });
document.addEventListener("change", function (e) { if (e.target.name === "day") { var pick = e.target.value === "pick"; $("dayField").hidden = !pick; $("logErr").hidden = true; if (pick) $("day").focus(); } });
document.addEventListener("keydown", function (e) {
  var mod = e.metaKey || e.ctrlKey, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName), open = document.querySelector("dialog[open]");
  if (mod && e.key.toLowerCase() === "k") { e.preventDefault(); return openFind(); }
  if (typing || open || e.altKey) return;
  if (mod && !e.shiftKey && e.key.toLowerCase() === "z") { e.preventDefault(); return undo(); }
  if (mod) return;
  if (e.key === "/") { e.preventDefault(); openFind(); } else if (e.key === "Escape" && view.page === "person") back();
  else if (/^[1-4]$/.test(e.key)) go({ page: Object.keys(TABS)[e.key - 1] });
});
