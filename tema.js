// roda antes de pintar a tela: claro/escuro, menu recolhido e cor escolhida em config.js (evita piscar)
(() => {
  const h = document.documentElement, ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, t = ler("planner_tema"), esc = t === "escuro" || (!t && matchMedia("(prefers-color-scheme: dark)").matches);
  h.classList.add("cofre", "v-" + ((window.PLANNER_CONFIG || {}).cor || "areia")); if (esc) h.classList.add("escuro"); if (ler("planner_menu") === "1") h.classList.add("side-min");
})();
