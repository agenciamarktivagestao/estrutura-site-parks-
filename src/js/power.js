/* ===== Diagrama de distribuição de energia (home) =====
   Os equipamentos entram da esquerda para a direita (no celular, de cima para baixo)
   e depois a energia passa a fluir pelo caminho em operação. Tempos em style="--d/--t/--f/--l". */
function setupPower(root) {
  $$("[data-pwr]", root).forEach((fig) => {
    if (fig.dataset.pwrDone) return; fig.dataset.pwrDone = "1";
    if (RM || !IO) { fig.classList.add("is-on"); return; }
    const io = new IntersectionObserver((ens) => ens.forEach((en) => {
      if (!en.isIntersecting) return;
      fig.classList.add("is-on"); io.disconnect();
    }), { threshold: 0.4 });
    io.observe(fig);
  });
}
