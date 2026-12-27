/* Site de Estudos. Dados na planilha DB_ESTUDOS (separada da DB_PLANNER). Só o ciclo vem do Planner, para não existirem duas filas.
   Usa a mesma entrada (api.js) e a mesma fila de gravação (fila.js) do Planner. */
"use strict";
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], H = document.documentElement, API = window.PlannerAPI, FILA = window.FilaProd;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ler = (k, p) => { try { const v = localStorage.getItem(k); return v == null ? p : JSON.parse(v); } catch (e) { return p; } }, guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ok */ } }, json = (s, p) => { try { return JSON.parse(s) ?? p; } catch (e) { return p; } };
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12), sem = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  const hoje = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()), dm = d => d ? d.slice(8, 10) + "/" + d.slice(5, 7) : "", dma = d => d ? dm(d) + "/" + d.slice(2, 4) : "";
  const segunda = d => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() - (x.getUTCDay() + 6) % 7); return x.toISOString().slice(0, 10); };
  const META = { 1: 15, 2: 30, 3: 40 }, MINIMO_REDACAO = 70, FASES = { 1: "1ª fase", 2: "2ª fase", 3: "3ª fase" }, MARCAS = { 1: [["teo1", "Teoria"], ["fla1", "Flashcards"], ["rev1", "Revisão"], ["que1", "Questões"]], 2: [["fla2", "Flashcards"], ["que2", "Questões"]], 3: [["fla3", "Flashcards"], ["que3", "Questões"]] };
  const PARES = [1, 2, 3].flatMap(f => [["t" + f, "a" + f], ["rt" + f, "ra" + f]]), TIC = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>', LAPIS = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
  const S = { aba: ler("estudos_aba", "resumo"), mat: ler("estudos_mat", ""), fase: ler("estudos_fase", 1), so: "", D: null, v: 0, quer: false };

  // ------------------------------------------------------------------ dados
  const mats = () => [...S.D.materias].sort((a, b) => a.ordem - b.ordem), mat = id => S.D.materias.find(m => m.id === id), doMat = id => S.D.assuntos.filter(a => a.id_materia === id).sort((a, b) => a.ordem - b.ordem), ass = id => S.D.assuntos.find(a => a.id === id);
  const pct = (a, t) => t ? Math.round(a / t * 100) : null, tom = p => p == null ? "" : p >= 85 ? "ok" : p >= 50 ? "med" : "mau";
  const soma = L => { let a = 0, t = 0; L.forEach(x => PARES.forEach(([ct, ca]) => { if (x[ca] != null && x[ct]) { a += x[ca]; t += x[ct]; } })); return { a, t, p: pct(a, t) }; };
  const edital = L => { const T = L.filter(x => !x.revisao), f = T.filter(x => x.teo1 === "ok").length; return { f, n: T.length, p: pct(f, T.length) }; };
  const TAB = { est_materias: "materias", est_assuntos: "assuntos", est_simulados: "simulados", est_semanas: "semanas", tarefas: "ciclo" };
  const cache = () => guardar("estudos_cache", { D: S.D });
  function gravar(acao, dados, ate) { S.v++; cache(); return FILA.add(acao, dados, ate); }
  const criar = (tabela, r) => { r = { id: uuid(), ...r }; S.D[TAB[tabela]].push(r); gravar("criar", { tabela, registro: { ...r } }); return r; };
  const mudar = (tabela, x, campos) => { Object.assign(x, campos); gravar("atualizar", { tabela, id: x.id, campos }); };
  const apagar = (tabela, id) => { const k = TAB[tabela]; S.D[k] = S.D[k].filter(r => r.id !== id); if (k === "materias") S.D.assuntos = S.D.assuntos.filter(a => a.id_materia !== id); gravar("excluir", { tabela, id }); };
  const ocupada = () => !$("#modal").hidden || $("#app").contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName);
  async function carregar(aviso) {
    if (!API.configurada()) return; if (FILA.n()) { S.quer = true; FILA.enviar(); if (S.D) return; } const v = ++S.v;
    try {
      const r = await API.chamar("est_carregar"); if (!API.configurada()) return; if (v !== S.v || (FILA.n() && S.D)) { S.quer = true; if (!FILA.n()) setTimeout(carregar, 300); return; }
      const D = { materias: r.materias, assuntos: r.assuntos, simulados: r.simulados, semanas: r.semanas, ciclo: r.ciclo }; S.quer = false; status(); if (JSON.stringify(D) === JSON.stringify(S.D)) return; if (S.D && ocupada()) { S.quer = true; return; } S.D = D; cache(); pintar();
    } catch (e) { if (e.codigo === "chave") return saiu(); if (!S.D) { $("#app").innerHTML = `<section class="bloco"><h2>Não deu para abrir os estudos</h2><p>${esc(e.message)}</p><p><button type="button" class="btn" id="tenta">Tentar de novo</button></p></section>`; $("#tenta").onclick = () => carregar(); } else { status("Sem conexão"); if (aviso) toast("Não consegui atualizar: " + e.message, true); } }
  }
  const status = m => { const n = FILA.n(); $("#sinc").textContent = m || (n ? FILA.offline() ? `${n} aguardando internet` : "Salvando…" : ""); };
  FILA.muda = () => { status(); if (S.quer && !FILA.n()) carregar(); }; FILA.chave = () => saiu(); FILA.descarte = e => { S.quer = true; toast("Não salvou: " + e.message, true); };

  // ------------------------------------------------------------------ avisos e janelas
  let tT; function toast(m, x) { const el = $("#toast"), f = typeof x === "function" ? x : null; el.className = "toast" + (x === true ? " ruim" : ""); el.innerHTML = `<span>${esc(m)}</span>${f ? '<button type="button">Desfazer</button>' : ""}`; el.hidden = false; if (f) $("button", el).onclick = () => { el.hidden = true; f(); }; clearTimeout(tT); tT = setTimeout(() => { el.hidden = true; }, x ? 6500 : 2600); }
  let antes; function janela(h) { antes = document.activeElement; $("#caixa").innerHTML = h; $("#modal").hidden = false; $("#caixa").scrollTop = 0; } const fechar = () => { $("#modal").hidden = true; $("#caixa").innerHTML = ""; $("#caixa").onsubmit = $("#caixa").onclick = null; antes?.focus?.({ preventScroll: true }); if (S.quer) carregar(); };
  $("#modal").addEventListener("mousedown", e => { if (e.target.id === "modal") fechar(); }); window.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#modal").hidden) fechar(); });
  const pil = (p, x = "") => `<span class="pc ${tom(p)}" ${x}>${p == null ? "–" : p + "%"}</span>`, topoJ = t => `<div class="jt"><h2>${t}</h2><button type="button" class="ib" data-fecha aria-label="Fechar">×</button></div>`;
  /** Botão de apagar que pede o segundo toque. */
  const certeza = (b, txt, fn) => { if (b.dataset.sim) return fn(); b.dataset.sim = 1; b.textContent = txt; };

  // ------------------------------------------------------------------ ciclo (a fila mora no Planner)
  const fila = () => json(S.D.ciclo?.checklist || "[]", []), vez = () => { const L = fila(), k = L.findIndex(i => !i.f); return { L, k, agora: L[k], depois: L.slice(k + 1).find(i => !i.f) || L[0] }; }, matNome = n => S.D.materias.find(m => sem(m.nome) === sem(n));
  function andar(pular) {
    const c = S.D.ciclo, { L, k, agora } = vez(); if (!agora) return; const era = { checklist: c.checklist, meta: Number(c.meta) || 0 }, m = matNome(agora.t), ini = segunda(hoje()), tinha = m && marcaSem(ini, m.id); let volta = false;
    if (pular) { if (L.filter(i => !i.f).length < 2) return toast("É a última desta volta.", true); mudar("tarefas", c, { checklist: JSON.stringify([...L.slice(0, k), ...L.slice(k + 1), agora]) }); }
    else {
      const N = L.map(i => i.id === agora.id ? { ...i, f: true } : i); volta = N.every(i => i.f);
      if (volta) mudar("tarefas", c, { checklist: JSON.stringify(N.map(i => ({ ...i, f: false }))), meta: era.meta + 1 }); else { c.checklist = JSON.stringify(N); gravar("prod_marcar", { id_tarefa: c.id, data: hoje(), itens: { [agora.id]: true }, envio: uuid().slice(0, 13) }); }
      if (m && m.ciclo) marcarSem(ini, m.id, "ok");
    }
    pintar(); const d = vez().agora?.t;
    toast(volta ? `Volta completa! Recomeça em ${d}.` : pular ? `Ficou para o fim. Agora: ${d}.` : `Feito. Agora: ${d}.`, () => { if (pular || volta) mudar("tarefas", c, era); else { c.checklist = JSON.stringify(fila().map(i => i.id === agora.id ? { ...i, f: false } : i)); gravar("prod_marcar", { id_tarefa: c.id, data: hoje(), itens: { [agora.id]: false }, envio: uuid().slice(0, 13) }); } if (!pular && m && m.ciclo && !tinha) marcarSem(ini, m.id, ""); pintar(); });
  }
  const semana = i => S.D.semanas.find(s => s.inicio === i), marcaSem = (i, m) => json(semana(i)?.marcas || "{}", {})[m] || "";
  /** Manda só a mudança daquela casinha: dois aparelhos não apagam o que o outro marcou. */
  function marcarSem(i, m, v) { const s = semana(i) || criar("est_semanas", { id: "sem-" + i, inicio: i, marcas: "{}" }), M = json(s.marcas, {}); if (v) M[m] = v; else delete M[m]; s.marcas = JSON.stringify(M); gravar("atualizar", { tabela: "est_semanas", id: s.id, campos: { marca: { [m]: v } } }); }
  const cartaoVez = () => {
    const v = S.D.ciclo && vez(); if (!v?.agora) return `<section class="bloco vez"><div><small>Ciclo</small><h2>Nenhum ciclo aberto</h2><p>Crie um afazer do tipo ciclo no Planner, com “estudos” no título, e ele aparece aqui.</p></div></section>`; const m = matNome(v.agora.t);
    return `<section class="bloco vez"><img src="../vida/gata-estudante.svg" alt="" width="212" height="258"><div><small>Agora é a vez de</small><h2 class="seg">${esc(v.agora.t)}</h2><p class="seg">Depois: ${esc(v.depois.t)}</p></div><div class="vb"><button type="button" class="btn" data-andar>${TIC} Concluí</button><button type="button" class="btn ghost" data-pular>Pular</button>${m ? `<button type="button" class="btn ghost" data-mat="${m.id}">Abrir matéria</button>` : ""}</div></section>`;
  };

  // ------------------------------------------------------------------ telas
  const T = {};
  T.resumo = () => {
    const M = mats(), ed = edital(S.D.assuntos), ac = soma(S.D.assuntos), fr = S.D.assuntos.map(a => ({ a, s: soma([a]) })).filter(x => x.s.t >= 5 && x.s.p < 70).sort((x, y) => x.s.p - y.s.p);
    return `${cartaoVez()}
    <section class="bloco"><div class="bt"><h2>Edital</h2><p><b>${ed.p ?? 0}%</b> da teoria vista (${ed.f} de ${ed.n} assuntos). <b>${ac.p ?? 0}%</b> de acertos em ${ac.t.toLocaleString("pt-BR")} questões.</p></div>
      <div class="lm"><div class="lh" aria-hidden="true"><span>Matéria</span><span>Teoria vista</span><span>Acertos</span></div>${M.map(m => { const L = doMat(m.id), e = edital(L), s = soma(L); return `<button type="button" class="li" data-mat="${m.id}"><b class="seg">${esc(m.nome)}</b><span class="ba"><i style="width:${e.p || 0}%"></i></span><em>${e.n ? `${e.f}/${e.n}` : "sem assuntos"}</em><span class="qa">${s.t ? `${s.a}/${s.t}` : ""}</span>${pil(s.p)}</button>`; }).join("")}</div></section>
    ${fr.length ? `<section class="bloco"><div class="bt"><h2>Para reforçar</h2><p>Os assuntos com menos de 70% de acertos, do mais baixo para o mais alto.</p></div><div class="lf">${fr.slice(0, S.tudo ? 999 : 8).map(({ a, s }) => `<button type="button" class="li2" data-ir="${a.id}"><span class="seg"><b>${esc(a.titulo)}</b><small>${esc(mat(a.id_materia)?.nome)}${a.revisao && a.d1 ? ", " + dma(a.d1) : ""}</small></span><span class="qa">${s.a}/${s.t}</span>${pil(s.p)}</button>`).join("")}</div>${fr.length > 8 && !S.tudo ? `<button type="button" class="btn ghost" data-tudo>Ver todos (${fr.length})</button>` : ""}</section>` : ""}
    <p class="fim"><button type="button" class="btn ghost" data-sair>Sair deste aparelho</button></p>`;
  };
  const resumoMat = L => { const e = edital(L), s = soma(L); return `${e.n ? `<span>Teoria: <b>${e.f} de ${e.n}</b></span><span class="ba"><i style="width:${e.p || 0}%"></i></span>` : ""}<span>Acertos: <b>${s.t ? `${s.a} de ${s.t}` : "nenhuma questão ainda"}</b></span>${s.t ? pil(s.p) : ""}`; };
  const chip = (a, [c, n]) => `<button type="button" class="mk ${a[c] || ""}" data-mk="${a.id}|${c}" aria-pressed="${a[c] === "ok"}" title="${a[c] === "na" ? n + ": não precisa" : n}"><i>${a[c] === "ok" ? TIC : a[c] === "na" ? "–" : ""}</i><span>${n}</span></button>`;
  const par = (a, ct, ca, r) => `<div class="qt" role="group" aria-label="${r}"><small>${r}</small><input inputmode="numeric" maxlength="4" data-n="${a.id}|${ct}|${ca}" aria-label="${r}: total" value="${a[ct] ?? ""}" placeholder="${META[S.fase]}"><input inputmode="numeric" maxlength="4" data-n2="${a.id}|${ct}|${ca}" aria-label="${r}: acertos" value="${a[ca] ?? ""}">${pil(a[ca] != null ? pct(a[ca], a[ct]) : null, `data-pc="${a.id}|${ca}"`)}</div>`;
  const linha = a => { const f = S.fase; return `<article class="as${a.revisao ? " rev" : ""}" id="a-${a.id}"><button type="button" class="dt${a["d" + f] ? "" : " vz"}" data-dt="${a.id}">${a["d" + f] ? dma(a["d" + f]) : "+ data"}</button><div class="tt"><h4 class="seg">${esc(a.titulo)}</h4>${a.semana || a.material || a.link || a.nota ? `<p class="seg">${[a.semana && "Semana " + esc(a.semana), a.material && "Material: " + esc(a.material), a.link && /^https?:/i.test(a.link) && `<a href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">Abrir link</a>`, a.nota && esc(a.nota)].filter(Boolean).join(" · ")}</p>` : ""}</div><div class="ms">${MARCAS[f].map(x => chip(a, x)).join("")}</div>${par(a, "t" + f, "a" + f, "Questões")}${par(a, "rt" + f, "ra" + f, "Reforço")}<button type="button" class="ib ed" data-ed="${a.id}" aria-label="Editar ${esc(a.titulo)}">${LAPIS}</button></article>`; };
  T.materias = () => {
    const M = mats(); if (!mat(S.mat)) S.mat = M[0]?.id || ""; const m = mat(S.mat), todos = m ? doMat(m.id) : [], L = todos.filter(a => S.so === "falta" ? a["que" + S.fase] !== "ok" && a["que" + S.fase] !== "na" || (S.fase === 1 && !a.teo1) : true); let g = null;
    return `<div class="sel" role="tablist" aria-label="Matérias">${M.map(x => `<button type="button" role="tab" aria-selected="${x.id === S.mat}" data-mat="${x.id}">${esc(x.nome)}</button>`).join("")}<button type="button" class="mais" data-novamat>+ Matéria</button></div>
    ${m ? `<section class="bloco mt"><div class="mh"><h2 class="seg">${esc(m.nome)}</h2><button type="button" class="ib" data-edmat="${m.id}" aria-label="Editar matéria">${LAPIS}</button><div class="fs" role="radiogroup" aria-label="Fase">${[1, 2, 3].map(f => `<button type="button" role="radio" aria-checked="${f == S.fase}" data-fase="${f}">${FASES[f]}</button>`).join("")}</div><label class="so"><input type="checkbox" data-so ${S.so ? "checked" : ""}> Só o que falta</label><button type="button" class="btn" data-novo>+ Assunto</button></div>${m.nota ? `<p class="mut seg">${esc(m.nota)}</p>` : ""}
      <div class="rm" id="rm">${resumoMat(todos)}</div>
      ${L.length ? `<div class="tab f${S.fase}"><div class="hd" aria-hidden="true"><span>Data</span><span>Assunto</span>${`<span class="hm">${MARCAS[S.fase].map(x => `<i>${x[1]}</i>`).join("")}</span>`}<span class="hq"><i>Questões</i><i>Total</i><i>Acertos</i><i>%</i></span><span class="hq"><i>Reforço</i><i>Total</i><i>Acertos</i><i>%</i></span><span></span></div>${L.map(a => { let h = ""; if (!a.revisao && a.grupo !== g) { g = a.grupo; if (g) h = `<h3 class="gr seg">${esc(g)}</h3>`; } return h + linha(a); }).join("")}</div>` : `<div class="vazio"><img src="../vazio.svg" alt="" width="130"><p>${todos.length ? "Nada faltando nesta fase." : "Ainda não tem assunto aqui. Toque em + Assunto para começar."}</p></div>`}</section>` : ""}`;
  };
  T.ciclo = () => {
    const M = mats().filter(m => m.ciclo), h = segunda(hoje()), W = [...new Set([...S.D.semanas.map(s => s.inicio), h])].sort(), v = S.D.ciclo && vez();
    const pc = i => { const L = M.map(m => marcaSem(i, m.id)), n = L.filter(x => x !== "na").length; return pct(L.filter(x => x === "ok").length, n); };
    return `${cartaoVez()}${v ? `<section class="bloco"><div class="bt"><h2>Fila desta volta</h2><p>Volta ${(Number(S.D.ciclo.meta) || 0) + 1}. É a mesma fila do Planner: o que você marca aqui aparece lá.</p></div><ol class="fl">${v.L.map((i, k) => `<li class="${i.f ? "f" : k === v.k ? "a" : ""}"><span class="seg">${esc(i.t)}</span>${i.f ? TIC : k === v.k ? "<small>agora</small>" : ""}</li>`).join("")}</ol></section>` : ""}
    <section class="bloco"><div class="bt"><h2>Semanas</h2><p>Toque na casinha para marcar ou desmarcar. Ao concluir uma matéria no ciclo, a semana de hoje é marcada sozinha.</p></div><div class="sw" id="sw" tabindex="0" aria-label="Quadro de semanas"><table><thead><tr><th>Matéria</th>${W.map(i => `<th class="${i === h ? "h" : ""}">${i === h ? "<small>hoje</small>" : ""}${dma(i)}</th>`).join("")}</tr></thead><tbody>${M.map(m => `<tr><th class="seg">${esc(m.nome)}</th>${W.map(i => { const x = marcaSem(i, m.id); return `<td class="${i === h ? "h" : ""}"><button type="button" class="cz ${x}" data-cz="${i}|${m.id}" aria-pressed="${x === "ok"}" aria-label="${esc(m.nome)}, semana de ${dma(i)}">${x === "ok" ? TIC : x === "na" ? "–" : ""}</button></td>`; }).join("")}</tr>`).join("")}</tbody><tfoot><tr><th>Feito</th>${W.map(i => `<td>${pil(pc(i))}</td>`).join("")}</tr></tfoot></table></div></section>`;
  };
  const itensS = s => json(s.itens, []).filter(i => mat(i.m) || i.q);
  T.simulados = () => {
    const L = [...S.D.simulados].sort((a, b) => String(b.data).localeCompare(String(a.data)));
    return `<div class="cb"><h2>Simulados</h2><button type="button" class="btn" data-novosim>+ Simulado</button></div>${L.length ? `<div class="gs">${L.map(s => { const I = itensS(s), q = I.reduce((n, i) => n + (i.q || 0), 0), a = I.reduce((n, i) => n + (i.a || 0), 0), r = s.redacao; return `<section class="bloco"><div class="mh"><h3 class="seg">${esc(s.nome || "Simulado")}${s.data ? `, ${dma(s.data)}` : ""}</h3><button type="button" class="ib" data-edsim="${s.id}" aria-label="Editar simulado">${LAPIS}</button></div><table class="ts"><thead><tr><th>Matéria</th><th>Questões</th><th>Acertos</th><th>%</th></tr></thead><tbody>${I.map(i => `<tr><td class="seg">${esc(mat(i.m)?.nome || "Matéria apagada")}</td><td>${i.q ?? ""}</td><td>${i.a ?? ""}</td><td>${pil(pct(i.a, i.q))}</td></tr>`).join("")}</tbody><tfoot><tr><th>Total</th><td>${q}</td><td>${a}</td><td>${pil(pct(a, q))}</td></tr></tfoot></table>${r != null ? `<p class="rd">Redação: <b>${r}</b> de 100. ${r >= MINIMO_REDACAO ? `<span class="pc ok">passou do mínimo de ${MINIMO_REDACAO}</span>` : `<span class="pc mau">abaixo do mínimo de ${MINIMO_REDACAO}</span>`}</p>` : ""}</section>`; }).join("")}</div>` : `<section class="bloco vazio"><img src="../vazio.svg" alt="" width="130"><p>Nenhum simulado ainda.</p></section>`}`;
  };
  function pintar() {
    if (!S.D) return; if (!T[S.aba]) S.aba = "resumo"; const x = $("#sw")?.scrollLeft; $("#app").innerHTML = T[S.aba](); $("#app").className = "t-" + S.aba; $$("#abas [data-aba]").forEach(b => { b.dataset.aba === S.aba ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); }); const w = $("#sw"); if (w) w.scrollLeft = x ?? 1e6; $(".sel [aria-selected=true]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }
  const ir = (aba, m) => { S.aba = aba; if (m) { S.mat = m; guardar("estudos_mat", m); } guardar("estudos_aba", aba); pintar(); window.scrollTo(0, 0); };
  const parcial = a => { const r = $("#rm"); if (r) r.innerHTML = resumoMat(doMat(a.id_materia)); };

  // ------------------------------------------------------------------ editores
  const cpo = (r, h) => `<label class="cp"><span>${r}</span>${h}</label>`, pe = (ex, t) => `<p class="erro" id="eJ" role="alert"></p><div class="jp">${ex ? `<button type="button" class="btn perigo" data-apaga>${t}</button>` : ""}<span></span><button type="button" class="btn ghost" data-fecha>Cancelar</button><button type="submit" class="btn">Salvar</button></div>`;
  const abre = (h, salvar, apagarFn, aviso) => { janela(`<form autocomplete="off">${h}</form>`); $("#caixa").onsubmit = e => { e.preventDefault(); const F = Object.fromEntries(new FormData(e.target)); const er = salvar(F); if (er) { $("#eJ").textContent = er; return; } fechar(); pintar(); }; $("#caixa").onclick = e => { const b = e.target.closest("[data-apaga]"); if (b) certeza(b, aviso, () => { apagarFn(); fechar(); pintar(); toast("Apagado."); }); }; };
  function edAssunto(id) {
    const a = id ? ass(id) : null, L = doMat(S.mat).filter(x => x.id !== id), pos = a ? (doMat(S.mat)[doMat(S.mat).findIndex(x => x.id === id) - 1]?.id || "ini") : L.at(-1)?.id || "ini", gs = [...new Set(L.map(x => x.grupo).filter(Boolean))];
    abre(`${topoJ(a ? "Editar assunto" : "Novo assunto")}${cpo("Assunto", `<input name="titulo" required maxlength="300" value="${esc(a?.titulo)}">`)}<div class="d2">${cpo("Grupo", `<input name="grupo" list="lg" maxlength="200" value="${esc(a?.grupo)}">`)}${cpo("Fica depois de", `<select name="pos"><option value="ini">No começo</option>${L.map(x => `<option value="${x.id}" ${x.id === pos ? "selected" : ""}>${esc(x.titulo.slice(0, 60))}${x.revisao && x.d1 ? " " + dm(x.d1) : ""}</option>`).join("")}</select>`)}</div><datalist id="lg">${gs.map(g => `<option value="${esc(g)}">`).join("")}</datalist>
      <div class="d2">${cpo("Material", `<input name="material" maxlength="200" value="${esc(a?.material)}">`)}${cpo("Semana", `<input name="semana" maxlength="20" value="${esc(a?.semana)}">`)}</div>${cpo("Link", `<input name="link" inputmode="url" value="${esc(a?.link)}">`)}${cpo("Anotação", `<textarea name="nota" rows="2" maxlength="4000">${esc(a?.nota)}</textarea>`)}
      <label class="ck"><input type="checkbox" name="revisao" ${a?.revisao ? "checked" : ""}> É uma revisão cumulativa (não conta no edital)</label><fieldset><legend>Não precisa, na ${FASES[S.fase]}</legend>${MARCAS[S.fase].map(([c, n]) => `<label class="ck"><input type="checkbox" name="na_${c}" ${a?.[c] === "na" ? "checked" : ""}> ${n}</label>`).join("")}</fieldset>${pe(a, "Apagar assunto")}`, F => {
      const c = { titulo: F.titulo.trim(), grupo: F.grupo.trim(), material: F.material.trim(), semana: F.semana.trim(), link: F.link.trim(), nota: F.nota.trim(), revisao: !!F.revisao }; if (!c.titulo) return "Dê um nome para o assunto."; if (c.link && !/^https?:\/\//i.test(c.link)) c.link = "https://" + c.link;
      MARCAS[S.fase].forEach(([k]) => { if (F["na_" + k]) c[k] = "na"; else if (a?.[k] === "na") c[k] = ""; });
      if (!a || F.pos !== pos) { const i = F.pos === "ini" ? -1 : L.findIndex(x => x.id === F.pos), p = L[i]?.ordem ?? (L[0]?.ordem ?? 2) - 2, q = L[i + 1]?.ordem ?? p + 2; c.ordem = (p + q) / 2; }
      if (a) mudar("est_assuntos", a, c); else criar("est_assuntos", { id_materia: S.mat, ...c });
    }, () => apagar("est_assuntos", id), "Toque de novo para apagar");
  }
  function edMateria(id) {
    const m = id ? mat(id) : null; abre(`${topoJ(m ? "Editar matéria" : "Nova matéria")}${cpo("Nome", `<input name="nome" required maxlength="80" value="${esc(m?.nome)}">`)}${cpo("Anotação", `<textarea name="nota" rows="2" maxlength="4000">${esc(m?.nota)}</textarea>`)}<label class="ck"><input type="checkbox" name="ciclo" ${!m || m.ciclo ? "checked" : ""}> Aparece no quadro de semanas</label>${pe(m, "Apagar matéria")}`, F => {
      const nome = F.nome.trim(); if (!nome) return "Dê um nome para a matéria."; if (S.D.materias.some(x => x.id !== id && sem(x.nome) === sem(nome))) return "Já existe uma matéria com esse nome."; const c = { nome, nota: F.nota.trim(), ciclo: !!F.ciclo };
      if (m) mudar("est_materias", m, c); else { S.mat = criar("est_materias", { ...c, ordem: Math.max(0, ...S.D.materias.map(x => x.ordem)) + 1 }).id; }
    }, () => apagar("est_materias", id), `Apagar com ${m ? doMat(id).length : 0} assuntos? Toque de novo`);
  }
  function edSimulado(id) {
    const s = id ? S.D.simulados.find(x => x.id === id) : null, ult = [...S.D.simulados].sort((a, b) => String(b.data).localeCompare(String(a.data)))[0], I = json(s?.itens, []), base = json(ult?.itens, []);
    abre(`${topoJ(s ? "Editar simulado" : "Novo simulado")}<div class="d2">${cpo("Nome", `<input name="nome" maxlength="80" value="${esc(s ? s.nome : "Simulado")}">`)}${cpo("Data", `<input type="date" name="data" value="${esc(s ? s.data : hoje())}">`)}</div><table class="ts ed"><thead><tr><th>Matéria</th><th>Questões</th><th>Acertos</th></tr></thead><tbody>${mats().map(m => { const i = I.find(x => x.m === m.id), q = s ? i?.q : base.find(x => x.m === m.id)?.q; return `<tr><td>${esc(m.nome)}</td><td><input inputmode="numeric" maxlength="4" name="q_${m.id}" aria-label="${esc(m.nome)}: questões" value="${q ?? ""}"></td><td><input inputmode="numeric" maxlength="4" name="a_${m.id}" aria-label="${esc(m.nome)}: acertos" value="${i?.a ?? ""}"></td></tr>`; }).join("")}</tbody></table><p class="mut">Deixe em branco as matérias que não caíram.</p>${cpo("Nota da redação (0 a 100)", `<input inputmode="numeric" maxlength="3" name="redacao" value="${s?.redacao ?? ""}">`)}${pe(s, "Apagar simulado")}`, F => {
      const n = v => String(v || "").trim() === "" ? null : /^\d+$/.test(v.trim()) ? Number(v) : NaN, L = []; for (const m of mats()) { const q = n(F["q_" + m.id]), a = n(F["a_" + m.id]); if (Number.isNaN(q) || Number.isNaN(a)) return `${m.nome}: use só números.`; if (a != null && a > (q ?? 0)) return `${m.nome}: os acertos passam do total.`; if (q) L.push({ m: m.id, q, a: a ?? 0 }); }
      if (!L.length) return "Preencha pelo menos uma matéria."; const redacao = n(F.redacao); if (Number.isNaN(redacao) || redacao > 100) return "A nota da redação vai de 0 a 100."; const c = { nome: F.nome.trim() || "Simulado", data: F.data, itens: JSON.stringify(L), redacao }; if (s) mudar("est_simulados", s, c); else criar("est_simulados", c);
    }, () => apagar("est_simulados", id), "Toque de novo para apagar");
  }

  // ------------------------------------------------------------------ toques
  document.addEventListener("click", e => {
    const q = s => e.target.closest(s); let x;
    if (q("[data-fecha]")) return fechar(); if (q("#btnTema")) { const d = H.classList.toggle("escuro"); try { localStorage.setItem("planner_tema", d ? "escuro" : "claro"); } catch (er) { /* ok */ } return; }
    if (q("#btnTrava")) return travar(); if (q("#btnNevoa")) { nevoa(!H.classList.contains("nevoa")); return toast(H.classList.contains("nevoa") ? matchMedia("(hover: none)").matches ? "Desfocado. Toque para ler." : "Desfocado. Passe o mouse para ler." : "Tudo visível de novo."); }
    if (!S.D) return;
    if (x = q("[data-aba]")) return ir(x.dataset.aba); if (q("[data-andar]")) return andar(false); if (q("[data-pular]")) return andar(true);
    if (x = q("[data-mat]")) return ir("materias", x.dataset.mat); if (q("[data-tudo]")) { S.tudo = true; return pintar(); }
    if (x = q("[data-ir]")) { const a = ass(x.dataset.ir); S.so = ""; S.fase = 1; ir("materias", a.id_materia); const el = document.getElementById("a-" + a.id); el?.scrollIntoView({ block: "center" }); el?.classList.add("olha"); return; }
    if (x = q("[data-fase]")) { S.fase = Number(x.dataset.fase); guardar("estudos_fase", S.fase); return pintar(); }
    if (x = q("[data-mk]")) { const [id, c] = x.dataset.mk.split("|"), a = ass(id); navigator.vibrate?.(12); mudar("est_assuntos", a, { [c]: a[c] === "ok" ? "" : "ok" }); const n = MARCAS[S.fase].find(y => y[0] === c); x.outerHTML = chip(a, n); $(`[data-mk="${id}|${c}"]`)?.focus({ preventScroll: true }); return parcial(a); }
    if (x = q("[data-dt]")) { const a = ass(x.dataset.dt), c = "d" + S.fase, i = document.createElement("input"); i.type = "date"; i.className = "dt"; i.value = a[c] || hoje(); i.setAttribute("aria-label", "Data"); let foi = false; const fim = salva => { if (foi) return; foi = true; if (salva && i.value !== (a[c] || "")) mudar("est_assuntos", a, { [c]: i.value }); const el = document.getElementById("a-" + a.id); if (el) el.outerHTML = linha(a); }; i.onchange = () => { if (!foi && (!i.value || i.value >= "2000") && i.value !== (a[c] || "")) mudar("est_assuntos", a, { [c]: i.value }); }; i.onblur = () => fim(!i.value || i.value >= "2000"); i.onkeydown = ev => { if (ev.key === "Enter") fim(true); if (ev.key === "Escape") fim(false); }; x.replaceWith(i); i.focus(); try { i.showPicker(); } catch (er) { /* ok */ } return; }
    if (x = q("[data-ed]")) return edAssunto(x.dataset.ed); if (q("[data-novo]")) return edAssunto(); if (x = q("[data-edmat]")) return edMateria(x.dataset.edmat); if (q("[data-novamat]")) return edMateria(); if (x = q("[data-edsim]")) return edSimulado(x.dataset.edsim); if (q("[data-novosim]")) return edSimulado();
    if (x = q("[data-cz]")) { const [i, m] = x.dataset.cz.split("|"); navigator.vibrate?.(12); marcarSem(i, m, marcaSem(i, m) === "ok" ? "" : "ok"); pintar(); $(`[data-cz="${i}|${m}"]`)?.focus({ preventScroll: true }); return; }
    if (x = q("[data-sair]")) { const n = FILA.n(); return certeza(x, n ? "Ainda há mudança sem salvar. Sair mesmo assim?" : "Toque de novo para sair", () => { FILA.limpar(); API.guardarChave(""); saiu(true); }); }
  });
  document.addEventListener("change", e => {
    const t = e.target; if (t.matches("[data-so]")) { S.so = t.checked ? "falta" : ""; return pintar(); }
    const k = t.dataset.n || t.dataset.n2; if (!k) return; const [id, ct, ca] = k.split("|"), a = ass(id), iT = $(`[data-n="${k}"]`), iA = $(`[data-n2="${k}"]`), n = i => i.value.trim() === "" ? null : /^\d+$/.test(i.value.trim()) ? Number(i.value) : NaN; let vt = n(iT), va = n(iA); const ruim = m => { iT.classList.add("ruim"); iA.classList.add("ruim"); toast(m, true); };
    if (Number.isNaN(vt) || Number.isNaN(va)) return ruim("Use só números."); if (va != null && vt == null) { vt = Math.max(META[S.fase], 0); if (va > vt) return ruim("Escreva o total de questões."); iT.value = vt; } if (va != null && va > vt) return ruim("Os acertos passam do total. Não salvei ainda.");
    iT.classList.remove("ruim"); iA.classList.remove("ruim"); mudar("est_assuntos", a, { [ct]: vt, [ca]: va }); $(`[data-pc="${id}|${ca}"]`).outerHTML = pil(va != null ? pct(va, vt) : null, `data-pc="${id}|${ca}"`); parcial(a);
  });
  document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches?.("[data-n],[data-n2]")) e.target.blur(); });

  // ------------------------------------------------------------------ entrada, cadeado, desfoque e relógio (iguais aos do Planner)
  function saiu(tudo) { try { localStorage.removeItem("estudos_cache"); if (tudo) localStorage.removeItem("planner_cache"); } catch (e) { /* ok */ } if (!tudo) API.guardarChave(""); S.D = null; S.v++; $("#modal").hidden = true; destravar(); entrada(); }
  function entrada() {
    document.body.classList.add("fora"); $("#app").innerHTML = `<form class="ent" id="fEnt"><h1>Estudos</h1><p>Digite a sua senha. É a mesma do Planner, só na primeira vez em cada aparelho.</p><input type="password" id="iChave" autocomplete="current-password" autocapitalize="off" spellcheck="false" placeholder="Sua senha" aria-label="Sua senha"><p class="erro" id="eEnt" role="alert"></p><button type="submit" class="btn">Entrar</button><a class="btn ghost" href="../vida/">Voltar para as gatinhas</a></form>`;
    $("#fEnt").onsubmit = async e => { e.preventDefault(); const v = $("#iChave").value.trim(), b = $("#fEnt [type=submit]"), er = $("#eEnt"); if (!v) { er.textContent = "Digite a senha."; return; } b.disabled = true; b.textContent = "Entrando…"; try { await API.entrar(v); abrir(); FILA.enviar(); } catch (x) { er.textContent = x.codigo === "senha" ? "Senha errada. Confira e tente de novo." : x.message; b.disabled = false; b.textContent = "Entrar"; } };
  }
  const marca = (k, on) => { try { localStorage.setItem(k, on ? "1" : "0"); } catch (e) { /* ok */ } }, travada = () => H.classList.contains("travada");
  function travar() { marca("planner_trava", true); H.classList.add("travada"); $("#iTrava").value = ""; $("#eTrava").textContent = ""; $("#iTrava").focus(); } function destravar() { marca("planner_trava", false); H.classList.remove("travada"); $("#iTrava").value = ""; }
  const nevoa = on => { marca("planner_nevoa", on); H.classList.toggle("nevoa", on); $("#btnNevoa").classList.toggle("on", on); $("#btnNevoa").setAttribute("aria-pressed", on); };
  $("#fTrava").onsubmit = async e => { e.preventDefault(); const i = $("#iTrava"), er = $("#eTrava"), b = $("#fTrava .btn"); if (b.disabled) return; if (!API.configurada()) return destravar(); if (!i.value.trim()) { er.textContent = "Digite a senha."; return; } b.disabled = true; er.textContent = ""; try { await API.conferir(i.value); destravar(); } catch (x) { if (x.codigo === "sem_senha") destravar(); else { er.textContent = x.codigo === "senha" ? "Senha errada. Tente de novo." : x.codigo ? x.message : "Sem conexão. Para desbloquear é preciso internet."; i.value = ""; i.focus(); } } b.disabled = false; };
  let vT; ["click", "keydown"].forEach(ev => window.addEventListener(ev, e => {
    if (travada()) { if (!e.target.closest?.("#trava") && e.key !== "Tab") { e.preventDefault(); e.stopImmediatePropagation(); $("#iTrava").focus(); } return; }
    if (ev !== "click" || !H.classList.contains("nevoa") || !matchMedia("(hover: none)").matches) return; const c = e.target.closest?.(".as,.li,.li2,.vez,.fl li,.gs .bloco,.sel,.sw"); if (!c || c.classList.contains("vendo")) return; e.preventDefault(); e.stopImmediatePropagation(); $$(".vendo").forEach(x => x.classList.remove("vendo")); c.classList.add("vendo"); clearTimeout(vT); vT = setTimeout(() => c.classList.remove("vendo"), 6000);
  }, true));
  window.addEventListener("storage", e => { if (e.key === "planner_trava") { H.classList.toggle("travada", e.newValue === "1"); } if (e.key === "planner_nevoa") nevoa(e.newValue === "1"); if (e.key === "planner_chave" || e.key === null) { if (!API.configurada()) { if (S.D) { S.D = null; S.v++; } entrada(); } else if (document.body.classList.contains("fora")) abrir(); } if (e.key === "estudos_cache" && e.newValue && S.D && !ocupada()) { S.D = json(e.newValue, {}).D || S.D; pintar(); } });
  function tique() { const t = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date()); if ($("#relogio").textContent !== t) { $("#relogio").textContent = t; $("#travaHora").textContent = t; } }
  function abrir() { document.body.classList.remove("fora"); const c = ler("estudos_cache", null); if (c?.D?.materias) { S.D = c.D; pintar(); } else $("#app").innerHTML = '<p class="esp">Abrindo os seus estudos…</p>'; carregar(); }
  nevoa(H.classList.contains("nevoa")); tique(); setInterval(tique, 1000); if (travada()) $("#iTrava").focus(); API.configurada() ? abrir() : entrada();
  const volta = () => { if (document.visibilityState === "visible" && S.D) carregar(); }; document.addEventListener("visibilitychange", volta); setInterval(volta, 60000); window.addEventListener("online", () => carregar());
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("../sw.js").catch(() => {});
})();
