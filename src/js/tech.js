/* ===== Camada tecnológica: WhatsApp, HUD, textos técnicos, circuitos e simulação ao vivo ===== */

/* WhatsApp comercial. Preencha com DDI + DDD + número, só dígitos (ex.: "5551999999999").
   Enquanto estiver vazio, o botão leva para a página de contato. */
const WHATSAPP = {
  numero: "",
  mensagem: "Olá! Vim pelo site da PARKS Data Centers e gostaria de falar com um consultor.",
};

function setupWhatsApp() {
  const n = WHATSAPP.numero.replace(/\D/g, "");
  $$("[data-wa]").forEach((a) => {
    if (n) { a.href = `https://wa.me/${n}?text=${encodeURIComponent(WHATSAPP.mensagem)}`; a.target = "_blank"; a.rel = "noopener"; }
    else { a.href = "#contato"; a.removeAttribute("target"); }
  });
  const fab = $(".wa");
  if (fab && !IS_TOUCH && !RM) {
    const hint = () => setTimeout(() => { fab.classList.add("is-hint"); setTimeout(() => fab.classList.remove("is-hint"), 4200); }, 3500);
    typeof whenIntroReveals === "function" ? whenIntroReveals(hint) : hint();
  }
}

/* relógio de Brasília (rodapé e HUD) */
function setupClock() {
  const els = $$("[data-clock]");
  if (!els.length) return;
  const f = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  const tick = () => { const t = f.format(new Date()); els.forEach((e) => { if (e.offsetParent !== null) e.textContent = t; }); };
  tick(); setInterval(tick, 1000);
}

/* rótulos técnicos se "decodificam" ao entrar na tela */
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·#";
function scramble(el) {
  if (RM || el.dataset.scr || el.children.length) return;
  el.dataset.scr = "1";
  const final = el.textContent, n = final.length, dur = Math.min(900, 300 + n * 22), t0 = performance.now();
  el.setAttribute("aria-label", final);
  const step = (t) => {
    const p = clamp((t - t0) / dur, 0, 1), k = Math.floor(p * n);
    let out = final.slice(0, k);
    for (let i = k; i < n; i++) out += final[i] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    el.textContent = out;
    if (p < 1) requestAnimationFrame(step); else { el.textContent = final; el.removeAttribute("aria-label"); }
  };
  requestAnimationFrame(step);
}
function techOnShown(el) {
  (el.matches(".kicker") ? [el] : $$(".kicker", el)).forEach(scramble);
  if (el.matches("[data-gauge]")) el.classList.add("is-on");
  $$("[data-gauge]", el).forEach((g) => g.classList.add("is-on"));
  if (el.matches("[data-live]")) el.dispatchEvent(new Event("shown"));
}

/* grade técnica nas faixas escuras, com foco que segue o cursor (só desktop) */
function setupGrid(root) {
  const zones = $$(".hero, .phero, .tierhero, .band--navy, .band--deep, .footer", root);
  zones.forEach((z) => {
    if (z.dataset.gfx) return; z.dataset.gfx = "1";
    z.classList.add("gridfx");
    if (IS_TOUCH || RM) return;
    let raf = 0, ev = null;
    z.addEventListener("pointermove", (e) => {
      ev = e; if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; const r = z.getBoundingClientRect(); z.style.setProperty("--mx", ev.clientX - r.left + "px"); z.style.setProperty("--my", ev.clientY - r.top + "px"); });
    }, { passive: true });
  });
}

/* trilhas de circuito com pacotes de dados, atrás dos blocos de chamada */
function setupCircuits(root) {
  $$(".band--navy", root).forEach((band, bi) => {
    if (!$(".cta", band) || band.dataset.circ) return; band.dataset.circ = "1";
    const NS = "http://www.w3.org/2000/svg", W = 1200, H = 420;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("preserveAspectRatio", "xMaxYMid slice");
    svg.setAttribute("class", "circuit"); svg.setAttribute("aria-hidden", "true");
    let seed = 7 + bi * 13; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 14; i++) {
      let x = W + 10, y = 30 + i * 28 + rnd() * 10; const pts = [[x, y]];
      const segs = 2 + ((rnd() * 3) | 0);
      for (let s = 0; s < segs; s++) {
        x -= 80 + rnd() * 160; pts.push([x, y]);
        if (s < segs - 1) { const dy = (rnd() < 0.5 ? -1 : 1) * (20 + rnd() * 40); x -= Math.abs(dy); y = clamp(y + dy, 16, H - 16); pts.push([x, y]); }
      }
      const d = "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L");
      const base = document.createElementNS(NS, "path"); base.setAttribute("d", d); base.setAttribute("class", "circuit__t"); svg.appendChild(base);
      const end = pts[pts.length - 1], pad = document.createElementNS(NS, "circle");
      pad.setAttribute("cx", end[0]); pad.setAttribute("cy", end[1]); pad.setAttribute("r", 3.2); pad.setAttribute("class", "circuit__p"); svg.appendChild(pad);
      if (i % 3 === 0) {
        const pk = document.createElementNS(NS, "path"); pk.setAttribute("d", d); pk.setAttribute("class", "circuit__k");
        pk.style.animationDelay = (-rnd() * 6).toFixed(2) + "s"; pk.style.animationDuration = (4 + rnd() * 4).toFixed(2) + "s";
        svg.appendChild(pk);
      }
    }
    band.prepend(svg);
  });
}

