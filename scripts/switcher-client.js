// Client-side view switcher injected into every built page by scripts/inject-switcher.mjs.
(function () {
  var DATA = /*__GRAPH_DATA__*/ null;
  if (!DATA) return;

  var LS_VIEW = "ts-view", LS_LENS = "ts-lens", LS_SCOPE = "ts-scope";

  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v || d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  var state = {
    view: lsGet(LS_VIEW, "notes"),
    lens: lsGet(LS_LENS, "all"),
    scope: lsGet(LS_SCOPE, "global"),
  };

  var LENSES = [
    ["all", "All"],
    ["digambara", "Digambara"],
    ["svetambara", "Svetambara"],
    ["kanji", "Kanji Swami"],
    ["common", "Common"],
  ];

  function lensOf(node) { return node.lens || "common"; }
  function lensMatch(node) {
    if (state.lens === "all") return true;
    if (lensOf(node) === state.lens) return true;
    if (state.lens === "common" && lensOf(node) === "common") return true;
    return false;
  }

  function currentSlug() {
    var p = location.pathname.replace(/\/$/, "").replace(/\.html$/, "");
    p = decodeURIComponent(p).replace(/^\//, "");
    if (!p || p === "index") p = "index";
    return p;
  }

  function colorFor(slug) {
    if (slug.indexOf("01---") === 0) return "#b45309";
    if (slug.indexOf("02---") === 0) return "#0f766e";
    if (slug.indexOf("03---") === 0) return "#6d28d9";
    if (slug.indexOf("00---") === 0) return "#2563eb";
    if (slug.indexOf("04---") === 0) return "#475569";
    if (slug.indexOf("05---") === 0) return "#92400e";
    return "#334155";
  }

  // ---------- Toolbar ----------
  function buildBar() {
    var old = document.getElementById("ts-switcher");
    if (old) old.remove();
    var bar = document.createElement("div");
    bar.id = "ts-switcher";
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "View and lens switcher");

    var g1 = document.createElement("span");
    g1.className = "ts-group";
    [["notes", "Notes"], ["graph", "Graph"], ["reader", "Reader"]].forEach(function (v) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = v[1];
      b.dataset.view = v[0];
      b.addEventListener("click", function () { applyView(v[0], true); });
      g1.appendChild(b);
    });
    bar.appendChild(g1);

    var sep = document.createElement("span");
    sep.className = "ts-sep";
    bar.appendChild(sep);

    var g2 = document.createElement("span");
    g2.className = "ts-group";
    LENSES.forEach(function (l) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = l[1];
      b.title = "Highlight " + l[1] + " on the graph";
      b.dataset.lens = l[0];
      b.addEventListener("click", function () { applyLens(l[0]); });
      g2.appendChild(b);
    });
    bar.appendChild(g2);

    bar.dataset.bound = "1";
    document.body.appendChild(bar);
    syncButtons();
  }

  function syncButtons() {
    var bar = document.getElementById("ts-switcher");
    if (!bar) return;
    bar.querySelectorAll("[data-view]").forEach(function (b) {
      b.classList.toggle("active", b.dataset.view === state.view);
    });
    bar.querySelectorAll("[data-lens]").forEach(function (b) {
      b.classList.toggle("active", b.dataset.lens === state.lens);
    });
  }

  function setReader(on) {
    var cur = document.documentElement.getAttribute("reader-mode") === "on";
    if (cur !== on) {
      var btn = document.querySelector(".readermode");
      if (btn) btn.click();
      else document.documentElement.setAttribute("reader-mode", on ? "on" : "off");
    }
  }

  function applyView(view, user) {
    state.view = view;
    lsSet(LS_VIEW, view);
    setReader(view === "reader");
    var ov = document.getElementById("ts-graph-overlay");
    if (view === "graph") {
      openGraph();
    } else if (ov) {
      ov.classList.remove("open");
    }
    syncButtons();
    if (user && view === "graph") drawGraph();
  }

  function applyLens(lens) {
    state.lens = lens;
    lsSet(LS_LENS, lens);
    syncButtons();
    var ov = document.getElementById("ts-graph-overlay");
    if (ov && ov.classList.contains("open")) drawGraph();
  }

  // ---------- Graph overlay ----------
  var positions = {};

  function visibleNodes() {
    var slug = currentSlug();
    var bySlug = {};
    DATA.nodes.forEach(function (n) { bySlug[n.slug] = n; });

    if (state.scope === "local" && bySlug[slug]) {
      var keep = {};
      keep[slug] = true;
      DATA.links.forEach(function (e) {
        if (e[0] === slug) keep[e[1]] = true;
        if (e[1] === slug) keep[e[0]] = true;
      });
      return DATA.nodes.filter(function (n) { return keep[n.slug]; });
    }
    return DATA.nodes.slice();
  }

  function ensureOverlay() {
    var ov = document.getElementById("ts-graph-overlay");
    if (ov) return ov;
    ov = document.createElement("div");
    ov.id = "ts-graph-overlay";

    var head = document.createElement("div");
    head.className = "ts-graph-head";
    var title = document.createElement("strong");
    title.id = "ts-graph-title";
    head.appendChild(title);

    var scopeBtn = document.createElement("button");
    scopeBtn.type = "button";
    scopeBtn.id = "ts-graph-scope";
    scopeBtn.addEventListener("click", function () {
      state.scope = state.scope === "global" ? "local" : "global";
      lsSet(LS_SCOPE, state.scope);
      drawGraph();
    });
    head.appendChild(scopeBtn);

    var close = document.createElement("button");
    close.type = "button";
    close.textContent = "✕ Close";
    close.addEventListener("click", function () { applyView("notes", true); });
    head.appendChild(close);
    ov.appendChild(head);

    var legend = document.createElement("div");
    legend.className = "ts-graph-legend";
    legend.innerHTML =
      '<span><i style="background:#2563eb"></i>About</span>' +
      '<span><i style="background:#b45309"></i>Chapters</span>' +
      '<span><i style="background:#0f766e"></i>Concepts</span>' +
      '<span><i style="background:#6d28d9"></i>People</span>' +
      '<span><i style="background:#475569"></i>Study</span>' +
      '<span><i style="background:#92400e"></i>Sources</span>' +
      '<span class="ts-hint">Ring = selected lens · click a node to open it</span>';
    ov.appendChild(legend);

    var canvas = document.createElement("canvas");
    canvas.id = "ts-graph-canvas";
    ov.appendChild(canvas);
    document.body.appendChild(ov);

    ov.addEventListener("click", function (e) {
      if (e.target === ov) applyView("notes", true);
    });
    canvas.addEventListener("click", function (e) {
      var rect = canvas.getBoundingClientRect();
      var x = e.clientX - rect.left, y = e.clientY - rect.top;
      var hit = pickNode(x, y);
      if (hit) location.assign("/" + hit + (hit === "index" ? "" : ""));
    });
    window.addEventListener("resize", function () {
      if (ov.classList.contains("open")) drawGraph();
    });
    return ov;
  }

  var lastDrawn = [];

  function pickNode(x, y) {
    var best = null, bd = 1e9;
    lastDrawn.forEach(function (p) {
      var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bd) { bd = d; best = p; }
    });
    return bd <= 14 * 14 && best ? best.slug : null;
  }

  function openGraph() {
    var ov = ensureOverlay();
    ov.classList.add("open");
    var scopeBtn = document.getElementById("ts-graph-scope");
    if (scopeBtn) scopeBtn.textContent = state.scope === "global" ? "Scope: Global" : "Scope: Local (this page)";
    requestAnimationFrame(drawGraph);
  }

  function drawGraph() {
    var ov = document.getElementById("ts-graph-overlay");
    if (!ov) return;
    var canvas = document.getElementById("ts-graph-canvas");
    var title = document.getElementById("ts-graph-title");
    var scopeBtn = document.getElementById("ts-graph-scope");
    if (!canvas) return;
    if (scopeBtn) scopeBtn.textContent = state.scope === "global" ? "Scope: Global" : "Scope: Local (this page)";

    var lensLabel = (LENSES.filter(function (l) { return l[0] === state.lens; })[0] || [])[1] || "All";
    if (title) title.textContent = "Vault Graph — " + lensLabel + " lens · " + state.scope;

    var w = ov.clientWidth, h = Math.max(320, ov.clientHeight - 110);
    var dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    var ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    var nodes = visibleNodes();
    var keep = {};
    nodes.forEach(function (n) { keep[n.slug] = true; });
    var edges = DATA.links.filter(function (e) { return keep[e[0]] && keep[e[1]]; });

    // Init positions on a seeded ring if new
    var cx = w / 2, cy = h / 2;
    nodes.forEach(function (n, i) {
      if (!positions[n.slug]) {
        var a = (i / Math.max(1, nodes.length)) * Math.PI * 2;
        var r = Math.min(w, h) * 0.36;
        positions[n.slug] = { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
      }
    });

    // Simple force relaxation
    var idx = {};
    nodes.forEach(function (n, i) { idx[n.slug] = i; });
    for (var t = 0; t < 120; t++) {
      for (var i = 0; i < nodes.length; i++) {
        var pi = positions[nodes[i].slug];
        for (var j = i + 1; j < nodes.length; j++) {
          var pj = positions[nodes[j].slug];
          var dx = pi.x - pj.x, dy = pi.y - pj.y;
          var d2 = dx * dx + dy * dy || 1;
          var d = Math.sqrt(d2);
          var f = 900 / Math.max(d, 24);
          if (d > 520) f = Math.min(f, 1.2);
          var ux = (dx / d) * f, uy = (dy / d) * f;
          pi.x += ux * 0.04; pi.y += uy * 0.04;
          pj.x -= ux * 0.04; pj.y -= uy * 0.04;
        }
        pi.x += (cx - pi.x) * 0.01;
        pi.y += (cy - pi.y) * 0.01;
      }
      edges.forEach(function (e) {
        var a = positions[e[0]], b = positions[e[1]];
        if (!a || !b) return;
        var dx = b.x - a.x, dy = b.y - a.y;
        var d = Math.sqrt(dx * dx + dy * dy) || 1;
        var want = 130;
        var f = (d - want) * 0.012;
        var ux = (dx / d) * f, uy = (dy / d) * f;
        a.x += ux * 0.5; a.y += uy * 0.5;
        b.x -= ux * 0.5; b.y -= uy * 0.5;
      });
    }

    var dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var textCol = dark ? "#e5e7eb" : "#1f2937";
    var bySlug = {};
    nodes.forEach(function (n) { bySlug[n.slug] = n; });
    var cur = currentSlug();

    ctx.clearRect(0, 0, w, h);
    edges.forEach(function (e) {
      var a = positions[e[0]], b = positions[e[1]];
      if (!a || !b) return;
      var both = lensMatch(bySlug[e[0]]) && lensMatch(bySlug[e[1]]);
      ctx.strokeStyle = both ? "rgba(148,163,184,0.55)" : "rgba(148,163,184,0.10)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });

    lastDrawn = [];
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    nodes.forEach(function (n) {
      var p = positions[n.slug];
      var match = lensMatch(n);
      var r = match && state.lens !== "all" ? 8 : 6;
      ctx.globalAlpha = match ? 1 : 0.22;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = colorFor(n.slug);
      ctx.fill();
      if (match && state.lens !== "all") {
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#f59e0b";
        ctx.stroke();
      }
      if (n.slug === cur) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = dark ? "#fff" : "#111827";
        ctx.beginPath(); ctx.arc(p.x, p.y, r + 3.5, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = textCol;
      ctx.globalAlpha = match ? 0.95 : 0.3;
      ctx.fillText(n.title, p.x, p.y - r - 5);
      ctx.globalAlpha = 1;
      lastDrawn.push({ slug: n.slug, x: p.x, y: p.y });
    });
  }

  function init() {
    buildBar();
    if (state.view === "reader") setReader(true);
    else if (state.view === "graph") openGraph();
  }

  document.addEventListener("nav", init);
  document.addEventListener("render", init);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
