/* ===== Inicialização das páginas ===== */
pageInits["inicio"] = (page) => { buildMaps(page); setupCompare(page); setupPower(page); };

pageInits["data-center"] = (page) => { buildMaps(page); setupTour(page); setupWalk(page); setupSubnav(page); setupPower(page); };

pageInits["disponibilidade"] = (page) => setupTierSim(page);

pageInits["protecao"] = (page) => {
  const btns = $$("[data-tabbtn]", page);
  const set = (k) => {
    btns.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tabbtn === k)));
    $$(".tabpanel", page).forEach((p) => (p.hidden = p.id !== "panel-" + k));
  };
  window.__setProtTab = set;
  btns.forEach((b) => b.addEventListener("click", () => set(b.dataset.tabbtn)));
  $(".tabs__list", page).addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = btns.findIndex((b) => b.getAttribute("aria-selected") === "true");
    const n = btns[(i + (e.key === "ArrowRight" ? 1 : btns.length - 1)) % btns.length];
    n.focus(); set(n.dataset.tabbtn);
  });
  const RPO = ["0 s", "5 min", "15 min", "1 h", "4 h", "12 h", "24 h"];
  const RTO = ["segundos", "15 min", "30 min", "1 h", "4 h", "12 h", "24 h"];
  const a = $("#rpoRange", page), b = $("#rtoRange", page);
  const upd = () => {
    const x = +a.value, y = +b.value, wA = 4 + x * 7, wB = 4 + y * 7;
    $("#rpoOut").textContent = RPO[x]; $("#rtoOut").textContent = RTO[y];
    Object.assign($("#rpoWin").style, { left: 50 - wA + "%", width: wA + "%" });
    Object.assign($("#rtoWin").style, { left: "50%", width: wB + "%" });
    $("#rpoLbl").style.left = 50 - wA / 2 + "%"; $("#rtoLbl").style.left = 50 + wB / 2 + "%";
    $("#rpoLbl").textContent = "RPO " + RPO[x]; $("#rtoLbl").textContent = "RTO " + RTO[y];
    $("#rpoHint").textContent = (x <= 1 || y <= 1)
      ? "Indicado: Disaster Recovery com replicação síncrona, para recuperação em segundos ou minutos."
      : (x <= 3 && y <= 3) ? "Indicado: Disaster Recovery com replicação frequente e failover planejado."
      : "Indicado: backup gerenciado com cópias frequentes e plano de recuperação documentado.";
  };
  a.addEventListener("input", upd); b.addEventListener("input", upd); upd();
};

/* --- percurso pelo projeto (vídeo com etapas) --- */
function setupTour(page) {
  const tour = $("#tour", page), v = $("#tourVideo", page), bar = $("#tourBar", page), play = $("#tourPlay", page);
  const btns = $$("#tourSteps button", page), times = btns.map((b) => +b.dataset.t);
  v.loop = true; v.muted = true;
  const load = () => { if (!v.getAttribute("src")) { v.src = v.dataset.src; v.preload = "auto"; } };
  const start = (t) => {
    load();
    const go = () => { if (t != null) v.currentTime = t; v.play().catch(() => {}); };
    v.readyState >= 1 ? go() : v.addEventListener("loadedmetadata", go, { once: true });
  };
  let userPaused = false;
  play.addEventListener("click", () => { userPaused = false; start(null); });
  v.addEventListener("click", () => { if (v.paused) { userPaused = false; v.play(); } else { userPaused = true; v.pause(); } });
  btns.forEach((b) => b.addEventListener("click", () => { userPaused = false; start(+b.dataset.t); }));
  v.addEventListener("play", () => tour.classList.add("is-playing"));
  v.addEventListener("pause", () => tour.classList.remove("is-playing"));
  v.addEventListener("timeupdate", () => {
    bar.style.transform = `scaleX(${v.currentTime / (v.duration || 1)})`;
    let k = 0; times.forEach((t, i) => { if (v.currentTime >= t - 0.25) k = i; });
    btns.forEach((b, i) => b.classList.toggle("is-on", i === k));
  });
  btns[0].classList.add("is-on");
  if (IO && !RM && !SAVE_DATA) new IntersectionObserver((ens) => ens.forEach((en) => {
    if (en.isIntersecting && en.intersectionRatio > 0.45) { if (!userPaused) start(null); }
    else if (!v.paused) v.pause();
  }), { threshold: [0, 0.45] }).observe(v);
}

/* --- corredor real controlado pela rolagem (desktop) ou em loop (celular) --- */
function setupWalk(page) {
  const sec = $("#corredor", page), v = $("#walkVideo", page);
  const callouts = $$(".callout", sec), bar = $(".walk__prog", sec);
  if (isMobile() || IS_TOUCH || RM) {
    v.classList.add("js-video"); v.loop = true;
    if (!callouts.length) return;
    let i = 0; callouts[0].classList.add("on");
    setInterval(() => { if (page.hidden) return; callouts[i].classList.remove("on"); i = (i + 1) % callouts.length; callouts[i].classList.add("on"); }, 3600);
    return;
  }
  v.src = v.dataset.src; v.preload = "auto"; v.pause();
  let ticking = false;
  const update = () => {
    ticking = false;
    if (page.hidden) return;
    const r = sec.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - window.innerHeight), 0, 1);
    bar.style.setProperty("--p", p.toFixed(3));
    sec.style.setProperty("--tt", clamp(1 - p * 6, 0, 1).toFixed(3));
    callouts.forEach((c) => { const at = +c.dataset.at; c.classList.toggle("on", p >= at && p < at + 0.2); });
    if (v.duration && r.bottom > 0 && r.top < window.innerHeight) {
      const t = p * (v.duration - 0.15);
      if (Math.abs(v.currentTime - t) > 0.03) v.currentTime = t;
    }
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  v.addEventListener("loadedmetadata", update);
  window.addEventListener("resize", update);
}

/* --- arranque --- */
(function boot() {
  setupIntro();
  setupHeader();
  setupForms();
  setupWhatsApp();
  setupClock();
  setupProgress();
  setupContactExtras();
  setupGrid(document);
  setupCircuits(document);
  setupLive(document);
  setupClaim(document);
  setupHeroScroll(document);
  setupParallax();
  swapTo(routeFromHash() || "inicio");
})();