/* ---------- simulação ao vivo: manutenção concorrente ---------- */
const LIVE_PHASES = [
  { k: "Operação normal", m: "O caminho A alimenta a carga de TI e o caminho B fica pronto para assumir. O gerador reserva (+1) aguarda em espera.",
    st: { G1: "on", G2: "on", GP: "sb", UA: "on", PA: "on", UB: "sb", PB: "sb" } },
  { k: "Manutenção no caminho A", m: "O nobreak e a distribuição do caminho A entram em manutenção. O caminho B assume na hora, sem interromper a carga.",
    st: { G1: "on", G2: "on", GP: "sb", UA: "mt", PA: "mt", UB: "on", PB: "on" } },
  { k: "Manutenção em um gerador", m: "Um gerador sai para manutenção e a unidade reserva N+1 entra em operação. Nenhum servidor desliga.",
    st: { G1: "on", G2: "mt", GP: "on", UA: "on", PA: "on", UB: "sb", PB: "sb" } },
  { k: "Manutenção concluída", m: "Tudo volta ao normal. Em todas as etapas, a carga de TI ficou ligada: zero segundo de parada.",
    st: { G1: "on", G2: "on", GP: "sb", UA: "on", PA: "on", UB: "sb", PB: "sb" } },
];
function liveLayout(vertical) {
  if (!vertical) return {
    vb: "0 0 720 268",
    n: { G1: [16, 30, 104, 44, "GER 1"], G2: [16, 112, 104, 44, "GER 2"], GP: [16, 194, 104, 44, "GER +1"],
         UA: [196, 50, 116, 44, "UPS A"], PA: [370, 50, 116, 44, "PDU A"], UB: [196, 174, 116, 44, "UPS B"], PB: [370, 174, 116, 44, "PDU B"] },
    rack: [556, 74, 150, 120],
    s: { G1: "M120 52H150", G2: "M120 134H150", GP: "M120 216H150", BUS: "M150 52V216",
         A1: "M150 72H196", A2: "M312 72H370", A3: "M486 72H522V108H556", B1: "M150 196H196", B2: "M312 196H370", B3: "M486 196H522V160H556" },
    lab: [["CAMINHO A", 196, 20], ["CAMINHO B", 196, 242]],
  };
  return {
    vb: "0 0 340 476",
    n: { G1: [10, 10, 100, 40, "GER 1"], G2: [120, 10, 100, 40, "GER 2"], GP: [230, 10, 100, 40, "GER +1"],
         UA: [32, 124, 120, 42, "UPS A"], UB: [188, 124, 120, 42, "UPS B"], PA: [32, 216, 120, 42, "PDU A"], PB: [188, 216, 120, 42, "PDU B"] },
    rack: [95, 330, 150, 132],
    s: { G1: "M60 50V80", G2: "M170 50V80", GP: "M280 50V80", BUS: "M60 80H280",
         A1: "M92 80V124", A2: "M92 166V216", A3: "M92 258V296H140V330", B1: "M248 80V124", B2: "M248 166V216", B3: "M248 258V296H200V330" },
    lab: [],
  };
}
function setupLive(root) {
  $$("[data-live]", root).forEach((box) => {
    if (box.dataset.liveDone) return; box.dataset.liveDone = "1";
    const NS = "http://www.w3.org/2000/svg", host = $(".js-live", box);
    const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent && parent.appendChild(n); return n; };
    let nodes = {}, segs = {}, vertical = null;
    const build = () => {
      const v = window.innerWidth <= 640;
      if (v === vertical) return; vertical = v;
      const L = liveLayout(v); host.innerHTML = ""; nodes = {}; segs = {};
      const svg = el("svg", { viewBox: L.vb, role: "img", "aria-label": "Diagrama de energia com dois caminhos de distribuição e geradores N+1 alimentando a carga de TI" });
      L.lab.forEach(([t, x, y]) => { const tx = el("text", { x, y, class: "lv-lab" }, svg); tx.textContent = t; });
      for (const k in L.s) { const base = el("path", { d: L.s[k], class: "lv-seg" }, svg); const flow = el("path", { d: L.s[k], class: "lv-flow" }, svg); segs[k] = [base, flow]; }
      for (const k in L.n) {
        const [x, y, w, h, t] = L.n[k], g = el("g", { class: "lv-node" }, svg);
        el("rect", { x, y, width: w, height: h, rx: 7 }, g);
        const tx = el("text", { x: x + w / 2, y: y + h / 2 + 5, "text-anchor": "middle" }, g); tx.textContent = t;
        const tag = el("text", { x: x + w / 2, y: y - 6, "text-anchor": "middle", class: "lv-tag" }, g); tag.textContent = "MANUTENÇÃO";
        nodes[k] = g;
      }
      const [rx, ry, rw, rh] = L.rack, rg = el("g", { class: "lv-rack" }, svg);
      el("rect", { x: rx, y: ry, width: rw, height: rh, rx: 8 }, rg);
      const lab = el("text", { x: rx + rw / 2, y: ry + 22, "text-anchor": "middle", class: "lv-rack__t" }, rg); lab.textContent = "CARGA DE TI";
      for (let i = 0; i < 5; i++) {
        const sy = ry + 34 + i * ((rh - 46) / 5);
        el("rect", { x: rx + 14, y: sy, width: rw - 28, height: (rh - 46) / 5 - 5, rx: 2, class: "lv-slot" }, rg);
        el("circle", { cx: rx + rw - 24, cy: sy + ((rh - 46) / 5 - 5) / 2, r: 2.6, class: "lv-led", style: `animation-delay:${(i * 0.37) % 1.3}s` }, rg);
      }
      host.appendChild(svg);
      paint(idx);
    };
    const msg = $(".live__msg", box), title = $(".live__k", box), dots = $$(".live__dots button", box);
    let idx = 0, timer = null, visible = false;
    const segState = (st) => {
      const pathA = st.UA === "on" ? "on" : st.UA === "mt" ? "off" : "sb";
      const pathB = st.UB === "on" ? "on" : st.UB === "mt" ? "off" : "sb";
      const gen = (s) => (s === "on" ? "on" : s === "mt" ? "off" : "sb");
      return { G1: gen(st.G1), G2: gen(st.G2), GP: gen(st.GP), BUS: "on", A1: pathA, A2: pathA, A3: pathA, B1: pathB, B2: pathB, B3: pathB };
    };
    function paint(i) {
      const ph = LIVE_PHASES[i];
      for (const k in nodes) nodes[k].setAttribute("class", "lv-node is-" + ph.st[k]);
      const ss = segState(ph.st);
      for (const k in segs) { segs[k][0].setAttribute("class", "lv-seg is-" + ss[k]); segs[k][1].setAttribute("class", "lv-flow is-" + ss[k]); }
      title.textContent = ph.k; msg.textContent = ph.m;
      dots.forEach((d, j) => d.setAttribute("aria-pressed", String(j === i)));
      box.style.setProperty("--lp", (i + 1) / LIVE_PHASES.length);
    }
    const go = (i) => { idx = (i + LIVE_PHASES.length) % LIVE_PHASES.length; paint(idx); };
    const play = () => { clearInterval(timer); if (RM) return; timer = setInterval(() => { if (visible && !document.hidden) go(idx + 1); }, 4200); };
    dots.forEach((d, j) => d.addEventListener("click", () => { go(j); play(); }));
    build(); play();
    window.addEventListener("resize", build);
    if (IO) new IntersectionObserver((ens) => ens.forEach((en) => { visible = en.isIntersecting; }), { threshold: 0.25 }).observe(box);
    else visible = true;
  });
}

