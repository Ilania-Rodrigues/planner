// roda antes de pintar a tela: claro/escuro, menu recolhido e cor escolhida em config.js (evita piscar)
(() => {
  const cor = (window.PLANNER_CONFIG || {}).cor || "areia", h = document.documentElement, ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, t = ler("planner_tema"), esc = t === "escuro" || (!t && cor !== "bebe" && matchMedia("(prefers-color-scheme: dark)").matches);   // no azul bebê, começa sempre claro
  h.classList.add("cofre", "v-" + cor); if (esc) h.classList.add("escuro"); if (ler("planner_menu") === "1") h.classList.add("side-min"); if (ler("planner_trava") === "1") h.classList.add("travada"); if (ler("planner_nevoa") === "1") h.classList.add("nevoa");
})();
