/* Gatinha no topo: a secretária no Planner, a estudante nos Estudos. O rosto segue o mouse; ao concluir algo, ela pula com coraçãozinho. Só enfeite: não lê nem grava nada. */
"use strict";
(() => {
  const app = document.querySelector("#app"), estudos = document.body.classList.contains("fechavel"), calmo = matchMedia("(prefers-reduced-motion: reduce)"), g = document.createElement("div"); if (!app || !window.GATAS) return;
  g.className = "gata"; g.setAttribute("aria-hidden", "true"); g.innerHTML = window.GATAS[estudos ? "e" : "p"]; let t = 0, r = 0;
  const oi = () => { g.classList.remove("oi"); void g.offsetWidth; g.classList.add("oi"); clearTimeout(t); t = setTimeout(() => g.classList.remove("oi"), 1000); };
  // a tela é redesenhada a cada toque: a mesma gatinha volta para o lugar
  const poe = () => { if (estudos) document.querySelector(".vez img")?.replaceWith(g); else { const h = document.querySelector(".pagehd"); if (h && !h.contains(g)) h.append(g); } };
  new MutationObserver(poe).observe(app, { childList: true, subtree: true }); poe(); g.addEventListener("click", oi);
  // comemora só quando conclui, não quando desmarca
  document.addEventListener("click", e => { const b = e.target.closest?.(estudos ? "[data-andar]" : "[data-feito],[data-mais],[data-item]"); if (b && !b.classList.contains("on")) setTimeout(oi, 30); }, true);
  addEventListener("pointermove", e => { if (r || e.pointerType === "touch" || calmo.matches || !g.isConnected) return; r = requestAnimationFrame(() => { r = 0; const c = g.getBoundingClientRect(), l = v => Math.max(-1, Math.min(1, v)).toFixed(2); g.style.setProperty("--mx", l((e.clientX - c.left - c.width / 2) / 320)); g.style.setProperty("--my", l((e.clientY - c.top - c.height / 2) / 260)); }); }, { passive: true });
})();
