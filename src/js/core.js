/* ===== PARKS Data Centers · núcleo ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const IS_TOUCH = window.matchMedia("(hover: none)").matches;
const SAVE_DATA = !!(navigator.connection && navigator.connection.saveData);
const isMobile = () => window.innerWidth <= 720;
const IO = "IntersectionObserver" in window;

const ROUTES = ["inicio", "data-center", "disponibilidade", "colocation", "parks-cloud", "protecao", "sobre", "parceiros", "contato"];
const pageInits = {}, pageEnters = {}, inited = new Set();
let current = null, pending = null;

function routeFromHash() {
  const h = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (!h) return "inicio";
  /* endereço antigo da página (#tier-iii) continua abrindo a página nova */
  if (h === "tier-iii") { history.replaceState(null, "", "#disponibilidade"); return "disponibilidade"; }
  return ROUTES.includes(h) ? h : null;
}
function headerOffset() {
  const page = current && $(`.page[data-route="${current}"]`);
  const sub = page && $(".subnav", page);
  return ($("#hdr").offsetHeight || 70) + (sub ? sub.offsetHeight : 0) + 6;
}
function scrollToId(id, smooth = true) {
  const el = document.getElementById(id);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - headerOffset();
  window.scrollTo({ top: Math.max(0, y), behavior: smooth && !RM ? "smooth" : "auto" });
}
function applyPending(smooth = true) {
  if (!pending) return;
  const { tab } = pending; let { section } = pending; pending = null;
  if (tab && window.__setProtTab) window.__setProtTab(tab);
  if (tab && !section) section = "servicos"; // leva direto à aba escolhida no menu
  if (section) requestAnimationFrame(() => scrollToId(section, smooth));
}

function swapTo(route) {
  $$(".page").forEach((p) => { p.hidden = p.dataset.route !== route; });
  current = route;
  const page = $(`.page[data-route="${route}"]`);
  document.title = page.dataset.title || "PARKS DATA CENTERS";
  const desc = page.dataset.desc;
  if (desc) $$('meta[name="description"], meta[property="og:description"]').forEach((m) => m.setAttribute("content", desc));
  $$("[data-nav]").forEach((el) => el.classList.toggle("is-active", el.dataset.nav.split(" ").includes(route)));
  window.scrollTo(0, 0);
  if (!inited.has(route)) { inited.add(route); pageInits[route] && pageInits[route](page); }
  setupReveals(page);
  setupCounters(page);
  setupVideos(page);
  pageEnters[route] && pageEnters[route](page);
  window.dispatchEvent(new Event("scroll"));
  applyPending(false); // vindo de outra página: já abre na seção, por trás da transição
}

let swapping = false, queued = null;
function navigate(route) {
  closeMenu(); closeDrops();
  if (swapping) { queued = route; return; }
  if (route === current) { applyPending(); return; }
  if (RM || current === null) { swapTo(route); return; }
  swapping = true;
  const f = $("#fade"), lbl = $("#xferLbl");
  if (lbl) lbl.textContent = "PARKS / " + (ROUTE_LABEL[route] || "");
  f.classList.add("is-in");
  setTimeout(() => {
    swapTo(route);
    f.classList.add("is-out");
    setTimeout(() => {
      f.classList.add("no-t");
      f.classList.remove("is-in", "is-out");
      void f.offsetWidth;
      f.classList.remove("no-t");
      swapping = false;
      if (queued && queued !== current) { const q = queued; queued = null; navigate(q); } else queued = null;
    }, 440);
  }, 380);
}
window.addEventListener("hashchange", () => { const r = routeFromHash(); if (r) navigate(r); });

document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href^='#']");
  if (a) {
    const target = a.getAttribute("href").slice(1) || "inicio";
    if (ROUTES.includes(target)) {
      const section = a.dataset.section, tab = a.dataset.tab;
      pending = (section || tab) ? { section, tab } : null;
      if (target === current) {
        e.preventDefault(); closeMenu(); closeDrops();
        if (pending) applyPending(); else window.scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" });
      }
    }
    return;
  }
  const g = e.target.closest("[data-goto]");
  if (g) { e.preventDefault(); scrollToId(g.dataset.goto); }
});

