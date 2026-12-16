/* ===== Mapa do Brasil com divisas estaduais e zoom na Região Sul ===== */
function buildMaps(root) {
  $$("[data-map]", root).forEach((box) => {
    if (box.dataset.mDone) return; box.dataset.mDone = "1";
    const NS = "http://www.w3.org/2000/svg";
    const { w, h, states, pts } = BR_MAP;
    states.forEach((s) => { s.c = s.c.map(Math.abs); }); // centróide gerado com sinal invertido
    const SOUTH = { PR: "st--pr", SC: "st--sc", RS: "st--rs" };
    const NAMES = { PR: "Paraná", SC: "Santa Catarina", RS: "Rio Grande do Sul" };
    const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent && parent.appendChild(n); return n; };
    const svg = el("svg", { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: "xMidYMid meet" });
    const g = el("g", { class: "zoomg" }, svg);
    g.style.transformBox = "view-box"; g.style.transformOrigin = "0 0";
    const others = el("g", {}, g), south = el("g", {}, g);
    states.forEach((s) => {
      const p = el("path", { d: s.d, class: "st" + (SOUTH[s.s] ? " st--s " + SOUTH[s.s] : "") }, SOUTH[s.s] ? south : others);
      el("title", {}, p).textContent = s.n;
    });
    // siglas (vista Brasil)
    const br = el("g", { class: "map-br" }, g);
    states.forEach((s) => { if (s.s === "DF") return; const t = el("text", { x: s.c[0], y: s.c[1] + 6, "text-anchor": "middle", class: "lbl-sig", "font-size": 17 }, br); t.textContent = s.s; });
    // rótulos da Região Sul (vista Sul)
    const sul = el("g", { class: "map-sul" }, g);
    const lblPos = { PR: [0, 0], SC: [-6, -4], RS: [-14, -14] };
    states.filter((s) => SOUTH[s.s]).forEach((s) => {
      const [dx, dy] = lblPos[s.s];
      const t = el("text", { x: s.c[0] + dx, y: s.c[1] + dy, "text-anchor": "middle", class: "lbl-st", "font-size": 13 }, sul); t.textContent = s.s;
      const n = el("text", { x: s.c[0] + dx, y: s.c[1] + dy + 8.5, "text-anchor": "middle", class: "lbl-nm", "font-size": 5.6 }, sul); n.textContent = NAMES[s.s];
    });
    const [cx, cy] = pts.cachoeirinha;
    // três cidades importantes por estado (posições calculadas da latitude e longitude)
    const CITIES = [
      ["Curitiba", 577.8, 739.9], ["Londrina", 533.7, 688.9], ["Maringá", 515.9, 691.7, "end"],
      ["Florianópolis", 594.7, 791.9], ["Joinville", 587.7, 760.9], ["Chapecó", 500.1, 780.0],
      ["Caxias do Sul", 533.5, 829.6], ["Passo Fundo", 504.9, 807.9], ["Pelotas", 506.5, 891.9],
    ];
    // rotas pontilhadas do data center até cada cidade: o traço é desenhado, vira pontilhado em movimento
    // e um ponto de dados percorre a rota em loop
    const routes = el("g", { class: "map-routes" }, sul);
    CITIES.forEach(([, x2, y2], i) => {
      const dx = x2 - cx, dy = y2 - cy, len = Math.hypot(dx, dy) || 1;
      let nx = -dy / len, ny = dx / len;
      if ((nx < 0) !== (dx < -5)) { nx = -nx; ny = -ny; } // cidades a oeste curvam para oeste, as demais para leste
      const bow = Math.min(16, len * 0.13);
      const d = `M${cx} ${cy} Q${((cx + x2) / 2 + nx * bow).toFixed(1)} ${((cy + y2) / 2 + ny * bow).toFixed(1)} ${x2} ${y2}`;
      const style = `--i:${i}`;
      el("path", { d, class: "map-trace", pathLength: 1, style }, routes);
      el("path", { d, class: "map-route", style }, routes);
      if (RM) return;
      const dot = el("circle", { r: 1.6, class: "map-flow", style }, routes);
      el("animateMotion", { dur: `${(1.6 + len / 70).toFixed(2)}s`, begin: `${(i * 0.23).toFixed(2)}s`, repeatCount: "indefinite", path: d }, dot);
    });
    CITIES.forEach(([name, x, y, anchor]) => {
      el("circle", { cx: x, cy: y, r: 2.1, fill: "#17213f", stroke: "#fff", "stroke-width": 0.8 }, sul);
      const t = el("text", { x: anchor ? x - 4 : x + 4, y: y + 2, "text-anchor": anchor || "start", class: "lbl-city", "font-size": 5.8, "stroke-width": 2.2 }, sul); t.textContent = name;
    });
    // Porto Alegre: fica a poucos quilômetros do data center, então entra sem rota, com o nome à esquerda
    const [px, py] = pts.portoalegre;
    el("circle", { cx: px, cy: py, r: 2.1, fill: "#17213f", stroke: "#fff", "stroke-width": 0.8 }, sul);
    const poa = el("text", { x: px - 4, y: py - 0.8, "text-anchor": "end", class: "lbl-city", "font-size": 5.8, "stroke-width": 2.2 }, sul); poa.textContent = "Porto Alegre";
    // ponto do data center (sempre visível depois da animação)
    const pin = el("g", { class: "map-on" }, g);
    el("circle", { cx, cy, r: 5, class: "map-pulse" }, pin);
    el("circle", { cx, cy, r: 5, class: "map-pulse" }, pin);
    el("circle", { cx, cy, r: 3.2, fill: "#f9ed2a", stroke: "#17213f", "stroke-width": 1.1 }, pin);
    const pl = el("text", { x: cx - 5, y: cy + 11, "text-anchor": "end", class: "lbl-city map-sul", "font-size": 6.2, "stroke-width": 2.4 }, pin); pl.textContent = "PARKS · Cachoeirinha";
    $(".js-map", box).appendChild(svg);

    let zoomed = false, touched = false;
    const btns = $$("[data-zoom]", box);
    const setZoom = (mode) => {
      zoomed = mode === "sul";
      box.classList.toggle("is-sul", zoomed);
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.zoom === mode)));
      if (!zoomed) { g.style.transform = "none"; return; }
      const b = south.getBBox();
      const s = Math.min(w / b.width, h / b.height) * 0.84;
      const tx = w / 2 - s * (b.x + b.width / 2), ty = h / 2 - s * (b.y + b.height / 2) + 6;
      g.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
    };
    btns.forEach((b) => b.addEventListener("click", () => { touched = true; box.classList.remove("is-pre"); setZoom(b.dataset.zoom); }));
    btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.zoom === "br")));
    box.addEventListener("shown", () => {
      if (RM) { box.classList.remove("is-pre"); setZoom("sul"); return; }
      setTimeout(() => box.classList.remove("is-pre"), 350);
      setTimeout(() => { if (!touched) setZoom("sul"); }, 1300);
    });
  });
}

/* ===== Comparador dia / noite ===== */
function setupCompare(root) {
  $$("[data-compare]", root).forEach((c) => {
    if (c.dataset.cmpDone) return; c.dataset.cmpDone = "1";
    const r = $(".compare__range", c);
    let touched = false;
    const set = (v) => c.style.setProperty("--pos", v + "%");
    r.addEventListener("input", () => { touched = true; set(r.value); });
    c.addEventListener("shown", () => {
      if (RM || touched) return;
      const keys = [55, 22, 80, 55], dur = 2600, t0 = performance.now();
      const step = (t) => {
        if (touched) return;
        const p = clamp((t - t0) / dur, 0, 1), seg = Math.min(2, Math.floor(p * 3)), lp = p * 3 - seg;
        const e = lp < 0.5 ? 2 * lp * lp : 1 - Math.pow(-2 * lp + 2, 2) / 2;
        const v = keys[seg] + (keys[seg + 1] - keys[seg]) * e;
        set(v); r.value = v;
        if (p < 1) requestAnimationFrame(step);
      };
      setTimeout(() => requestAnimationFrame(step), 500);
    });
  });
}
