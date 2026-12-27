"use strict";
// Menu: não tem dado nenhum, por isso abre sem senha. Cada site pede a senha.
document.getElementById("btnTema")?.addEventListener("click", () => { const h = document.documentElement, e = h.classList.toggle("escuro"); try { localStorage.setItem("planner_tema", e ? "escuro" : "claro"); } catch (x) { /* ok */ } });
{
  const G = [...document.querySelectorAll(".g")], calmo = matchMedia("(prefers-reduced-motion: reduce)"), lim = v => Math.max(-1, Math.min(1, v)).toFixed(2); let pede = 0;
  // o rosto acompanha o mouse
  addEventListener("pointermove", e => { if (pede || e.pointerType === "touch" || calmo.matches) return; pede = requestAnimationFrame(() => { pede = 0; G.forEach(g => { const r = g.getBoundingClientRect(); g.style.setProperty("--mx", lim((e.clientX - r.left - r.width / 2) / 320)); g.style.setProperty("--my", lim((e.clientY - r.top - r.height / 2) / 260)); }); }); }, { passive: true });
  const oi = g => { if (g.classList.contains("oi")) return; g.classList.add("oi"); setTimeout(() => g.classList.remove("oi"), 1000); };
  G.forEach(g => {
    g.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") oi(g); });
    // no toque, dá tempo de ver o pulinho antes de abrir
    g.addEventListener("click", e => { if (e.ctrlKey || e.metaKey || e.shiftKey || calmo.matches || matchMedia("(hover: hover)").matches) return; e.preventDefault(); oi(g); setTimeout(() => { location.href = g.href; }, 420); });
  });
}
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("../sw.js").catch(() => {});