/* ---------- header e menus ---------- */
function setupHeader() {
  const hdr = $("#hdr");
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    hdr.classList.toggle("is-solid", y > 30);
    const busy = document.documentElement.classList.contains("menu-open") || !!$(".nav__item.is-open");
    if (!busy && y > 500 && y > lastY + 6) hdr.classList.add("is-hidden");
    else if (y < lastY - 6 || y < 500) hdr.classList.remove("is-hidden");
    document.documentElement.classList.toggle("hdr-up", hdr.classList.contains("is-hidden"));
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  $$("[data-drop]").forEach((item) => {
    const btn = $("button", item); let t;
    const open = () => { clearTimeout(t); closeDrops(item); item.classList.add("is-open"); btn.setAttribute("aria-expanded", "true"); };
    const close = () => { item.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); };
    btn.addEventListener("click", (e) => { e.stopPropagation(); item.classList.contains("is-open") ? close() : open(); });
    if (!IS_TOUCH) { item.addEventListener("mouseenter", open); item.addEventListener("mouseleave", () => { t = setTimeout(close, 150); }); }
    item.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); btn.focus(); } });
  });
  document.addEventListener("click", (e) => { if (!e.target.closest("[data-drop]")) closeDrops(); });
  $("#burger").addEventListener("click", () => {
    const open = !document.documentElement.classList.contains("menu-open");
    document.documentElement.classList.toggle("menu-open", open);
    $("#burger").setAttribute("aria-expanded", String(open));
    $("#burger").setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    document.body.style.overflow = open ? "hidden" : "";
  });
  $$("[data-acc]").forEach((b) => b.addEventListener("click", () => {
    const open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", String(open));
    b.nextElementSibling.hidden = !open;
  }));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
}
function closeDrops(except) {
  $$("[data-drop].is-open").forEach((i) => { if (i !== except) { i.classList.remove("is-open"); $("button", i).setAttribute("aria-expanded", "false"); } });
}
function closeMenu() {
  if (!document.documentElement.classList.contains("menu-open")) return;
  document.documentElement.classList.remove("menu-open");
  $("#burger").setAttribute("aria-expanded", "false");
  $("#burger").setAttribute("aria-label", "Abrir menu");
  document.body.style.overflow = "";
}

/* ---------- entradas suaves (só abaixo da dobra) ---------- */
const revealIO = IO ? new IntersectionObserver((ens) => ens.forEach((en) => {
  if (!en.isIntersecting) return;
  en.target.classList.remove("rv-wait"); en.target.classList.add("rv-in");
  revealIO.unobserve(en.target); onShown(en.target);
}), { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }) : null;
function onShown(el) {
  const bars = el.matches("[data-bars]") ? [el] : $$("[data-bars]", el);
  bars.forEach((b) => setTimeout(() => b.classList.remove("is-idle"), 150));
  if (el.matches("[data-map]")) el.dispatchEvent(new Event("shown"));
  if (el.matches("[data-compare]")) el.dispatchEvent(new Event("shown"));
  techOnShown(el);
}
function setupReveals(root) {
  const vh = window.innerHeight;
  $$("[data-rv]", root).forEach((el) => {
    if (el.dataset.rvDone) return;
    el.dataset.rvDone = "1";
    if (RM || !revealIO || el.getBoundingClientRect().top < vh * 0.9) { onShown(el); return; }
    el.classList.add("rv-wait"); revealIO.observe(el);
  });
  $$("[data-bars]", root).forEach((b) => { if (!b.closest("[data-rv]")) onShown(b); });
}

