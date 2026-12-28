/* Overview: the big picture. Shares the helpers defined in app.js. */
  var NS = function (tag, attrs) { return '<' + tag + Object.keys(attrs).map(function (k) { return ' ' + k + '="' + attrs[k] + '"'; }).join("") + '/>'; };
  var renderOverview = function () {
    var W = WEEKLY, S = L.summary(DATA), weeksIn = W && W.weeks && W.weeks.length ? W.weeks : null;
    $("ovStamp").textContent = "Updated " + bDow + " " + bDay + (weeksIn ? " · trends go back to " + weeksIn[0].label : "");
    $("ovHead").textContent = S.head; $("ovBody").textContent = S.body;
    $("stats").innerHTML = '<div><b>' + S.waiting + '</b>waiting on you</div><div><b class="' + (S.urgent ? "is-urgent" : "") + '">' + S.urgent + '</b>been a while</div>' +
      '<div><b>' + S.quiet + '</b>gone quieter than you\'d like</div>' + (weeksIn ? '<div><b>' + weeksIn[weeksIn.length - 1].reached + '</b>talked to in the last week</div>' : '');
    $("trends").hidden = !weeksIn; $("noTrends").hidden = !!weeksIn;
    if (!weeksIn) return;
    var weeks = W.weeks, n = weeks.length;
    // then vs now
    guard(function () {
      var back = Math.max(0, n - 5), then = weeks[back], now = weeks[n - 1], tg = W.targets || {};
      $("thenNow").innerHTML = RINGS.map(function (r) {
        var a = then.live[r], b = now.live[r], g = tg[r], lo = Math.min(a, b), hi = Math.max(a, b), d = b - a;
        var cnt = inRing(r).filter(function (p) { return p.state === "live"; }).length + " of " + inRing(r).length;
        return '<div class="tn"><span class="tn__name">' + r + '</span><div class="tn__track" role="img" aria-label="' + r + ': ' + b + ' percent now, ' + a + ' four weeks ago' + (g ? ', target ' + g : '') + '">' +
          '<span class="tn__bar" style="left:' + lo + '%;width:' + (hi - lo) + '%"></span>' + (g ? '<span class="tn__goal" style="left:' + g + '%" title="Target ' + g + '%"></span>' : '') +
          '<span class="tn__dot tn__dot--then" style="left:' + a + '%"></span><span class="tn__dot tn__dot--now" style="left:' + b + '%"></span></div>' +
          '<span class="tn__num"><b>' + b + '%</b>' + (d ? (d > 0 ? 'up ' : 'down ') + Math.abs(d) + ' since ' + then.label : 'same as ' + then.label) + '<br><span class="cap ink3">' + cnt + (g ? ' · target ' + g + '%' : '') + '</span></span></div>';
      }).join("") + '<div class="legend"><span><i class="then"></i>' + then.label + '</span><span><i class="now"></i>Now</span><span><i class="goal"></i>Target</span></div>';
      $("chRingsNote").textContent = W.note;
    });
    // heatmap: Inner + Close
    guard(function () {
      var H = W.heat || [], cols = weeks.length;
      var lab = { live: "In touch", turn: "Waiting on you", drifting: "Slipping", dormant: "Gone quiet", nodata: "No data" };
      var html = '', cur = null;
      H.forEach(function (row) {
        if (row.ring !== cur) { cur = row.ring; html += '<div class="heat__row" style="--cols:' + cols + '"><span class="heat__ring">' + cur + '</span></div>'; }
        html += '<div class="heat__row" style="--cols:' + cols + '"><span class="heat__name" title="' + esc(row.name) + '">' + esc(row.name.replace(/\s*\(.*\)$/, "")) + '</span>' +
          row.states.map(function (st, i) { return '<span class="hc hc--' + st + '" title="' + weeks[i].label + ': ' + lab[st] + '"></span>'; }).join("") + '</div>';
      });
      html += '<div class="heat__row" style="--cols:' + cols + '"><span></span>' + weeks.map(function (wk, i) { return '<span class="heat__axis">' + (i % 4 === 0 || i === cols - 1 ? wk.label : '') + '</span>'; }).join("") + '</div>';
      $("heat").innerHTML = html;
      $("heat").parentNode.scrollLeft = 1e4;   // newest weeks first in view
      $("heatLegend").innerHTML = ["live", "turn", "drifting", "dormant"].map(function (k) { return '<span><i class="hc hc--' + k + '"></i>' + lab[k] + '</span>'; }).join("");
    });
    // most in touch
    guard(function () {
      var TOP = W.top;
      if (!TOP) { $("topTable").innerHTML = ""; $("topNote").textContent = "Still counting."; return; }
      var draw = function (k) {
        var rows = TOP[k];
        $("topTable").innerHTML = '<thead><tr><th>#</th><th>Person</th><th>Ring</th><th class="n">Days in touch</th><th class="n">Texts</th><th class="n">WhatsApp</th><th class="n">Calls</th><th class="n">Meetings</th></tr></thead><tbody>' +
          rows.map(function (x, i) { return '<tr><td class="rank">' + (i + 1) + '</td><td class="who">' + esc(x.name) + '</td><td data-label="Ring">' + (x.ring || "None") + '</td><td class="n" data-label="Days in touch"><b>' + x.days + '</b></td><td class="n' + (x.text ? "" : " zero") + '" data-label="Texts">' + x.text + '</td><td class="n' + (x.wa ? "" : " zero") + '" data-label="WhatsApp">' + x.wa + '</td><td class="n' + (x.call ? "" : " zero") + '" data-label="Calls">' + x.call + '</td><td class="n' + (x.cal ? "" : " zero") + '" data-label="Meetings">' + x.cal + '</td></tr>'; }).join("") + '</tbody>';
        Array.prototype.forEach.call(document.querySelectorAll("#topSeg button"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.win === k)); });
      };
      draw("d30");
      $("topSeg").onclick = function (e) { var b = e.target.closest("[data-win]"); if (b) draw(b.dataset.win); };
      $("topNote").textContent = TOP.note;
    });
    // wider circle: a verdict card per chart, opening a detail dialog
    guard(function () {
      var C = W.cards || {}, G = W.gaps || {}, i4 = Math.max(0, n - 5), since = C.since || weeks[i4].label;
      var nm = function (x) { return esc(x.replace(/\s*\(.*\)$/, "")); };
      var few = function (a) { return a.length ? a.slice(0, 3).map(function (x) { return nm(x.name); }).join(", ") + (a.length > 3 ? ' <span class="ink3">+' + (a.length - 3) + ' more</span>' : '') : '<span class="ink3">nobody</span>'; };
      var total = function (segs) { return segs.reduce(function (t, x) { return t + x[0]; }, 0); };
      var avg = function (a) { return Math.round(a.reduce(function (t, v) { return t + v; }, 0) / a.length); };
      var mood = function (d, upIsBad) { var worse = upIsBad ? d >= 2 : d <= -2, better = upIsBad ? d <= -2 : d >= 2; return worse ? ["is-worse", upIsBad ? "Getting worse" : "Below usual"] : better ? ["is-better", upIsBad ? "Getting better" : "Above usual"] : ["is-steady", "Steady"]; };
      var vs = function (now, then) { var d = now - then; return d === 0 ? "same as " + since : (d > 0 ? "up " + d : "down " + (-d)) + " since " + since; };
      var usual = function (now, a, more, fewer) { return now > a + 2 ? more + " your usual " + a : now < a - 2 ? fewer + " your usual " + a : "about your usual " + a; };
      var defs = [];
      ["Keep", "Wide"].forEach(function (r) {
        var rows = G[r] || []; if (!rows.length) return;
        var s = rows.map(function (x) { return x.turn + x.drifting + x.dormant; }), now = s[n - 1], then = s[i4], first = s[0], last = rows[n - 1], cd = C[r] || { quiet: [], back: [] }, quietish = last.drifting + last.dormant;
        defs.push({ id: r, title: r, mood: mood(now - then, true), series: s,
          verdict: now + " of " + inRing(r).length + " need you, " + vs(now, then) + (Math.abs(now - first) >= 3 ? ", " + (now > first ? "up from " : "down from ") + first + " on " + weeks[0].label : "") + ".",
          why: quietish > last.turn * 2 ? "Mostly people you haven't reached out to, not people waiting on you." : last.turn >= quietish ? "Mostly people waiting on your reply." : "A mix of people waiting on you and people slipping.",
          moves: [["Went quiet", cd.quiet], ["Came back", cd.back]],
          rows: rows.map(function (x) { return [[x.turn, "var(--action)", "waiting on you"], [x.drifting, "var(--navy-line)", "slipping"], [x.dormant, "var(--border-strong)", "gone quiet"]]; }),
          legend: [["Waiting on you", "var(--action)"], ["Slipping", "var(--navy-line)"], ["Gone quiet", "var(--border-strong)"]],
          lists: [["Went quiet since " + since, cd.quiet.map(function (x) { return [x.name, (ST[x.to] ? ST[x.to][0] : "") + (x.days != null ? " · last talked " + x.days + " days ago" : "")]; })],
                  ["Back in touch since " + since, cd.back.map(function (x) { return [x.name, ""]; })]] });
      });
      guard(function () {
        var s = weeks.map(function (k) { return k.turn; }), now = s[n - 1], then = s[i4], u = weeks[n - 1].urgent, mx = Math.max.apply(null, s), a = avg(s.slice(0, n - 1)), cd = C.turn || { "new": [], cleared: [] };
        var waiting = DATA.filter(function (p) { return p.turn; }).sort(function (x, y) { return (y.since_me || 0) - (x.since_me || 0); });
        defs.push({ id: "turn", title: "Waiting on you", mood: mood(now - then, true), series: s,
          verdict: now + " waiting on you, " + (now === mx && now > a ? "the most in " + n + " weeks" : usual(now, a, "above", "below")) + ".",
          why: u ? u + (u === 1 ? " has" : " have") + " been waiting a while." : "Nobody has been waiting long.",
          moves: [["New", cd["new"]], ["Answered", cd.cleared]],
          rows: weeks.map(function (k) { return [[k.turn - k.urgent, "var(--action)", "waiting"], [k.urgent, "var(--urgent-fill)", "been a while"]]; }),
          legend: [["Waiting on you", "var(--action)"], ["Been a while", "var(--urgent-fill)"]],
          lists: [["Waiting now", waiting.map(function (p) { return [p.name, (p.since_me != null ? p.since_me + " days" : "") + (urgent(p) ? " · been a while" : "")]; })],
                  ["New since " + since, cd["new"].map(function (x) { return [x.name, x.ring]; })],
                  ["Answered since " + since, cd.cleared.map(function (x) { return [x.name, x.ring]; })]] });
      });
      guard(function () {
        var s = weeks.map(function (k) { return k.reached; }), now = s[n - 1], a = avg(s.slice(0, n - 1)), cd = C.reach || { missed: [], fresh: [] };
        defs.push({ id: "reach", title: "People you talked to", mood: mood(now > a + 2 ? 2 : now < a - 2 ? -2 : 0, false), series: s,
          verdict: now + " people this week, " + usual(now, a, "more than", "fewer than") + ".",
          why: cd.missed.length ? cd.missed.length + " people you hear from most weeks didn't come up this week." : "Everyone you usually talk to came up this week.",
          moves: [["Usually, not this week", cd.missed], ["New this week", cd.fresh]],
          rows: weeks.map(function (k) { return [[k.reached, "var(--action)", "people"]]; }), legend: null,
          lists: [["Usually in touch, not this week", cd.missed.map(function (x) { return [x.name, x.ring]; })],
                  ["New this week", cd.fresh.map(function (x) { return [x.name, x.ring]; })]] });
      });

      var spark = function (s) {
        var w = 240, h = 40, p = 4, mx = Math.max.apply(null, s), mn = 0, rg = mx || 1;
        var X = function (i) { return (p + i * (w - 2 * p) / (s.length - 1)).toFixed(1); }, Y = function (v) { return (p + (1 - (v - mn) / rg) * (h - 2 * p)).toFixed(1); };
        return '<svg class="wc__spark" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><polyline points="' + s.map(function (v, i) { return X(i) + "," + Y(v); }).join(" ") + '" fill="none" stroke="var(--action)" stroke-width="1.5" stroke-linejoin="round"/>' +
          NS("circle", { cx: X(i4), cy: Y(s[i4]), r: 3, fill: "var(--surface)", stroke: "var(--border-strong)", "stroke-width": 1.5 }) + NS("circle", { cx: X(s.length - 1), cy: Y(s[s.length - 1]), r: 3.5, fill: "var(--action)" }) + '</svg>';
      };
      var card = function (d) {
        return '<button class="wc" data-wc="' + d.id + '" data-k="wc:' + d.id + '" aria-haspopup="dialog"><span class="wc__top"><span class="wc__title">' + d.title + '</span><span class="wc__state ' + d.mood[0] + '">' + d.mood[1] + '</span></span>' +
          '<span class="wc__verdict">' + d.verdict + '</span><span class="wc__why">' + d.why + '</span>' + spark(d.series) +
          '<span class="wc__moves">' + d.moves.map(function (m) { return '<span><b>' + m[0] + ' (' + m[1].length + ')</b>' + few(m[1]) + '</span>'; }).join("") + '</span>' +
          '<span class="wc__open">Open the full chart</span></button>';
      };
      var chart = function (d) {
        var rows = d.rows, w = 680, h = 250, L = 34, R = 8, T = 12, B = 28, nn = rows.length, bw = (w - L - R) / nn;
        var tot = rows.map(total), max = Math.ceil((Math.max.apply(null, tot) || 1) / 5) * 5, Y = function (v) { return T + (1 - v / max) * (h - T - B); }, g = '';
        [0, max / 2, max].forEach(function (v) { g += NS("line", { x1: L, x2: w - R, y1: Y(v), y2: Y(v), stroke: "var(--border)" }) + '<text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + v + '</text>'; });
        rows.forEach(function (segs, i) {
          var base = 0, bx = L + i * bw + 2, bwid = Math.max(2, bw - 4), parts = segs.filter(function (x) { return x[0]; });
          g += '<g><title>' + weeks[i].label + ': ' + tot[i] + (segs.length > 1 && parts.length ? ' (' + parts.map(function (x) { return x[0] + ' ' + x[2]; }).join(', ') + ')' : '') + '</title>' +
            NS("rect", { x: bx.toFixed(1), y: T, width: bwid.toFixed(1), height: (h - T - B), fill: "transparent" });
          segs.forEach(function (x) { if (!x[0]) return; g += NS("rect", { x: bx.toFixed(1), y: Y(base + x[0]).toFixed(1), width: bwid.toFixed(1), height: (Y(base) - Y(base + x[0])).toFixed(1), fill: x[1], rx: 1 }); base += x[0]; });
          g += '</g>';
          if (i === nn - 1 || (i % 4 === 0 && nn - 1 - i >= 3)) g += '<text x="' + (bx + bwid / 2) + '" y="' + (h - 8) + '" text-anchor="middle">' + weeks[i].label + '</text>';
        });
        return '<div class="scroll-x"><svg class="wcd__chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(d.title) + ', week by week. Hover a bar for its numbers.">' + g + '</svg></div>' +
          (d.legend ? '<div class="legend">' + d.legend.map(function (l) { return '<span><i style="--sw:' + l[1] + '"></i>' + l[0] + '</span>'; }).join("") + '</div>' : '');
      };
      var table = function (d) {
        var heads = d.rows[0].length > 1 ? d.rows[0].map(function (x) { return '<th class="n">' + x[2].charAt(0).toUpperCase() + x[2].slice(1) + '</th>'; }).join("") : '';
        return '<details><summary>Week by week numbers</summary><div class="scroll-x"><table class="dt"><thead><tr><th>Sunday</th>' + heads + '<th class="n">Total</th></tr></thead><tbody>' +
          d.rows.map(function (segs, i) { return '<tr><td>' + weeks[i].label + '</td>' + (heads ? segs.map(function (x) { return '<td class="n">' + x[0] + '</td>'; }).join("") : '') + '<td class="n"><b>' + total(segs) + '</b></td></tr>'; }).reverse().join("") + '</tbody></table></div></details>';
      };
      var detail = function (d) {
        return '<p><span class="wc__state ' + d.mood[0] + '">' + d.mood[1] + '</span></p><p>' + d.verdict + ' <span class="ink2">' + d.why + '</span></p>' + chart(d) +
          '<div class="wcd__lists">' + d.lists.map(function (l) { return '<div><h4>' + l[0] + ' (' + l[1].length + ')</h4>' + (l[1].length ? '<ul>' + l[1].map(function (x) { return '<li><span>' + nm(x[0]) + '</span><span>' + esc(x[1] || "") + '</span></li>'; }).join("") + '</ul>' : '<p class="small ink3">Nobody.</p>') + '</div>'; }).join("") + '</div>' + table(d);
      };
      $("wcSince").textContent = since;
      $("wcGrid").innerHTML = defs.map(card).join("");
      var dlg = $("wcd");
      $("wcGrid").onclick = function (e) {
        var b = e.target.closest("[data-wc]"); if (!b) return;
        var d = defs.filter(function (x) { return x.id === b.dataset.wc; })[0];
        $("wcdTitle").textContent = d.title; $("wcdBody").innerHTML = detail(d); 
        openSheet(dlg);
      };
    });
    // movers
    guard(function () {
    $("movers").innerHTML = W.movers.length ? W.movers.map(function (m) { return '<div class="mover"><span><b>' + esc(m.name) + '</b> <span class="ink3">' + m.ring + '</span></span><span>' + ST[m.from][0] + ' → ' + ST[m.to][0] + '</span></div>'; }).join("") + '<p class="cap ink3">Compared with a week earlier.</p>' : '<p class="small ink2">Nobody moved this week.</p>';
    });
    guard(function () {
    $("coverage").innerHTML = '<dl>' + W.coverage.map(function (c) { return '<div class="covrow"><dt>' + c[0] + '</dt><dd>' + c[1] + '</dd></div>'; }).join("") + '</dl>';
    });
    guard(function () {
      var O = W.outside || { rows: [], note: "" };
      $("outside").hidden = !O.rows.length; $("outsideAsOf").textContent = O.asof ? fdate(O.asof) : "an earlier day";
      $("outsideRows").innerHTML = O.rows.map(function (r) { return '<tr><td class="who">' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td class="mono">' + esc(r[2]) + '</td><td data-label="Ring">' + esc(r[3]) + '</td></tr>'; }).join("");
      $("outsideNote").textContent = O.note || "";
    });
  };
