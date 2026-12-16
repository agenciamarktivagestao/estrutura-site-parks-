/* ===== Simulador ilustrativo de topologias (página Infraestrutura e disponibilidade) ===== */
function setupTierSim(root) {
  const sim = $("#sim", root);
  if (!sim) return;
  let tier = 3, scn = "normal";
  const ALL_SEGS = ["sA_u1", "sA_u2", "u1_pA", "u2_pA", "pA_L", "sB_uB", "uB_pB", "pB_L"];
  const VISIBLE = {
    1: { nodes: ["srcA", "upsA1", "pduA", "load"], segs: ["sA_u1", "u1_pA", "pA_L"] },
    2: { nodes: ["srcA", "upsA1", "upsA2", "pduA", "load"], segs: ["sA_u1", "sA_u2", "u1_pA", "u2_pA", "pA_L"] },
    3: { nodes: ["srcA", "upsA1", "upsA2", "pduA", "srcB", "upsB", "pduB", "load"], segs: ALL_SEGS },
  };
  const PATH_A = ["sA_u1", "u1_pA", "pA_L"];
  const PATH_A_RES = ["sA_u2", "u2_pA", "pA_L"];
  const PATH_B = ["sB_uB", "uB_pB", "pB_L"];

  function state() {
    // retorna { on:[], standby:[], nodes:{id:cls}, up:bool, msg, down, lbl }
    const s = { on: [], standby: [], nodes: {}, up: true, msg: "", down: "Nenhuma", lbl: {} };
    if (scn === "normal") {
      s.on = PATH_A.slice();
      if (tier >= 2) { s.standby.push("sA_u2", "u2_pA"); s.nodes.upsA2 = "is-standby"; }
      if (tier === 3) { s.standby.push(...PATH_B); ["srcB", "upsB", "pduB"].forEach((n) => (s.nodes[n] = "is-standby")); }
      s.msg = {
        1: "Operação normal. Existe um único caminho e nenhum equipamento reserva: qualquer intervenção afeta a carga.",
        2: "Operação normal. O UPS A2 fica de reserva (N+1), mas ainda existe um único caminho de distribuição.",
        3: "Operação normal. O caminho A alimenta os racks, com UPS reserva, e o caminho B independente fica pronto para assumir.",
      }[tier];
    }
    if (scn === "manut") {
      s.nodes.pduA = "is-maint"; s.lbl.pduA = "em manutenção";
      if (tier < 3) {
        s.up = false; s.down = "Desligamento programado";
        s.nodes.srcA = "is-off"; s.nodes.upsA1 = "is-off"; if (tier === 2) s.nodes.upsA2 = "is-off";
        s.msg = tier === 1
          ? "Para fazer manutenção no quadro, é preciso desligar o único caminho. A carga de TI fica fora do ar durante a janela."
          : "Mesmo com UPS reserva, o caminho de distribuição é único. A manutenção no quadro exige parar a operação.";
      } else {
        s.on = PATH_B.slice();
        ["srcA", "upsA1", "upsA2"].forEach((n) => (s.nodes[n] = "is-off"));
        s.msg = "Manutenção concorrente: o quadro A sai para manutenção e o caminho B assume a carga. Os racks continuam ligados, sem janela de parada.";
      }
    }
    if (scn === "falha") {
      s.nodes.upsA1 = "is-fail"; s.lbl.upsA1 = "falhou";
      if (tier === 1) {
        s.up = false; s.down = "Até o reparo";
        s.nodes.pduA = "is-off";
        s.msg = "Sem equipamento reserva, a falha do UPS derruba a carga de TI até que o reparo seja concluído.";
      } else {
        s.on = PATH_A_RES.slice(); s.lbl.upsA2 = "assumiu a carga";
        if (tier === 3) { s.standby.push(...PATH_B); ["srcB", "upsB", "pduB"].forEach((n) => (s.nodes[n] = "is-standby")); }
        s.msg = tier === 2
          ? "A unidade reserva (N+1) assume e a carga continua ligada. Mas o caminho ainda é único para manutenções."
          : "A unidade reserva (N+1) assume a carga na hora, e o caminho B segue disponível como alternativa.";
      }
    }
    return s;
  }

  function render() {
    const s = state();
    const vis = VISIBLE[tier];
    $$("[data-node]", sim).forEach((n) => {
      const id = n.dataset.node;
      n.classList.remove("is-off", "is-fail", "is-maint", "is-standby", "is-hidden");
      if (!vis.nodes.includes(id)) n.classList.add("is-hidden");
      else if (s.nodes[id]) n.classList.add(s.nodes[id]);
    });
    $$("[data-seg]", sim).forEach((p) => {
      const id = p.dataset.seg;
      p.classList.remove("is-on", "is-standby", "is-hidden");
      if (!vis.segs.includes(id)) p.classList.add("is-hidden");
      else if (s.on.includes(id)) p.classList.add("is-on");
      else if (s.standby.includes(id)) p.classList.add("is-standby");
    });
    const defaults = { upsA1: "ativo", upsA2: "reserva +1", pduA: "distribuição" };
    $$("[data-lbl]", sim).forEach((t) => { t.textContent = s.lbl[t.dataset.lbl] || defaults[t.dataset.lbl]; });
    $$('[data-node="load"]', sim).forEach((load) => { load.classList.toggle("is-up", s.up); load.classList.toggle("is-down", !s.up); });
    $$("[data-load-txt]", sim).forEach((el) => (el.textContent = s.up ? "ONLINE" : "OFFLINE"));
    const st = $("#simStatus");
    st.className = "sim__status " + (s.up ? "up" : "down");
    $("#simStatusTxt").textContent = s.up ? "CARGA ONLINE" : "CARGA OFFLINE";
    $("#simMsg").textContent = s.msg;
    $("#simPaths").textContent = tier === 3 ? "2 independentes" : "1 único";
    $("#simRed").textContent = tier === 1 ? "Nenhuma" : "N+1";
    $("#simDown").textContent = s.down;
    $$("[data-tier]", sim).forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.tier === tier)));
    $$("[data-scn]", sim).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.scn === scn)));
  }
  $$("[data-tier]", sim).forEach((b) => b.addEventListener("click", () => { tier = +b.dataset.tier; render(); }));
  $$("[data-scn]", sim).forEach((b) => b.addEventListener("click", () => { scn = b.dataset.scn; render(); }));
  render();

  // demonstração automática: percorre os cenários até a primeira interação
  if (RM || !IO) return;
  const order = ["normal", "manut", "falha"];
  const tag = document.createElement("span");
  tag.className = "sim__auto";
  tag.textContent = "Demonstração automática · toque em um cenário para controlar";
  $(".sim__stage", sim).appendChild(tag);
  let demo = true, timer = 0;
  const stop = () => { demo = false; clearInterval(timer); sim.classList.remove("is-demo"); };
  sim.addEventListener("pointerdown", stop, { once: true });
  sim.addEventListener("keydown", stop, { once: true });
  new IntersectionObserver((ens) => ens.forEach((en) => {
    clearInterval(timer);
    if (!en.isIntersecting || !demo) return;
    sim.classList.add("is-demo");
    timer = setInterval(() => { if (!demo || document.hidden) return; scn = order[(order.indexOf(scn) + 1) % order.length]; render(); }, 3800);
  }), { threshold: 0.35 }).observe(sim);
}
