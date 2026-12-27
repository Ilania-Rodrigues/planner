/* Riscar dentro do cartão. A caneta do tablet risca direto; o dedo e o mouse, só depois de tocar em "Riscar".
   Os riscos somem ao responder, a não ser que ela toque em Guardar. Pontos em milésimos da largura, contados do centro do cartão:
   assim acompanham o texto quando o cartão cresce. */
"use strict";
window.RISCOS = ({ carta, virada, pegar, guardar, aviso }) => {
  const $ = s => document.querySelector(s), CLARO = ["#2b4a9b", "#c9255c", "#157a48", "#b85c00", "#6b45bd"], ESCURO = ["#9fc4ff", "#ff9dbb", "#8de0b2", "#ffbe7a", "#cdbcff"], MARCA = ["#ffd53d", "#ff8fbb", "#7fdca5", "#ffab5c", "#b8a4ff"], NOME = [["azul", "rosa", "verde", "laranja", "roxo"], ["amarelo", "rosa", "verde", "laranja", "roxo"]];
  const I = p => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`, IC = { caneta: I("M4 20h4L19 9l-4-4L4 16z"), marca: I("M9 14l6 0M8 14l1.500-9h5L16 14l-2 3v3h-4v-3zM4 21h16"), borracha: I("M9 19l-5-5 9-9 7 7-7 7zM9 19h11M9.500 8.500l7 7"), volta: I("M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H9"), limpa: I("M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"), guarda: I("M7 4h10v16l-5-4-5 4z") };
  let ferr = "caneta", cor = 0, dedo = false, aberta = false, id = null, T = { f: [], v: [] }, H = [], fixo = false, sujo = false, vivo = null, fim = -9e9, tS = 0, quadro = 0;
  const lado = () => virada() ? "v" : "f", gira = () => $(".gira");

  function traco(x, r) { const p = r.p, e = document.documentElement.classList.contains("escuro"); x.strokeStyle = r.m ? MARCA[r.c] : (e ? ESCURO : CLARO)[r.c]; x.globalAlpha = r.m ? .42 : 1; x.lineWidth = r.m ? 32 : 5; x.beginPath(); x.moveTo(p[0], p[1]); if (p.length < 6) x.lineTo(p[2] ?? p[0] + .1, p[3] ?? p[1]); else { for (let i = 2; i < p.length - 2; i += 2) x.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); x.lineTo(p[p.length - 2], p[p.length - 1]); } x.stroke(); }
  function desenha() {
    quadro = 0; const g = gira(); if (!g) return; const w = g.offsetWidth, h = g.offsetHeight, z = Math.min(2, devicePixelRatio || 1);
    g.querySelectorAll(".lado").forEach(L => { const k = L.classList.contains("tras") ? "v" : "f", tem = T[k].length || vivo?.r && vivo.k === k; let c = L.querySelector("canvas"); if (!c) { if (!tem) return; c = document.createElement("canvas"); c.className = "risco"; L.append(c); } if (c.width !== Math.round(w * z) || c.height !== Math.round(h * z)) { c.width = Math.round(w * z); c.height = Math.round(h * z); }
      const x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(w * z / 1000, 0, 0, w * z / 1000, c.width / 2, c.height / 2); x.lineCap = x.lineJoin = "round"; T[k].forEach(r => traco(x, r)); if (vivo?.r && vivo.k === k) traco(x, vivo.r); });
  }
  const pede = () => { quadro ||= requestAnimationFrame(desenha); }, olha = new ResizeObserver(pede);
  new MutationObserver(pede).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  const barra = () => { const m = ferr === "marca" ? 1 : 0, b = (k, t, i, on, x = "") => `<button type="button" class="ib" data-ri="${k}" title="${t}" aria-label="${t}" ${on === null ? "" : `aria-pressed="${on}"`} ${x}>${i}</button>`; return !aberta ? `<div class="risk" id="risk"><button type="button" class="btn ghost" data-ri="abre">${IC.caneta} Riscar</button></div>` : `<div class="risk ab" id="risk" role="toolbar" aria-label="Riscar no cartão"><span>${b("caneta", "Caneta", IC.caneta, ferr === "caneta")}${b("marca", "Marca-texto", IC.marca, !!m)}${b("borracha", "Borracha", IC.borracha, ferr === "borracha")}</span><span>${(m ? MARCA : CLARO).map((c, i) => `<button type="button" class="tint c${m}${i}" data-ri="cor" data-i="${i}" title="${NOME[m][i]}" aria-label="Cor ${NOME[m][i]}" aria-pressed="${cor === i && ferr !== "borracha"}"><i></i></button>`).join("")}</span><span>${b("volta", "Desfazer o último risco", IC.volta, null, H.length ? "" : "disabled")}${b("limpa", "Limpar este lado", IC.limpa, null, T[lado()].length ? "" : "disabled")}${b("guarda", fixo ? "Guardado neste cartão. Toque para não guardar mais" : "Guardar os riscos neste cartão", IC.guarda, fixo)}${b("fecha", "Fechar a caneta", "×", null)}</span></div>`; };
  const pinta = () => { const r = $("#risk"); if (r) r.outerHTML = barra(); gira()?.classList.toggle("dedo", dedo); };
  /** Chamado a cada vez que a tela é redesenhada. */
  function monta() { olha.disconnect(); const g = gira(); if (!g) return; const c = carta(); if (c !== id) { larga(); id = c; const s = pegar(c); T = { f: s?.f || [], v: s?.v || [] }; fixo = !!s; H = []; } olha.observe(g); pinta(); pede(); }
  function salva() { clearTimeout(tS); if (!sujo || !fixo || !id) return; sujo = false; if (!T.f.length && !T.v.length) { fixo = false; return guardar(id, null); } if (guardar(id, T) === false) { aviso("São riscos demais para guardar. Apague alguns."); sujo = true; } }
  /** Sai do cartão: grava se estiver guardado e esquece o resto. */
  function larga() { if (vivo) termina(); salva(); id = null; sujo = false; }
  const mudou = () => { sujo = true; if (fixo) { clearTimeout(tS); tS = setTimeout(salva, 1500); } pinta(); pede(); }, foto = k => { H.push({ k, a: [...T[k]] }); if (H.length > 60) H.shift(); };

  const onde = (e, r) => [Math.round((e.clientX - r.left - r.width / 2) / r.width * 1000), Math.round((e.clientY - r.top - r.height / 2) / r.width * 1000)];
  const perto = (p, x, y, d) => { for (let i = 0; i < p.length; i += 2) { const a = p[Math.max(0, i - 2)], b = p[Math.max(1, i - 1)], u = p[i] - a, v = p[i + 1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); if (Math.hypot(x - a - t * u, y - b - t * v) < d) return true; } return false; };
  function anda(e) { const L = e.getCoalescedEvents?.() || [], r = gira()?.getBoundingClientRect(); if (!r) return; (L.length ? L : [e]).forEach(q => { const [x, y] = onde(q, r); if (vivo.r) { const p = vivo.r.p, n = p.length; if (Math.hypot(x - p[n - 2], y - p[n - 1]) >= 3) p.push(x, y); } else { const [ax, ay] = vivo.ant || [x, y], n = Math.ceil(Math.hypot(x - ax, y - ay) / 18) || 1, V = Array.from({ length: n }, (_, i) => [ax + (x - ax) * (i + 1) / n, ay + (y - ay) * (i + 1) / n]); vivo.ant = [x, y]; const A = T[vivo.k].filter(z => !V.some(([a, b]) => perto(z.p, a, b, z.m ? 34 : 22))); if (A.length !== T[vivo.k].length) { if (!vivo.foto) { foto(vivo.k); vivo.foto = true; } T[vivo.k] = A; } } }); pede(); }
  function termina() { const v = vivo; vivo = null; fim = performance.now(); if (v.r) { foto(v.k); T[v.k].push(v.r); mudou(); } else if (v.foto) mudou(); }
  const para = e => { e.preventDefault(); e.stopImmediatePropagation(); }, recente = () => performance.now() - fim < 600;

  document.addEventListener("pointerdown", e => {
    const g = e.target.closest?.(".gira"); if (!g || !carta() || document.documentElement.classList.contains("travada") || /sai-/.test(g.className)) return; const pen = e.pointerType === "pen";
    if (!pen && (vivo?.pen || recente() && !dedo)) return para(e);   // a mão apoiada enquanto escreve
    if (!pen && !dedo || e.button > 0 && !pen || !pen && vivo) return; para(e); if (pen && dedo) dedo = false; if (pen && !aberta) aberta = true;
    const k = lado(), [x, y] = onde(e, g.getBoundingClientRect()), apaga = ferr === "borracha" || pen && (e.buttons & 34) > 0; vivo = { pid: e.pointerId, pen, k, r: apaga ? null : { m: ferr === "marca" ? 1 : 0, c: cor, p: [x, y] } }; try { g.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } if (apaga) anda(e); if (pen) pinta(); pede();
  }, true);
  document.addEventListener("pointermove", e => { if (!vivo) return; e.stopImmediatePropagation(); if (e.pointerId === vivo.pid) anda(e); }, true);
  ["pointerup", "pointercancel"].forEach(t => document.addEventListener(t, e => { if (vivo && e.pointerId === vivo.pid) { e.stopImmediatePropagation(); termina(); } }, true));
  // sem isto a página rolaria (ou o cartão viraria) no meio do risco
  ["touchstart", "touchmove"].forEach(t => document.addEventListener(t, e => { if (e.target.closest?.(".gira") && (vivo || dedo || recente() || e.touches[0]?.touchType === "stylus")) e.cancelable && e.preventDefault(); }, { passive: false, capture: true }));
  document.addEventListener("click", e => { if (e.detail && e.target.closest?.(".gira") && (dedo || recente())) return para(e); const b = e.target.closest?.("[data-ri]"); if (!b) return; const k = b.dataset.ri, l = lado();
    if (k === "abre") { aberta = dedo = true; } else if (k === "fecha") { aberta = dedo = false; } else if (k === "cor") { cor = +b.dataset.i; if (ferr === "borracha") ferr = "caneta"; } else if (k === "volta") { const u = H.pop(); if (u) { T[u.k] = u.a; return mudou(); } } else if (k === "limpa") { foto(l); T[l] = []; return mudou(); }
    else if (k === "guarda") { if (fixo) { fixo = false; guardar(id, null); aviso("Os riscos somem quando você responder."); } else if (!T.f.length && !T.v.length) aviso("Risque alguma coisa primeiro."); else { fixo = sujo = true; salva(); if (!sujo) aviso("Riscos guardados neste cartão."); else fixo = false; } } else ferr = k; pinta(); });
  document.addEventListener("contextmenu", e => { if (e.target.closest?.(".gira") && (vivo || dedo || recente())) e.preventDefault(); }); window.addEventListener("pagehide", salva);
  return { barra, monta, larga };
};
