/* Agenda: outra visão dos MESMOS cards do quadro (não existe "evento" separado). Dia, Semana (7 dias a partir de hoje) e Mês.
   Só lê S.D, o lado aberto: Pessoal e Trabalho nunca se veem. Contas em rotina.js; tudo que grava passa pelo app.js (P) e pela fila. */
"use strict";
window.PlannerAgenda = P => {
  const { S, $, $$, esc, ddmm, ler, guardar } = P, VIS = { dia: "Dia", semana: "Semana", mes: "Mês" }, PX = 46, estreita = () => matchMedia("(max-width:700px)").matches;
  const apertada = () => ($("#app").clientWidth || innerWidth) < 640;   // a semana vira lista (celular e tablet em pé)
  const A = { vis: ler("planner_agenda", "") || (estreita() ? "dia" : "semana"), d: "", noite: false, todos: false };   // d vazio = hoje (acompanha a virada do dia)
  if (!VIS[A.vis]) A.vis = "dia";
  const dia = () => A.d || S.hoje, poe = d => { A.d = d === S.hoje ? "" : d; }, mai = s => s[0].toUpperCase() + s.slice(1), fmt = (d, o) => new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", ...o }).format(rotDt(d));
  const curto = d => { const n = ROT_DIAS[rotDow(d)]; return n === "sab" ? "sáb" : n; }, hm = m => rotHm(Math.min(m, 1439)), T = id => S.D.tarefas.find(t => t.id === id);
  const base = () => A.vis === "dia" ? [dia()] : Array.from({ length: 7 }, (_, i) => rotMais(dia(), i));

  // ------------------------------------------------------------------ feriados nacionais
  const PASCOA = {};
  function feriado(d) {
    const y = Number(d.slice(0, 4)), f = { "01-01": "Ano Novo", "04-21": "Tiradentes", "05-01": "Dia do Trabalho", "09-07": "Independência", "10-12": "N. Sra. Aparecida", "11-02": "Finados", "11-15": "República", "11-20": "Consciência Negra", "12-25": "Natal" }[d.slice(5)]; if (f) return f;
    if (!PASCOA[y]) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, e = b % 4, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * e + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; PASCOA[y] = `${y}-${String(Math.floor(n / 31)).padStart(2, "0")}-${String(n % 31 + 1).padStart(2, "0")}`; }
    return { "-47": "Carnaval", "-2": "Sexta-feira Santa", 0: "Páscoa", 60: "Corpus Christi" }[rotDif(d, PASCOA[y])] || "";
  }

  // ------------------------------------------------------------------ o que aparece em cada dia
  const doDia = (d, soAfazer) => S.D.tarefas.filter(t => t.tipo !== "habito" && !(soAfazer && t.tipo !== "afazer") && P.passa(t)).map(t => { const no = rotNoDia(t, d); return no && { ...no, t, d, id: t.id, ok: t.choque_ok, feita: t.tipo === "diaria" ? P.feitaEm(t, d) : !!t.concluida_em }; }).filter(Boolean).sort((a, b) => a.ini - b.ini || b.fim - a.fim || a.t.titulo.localeCompare(b.t.titulo));
  // o tema já aparece na cor: "SAÚDE | TREINO | ACADEMIA" vira "TREINO | ACADEMIA"
  const nome = t => { const p = t.titulo.split("|").map(x => x.trim()); return p.length > 1 && P.corDe(t) && S.etqs.some(e => rotSem(e.nome) === rotSem(p[0])) ? p.slice(1).join(" | ") : t.titulo; };
  const TIC = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`, MAIS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
  const PATA = `<svg class="agd-pata" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="5.500" ry="4.500"/><circle cx="5" cy="10.500" r="2.300"/><circle cx="9.500" cy="6.500" r="2.400"/><circle cx="14.500" cy="6.500" r="2.400"/><circle cx="19" cy="10.500" r="2.300"/></svg>`;
  const horas = i => i.todo ? "" : `${i.antes ? "até " + hm(i.fim) : i.t.hora_fim ? hm(i.ini) + "–" + i.t.hora_fim : hm(i.ini)}`;
  // diária de dia futuro não tem caixinha: não dá para fazer adiantado
  const caixa = i => i.t.tipo === "diaria" && i.d > S.hoje ? "" : `<button type="button" class="agd-ck${i.feita ? " on" : ""}" data-agf="${i.id}|${i.d}" role="checkbox" aria-checked="${i.feita}" aria-label="${esc(i.t.titulo)}">${TIC}</button>`;
  const card = (i, estilo = "", puxa = false) => `<div class="agd-ev cor${P.corDe(i.t)}${i.feita ? " feito" : ""}${i.todo ? " todo" : ""}${puxa && i.fim - i.ini < 45 ? " fino" : puxa && i.fim - i.ini < 75 ? " curto" : ""}" data-ev="${i.id}" data-d="${i.d}" tabindex="0" role="button" title="${esc(i.t.titulo)}"${estilo ? ` style="${estilo}"` : ""}>${caixa(i)}<span class="agd-tx"><b>${i.antes ? "… " : ""}${esc(nome(i.t))}${i.depois ? " …" : ""}</b>${horas(i) ? `<small>${horas(i)}</small>` : ""}</span>${puxa && !i.antes && !i.depois ? `<i class="agd-puxa" aria-hidden="true"></i>` : ""}</div>`;

  // cards que se cruzam dividem a largura
  function lado(L) {
    const out = []; let g = [], ate = -1; const fecha = () => { const n = Math.max(0, ...g.map(x => x.k)) + 1; g.forEach(x => out.push({ ...x, n })); g = []; };
    for (const i of L) { const f = Math.max(i.fim, i.ini + 30); if (g.length && i.ini >= ate) { fecha(); ate = -1; } const ocup = new Set(g.filter(x => x.f > i.ini).map(x => x.k)); let k = 0; while (ocup.has(k)) k++; g.push({ i, f, k }); ate = Math.max(ate, f); }
    fecha(); return out;
  }
  let H0 = 6;
  function grade(ds) {
    const D = ds.map(d => ({ d, L: doDia(d) })), men = Math.min(1440, ...D.flatMap(x => x.L.filter(i => !i.todo).map(i => i.ini))); H0 = A.noite ? 0 : Math.min(6, Math.floor(men / 60));
    const larg = D.map(x => ds.length > 1 && [0, 6].includes(rotDow(x.d)) && !x.L.length && x.d !== S.hoje ? "minmax(0,.62fr)" : "minmax(0,1fr)").join(" "), alt = (24 - H0) * PX;
    const cab = d => { const f = feriado(d); return `<button type="button" class="agd-dh${d === S.hoje ? " hj" : ""}${f ? " fer" : ""}" data-agd="${d}" data-solto="${d}" aria-label="${fmt(d, { weekday: "long", day: "numeric", month: "long" })}${f ? ", " + f : ""}"><span>${curto(d)}</span><b>${Number(d.slice(8))}</b>${f ? `<small>${f}</small>` : ""}</button>`; };
    return `<div class="agd-g${ds.length > 1 ? " sem" : ""}" style="--cols:${larg}">
      ${ds.length > 1 ? `<div class="agd-l agd-cab"><i></i>${ds.map(cab).join("")}</div>` : ""}
      <div class="agd-l agd-td"><i>dia todo</i>${D.map(x => `<div class="agd-tc" data-todo="${x.d}">${x.L.filter(i => i.todo).map(i => card(i)).join("")}</div>`).join("")}</div>
      <div class="agd-l agd-hs" style="height:${alt}px"><div class="agd-hr">${Array.from({ length: 24 - H0 }, (_, k) => k ? `<span style="top:${k * PX}px">${H0 + k}h</span>` : H0 ? `<button type="button" data-agnoite aria-label="Mostrar a madrugada">↑ 0h</button>` : "").join("")}</div>
      ${D.map(x => `<div class="agd-c${x.d === S.hoje ? " hj" : ""}" data-grade="${x.d}" style="background-size:100% ${PX}px">${lado(x.L.filter(i => !i.todo)).map(({ i, f, k, n }) => card(i, `top:${(i.ini - H0 * 60) / 60 * PX}px;height:${(Math.min(f, 1440) - i.ini) / 60 * PX - 2}px;left:${k / n * 100}%;width:calc(${100 / n}% - 3px)`, true)).join("")}${x.d === S.hoje ? `<div class="agd-agora" id="agdAgora">${PATA}</div>` : ""}</div>`).join("")}</div></div>`;
  }
  const rot = d => d === S.hoje ? "Hoje" : d === rotMais(S.hoje, 1) ? "Amanhã" : d === rotMais(S.hoje, -1) ? "Ontem" : mai(fmt(d, { weekday: "long" }));
  const listaSem = ds => `<div class="agd-ls">${ds.map(d => { const L = doDia(d), f = feriado(d); return `<section data-solto="${d}"${d === S.hoje ? ` class="hj"` : ""}><header><button type="button" data-agd="${d}"><b>${rot(d)}</b> <span>${ddmm(d)}${f ? " · " + f : ""}</span></button><button type="button" class="agd-mais" data-agnovo="${d}" aria-label="Novo afazer em ${ddmm(d)}">${MAIS}</button></header>${L.map(i => card(i)).join("") || `<p>Livre</p>`}</section>`; }).join("")}</div>`;
  const pilulas = () => { const h = dia(), ini = h >= S.hoje && rotDif(h, S.hoje) < 7 ? S.hoje : rotMais(h, -3); return `<div class="agd-pil">${Array.from({ length: 7 }, (_, i) => rotMais(ini, i)).map(d => `<button type="button" class="${d === h ? "on" : ""}${d === S.hoje ? " hj" : ""}${feriado(d) ? " fer" : ""}" data-agd="${d}" data-solto="${d}" aria-label="${fmt(d, { weekday: "long", day: "numeric", month: "long" })}"><span>${curto(d)}</span><b>${Number(d.slice(8))}</b><i class="${doDia(d).some(x => !x.feita) ? "tem" : ""}"></i></button>`).join("")}</div>`; };
  function mes() {
    const m = dia().slice(0, 7), um = m + "-01", ini = rotMais(um, -rotDow(um)), n = Math.ceil((rotDow(um) + rotUlt(Number(m.slice(0, 4)), Number(m.slice(5)))) / 7) * 7;
    return `<div class="agd-m"><div class="agd-ms">${[0, 1, 2, 3, 4, 5, 6].map(k => `<span>${ROT_DIAS[k] === "sab" ? "sáb" : ROT_DIAS[k]}</span>`).join("")}</div><div class="agd-mg">${Array.from({ length: n }, (_, k) => rotMais(ini, k)).map(d => { const L = doDia(d, true), f = feriado(d); return `<div class="agd-md${d.slice(0, 7) !== m ? " fora" : ""}${d === S.hoje ? " hj" : ""}${f ? " fer" : ""}" data-solto="${d}" data-agd="${d}"><button type="button" data-agd="${d}" aria-label="${fmt(d, { day: "numeric", month: "long" })}${f ? ", " + f : ""}${L.length ? `, ${L.length} afazer${L.length > 1 ? "es" : ""}` : ""}"><b>${Number(d.slice(8))}</b>${f ? `<small>${f}</small>` : ""}</button>${L.slice(0, L.length > 3 ? 2 : 3).map(i => card(i)).join("")}${L.length > 3 ? `<em>mais ${L.length - 2}</em>` : ""}</div>`; }).join("")}</div><p class="agd-nota">No mês aparecem só os afazeres com data. As diárias ficam no Dia e na Semana.</p></div>`;
  }

  // ------------------------------------------------------------------ choque de horário: só avisa, não impede
  function choques(ds) {
    const M = new Map(); for (const d of ds) { if (d < S.hoje) continue; for (const c of rotChoques(doDia(d).filter(i => !i.feita))) { if (c.sabido) continue; const k = [c.a.id, c.b.id].sort().join("|") + "|" + hm(c.ini); (M.get(k) || M.set(k, { ...c, ds: [] }).get(k)).ds.push(d); } }
    const L = [...M.values()]; if (!L.length) return ""; const max = A.todos ? 99 : 3;
    const quando = x => x.ds.length > 1 ? rotTexto({ repete: "semanal", dias: x.ds.map(d => ROT_DIAS[rotDow(d)]).join(";") }) : x.ds[0] === S.hoje ? "hoje" : x.ds[0] === rotMais(S.hoje, 1) ? "amanhã" : `${curto(x.ds[0])} ${ddmm(x.ds[0])}`;
    return `<div class="agd-chs" role="status">${L.slice(0, max).map(x => `<div class="av perto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l9 16H3zM12 10v4M12 17v.1"/></svg><p>Dois no mesmo horário, ${quando(x)} às ${hm(x.ini)}: <b>${esc(x.a.t.titulo)}</b> e <b>${esc(x.b.t.titulo)}</b></p><span><button type="button" class="av-ver" data-agsei="${x.a.id}|${x.b.id}">Já sei</button></span></div>`).join("")}${L.length > max ? `<button type="button" class="av-mais" data-agtodos>Ver mais ${L.length - max}</button>` : ""}</div>`;
  }
  function depois(ult) {
    const L = S.D.tarefas.filter(t => t.tipo === "afazer" && !t.concluida_em && t.prazo > ult && P.passa(t)).sort((a, b) => (a.prazo + (a.hora || "99")).localeCompare(b.prazo + (b.hora || "99"))); if (!L.length) return "";
    return `<div class="agd-dp"><b>Depois</b>${L.slice(0, 5).map(t => `<button type="button" class="cor${P.corDe(t)}" data-agver="${t.id}"><small>${ddmm(t.prazo)}</small> ${esc(nome(t))}</button>`).join("")}${L.length > 5 ? `<small>e mais ${L.length - 5}</small>` : ""}</div>`;
  }

  function pintar() {
    const v = A.vis, ds = base(), d0 = ds[0], d1 = ds[ds.length - 1], cel = apertada(), f = v === "dia" && feriado(d0), foco = document.activeElement?.closest?.(".agd-ev,.agd-bar button"), fk = foco && (foco.dataset.ev ? `[data-ev="${CSS.escape(foco.dataset.ev)}"][data-d="${foco.dataset.d}"]` : foco.dataset.agn ? `[data-agn="${foco.dataset.agn}"]` : foco.dataset.agv ? `[data-agv="${foco.dataset.agv}"]` : "");
    const dm = d => fmt(d, { day: "numeric", month: "long" }), tit = v === "mes" ? mai(fmt(d0, { month: "long", year: "numeric" })) : v === "dia" ? mai(fmt(d0, { weekday: "long", day: "numeric", month: "long" })) : d0.slice(0, 7) === d1.slice(0, 7) ? `${Number(d0.slice(8))} a ${dm(d1)}` : `${dm(d0)} a ${dm(d1)}`;
    const abertos = v === "mes" ? S.D.tarefas.filter(t => t.tipo === "afazer" && !t.concluida_em && String(t.prazo || "").slice(0, 7) === d0.slice(0, 7) && P.passa(t)).length : ds.reduce((n, d) => n + doDia(d).filter(i => !i.feita).length, 0), onde = v === "mes" ? "neste mês" : v === "semana" ? "nesses 7 dias" : d0 === S.hoje ? "hoje" : "neste dia";
    $("#app").innerHTML = `${P.topo(tit, `${f ? f + " · " : ""}${abertos ? `${abertos} para fazer ${onde}` : `Nada para fazer ${onde}`}`)}
      <section class="agd" data-vis="${v}"><div class="agd-bar"><div class="agd-nav"><button type="button" data-agn="-1" aria-label="Voltar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" data-agn="0" class="${A.d ? "" : "on"}">Hoje</button><button type="button" data-agn="1" aria-label="Avançar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div><div class="agd-seg" role="group" aria-label="Ver por">${Object.entries(VIS).map(([k, n]) => `<button type="button" data-agv="${k}" class="${k === v ? "on" : ""}" aria-pressed="${k === v}">${n}</button>`).join("")}</div><button type="button" class="btn agd-novo" data-agnovo="${v === "mes" ? S.hoje : d0}">${MAIS} Novo</button></div>
      ${v === "mes" ? "" : choques(ds)}${v === "dia" ? pilulas() : ""}${v === "mes" ? mes() : v === "semana" && cel ? listaSem(ds) : grade(ds)}
      ${v !== "mes" && !ds.some(d => doDia(d).length) ? `<p class="pq-vz agd-vz"><img src="vazio.svg" alt="" class="gatinho">${S.busca || S.etq ? "Nada com esse filtro." : v === "dia" ? "Dia livre. Toque num horário para marcar algo." : "Tudo livre por aqui."}</p>` : ""}${v === "mes" ? "" : depois(d1)}</section>`;
    agora(); if (fk) $(fk)?.focus({ preventScroll: true });
  }
  function agora() { const l = $("#agdAgora"); if (!l) return; const m = rotMin(P.horaSP()); l.hidden = m < H0 * 60; l.style.top = (m - H0 * 60) / 60 * PX + "px"; }
  const ir = (d, vis) => { if (vis && VIS[vis]) { A.vis = vis; guardar("planner_agenda", vis); } poe(d); A.todos = false; P.pintar(); };
  const novo = (d, h) => P.editar(null, { tipo: "afazer", prazo: d, ...(h == null ? {} : { hora: hm(h), hora_fim: hm(h + 60) }) }), novoAtual = () => novo(A.vis === "mes" ? S.hoje : dia());
  const mostra = d => A.vis === "mes" ? d.slice(0, 7) === dia().slice(0, 7) : base().includes(d);

  let largo = null, rt = 0; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { const l = apertada(); if (l !== largo && S.D && S.tela === "agenda" && !S.levando) P.pintar(); largo = l; }, 200); });   // virou o tablet

  // ------------------------------------------------------------------ toques
  const ativa = () => S.D && S.tela === "agenda";
  document.addEventListener("click", e => {
    if (!ativa() || !e.target.closest?.(".agd")) return; const q = s => e.target.closest(s); let x;
    if (x = q("[data-agf]")) {
      const [id, d] = x.dataset.agf.split("|"), t = T(id); if (!t) return;
      if (t.tipo === "diaria") { const on = !P.feitaEm(t, d); P.marcar(t, d, { feita: on }); if (on) document.dispatchEvent(new Event("gata:oi")); return P.pintar(); }
      const era = t.concluida_em || "", por = v => { P.atualizar("tarefas", id, { concluida_em: v }); P.pintar(); }; por(era ? "" : new Date().toISOString()); if (!era) { document.dispatchEvent(new Event("gata:oi")); P.toast("Concluído.", { acao: "Desfazer", fn: () => por("") }); } return;
    }
    if (x = q("[data-agv]")) { A.vis = x.dataset.agv; guardar("planner_agenda", A.vis); A.todos = false; return P.pintar(); }
    if (x = q("[data-agn]")) { const n = Number(x.dataset.agn), d = dia(); if (!n) A.d = ""; else if (A.vis === "mes") { const y = Number(d.slice(0, 4)), m = Number(d.slice(5, 7)) - 1 + n, u = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7); poe(u === S.hoje.slice(0, 7) ? S.hoje : u + "-01"); } else poe(rotMais(d, n * (A.vis === "dia" ? 1 : 7))); A.todos = false; P.pintar(); const l = !n && $("#agdAgora"); if (l && !l.hidden && l.getBoundingClientRect().top > innerHeight * .75) l.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); return; }
    if (x = q("[data-agsei]")) { const [a, b] = x.dataset.agsei.split("|"), t = T(a); if (!t) return; const v = t.choque_ok || "", por = z => { P.atualizar("tarefas", a, { choque_ok: z }); P.pintar(); }; por([...new Set([...v.split(";").filter(Boolean), b])].join(";")); return P.toast("Certo, não aviso mais desses dois.", { acao: "Desfazer", fn: () => por(v) }); }
    if (q("[data-agtodos]")) { A.todos = true; return P.pintar(); }
    if (q("[data-agnoite]")) { A.noite = true; return P.pintar(); }
    if (x = q("[data-agnovo]")) return novo(x.dataset.agnovo);
    if (x = q("[data-agver]")) return P.editar(x.dataset.agver);
    if (x = q("[data-ev]")) return estreita() && A.vis === "mes" ? ir(x.dataset.d, "dia") : P.editar(x.dataset.ev, null, x.dataset.d);
    if (x = q("[data-agd]")) return ir(x.dataset.agd, "dia");
    if (x = q("[data-grade]")) { const r = x.getBoundingClientRect(); return novo(x.dataset.grade, Math.min(1380, Math.max(0, Math.floor((H0 * 60 + (e.clientY - r.top) / PX * 60) / 30) * 30))); }
    if (x = q("[data-todo]")) return novo(x.dataset.todo);
  });
  document.addEventListener("keydown", e => { if (ativa() && e.target.dataset?.ev && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); P.editar(e.target.dataset.ev, null, e.target.dataset.d); } });

  // ------------------------------------------------------------------ arrastar: mouse na hora; dedo, segurar 380 ms (para não brigar com a rolagem)
  let L = null, solto = 0; const quinze = m => Math.round(m / 15) * 15;
  const limpa = () => { if (!L) return; clearTimeout(L.t); cancelAnimationFrame(L.raf); L.fant?.remove(); $$(".agd-sombra").forEach(x => x.remove()); $$(".agd .alvo").forEach(x => x.classList.remove("alvo")); L.el.classList.remove("leva"); document.body.classList.remove("agd-lev"); S.levando = false; const on = L.on; L = null; if (on) solto = Date.now(); };
  function comeca() {
    if (!L) return; const x = T(L.id); if (!x || !L.el.isConnected || !$("#modal").hidden) return limpa(); L.on = true; S.levando = true; const r = L.el.getBoundingClientRect(), i = rotNoDia(x, L.occ);
    L.py = Math.min(L.y - r.top, r.height); L.naGrade = !!L.el.closest("[data-grade]"); L.i = i; L.dur = i.todo ? 60 : i.fim - i.ini; document.body.classList.add("agd-lev"); L.el.classList.add("leva"); if (L.toque) P.vib();
    if (!L.puxa) { const f = L.el.cloneNode(true); f.className += " agd-fant"; f.removeAttribute("data-ev"); f.style.cssText = `position:fixed;left:0;top:0;width:${Math.min(r.width, 260)}px;height:${r.height}px;margin:0`; document.body.append(f); L.fant = f; L.px = Math.min(L.x - r.left, Math.min(r.width, 260)); }
    const anda = () => { if (!L?.on) return; const h = innerHeight, v = L.y < 120 ? -(120 - L.y) / 8 : L.y > h - 110 ? (L.y - h + 110) / 8 : 0; if (v) { scrollBy(0, Math.max(-14, Math.min(14, v))); mexe(); } L.raf = requestAnimationFrame(anda); }; anda(); mexe();
  }
  function sombra(col, ini, fim, txt) { let s = $(".agd-sombra"); if (!s) { s = document.createElement("div"); s.className = "agd-sombra"; } if (s.parentNode !== col) col.append(s); s.style.top = (ini - H0 * 60) / 60 * PX + "px"; s.style.height = (fim - ini) / 60 * PX - 2 + "px"; s.textContent = txt; }
  const etiqueta = (d, h, f) => { const b = $(".agd-tx", L.fant); let s = $("small", b); if (!s) b.append(s = document.createElement("small")); s.textContent = `${curto(d)} ${ddmm(d)}${h ? ", " + h + (f ? "–" + f : "") : ""}`; };
  function mexe() {
    const { x, y } = L, m0 = H0 * 60, t = T(L.id); if (!t) return limpa(); $$(".agd .alvo").forEach(a => a.classList.remove("alvo"));
    if (L.puxa) { const c = L.el.closest("[data-grade]"), fim = Math.max(L.i.ini + 15, Math.min(1440, quinze(m0 + (y - c.getBoundingClientRect().top) / PX * 60))); sombra(c, L.i.ini, fim, `${hm(L.i.ini)}–${hm(fim)}`); L.alvo = { d: L.occ, hora: t.hora, hora_fim: hm(fim) }; return; }
    L.fant.style.transform = `translate(${x - L.px}px,${y - L.py}px)`; const z = document.elementFromPoint(x, y)?.closest?.("[data-grade],[data-todo],[data-solto]"), varios = t.tipo === "afazer" && t.prazo_fim > t.prazo; $(".agd-sombra")?.remove(); L.alvo = null; if (!z) return;
    const fica = { hora: t.hora || "", hora_fim: t.hora_fim || "" };
    if (z.dataset.grade && !(varios && (!t.hora || L.i.antes))) { const ini = Math.max(m0, Math.min(1440 - Math.min(L.dur, 1440 - m0), quinze(m0 + (y - (L.naGrade ? L.py : 12) - z.getBoundingClientRect().top) / PX * 60))), fim = Math.min(1440, ini + L.dur); sombra(z, ini, fim, hm(ini) + (varios ? "" : "–" + hm(fim))); L.alvo = { d: z.dataset.grade, hora: hm(ini), hora_fim: varios ? fica.hora_fim : t.hora && !t.hora_fim ? "" : hm(fim) }; return etiqueta(L.alvo.d, L.alvo.hora, L.alvo.hora_fim); }
    z.classList.add("alvo"); L.alvo = { d: z.dataset.grade || z.dataset.todo || z.dataset.solto, ...(z.dataset.todo && !varios ? { hora: "", hora_fim: "" } : fica) }; etiqueta(L.alvo.d, L.alvo.hora, L.alvo.hora_fim);
  }
  document.addEventListener("pointerdown", e => {
    if (L || !ativa() || e.button || !e.isPrimary) return; const el = e.target.closest?.(".agd-ev"); if (!el || !el.dataset.ev || e.target.closest(".agd-ck")) return;
    L = { el, id: el.dataset.ev, occ: el.dataset.d, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, toque: e.pointerType !== "mouse", puxa: !!e.target.closest(".agd-puxa"), pid: e.pointerId }; if (L.toque) L.t = setTimeout(comeca, 380);
  });
  document.addEventListener("pointermove", e => { if (!L || e.pointerId !== L.pid) return; L.x = e.clientX; L.y = e.clientY; if (L.on) return mexe(); const n = Math.hypot(L.x - L.x0, L.y - L.y0); if (L.toque) { if (n > 10) limpa(); } else if (n > 5) comeca(); });
  document.addEventListener("pointerup", e => { if (!L || e.pointerId !== L.pid) return; const a = L.on && L.alvo, { id, occ, on } = L; limpa(); if (!on) return; if (a) aplica(id, occ, a); else P.pintar(); P.solta(); });
  document.addEventListener("pointercancel", e => { if (L && e.pointerId === L.pid) { const on = L.on; limpa(); if (on) { P.pintar(); P.solta(); } } });
  document.addEventListener("touchmove", e => { if (L?.on) e.preventDefault(); }, { passive: false });
  document.addEventListener("contextmenu", e => { if (L?.toque) e.preventDefault(); });
  document.addEventListener("dragstart", e => { if (L) e.preventDefault(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && L?.on) { e.preventDefault(); e.stopPropagation(); limpa(); P.pintar(); P.solta(); } }, true);
  window.addEventListener("click", e => { if (Date.now() - solto < 350 && e.target.closest?.(".agd")) { e.preventDefault(); e.stopPropagation(); } solto = 0; }, true);

  const aviso = (d, h, f) => `${d === S.hoje ? "hoje" : d === rotMais(S.hoje, 1) ? "amanhã" : curto(d) + " " + ddmm(d)}${h ? `, ${h}${f ? "–" + f : ""}` : ""}.`;
  function aplica(id, occ, a) {
    const x = T(id); if (!x) return P.pintar(); const n = { hora: a.hora || "", hora_fim: a.hora_fim || "" }, u = rotDif(a.d, occ); if (!u && n.hora === (x.hora || "") && n.hora_fim === (x.hora_fim || "")) return P.pintar();
    if (x.tipo === "diaria") return repetida(x, occ, a.d, u, n);
    const antes = { prazo: x.prazo, prazo_fim: x.prazo_fim || "", hora: x.hora || "", hora_fim: x.hora_fim || "", choque_ok: x.choque_ok || "" }, c = { ...n, prazo: rotMais(x.prazo, u), prazo_fim: x.prazo_fim > x.prazo ? rotMais(x.prazo_fim, u) : "" }, dv = A.d;
    P.atualizar("tarefas", id, c); P.pintar(); P.toast("Mudou para " + aviso(c.prazo, c.hora, c.hora_fim), { acao: "Desfazer", fn: () => { P.atualizar("tarefas", id, antes); A.d = dv; P.pintar(); } });
  }

  // ------------------------------------------------------------------ card que se repete: "só este dia / este e os próximos / todos". O que já foi feito nunca se perde.
  /** Campos que fazem a repetição andar junto com o arraste (dia da semana, do mês, início, fim e exceções). null = não dá para continuar igual. */
  function novaRegra(x, occ, d) {
    const u = rotDif(d, occ), livre = { ...x, pausada: false, ate: "", excecoes: "" }, o1 = rotProximas(livre, x.inicio, 1)[0]; if (!o1) return null;
    const mes = s => Number(s.slice(0, 4)) * 12 + Number(s.slice(5, 7)) - 1, dm = mes(d) - mes(occ), em = m => [Math.floor(m / 12), m % 12 + 1], iso = (y, m, k) => `${y}-${String(m).padStart(2, "0")}-${String(k).padStart(2, "0")}`, porMes = x.repete === "mensal" || x.repete === "anual"; let inicio = rotMais(o1, u);
    if (porMes) { const [y, m] = em(mes(o1) + dm), ult = rotUlt(y, m), dd = Number(d.slice(8)); inicio = iso(y, m, Math.min(dd, ult)); if (x.repete === "mensal" && x.modo_mes === "semana") { const p = 1 + (rotDow(d) - rotDow(iso(y, m, 1)) + 7) % 7, k = p + 7 * (Math.ceil(dd / 7) - 1); inicio = iso(y, m, k > ult ? k - 7 : k); } }
    const r = { ...(x.repete === "semanal" ? { dias: ROT_DIAS[rotDow(d)] } : {}), inicio }, nv = { ...livre, ...r }; if (!rotVence(nv, d)) return null;
    const casa = z => { if (!porMes) return rotMais(z, u); const [y, m] = em(mes(z) + dm); for (let k = 1; k <= rotUlt(y, m); k++) if (rotVence(nv, iso(y, m, k))) return iso(y, m, k); return ""; };
    if (x.ate) { let z = x.ate, k = 0; if (porMes) while (k++ < 4000 && z > x.inicio && !rotVence(livre, z)) z = rotMais(z, -1); r.ate = casa(z) || rotMais(x.ate, u); }
    r.excecoes = [...new Set(String(x.excecoes || "").split(";").filter(Boolean).map(casa).filter(Boolean))].sort().join(";"); return r;
  }
  function repetida(x, occ, d, u, n) {
    const nd = String(x.dias || "").split(";").filter(Boolean).length, varios = (x.repete === "semanal" && nd > 1) || (x.repete === "diaria" && Math.round(Number(x.cada) || 1) <= 1), copia = () => { const { id: _i, criado_em: _c, atualizado_em: _a, ...r } = x; return r; }, dv = A.d;
    const volta = { hora: x.hora || "", hora_fim: x.hora_fim || "", dias: x.dias || "", inicio: x.inicio, ate: x.ate || "", excecoes: x.excecoes || "", choque_ok: x.choque_ok || "" };
    const fim = (txt, desf) => { P.pintar(); P.toast(txt + " " + aviso(d, n.hora, n.hora_fim), { acao: "Desfazer", fn: () => { desf(); A.d = dv; P.pintar(); } }); };
    const itens = r => { try { return JSON.parse(r.itens || "[]"); } catch (e) { return []; } }, usados = P.regs(x).filter(r => r.feita || itens(r).length), livre = { ...x, pausada: false, ate: "", excecoes: "" };
    const R = u ? (varios ? null : novaRegra(x, occ, d)) : {}, ant = (a, b) => { for (let z = a; z < b; z = rotMais(z, 1)) if (rotVence(x, z)) return true; return false; };
    // "este e os próximos": a regra nova começa no dia solto e precisa dar as mesmas datas dali em diante
    const P1 = !R ? null : u ? { ...R, inicio: d } : { inicio: occ }, bate = P1 && rotProximas({ ...livre, ...P1, ate: "", excecoes: "" }, d, 14).join() === rotProximas(u ? { ...livre, ...R, ate: "", excecoes: "" } : livre, d, 14).join();
    const podeProx = bate && ant(x.inicio, occ) && (!u || (!usados.some(r => r.data >= occ) && !(u < 0 && ant(d, occ)))), podeTodos = !!R && (!u || !usados.length);
    const faz = {
      um: () => { const fe = P.itensFeitosEm(x, occ), c = P.criar("tarefas", { tipo: "afazer", titulo: x.titulo, notas: x.notas || "", etiquetas: x.etiquetas || "", checklist: JSON.stringify(P.lista(x).map(i => ({ ...i, f: fe.has(i.id) }))), links: x.links || "[]", local: x.local || "", ordem: Number(x.ordem) || 0, prazo: d, prazo_fim: "", ...n, concluida_em: P.feitaEm(x, occ) ? new Date().toISOString() : "" }); P.atualizar("tarefas", x.id, { excecoes: P.comExc(x.excecoes, occ) }); fim("Só esse dia mudou para", () => { P.excluir("tarefas", c.id); P.atualizar("tarefas", x.id, volta); }); },
      prox: () => { const c = P.criar("tarefas", { ...copia(), ...n, ...P1, choque_ok: "" }); usados.filter(r => r.data >= occ).forEach(r => P.marcar(c, r.data, { feita: r.feita === true, itens: Object.fromEntries(itens(r).map(i => [i, true])) })); P.atualizar("tarefas", x.id, { ate: rotMais(occ, -1) }); fim("Mudou desse dia em diante:", () => { P.excluir("tarefas", c.id); P.atualizar("tarefas", x.id, volta); }); },
      todos: () => { P.atualizar("tarefas", x.id, { ...n, ...R }); fim("Mudou todos:", () => P.atualizar("tarefas", x.id, volta)); }
    };
    const ops = [["um", `Só ${occ === S.hoje ? "hoje" : ddmm(occ)}`], ...(podeProx ? [["prox", "Este e os próximos"]] : []), ...(podeTodos ? [["todos", "Todos"]] : [])];
    P.pintar(); if (ops.length === 1) return faz.um();   // "seg a sex" levada para outro dia: só pode ser aquele dia
    P.abrirModal(`<div class="mhd"><h3>Mudar quais?</h3><button type="button" class="xbtn" data-fecha aria-label="Fechar">×</button></div><p class="agd-alp"><b>${esc(x.titulo)}</b><br>${u ? `${curto(d)} ${ddmm(d)}${n.hora ? ", " : ""}` : ""}${n.hora ? n.hora + (n.hora_fim ? " às " + n.hora_fim : "") : u ? "" : "sem horário"}</p><div class="agd-alc">${ops.map(([k, t]) => `<button type="button" class="btn ghost" data-alc="${k}">${t}</button>`).join("")}</div>${podeProx && usados.length ? `<p class="mut">O que você já marcou como feito continua marcado.</p>` : ""}`);
    $("#modalBody").onclick = e => { const k = e.target.closest("[data-alc]")?.dataset.alc; if (k) { P.fecharModal(); faz[k](); } else if (e.target.closest("[data-fecha]")) P.fecharModal(); };
  }
  return { pintar, agora, ir, novoAtual, mostra };
};
