/* Gatinha no topo: a secretária no Planner, a estudante nos Estudos, a siamesa nos Flashcards. O rosto segue o mouse; ao concluir algo, ela pula com coraçãozinho. Só enfeite: não lê nem grava nada. */
"use strict";
(() => {
  const app = document.querySelector("#app"), quem = document.body.dataset.gata || "p", calmo = matchMedia("(prefers-reduced-motion: reduce)"), g = document.createElement("div"); if (!app || !window.GATAS) return;
  g.className = "gata"; g.setAttribute("aria-hidden", "true"); g.innerHTML = window.GATAS[quem]; let t = 0, r = 0;
  const oi = () => { g.classList.remove("oi"); void g.offsetWidth; g.classList.add("oi"); clearTimeout(t); t = setTimeout(() => g.classList.remove("oi"), 1000); };
  // a tela é redesenhada a cada toque: a mesma gatinha volta para o lugar
  const poe = () => { if (quem !== "p") document.querySelector(quem === "e" ? ".vez img" : ".lugar")?.replaceWith(g); else { const h = document.querySelector(".pagehd"); if (h && !h.contains(g)) h.append(g); } };
  new MutationObserver(poe).observe(app, { childList: true, subtree: true }); poe(); g.addEventListener("click", oi); document.addEventListener("gata:oi", oi);
  // comemora só quando conclui, não quando desmarca
  document.addEventListener("click", e => { const b = e.target.closest?.(quem === "e" ? "[data-andar]" : quem === "c" ? "[data-r=bom],[data-r=facil]" : "[data-feito],[data-mais],[data-item]"); if (b && !b.classList.contains("on")) setTimeout(oi, 30); }, true);
  addEventListener("pointermove", e => { if (r || e.pointerType === "touch" || calmo.matches || !g.isConnected) return; r = requestAnimationFrame(() => { r = 0; const c = g.getBoundingClientRect(), l = v => Math.max(-1, Math.min(1, v)).toFixed(2); g.style.setProperty("--mx", l((e.clientX - c.left - c.width / 2) / 320)); g.style.setProperty("--my", l((e.clientY - c.top - c.height / 2) / 260)); }); }, { passive: true });
})();