/* ---------- contadores ---------- */
const fmt = (n, d) => n.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
function runCounter(el) {
  const to = parseFloat(el.dataset.count), d = parseInt(el.dataset.dec || "0", 10);
  if (RM) { el.textContent = fmt(to, d); return; }
  const from = d ? to * 0.97 : 0, dur = 1500, t0 = performance.now();
  const step = (t) => {
    const p = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
    el.textContent = fmt(from + (to - from) * e, d);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const countIO = IO ? new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) { runCounter(en.target); countIO.unobserve(en.target); } }), { threshold: 0.5 }) : null;
function setupCounters(root) {
  $$("[data-count]", root).forEach((el) => { if (el.dataset.cDone) return; el.dataset.cDone = "1"; countIO ? countIO.observe(el) : runCounter(el); });
}

/* ---------- vídeos: carregam sob demanda e tocam só quando visíveis ---------- */
function videoSrc(v) { return (isMobile() && v.dataset.srcM) ? v.dataset.srcM : v.dataset.src; }
const vidIO = IO ? new IntersectionObserver((ens) => ens.forEach((en) => {
  const v = en.target;
  if (en.isIntersecting) {
    if (!v.getAttribute("src")) { v.src = videoSrc(v); v.preload = "auto"; }
    if (!RM && !SAVE_DATA) v.play().catch(() => {});
  } else if (!v.paused) v.pause();
}), { rootMargin: "200px 0px", threshold: 0.01 }) : null;
function setupVideos(root) {
  $$("video.js-video", root).forEach((v) => {
    if (v.dataset.vDone) return; v.dataset.vDone = "1";
    v.muted = true;
    if (RM || SAVE_DATA) return; // mostra só o poster
    if (v.hasAttribute("data-eager")) { v.src = videoSrc(v); v.preload = "auto"; }
    vidIO ? vidIO.observe(v) : (v.src = videoSrc(v));
  });
}

/* ---------- formulários de demonstração e copiar ---------- */
function setupForms() {
  $$("[data-demo-form]").forEach((f) => f.addEventListener("submit", (e) => {
    e.preventDefault();
    $$(".form__msg", f).forEach((n) => n.remove());
    const bad = $$("[required]", f).filter((i) => i.type === "checkbox" ? !i.checked : (!i.value.trim() || (i.type === "email" && !/^\S+@\S+\.\S+$/.test(i.value))));
    $$(".is-bad", f).forEach((i) => i.classList.toggle("is-bad", false));
    bad.forEach((i) => i.classList.add("is-bad"));
    const msg = document.createElement("div");
    if (bad.length) { msg.className = "form__msg form__msg--err"; msg.textContent = "Preencha os campos obrigatórios (*) com um e-mail válido para continuar."; bad[0].focus(); }
    else { msg.className = "form__msg form__msg--ok"; msg.textContent = "Dados conferidos. Este é um modelo: no site publicado, a solicitação vai para o time comercial da PARKS. Por enquanto, use o e-mail ao lado."; }
    f.prepend(msg);
  }));
  $$("[data-copy]").forEach((b) => b.addEventListener("click", () => {
    const done = () => { const o = b.textContent; b.textContent = "Copiado"; setTimeout(() => (b.textContent = o), 1600); };
    const sel = () => { const r = document.createRange(); r.selectNodeContents(b.previousElementSibling); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(b.dataset.copy).then(done).catch(sel); else sel();
  }));
}

/* ---------- submenu: destaca a seção visível ---------- */
function setupSubnav(page) {
  const btns = $$(".subnav [data-goto]", page);
  if (!btns.length || !IO) return;
  const map = new Map(btns.map((b) => [b.dataset.goto, b]));
  const io = new IntersectionObserver((ens) => ens.forEach((en) => {
    if (!en.isIntersecting) return;
    btns.forEach((b) => b.classList.remove("is-on"));
    const b = map.get(en.target.id);
    if (b) { b.classList.add("is-on"); b.parentElement.scrollTo({ left: b.offsetLeft - 24, behavior: RM ? "auto" : "smooth" }); }
  }), { rootMargin: "-40% 0px -55% 0px" });
  map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}
