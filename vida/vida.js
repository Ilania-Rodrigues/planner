"use strict";
// Menu: não tem dado nenhum, por isso abre sem senha. Cada site pede a senha.
document.getElementById("btnTema")?.addEventListener("click", () => { const h = document.documentElement, e = h.classList.toggle("escuro"); try { localStorage.setItem("planner_tema", e ? "escuro" : "claro"); } catch (x) { /* ok */ } });
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("../sw.js").catch(() => {});