/* barra de progresso de leitura no topo */
function setupProgress() {
  const bar = $(".hdr__prog i");
  if (!bar) return;
  let raf = 0;
  const upd = () => { raf = 0; const max = document.documentElement.scrollHeight - window.innerHeight; bar.style.transform = `scaleX(${max > 0 ? clamp(window.scrollY / max, 0, 1) : 0})`; };
  window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  window.addEventListener("resize", upd);
  upd();
}

/* formulário de contato: mostra data da visita quando o cliente quer visitar */
function setupContactExtras() {
  $$("[data-demo-form]").forEach((f) => ["input", "change"].forEach((t) => f.addEventListener(t, (e) => e.target.classList && e.target.classList.remove("is-bad"))));
  $$("[data-visit]").forEach((r) => r.addEventListener("change", () => {
    const box = $("#visitWhen"); if (!box) return;
    box.hidden = r.dataset.visit !== "1" || !r.checked;
    if (!box.hidden) { const d = $("#cData"); if (d && !d.min) d.min = new Date(Date.now() + 864e5).toISOString().slice(0, 10); }
  }));
}

const ROUTE_LABEL = { "inicio": "INÍCIO", "data-center": "DATA CENTER", "tier-iii": "TIER III", "colocation": "COLOCATION", "parks-cloud": "PARKS CLOUD", "protecao": "PROTEÇÃO DE DADOS", "sobre": "SOBRE", "parceiros": "PARCEIROS", "contato": "CONTATO" };
