/* ===== PARKS · entrada, frase de impacto e rolagem imersiva ===== */

/* ---------- entrada: logo fixo ~1,1 s, depois zoom contínuo para dentro do site ----------
   O zoom mergulha num dos pontos do circuito do símbolo (coordenadas medidas no PNG de 1200×490).
   A camada azul tem o logo recortado: ao crescer, o recorte vira uma janela para o site. */
const INTRO = { src: "img/logo-intro.webp", ar: 490 / 1200, fx: 393 / 1200, fy: 245 / 490, dot: 20 / 1200, fadeIn: 300, hold: 1100, zoom: 1800 };
let introLive = false;
const introWaiters = [];
function whenIntroReveals(fn) { if (introLive) introWaiters.push(fn); else fn(); }

function setupIntro() {
  const el = $("#intro");
  if (!el) return;
  const root = document.documentElement, logo = $(".intro__logo", el), veil = $(".intro__veil", el);
  introLive = true;
  root.classList.add("is-intro");
  el.classList.add("intro--js"); // o JS assume: desliga a trava de segurança do CSS

  let started = false, finished = false, revealed = false, t0 = 0;
  const ss = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const reveal = () => {
    if (revealed) return;
    revealed = true; introLive = false;
    introWaiters.splice(0).forEach((fn) => fn());
  };
  const finish = () => {
    if (finished) return;
    finished = true; reveal();
    root.classList.remove("is-intro");
    el.remove();
    window.dispatchEvent(new Event("scroll"));
  };
  const place = (x, y, w, h) => {
    const pos = `${x.toFixed(2)}px ${y.toFixed(2)}px`, size = `${w.toFixed(2)}px ${h.toFixed(2)}px`;
    logo.style.backgroundPosition = pos;
    logo.style.backgroundSize = size;
    veil.style.webkitMaskPosition = veil.style.maskPosition = `${pos}, 0px 0px`;
    veil.style.webkitMaskSize = veil.style.maskSize = `${size}, 100% 100%`;
  };

  const frame = (now) => {
    if (finished) return;
    if (!t0) { t0 = now; setTimeout(finish, 9000); } // conta só a partir do primeiro quadro visível
    const vw = window.innerWidth, vh = window.innerHeight;
    const W0 = Math.min(vw * (vw <= 720 ? 0.7 : 0.34), 460), H0 = W0 * INTRO.ar;
    const t = now - t0, fin = ss(0, INTRO.fadeIn, t);

    if (RM) { // sem zoom: o logo aparece e a tela some
      place(vw / 2 - W0 / 2, vh / 2 - H0 / 2, W0, H0);
      const out = ss(1300, 1700, t);
      logo.style.opacity = (fin * (1 - out)).toFixed(3);
      veil.style.opacity = (1 - out).toFixed(3);
      if (out > 0) reveal();
      if (t >= 1700) { finish(); return; }
      requestAnimationFrame(frame);
      return;
    }

    const z = clamp((t - INTRO.hold) / INTRO.zoom, 0, 1);
    const smax = (Math.hypot(vw, vh) * 0.62) / (INTRO.dot * W0); // o ponto cobre a tela inteira no fim
    const s = Math.pow(smax, Math.pow(z, 2));                      // zoom contínuo, acelerando
    const k = ss(0, 0.5, z);                                       // o ponto do circuito vai para o centro
    const p0x = vw / 2 - W0 / 2 + INTRO.fx * W0, p0y = vh / 2 - H0 / 2 + INTRO.fy * H0;
    const px = p0x + (vw / 2 - p0x) * k, py = p0y + (vh / 2 - p0y) * k;
    const w = W0 * s, h = H0 * s;
    place(px - INTRO.fx * w, py - INTRO.fy * h, w, h);
    logo.style.opacity = (fin * (1 - ss(0.28, 0.7, z))).toFixed(3);
    veil.style.opacity = (1 - ss(0.84, 1, z)).toFixed(3);
    if (z > 0.55) reveal();
    if (z >= 1) { finish(); return; }
    requestAnimationFrame(frame);
  };

  const start = () => { if (started || finished) return; started = true; requestAnimationFrame(frame); };
  const img = new Image();
  img.src = INTRO.src;
  if (img.decode) img.decode().catch(() => {}).then(start);
  else { img.onload = img.onerror = start; }
  setTimeout(start, 1400);

  // clique, toque ou tecla: pula a espera e vai direto para o zoom
  const skip = () => {
    if (!started) start();
    if (!t0) return;
    const t = performance.now() - t0;
    if (t < INTRO.hold) t0 -= INTRO.hold - t;
  };
  el.addEventListener("pointerdown", skip);
  window.addEventListener("keydown", skip, { once: true });
}

/* ---------- frase de impacto: rascunho em azul, depois um feixe "constrói" as letras ---------- */
function setupClaim(root) {
  const h = $("[data-claim-h]", root);
  if (!h) return;
  let i = 0;
  $$("[data-claim]", h).forEach((ln) => {
    const words = ln.textContent.trim().split(/\s+/);
    const layer = (cls, stagger) => {
      const s = document.createElement("span");
      s.className = cls;
      words.forEach((word, wi) => {
        const w = document.createElement("span");
        w.className = "w";
        Array.from(word).forEach((ch) => {
          const c = document.createElement("span");
          c.className = "c";
          c.textContent = ch;
          if (stagger) c.style.setProperty("--i", i++);
          w.appendChild(c);
        });
        s.appendChild(w);
        if (wi < words.length - 1) s.appendChild(document.createTextNode(" "));
      });
      return s;
    };
    const ghost = layer("claim__g", true), solid = layer("claim__f", false);
    const beam = document.createElement("i");
    beam.className = "claim__beam";
    ln.textContent = "";
    ln.setAttribute("aria-hidden", "true");
    ln.append(ghost, solid, beam);
  });
  const hero = h.closest(".hero");
  whenIntroReveals(() => hero.classList.add("is-go"));
}

/* ---------- hero acompanha a rolagem: a frase sobe e o vídeo aproxima ---------- */
function setupHeroScroll(root) {
  const hero = $(".hero--min", root);
  if (!hero || RM) return;
  let tick = false;
  const upd = () => {
    tick = false;
    if (hero.offsetParent === null) return;
    const p = clamp(window.scrollY / (window.innerHeight * 0.85), 0, 1);
    hero.style.setProperty("--hp", p.toFixed(4));
  };
  window.addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  upd();
}

/* ---------- vídeos de faixa com profundidade: deslocam um pouco mais devagar que a página ---------- */
function setupParallax() {
  if (RM) return;
  let tick = false;
  const upd = () => {
    tick = false;
    const vh = window.innerHeight;
    $$(".page:not([hidden]) .vband").forEach((b) => {
      const r = b.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      b.style.setProperty("--py", ((r.top + r.height / 2 - vh / 2) * -0.14).toFixed(1));
    });
  };
  window.addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  window.addEventListener("resize", upd);
  upd();
}
