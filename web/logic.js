/* Pure rules for the page: no DOM, no storage. Run in the browser and by node --test.
   Numbers come from config.json; the Python twin is rules.py. */
var Logic = function (cfg) {
  var RINGS = ["Inner", "Close", "Keep", "Wide"], THR = cfg.thresholds, CAP = cfg.caps, GOAL = 3;
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var dayDiff = function (a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); };
  var localDay = function (d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
  var addDays = function (iso, n) { var p = iso.split("-").map(Number); return localDay(new Date(p[0], p[1] - 1, p[2] + n)); };
  var slug = function (n) { return n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120) || "x"; };

  var classify = function (days, ring) {
    if (days === null || days === undefined) return "nodata";
    return days <= THR[ring] ? "live" : days <= 2 * THR[ring] ? "drifting" : "dormant";
  };
  var seenAs = function (days) {
    if (days === null || days === undefined) return null;
    return RINGS.filter(function (r) { return days <= THR[r]; })[0] || "none";
  };
  var urgent = function (p) {
    if (!THR[p.ring]) return false;
    return !!((p.turn && p.since_me !== null && p.since_me >= THR[p.ring]) || (p.state === "dormant" && (p.ring === "Inner" || p.ring === "Close")));
  };
  var shown = function (p) { return p.turn ? "turn" : p.state; };
  var inRings = function (p) { return !!THR[p.ring]; };

  // ---- saved taps ----
  var logsOf = function (a) {
    a = a || {};
    return (a.logs || (a.logged ? [a.logged] : [])).filter(function (x) { return x && x.date && x.channel; });
  };
  var addLog = function (a, channel, date) {
    var next = clone(a), logs = logsOf(a).filter(function (x) { return !(x.date === date && x.channel === channel); });
    logs.push({ channel: channel, date: date });
    logs.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; });
    next.logs = logs.slice(-60);
    next.logged = next.logs[next.logs.length - 1];
    return next;
  };
  /* The person as built on Sunday, plus whatever has been tapped since. Never mutates its input. */
  var derive = function (base, a, ctx) {
    var p = clone(base);
    p.wasTurn = !!base.turn; p.doneWeek = false; p.snoozed = false;
    if (!a) return p;
    if (a.ring) p.ring = a.ring;
    p.channels = p.channels || {};
    logsOf(a).forEach(function (l) {
      var since = Math.max(0, dayDiff(l.date, ctx.built));
      if (!p.channels[l.channel] || l.date > p.channels[l.channel]) p.channels[l.channel] = l.date;
      if (!p.last || l.date >= p.last) { p.last = l.date; p.days = since; p.channel = l.channel; }
      p.since_me = p.since_me === null || p.since_me === undefined ? since : Math.min(p.since_me, since);
      if (p.turn && l.date >= p.turn_date) p.turn = false;
    });
    if (a.done) { if (p.turn && a.done >= p.turn_date) p.turn = false; p.doneWeek = a.done >= ctx.built; }
    if (THR[p.ring]) p.state = classify(p.days, p.ring);
    p.seen = seenAs(p.days);
    p.snoozed = !!(a.snoozeUntil && a.snoozeUntil > ctx.today);
    return p;
  };

  // ---- ordering ----
  var ORDER = { turn: 0, dormant: 1, drifting: 2, nodata: 3, live: 4 };
  var byNeed = function (a, b) {
    return (urgent(b) - urgent(a)) || ORDER[shown(a)] - ORDER[shown(b)] || RINGS.indexOf(a.ring) - RINGS.indexOf(b.ring) ||
      (shown(a) === "turn" ? (b.since_me || 0) - (a.since_me || 0) : (b.days || 0) - (a.days || 0));
  };
  var needsYou = function (list, ring) {
    return list.filter(function (p) { return inRings(p) && shown(p) !== "live" && !p.snoozed && (!ring || p.ring === ring); }).sort(byNeed);
  };

  /* The week's list. Sunday's picks hold their place, done or not. A snoozed pick is swapped for the next person.
     Finishing one never pulls in another: that only happens through `extras`. */
  var week = function (list, locked, extras) {
    var by = {}, used = {}, items = [];
    list.forEach(function (p) { by[p.name] = p; });
    var add = function (p) { if (p && !used[p.name] && inRings(p) && !p.snoozed) { used[p.name] = true; items.push(p); } };
    locked.forEach(function (n) { if (by[n] && (by[n].turn || by[n].wasTurn)) add(by[n]); });
    list.filter(function (p) { return p.doneWeek && p.wasTurn; }).forEach(add);
    (extras || []).forEach(function (n) { add(by[n]); });
    var queue = list.filter(function (p) { return p.turn && inRings(p) && !p.snoozed && !used[p.name]; }).sort(byNeed);
    while (items.length < GOAL && queue.length) add(queue.shift());
    var isDone = function (p) { return p.doneWeek || !p.turn; };
    var done = items.filter(isDone).length;
    return { items: items, done: done, goal: items.length, complete: items.length > 0 && done === items.length, queue: queue, isDone: isDone };
  };

  // ---- Overview headline, from the numbers ----
  var summary = function (list) {
    var ppl = list.filter(inRings), near = ppl.filter(function (p) { return p.ring === "Inner" || p.ring === "Close"; });
    var isQuiet = function (p) { return !p.turn && (p.state === "drifting" || p.state === "dormant"); };
    var n = { waiting: ppl.filter(function (p) { return p.turn; }).length, nearWaiting: near.filter(function (p) { return p.turn; }).length,
      nearQuiet: near.filter(isQuiet).length, quiet: ppl.filter(isQuiet).length, urgent: ppl.filter(urgent).length };
    var people = function (k) { return k + (k === 1 ? " person" : " people"); };
    var head, body;
    if (n.nearQuiet) head = people(n.nearQuiet) + " close to you " + (n.nearQuiet === 1 ? "has" : "have") + " gone quiet.";
    else if (!n.waiting && !n.quiet) head = "You're in touch with everyone you want to be.";
    else if (n.waiting) head = (n.nearWaiting ? "" : "Your close people are good. ") + (n.waiting === 1 ? "One reply is" : n.waiting + " replies are") + " waiting on you.";
    else head = "Your close people are good, and nobody's waiting on you.";
    body = (n.waiting ? people(n.waiting) + " wrote last and " + (n.waiting === 1 ? "hasn't" : "haven't") + " heard back" + (n.nearWaiting ? ", " + n.nearWaiting + " of them in your Inner or Close ring" : "") + ". " : "") +
      (n.quiet ? people(n.quiet) + " " + (n.quiet === 1 ? "has" : "have") + " gone quieter than you'd like." : "");
    n.head = head; n.body = body.trim();
    return n;
  };

  // ---- search ----
  var fold = function (s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
  var search = function (list, q) {
    var t = fold(q).trim().split(/\s+/).filter(Boolean);
    if (!t.length) return list.slice();
    var score = function (p) {
      var n = fold(p.name), words = n.split(/[^a-z0-9]+/), s = 0;
      for (var i = 0; i < t.length; i++) {
        if (n.indexOf(t[i]) < 0) return -1;
        s += n.indexOf(t[i]) === 0 ? 3 : words.some(function (w) { return w.indexOf(t[i]) === 0; }) ? 2 : 1;
      }
      return s;
    };
    return list.map(function (p) { return [score(p), p]; }).filter(function (x) { return x[0] >= 0; })
      .sort(function (a, b) { return b[0] - a[0] || a[1].name.localeCompare(b[1].name); }).map(function (x) { return x[1]; });
  };

  /* Saves one document at a time per person, retries, and reports what to fall back to if it can't. */
  var makeSaver = function (o) {
    var chain = {}, confirmed = {}, ver = {}, pending = 0, waits = o.waits || [600, 1800];
    var attempt = function (k, doc, i) {
      return Promise.resolve().then(function () { return o.write(k, doc); }).catch(function (e) {
        if (i >= waits.length || (e && (e.code === "quota_exceeded" || e.code === "permission_denied"))) throw e;
        return o.sleep(waits[i]).then(function () { return attempt(k, doc, i + 1); });
      });
    };
    return {
      confirm: function (k, doc) { confirmed[k] = doc; },
      save: function (k, doc) {
        var v = ver[k] = (ver[k] || 0) + 1;
        pending++; o.onState && o.onState(pending);
        var run = (chain[k] || Promise.resolve()).then(function () {
          if (v !== ver[k]) return { ok: true, superseded: true };
          return attempt(k, doc, 0).then(function () { confirmed[k] = doc; return { ok: true }; }, function (e) {
            return v !== ver[k] ? { ok: true, superseded: true } : { ok: false, error: e, fallback: confirmed[k] || null };
          });
        }).then(function (r) { pending--; o.onState && o.onState(pending); return r; });
        chain[k] = run;
        return run;
      }
    };
  };

  return { RINGS: RINGS, THR: THR, CAP: CAP, clone: clone, dayDiff: dayDiff, localDay: localDay, addDays: addDays, slug: slug, classify: classify, seenAs: seenAs,
    urgent: urgent, shown: shown, inRings: inRings, logsOf: logsOf, addLog: addLog, derive: derive, needsYou: needsYou, week: week, summary: summary, search: search, makeSaver: makeSaver };
};
if (typeof module !== "undefined") module.exports = Logic;
