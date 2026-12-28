/* Planner: hábitos, diárias e afazeres (organização estilo Habitica, sem a parte de jogo).
   Datas e repetições em rotina.js; gravações em fila.js; conversa com a planilha em api.js; nome, cor e endereço em config.js. */
"use strict";
(() => {
  const API = window.PlannerAPI, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ler = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem storage */ } };
  const hojeSP = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()), horaSP = () => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
  const ddmm = s => s.slice(8, 10) + "/" + s.slice(5, 7), json = (s, d) => { try { return JSON.parse(s); } catch (e) { return d; } };
  const apresLigada = () => ler("planner_apres", "0") === "1";
  const TIPOS = {
    habito: { n: "Hábitos", um: "hábito", novo: "Adicionar um hábito", ph: "Ex.: Beber água", vazio: "Coisas que você faz sem dia marcado. Toque no + cada vez que fizer.", f: [["", "Todos"], ["falta", "Falta hoje"]] },
    diaria: { n: "Diárias", um: "diária", novo: "Adicionar uma diária", ph: "ÁREA | TIPO | DETALHE", vazio: "O que se repete: reunião, ponto, estudo. Volta sozinha nos dias marcados.", f: [["", "Hoje"], ["outras", "Outros dias"], ["todas", "Todas"]] },
    afazer: { n: "Afazeres", um: "afazer", novo: "Adicionar um afazer", ph: "ÁREA | TIPO | DETALHE", vazio: "O que se faz uma vez só: consulta, compra, entrega. Some quando você conclui.", f: [["", "A fazer"], ["data", "Com data"], ["feitos", "Concluídos"]] }
  };
  const S = { hoje: hojeSP(), esp: ler("planner_espaco", "pessoal") === "trabalho" ? "trabalho" : "pessoal", B: null, etq: "", busca: "", col: ler("planner_col", "diaria"), tela: ler("planner_tela", "quadro") === "agenda" ? "agenda" : "quadro", filtro: { habito: "", diaria: "", afazer: "" }, aberto: new Set(), apres: apresLigada(), D: null, saindo: new Set() };
  const CFG = window.PLANNER_CONFIG || {}, NOME = CFG.nome || "Meu Planner";
  const mapa = l => /^https?:\/\//i.test(l) ? { u: l, n: /meet|zoom|teams/i.test(l) ? "Entrar na reunião" : "Abrir link" } : { u: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(l), n: l };

  // ------------------------------------------------------------------ dados
  // Pessoal e Trabalho são duas gavetas separadas (S.B). A tela inteira só enxerga S.D, que é a gaveta aberta: nada de uma aparece na outra.
  const ESPACOS = { pessoal: "Pessoal", trabalho: "Trabalho" }, espDe = r => r?.espaco === "trabalho" ? "trabalho" : "pessoal";
  function separar(D) {
    const B = {}; for (const k in ESPACOS) {
      const E = D.etiquetas.filter(e => espDe(e) === k), T = D.tarefas.filter(t => espDe(t) === k), ie = new Set(E.map(e => e.id)), it = new Set(T.map(t => t.id));
      B[k] = { etiquetas: E.map(e => e.junto && !ie.has(e.junto) ? { ...e, junto: "" } : e), tarefas: T, registros: D.registros.filter(r => it.has(r.id_tarefa)), ultimo_dia: (k === "trabalho" ? D.ultimo_dia_trabalho : D.ultimo_dia) || "" };
    } return B;
  }
  const juntar = B => ({ etiquetas: [...B.pessoal.etiquetas, ...B.trabalho.etiquetas], tarefas: [...B.pessoal.tarefas, ...B.trabalho.tarefas], registros: [...B.pessoal.registros, ...B.trabalho.registros], ultimo_dia: B.pessoal.ultimo_dia, ultimo_dia_trabalho: B.trabalho.ultimo_dia });
  const abrirDados = D => { S.B = separar(D); S.D = S.B[S.esp]; indexar(); }, semDados = () => { S.B = S.D = null; };
  const chaveEspaco = () => { document.documentElement.dataset.espaco = S.esp; $$("#espaco [data-espaco]").forEach(b => { const on = b.dataset.espaco === S.esp; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; }); };
  // Para passar de um lado para o outro, pede a senha toda vez (nas tarefas de exemplo, não).
  function pedirTroca(k) {
    if (!ESPACOS[k] || k === S.esp || !S.D) return; if (S.apres) return trocarEspaco(k); const ss = S.sess;
    abrirModal(`<form id="fTroca" class="troca"><div class="mhd"><h3>Ir para ${ESPACOS[k]}</h3><button type="button" class="xbtn" data-fecha aria-label="Fechar">×</button></div><p class="mut">Digite a sua senha para trocar de lado.</p><input type="password" id="iTroca" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Sua senha" aria-label="Sua senha"><p class="erro-t" id="eTroca" role="alert"></p><div class="row acoes macoes"><div></div><div><button type="button" class="btn ghost" data-fecha>Cancelar</button> <button type="submit" class="btn" id="bTroca">Trocar</button></div></div></form>`);
    const f = $("#fTroca"), i = $("#iTroca"), er = $("#eTroca"), b = $("#bTroca"), vale = () => f.isConnected && !$("#modal").hidden && !$("#modal").classList.contains("saindo") && ss === S.sess;
    $("#modalBody").onclick = e => { if (e.target.closest("[data-fecha]")) fecharModal(); }; i.focus();
    f.onsubmit = async e => {
      e.preventDefault(); const v = i.value; if (b.disabled) return; if (!v.trim()) { er.textContent = "Digite a senha."; return; } b.disabled = true; b.textContent = "Conferindo…"; er.textContent = "";
      try { await API.conferir(v); if (!vale()) return; i.value = ""; fecharModal(); trocarEspaco(k); }
      catch (x) { if (!vale()) return; er.textContent = x.codigo === "senha" ? "Senha errada. Tente de novo." : x.codigo ? x.message : "Sem conexão. Para trocar de lado é preciso internet."; b.disabled = false; b.textContent = "Trocar"; i.value = ""; i.focus(); }
    };
  }
  function trocarEspaco(k) {
    if (!ESPACOS[k] || k === S.esp) return; S.esp = k; if (!S.apres) guardar("planner_espaco", k); chaveEspaco();
    S.etq = ""; S.busca = ""; S.aberto.clear(); S.saindo.clear(); S.filtro = { habito: "", diaria: "", afazer: "" }; S.todosAv = false; clearTimeout(S.bt); $("#pBusca").value = ""; clearTimeout(toastT); $("#toast").hidden = true; $("#toast").classList.remove("in");
    if (!S.B) return; S.D = S.B[k]; indexar(); $$("[data-novo]").forEach(i => { i.value = ""; }); pintar(); window.scrollTo({ top: 0 }); perguntarOntem();
  }
  function indexar() {
    S.reg = new Map(); for (const r of S.D.registros) { const k = r.id_tarefa; (S.reg.get(k) || S.reg.set(k, []).get(k)).push(r); }
    S.etqs = [...S.D.etiquetas].sort((a, b) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0) || a.nome.localeCompare(b.nome, "pt-BR"));
  }
  const regs = t => S.reg.get(t.id) || [], regDia = (t, d) => regs(t).find(r => r.data === d);
  const feitaEm = (t, d) => regDia(t, d)?.feita === true, etqsDe = t => String(t.etiquetas || "").split(";").filter(id => S.D.etiquetas.some(e => e.id === id));
  const lista = t => { const a = json(t.checklist || "[]", []); return Array.isArray(a) ? a : []; };
  const linksDe = t => { const a = json(t.links || "[]", []); return Array.isArray(a) ? a.filter(l => l && /^https?:\/\//i.test(l.u)) : []; };
  const itensFeitosEm = (t, d) => new Set(json(regDia(t, d)?.itens || "[]", [])), comExc = (v, d) => [...new Set([...String(v || "").split(";").filter(Boolean), d])].sort().join(";");
  const itensFeitos = t => t.tipo === "diaria" ? new Set(json(regDia(t, S.hoje)?.itens || "[]", [])) : new Set(lista(t).filter(i => i.f).map(i => i.id));
  const FILA = window.FilaProd, salvarCache = () => { if (S.apres) return; const D = juntar(S.B); guardar("planner_cache", { em: Date.now(), D }); espelharCiclo(D.tarefas); };
  /** O card do ciclo é o mesmo no site de Estudos: a cópia de lá (neste aparelho) muda junto, na hora. */
  function espelharCiclo(L) { const e = ler("estudos_cache", null), c = e?.D?.ciclo; if (!c) return; const t = L.find(x => x.id === c.id), novo = t && !t.concluida_em && t.repete === "ciclo" ? { ...c, ...t } : null; if (JSON.stringify(novo) === JSON.stringify(c)) return; e.D.ciclo = novo; guardar("estudos_cache", e); }
  let sincT = 0;
  async function sincronizar(silencio) {
    if (S.apres || !API.configurada()) return; const ss = S.sess; if (FILA.n()) { S.quer = true; FILA.enviar(); if (S.D) return; } const v = ++sincT;   // primeiro sai o que está pendente
    try {
      const r = await API.chamar("prod_carregar"); if (S.apres || ss !== S.sess) return; if (v !== sincT || (FILA.n() && S.D)) { S.quer = true; if (!FILA.n()) sincronizar(true); return; }
      const novo = { etiquetas: r.etiquetas, tarefas: r.tarefas, registros: r.registros, ultimo_dia: r.ultimo_dia, ultimo_dia_trabalho: r.ultimo_dia_trabalho }, igual = S.B && JSON.stringify(separar(novo)) === JSON.stringify(S.B);
      if (!igual) abrirDados(novo); S.sinc = Date.now(); S.sincDia = S.hoje; S.quer = false; status(); if (!igual) { salvarCache(); pintar(); } perguntarOntem();
    } catch (e) { if (ss !== S.sess) return; console.error(e); if (e.codigo === "chave") return chaveMudou(); if (!S.D) erroTela(e); else { status("Sem conexão"); if (!silencio) toast("Não consegui atualizar: " + e.message, "erro"); } }
  }
  // Gravação instantânea: a tela muda na hora e a mudança fica guardada no aparelho (fila.js) até a planilha confirmar.
  function gravar(acao, dados, ate) { if (S.apres) return null; sincT++; salvarCache(); return FILA.add(acao, dados, ate); }
  const status = m => { const el = $("#sinc"); if (!el) return; const n = S.apres ? 0 : FILA.n(), off = n && FILA.offline(); el.textContent = m || (off ? `${n} ${n === 1 ? "alteração" : "alterações"} aguardando internet` : n ? "Salvando…" : ""); el.classList.toggle("fora", !!off || !!m); };
  FILA.muda = () => { status(); if (S.quer && !FILA.n() && !S.apres) sincronizar(true); };
  FILA.chave = () => { if (!S.apres) chaveMudou(); };
  FILA.descarte = e => { S.quer = true; toast("Não salvou: " + e.message, "erro"); };
  const criar = (tab, r) => { r = { ...r, espaco: S.esp }; const reg = { id: uuid(), criado_em: new Date().toISOString(), ...r }; S.D[tab].push(reg); indexar(); gravar("criar", { tabela: tab, registro: { ...r, id: reg.id } }); return reg; };
  const atualizar = (tab, id, campos) => {
    const x = S.D[tab].find(r => r.id === id); if (!x) return;
    // mudou o dia ou a hora: o "Já sei" antigo não vale para o horário novo
    if (tab === "tarefas" && campos.choque_ok === undefined && ["prazo", "hora", "hora_fim"].some(k => campos[k] !== undefined && campos[k] !== (x[k] || ""))) { if (x.choque_ok) campos = { ...campos, choque_ok: "" }; S.D.tarefas.filter(t => t.id !== id && String(t.choque_ok || "").split(";").includes(id)).forEach(t => atualizar("tarefas", t.id, { choque_ok: t.choque_ok.split(";").filter(i => i !== id).join(";") })); }
    Object.assign(x, campos); indexar(); gravar("atualizar", { tabela: tab, id, campos }); };
  const excluir = (tab, id) => { S.D[tab] = S.D[tab].filter(r => r.id !== id); if (tab === "tarefas") S.D.registros = S.D.registros.filter(r => r.id_tarefa !== id); indexar(); gravar("excluir", { tabela: tab, id }); };
  // Marcar um dia. Manda a MUDANÇA (+1, item tal feito), não o total: dois aparelhos não apagam o que o outro marcou. Toques rápidos viram um envio só.
  const quente = new Map();
  function marcar(t, data, { mais = 0, menos = 0, feita, itens }) {
    if (t.tipo === "afazer") t.checklist = JSON.stringify(lista(t).map(i => itens[i.id] === undefined ? i : { ...i, f: itens[i.id] }));
    else {
      let r = regDia(t, data); if (!r) { r = { id: uuid(), id_tarefa: t.id, data, mais: 0, menos: 0, feita: false, itens: "" }; S.D.registros.push(r); indexar(); }
      r.mais = Math.max(0, (Number(r.mais) || 0) + mais); r.menos = Math.max(0, (Number(r.menos) || 0) + menos); if (feita !== undefined) r.feita = feita;
      if (itens) { const f = new Set(json(r.itens || "[]", [])); for (const i in itens) itens[i] ? f.add(i) : f.delete(i); r.itens = JSON.stringify([...f]); }
    }
    if (S.apres) return; const k = t.id + "|" + data, ate = Date.now() + 500;
    const poe = d => { d.soma = { mais: (d.soma?.mais || 0) + mais, menos: (d.soma?.menos || 0) + menos }; if (feita !== undefined) d.feita = feita; if (itens) d.itens = { ...d.itens, ...itens }; };
    sincT++; if (FILA.junta(quente.get(k), poe, ate)) return salvarCache(); const d = { id_tarefa: t.id, data, envio: uuid().slice(0, 13) }; poe(d); quente.set(k, gravar("prod_marcar", d, ate));
  }

  // ------------------------------------------------------------------ ciclo: fila que anda sozinha
  // É um afazer com repete = "ciclo". A lista é a fila; a vez é do primeiro item não feito; ao fechar a fila, começa outra volta (contada em meta).
  const ehCiclo = t => t.tipo === "afazer" && t.repete === "ciclo", daVez = t => { const L = lista(t), k = L.findIndex(i => !i.f); return { L, k: k < 0 ? 0 : k, agora: L[k < 0 ? 0 : k], depois: L.slice(k + 1).find(i => !i.f) || L[0] }; };
  const fechaVolta = t => { const L = lista(t); if (!L.length || L.some(i => !i.f)) return false; atualizar("tarefas", t.id, { checklist: JSON.stringify(L.map(i => ({ ...i, f: false }))), meta: (Number(t.meta) || 0) + 1 }); return true; };
  function andar(t, pular) {
    const { L, k, agora } = daVez(t); if (!agora) return; const antes = { checklist: t.checklist, meta: Number(t.meta) || 0 };
    if (pular) { if (L.filter(i => !i.f).length < 2) return toast("É a última desta volta.", "erro"); atualizar("tarefas", t.id, { checklist: JSON.stringify([...L.slice(0, k), ...L.slice(k + 1), agora]) }); }
    else marcar(t, S.hoje, { itens: { [agora.id]: true } });
    const volta = !pular && fechaVolta(t); pintar(); const d = daVez(t).agora.t;
    toast(volta ? `Volta completa! Recomeça em ${d}.` : pular ? `Ficou para o fim. Agora: ${d}.` : `Feito. Agora: ${d}.`, { acao: "Desfazer", fn: () => { if (pular || volta) atualizar("tarefas", t.id, antes); else marcar(t, S.hoje, { itens: { [agora.id]: false } }); pintar(); } });
  }

  // ------------------------------------------------------------------ quadro
  // cor do card: a do tema da área (primeira parte do título); o tema de fora só vale se for o único
  const CORES = 13, corEtq = id => { const k = S.etqs.findIndex(e => e.id === id); return k < 0 ? 0 : Number(S.etqs[k].cor) || k % CORES + 1; };
  const principal = t => { const ids = etqsDe(t); if (!ids.length) return ""; const a = rotEtiquetas(t.titulo, S.etqs)[0], pais = new Set(S.etqs.map(e => e.junto).filter(Boolean)); return ids.includes(a) ? a : ids.find(i => !pais.has(i)) || ids[0]; };
  const corDe = t => { const p = principal(t); return p ? corEtq(p) : 0; };
  // temas na ordem de mostrar: cada tema seguido dos que ficam dentro dele
  const temas = () => { const tem = new Set(S.etqs.map(e => e.id)), raiz = S.etqs.filter(e => !e.junto || !tem.has(e.junto) || S.etqs.find(p => p.id === e.junto)?.junto === e.id); const L = raiz.flatMap(e => [{ e, n: 0 }, ...S.etqs.filter(f => f.junto === e.id && !raiz.includes(f)).map(f => ({ e: f, n: 1 }))]); return [...L, ...S.etqs.filter(e => !L.some(x => x.e === e)).map(e => ({ e, n: 0 }))]; };   // nenhum tema some da lista
  const comJunto = id => { const j = S.D.etiquetas.find(e => e.id === id)?.junto; return j ? [id, j] : [id]; }, etqFiltro = () => S.etq && S.etq !== "-" ? comJunto(S.etq) : [];
  const passa = t => { if (S.etq === "-" ? etqsDe(t).length : S.etq && !etqsDe(t).includes(S.etq)) return false; if (!S.busca) return true; const alvo = rotSem([t.titulo, t.notas, t.local, ...lista(t).map(i => i.t), ...etqsDe(t).map(id => S.D.etiquetas.find(e => e.id === id).nome)].join(" ")); return rotSem(S.busca).split(/\s+/).every(p => alvo.includes(p)); };
  const ordem = (a, b) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0) || String(b.criado_em || "").localeCompare(String(a.criado_em || ""));
  const faltaHabito = t => { if (!(Number(t.meta) > 0)) return !rotContador(t, regs(t), S.hoje).mais; const b = rotBolinhas(t, regs(t), S.hoje); return b.feitos < b.meta; };
  /** Bolinhas do hábito com meta. Por dia: uma para cada dia do período. Por vez: uma para cada vez da meta, e as vermelhas entram no fim, sem tomar lugar. */
  function bolinhas(t, b) {
    const per = { semanal: "nesta semana", mensal: "neste mês" }[t.zera] || "hoje", falta = b.meta - b.feitos, dd = n => `${n} dia${n === 1 ? "" : "s"}`, fal = `falta${falta === 1 ? "" : "m"} ${falta}`;
    if (b.modo === "vez") {
      const v = Math.min(b.faltas, 10), pt = b.meta <= 31 ? Array.from({ length: b.meta }, (_, i) => `<i class="${i < b.feitos ? "on" : ""}"></i>`).join("") : `<span><u style="width:${Math.min(100, b.feitos / b.meta * 100)}%"></u></span>`;
      return `<div class="pt-meta"><div class="pt-pontos">${pt}${`<i class="off"></i>`.repeat(v)}${b.faltas > v ? `<em>+${b.faltas - v}</em>` : ""}</div><b>${b.feitos} de ${b.meta}</b><small>${falta <= 0 ? "meta batida " + per : `${fal} ${per}`}</small>${b.feitos ? `<button type="button" class="pt-mais" data-tira="${t.id}">desfazer 1</button>` : ""}${b.faltas ? `<button type="button" class="pt-mais" data-tiram="${t.id}">tirar 1 vermelha</button>` : ""}</div>`;
    }
    const um = b.dias.length === 1, de = { on: "feito", off: "não fez" }, hj = b.dias.find(x => x.d === S.hoje);
    const txt = falta <= 0 ? `meta batida ${per}${um ? "" : "!"}` : um ? (hj.st === "off" ? "hoje não deu, amanhã tem de novo" : "falta hoje") : b.folga > 0 ? `${fal} · ainda pode faltar ${dd(b.folga)}` : b.folga === 0 ? `${fal} · agora é ir em todos` : b.folga + b.vazios >= 0 ? `${fal} · ${dd(b.vazios)} sem marcar: se você fez, toque na bolinha` : `desta vez não deu, ${t.zera === "mensal" ? "mês que vem" : "segunda"} recomeça`;
    return `<div class="pt-meta"><div class="pt-dias${b.dias.length > 7 ? " mes" : ""}">${b.dias.map(x => `<button type="button" class="${x.st}${x.d === S.hoje ? " hj" : ""}" data-bola="${t.id}|${x.d}" ${x.d > S.hoje ? "disabled" : ""} aria-label="${ROT_DIAS_N[rotDow(x.d)]}, ${ddmm(x.d)}: ${x.d > S.hoje ? "ainda não chegou" : de[x.st] || "sem marcar"}">${b.dias.length > 7 ? Number(x.d.slice(8)) : ROT_DIAS_N[rotDow(x.d)][0].toUpperCase()}</button>`).join("")}</div><b>${b.feitos} de ${b.meta}</b><small>${txt}</small></div>`;
  }
  /** Hábito contado por dia: cada dia tem uma marca só, a última vale. Manda a diferença, como todo toque. */
  function porDia(t, d, st) { const r = regDia(t, d), a = Number(r?.mais) || 0, z = Number(r?.menos) || 0, mais = (st === "on" ? 1 : 0) - a, menos = (st === "off" ? 1 : 0) - z; if (mais || menos) marcar(t, d, { mais, menos }); }
  function daColuna(tipo, f = S.filtro[tipo]) {
    let L = S.D.tarefas.filter(t => t.tipo === tipo && passa(t)).sort(ordem);
    if (tipo === "habito") return f === "falta" ? L.filter(t => t.botao_mais !== false && faltaHabito(t)) : L;
    if (tipo === "diaria") {
      if (f === "todas") return L; const hj = t => rotVence(t, S.hoje); L = L.filter(t => f === "outras" ? !hj(t) : hj(t));
      return f === "outras" ? L : L.sort((a, b) => feitaEm(a, S.hoje) - feitaEm(b, S.hoje) || (a.hora || "99").localeCompare(b.hora || "99") || ordem(a, b));   // hoje: por horário, feitas no fim
    }
    if (f === "feitos") return L.filter(t => t.concluida_em && !S.saindo.has(t.id)).sort((a, b) => String(b.concluida_em).localeCompare(String(a.concluida_em))).slice(0, 60);
    L = L.filter(t => !t.concluida_em || S.saindo.has(t.id)); return f === "data" ? L.filter(t => t.prazo).sort((a, b) => (a.prazo + (a.hora || "99")).localeCompare(b.prazo + (b.hora || "99"))) : L;
  }
  const liga = s => esc(s).replace(/\[([^\]]{1,80})\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (_, a, u) => `${a}<a href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 36)}</a>`);
  function notasHtml(t, feitas) {
    if (!String(t.notas || "").trim()) return ""; const ds = t.tipo === "habito" && rotDoses(t.notas);
    if (ds) return `<div class="pt-notas doses">${ds.map(l => `<div class="${l.n && l.n <= feitas ? "ok" : l.n === feitas + 1 ? "prox" : ""}">${liga(l.txt)}</div>`).join("")}</div>`;
    const longo = t.notas.length > 160 || t.notas.split("\n").length > 3, ab = S.aberto.has("n" + t.id);
    return `<div class="pt-notas${longo && !ab ? " corta" : ""}">${liga(t.notas.trim())}</div>${longo ? `<button type="button" class="pt-mais" data-abre="n${t.id}">${ab ? "ver menos" : "ver mais"}</button>` : ""}`;
  }
  function prazoHtml(t) {
    if (!t.prazo) return t.hora ? `<span class="pt-info">${t.hora}</span>` : ""; const ult = rotUltimoDia(t), d = rotDif(t.prazo, S.hoje), passou = ult < S.hoje || (ult === S.hoje && t.hora && (t.hora_fim || t.hora) < horaSP());
    const q = d === 0 ? "hoje" : d === 1 ? "amanhã" : d === -1 ? "ontem" : (d > 1 && d < 7 ? ROT_DIAS_N[rotDow(t.prazo)] + " " : "") + ddmm(t.prazo) + (t.prazo.slice(0, 4) !== S.hoje.slice(0, 4) && !(d > 1 && d < 7) ? "/" + t.prazo.slice(2, 4) : ""), at = ult !== t.prazo ? " a " + ddmm(ult) : "";
    return `<span class="pt-info ${t.concluida_em ? "" : passou ? "atras" : d === 0 ? "hj" : ""}">${passou && !t.concluida_em ? "atrasado · " : ""}${q}${at}${t.hora ? " " + t.hora + (t.hora_fim ? "–" + t.hora_fim : "") : ""}</span>`;
  }
  const TIC = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`, MAIS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`, MENOS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>`;
  function cartao(t) {
    const C = lista(t), fe = itensFeitos(t), ab = S.aberto.has("c" + t.id), et = etqsDe(t).map(id => [S.D.etiquetas.find(e => e.id === id).nome, corEtq(id)]), info = []; let esq = "", dir = "", meio = "", extra = "", ciclo = "", cls = "", cont = 0;
    if (t.tipo === "habito") {
      const c = rotContador(t, regs(t), S.hoje), m = Number(t.meta) || 0, b = m && rotBolinhas(t, regs(t), S.hoje); cont = c.mais; cls = m && b.feitos >= b.meta ? "feito" : "";
      esq = `<button type="button" class="pt-bt" data-mais="${t.id}" ${t.botao_mais === false ? "disabled" : ""} aria-label="Mais um em ${esc(t.titulo)}">${MAIS}</button>`;
      dir = t.botao_menos === true ? `<button type="button" class="pt-bt dir" data-menos="${t.id}" aria-label="Menos: ${esc(t.titulo)}">${MENOS}</button>` : "";
      const per = { semanal: "nesta semana", mensal: "neste mês" }[t.zera] || "hoje";
      if (t.botao_mais !== false) meio = m ? bolinhas(t, b) : `<div class="pt-meta"><b>${c.mais}×</b><small>${per}</small>${c.mais ? `<button type="button" class="pt-mais" data-tira="${t.id}">desfazer 1</button>` : ""}</div>`;
      if (t.botao_menos === true && (!m || t.botao_mais === false)) info.push(`<span class="pt-info">− ${c.menos}×</span>`);
    } else {
      const ehD = t.tipo === "diaria", f = ehD ? feitaEm(t, S.hoje) : !!t.concluida_em, vale = !ehD || rotVence(t, S.hoje); cls = (f ? "feito" : "") + (vale ? "" : " fora");
      esq = `<button type="button" class="pt-ck${f ? " on" : ""}${S.toque === t.id ? " pula" : ""}" data-feito="${t.id}" role="checkbox" aria-checked="${f}" aria-label="${esc(t.titulo)}">${TIC}</button>`;
      if (ehD) { if (t.hora) info.push(`<span class="pt-info hora">${t.hora}${t.hora_fim ? "–" + t.hora_fim : ""}</span>`); info.push(`<span class="pt-info">${esc(rotTexto(t))}</span>`); const px = !vale && rotProximas(t, S.hoje, 1)[0]; if (px) info.push(`<span class="pt-info">próxima ${ddmm(px)}</span>`); const sq = rotSequencia(t, new Set(regs(t).filter(r => r.feita === true).map(r => r.data)), S.hoje); if (sq > 1) info.push(`<span class="pt-info" title="Quantas vezes seguidas você fez">${sq} seguidas</span>`); }
      else info.push(prazoHtml(t));
      if (ehCiclo(t) && C.length) { const v = daVez(t); esq = `<button type="button" class="pt-ck${S.toque === t.id ? " pula" : ""}" data-feito="${t.id}" aria-label="Concluir ${esc(v.agora.t)}">${TIC}</button>`; ciclo = `<div class="pt-ciclo"><small>agora</small><b>${esc(v.agora.t)}</b><span>depois: ${esc(v.depois.t)}</span><button type="button" class="pt-mais" data-pula="${t.id}">pular</button></div>`; info.push(`<span class="pt-info">volta ${(Number(t.meta) || 0) + 1}</span>`); }
      const lk = linksDe(t); if (t.local || lk.length) extra = `<div class="pt-lks">${t.local ? `<a href="${esc(mapa(t.local).u)}" target="_blank" rel="noopener">${esc(mapa(t.local).n)}</a>` : ""}${lk.map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t || l.u)}</a>`).join("")}</div>`;
      if (C.length) meio = `<button type="button" class="pt-lh" data-abre="c${t.id}" aria-expanded="${ab}"><span class="pt-lb"><u style="width:${C.filter(i => fe.has(i.id)).length / C.length * 100}%"></u></span>${C.filter(i => fe.has(i.id)).length} de ${C.length}<svg viewBox="0 0 24 24" class="${ab ? "vira" : ""}" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${ab ? `<ul class="pt-li">${C.map(i => `<li><button type="button" class="pt-ck mini${fe.has(i.id) ? " on" : ""}${S.toque === i.id ? " pula" : ""}" data-item="${t.id}|${esc(i.id)}" role="checkbox" aria-checked="${fe.has(i.id)}" aria-label="${esc(i.t)}">${TIC}</button><span class="${fe.has(i.id) ? "risca" : ""}">${liga(i.t)}</span></li>`).join("")}</ul>` : ""}`;
    }
    return `<article class="pt ${cls}" data-id="${t.id}" draggable="true">${esq}<div class="pt-c"><h3 data-edita="${t.id}" tabindex="0" role="button">${esc(t.titulo)}</h3>${ciclo}${notasHtml(t, cont)}${extra}${meio}${info.length || et.length ? `<div class="pt-pe">${info.join("")}${et.map(([n, c]) => `<span class="pt-et cor${c}">${esc(n)}</span>`).join("")}</div>` : ""}</div>${dir}</article>`;
  }
  /** O que as duas telas têm no alto: avisos, tarefas de exemplo, cartão do título (com a gatinha) e o filtro ligado. */
  function topo(tit, resumo) {
    const nomeE = S.etq === "-" ? "Sem tema" : S.etqs.find(e => e.id === S.etq)?.nome;
    return `<div id="avisos" class="avisos" role="status"></div>${S.apres ? `<div class="aviso leve pq-ap">Tarefas de exemplo, nada é salvo. <button type="button" class="pt-mais" data-apres>Voltar às minhas</button></div>` : ""}<div class="pagehd"><div><h1>${tit}</h1><p>${resumo}</p></div>${S.etq || S.busca ? `<button type="button" class="btn ghost small" data-limpa>${esc([nomeE, S.busca && `“${S.busca}”`].filter(Boolean).join(" · "))} ✕</button>` : ""}</div>`;
  }
  const irTela = k => { S.tela = k; guardar("planner_tela", k); };
  function pintar() {
    if (!S.D) return; if (S.levando) { S.repinta = true; return; }   // no meio de um arraste a tela não muda; pinta ao soltar
    if (S.tela === "agenda" && AG) { AG.pintar(); S.toque = null; menu(); return avisos(); }
    const at0 = document.activeElement, dono = at0?.closest?.("#app") && !at0.dataset.novo && ["mais", "menos", "tira", "tiram", "bola", "feito", "item", "abre", "edita", "filtro"].map(k => at0.dataset[k] && `[data-${k}="${CSS.escape(at0.dataset[k])}"]`).find(Boolean); const h = S.hoje, dv = S.D.tarefas.filter(t => t.tipo === "diaria" && rotVence(t, h)), fd = dv.filter(t => feitaEm(t, h)).length, at = S.D.tarefas.filter(t => t.tipo === "afazer" && !t.concluida_em && t.prazo && t.prazo <= h).length;
    const data = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(rotDt(h));
    const resumo = [dv.length ? `${fd} de ${dv.length} diária${dv.length === 1 ? " feita" : "s feitas"}` : "", at ? `${at} afazer${at === 1 ? "" : "es"} para hoje ou atrasado${at === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ") || "Nada marcado para hoje.";
    const foco = document.activeElement?.dataset?.novo, txt = foco ? document.activeElement.value : "";
    const rasc = Object.fromEntries($$("[data-novo]").map(i => [i.dataset.novo, i.value]));
    $("#app").innerHTML = `${topo(data[0].toUpperCase() + data.slice(1), resumo)}
      <div class="pq" data-col="${S.col}">${Object.entries(TIPOS).map(([k, T]) => { const L = daColuna(k); return `<section class="pq-col" data-tipo="${k}"><div class="pq-hd"><h2>${T.n}</h2><div class="pq-fs" role="group" aria-label="Filtrar ${T.n}">${T.f.map(([v, n]) => `<button type="button" class="${S.filtro[k] === v ? "on" : ""}" data-filtro="${k}|${v}">${n}</button>`).join("")}</div></div>
        <div class="pq-novo"><input type="text" data-novo="${k}" placeholder="${T.novo}" maxlength="200" autocomplete="off" enterkeyhint="done" value="${esc(rasc[k] || "")}"><button type="button" data-novo-abre="${k}" aria-label="${T.novo} com detalhes">${MAIS}</button></div>
        <div class="pq-li">${L.map(cartao).join("") || `<p class="pq-vz"><img src="vazio.svg" alt="" class="gatinho">${S.busca || S.etq ? "Nada com esse filtro." : S.filtro[k] ? "Nada aqui." : S.D.tarefas.some(t => t.tipo === k && !(k === "afazer" && t.concluida_em)) ? (k === "diaria" ? "Nenhuma diária para hoje." : "Tudo feito.") : T.vazio}</p>`}</div></section>`; }).join("")}</div>`;
    if (foco) { const i = $(`[data-novo="${foco}"]`); i.focus(); i.value = txt; i.setSelectionRange(txt.length, txt.length); }
    if (dono) $(dono, $("#app"))?.focus({ preventScroll: true }); S.toque = null; menu(); avisos();
  }
  function menu() {
    const n = id => S.D.tarefas.filter(t => !(t.tipo === "afazer" && t.concluida_em) && (id === "-" ? !etqsDe(t).length : !id || etqsDe(t).includes(id))).length, sem = n("-");
    // no celular (duas colunas) o tema com outros dentro ocupa a linha toda e o próximo começa linha nova
    const T = temas(), gr = (id, nv) => { if (nv || !id) return ""; const k = T.findIndex(x => x.e.id === id); return k >= 0 && T[k + 1]?.n ? " pai" : (k > 0 ? T[k - 1].n : id === "-" && T[T.length - 1]?.n) ? " nl" : ""; };
    const a = (id, nome, nv) => `<a href="#" data-etq="${id}" class="${S.etq === id ? "on" : ""}${nv ? " sub" : ""}${gr(id, nv)}${id && id !== "-" ? " tem-ini" : ""}" title="${esc(nome)}"><svg viewBox="0 0 24 24" aria-hidden="true"${id && id !== "-" ? ` class="cor${corEtq(id)}"` : ""}>${id ? `<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.5" cy="8.5" r="1"/>` : `<path d="M3 5h6l7 7-6 6-7-7zM12 5h1l7.5 7.5-5 5"/>`}</svg><b class="pq-ini${id && id !== "-" ? " cor" + corEtq(id) : ""}" aria-hidden="true">${esc(id && id !== "-" ? nome.slice(0, 2) : "")}</b><span class="lbl">${esc(nome)}</span><i class="pq-n lbl">${n(id)}</i></a>`;
    $("#nav").innerHTML = `<a href="vida/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10L4 4l5 3h6l5-3-1 6c1 6-3 10-7 10s-8-4-7-10zM9 12v1M15 12v1"/></svg><span class="lbl">Vida da Ilania</span></a>${[["quadro", "Planner", `<rect x="3" y="4" width="5" height="16" rx="1.500"/><rect x="9.500" y="4" width="5" height="11" rx="1.500"/><rect x="16" y="4" width="5" height="14" rx="1.500"/>`], ["agenda", "Agenda", `<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>`]].map(([k, n, d]) => `<a href="#" data-tela="${k}" class="${S.tela === k ? "on" : ""}" title="${n}"${S.tela === k ? ` aria-current="page"` : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg><span class="lbl">${n}</span></a>`).join("")}<div class="navgrp" aria-hidden="true">Temas</div>${a("", "Todos")}${T.map(({ e, n: nv }) => a(e.id, e.nome, nv)).join("")}${sem && S.etqs.length ? a("-", "Sem tema") : ""}<a href="#" data-etq-edita><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg><span class="lbl">Editar temas</span></a><a href="#" data-apres><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l2 5.500L19.500 12 14 14.500 12 20l-2-5.500L4.500 12 10 9.500z"/></svg><span class="lbl">${S.apres ? "Voltar às minhas tarefas" : "Ver tarefas de exemplo"}</span></a>${S.apres || !API.configurada() ? "" : `<a href="#" data-sai><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4H5v16h9M10 12h10M17 8.500l3.500 3.500-3.500 3.500"/></svg><span class="lbl">Sair deste aparelho</span></a>`}`;
    $$("#tabbar [data-col]").forEach(b => b.classList.toggle("on", S.tela === "quadro" && b.dataset.col === S.col)); $$("#tabbar [data-tela]").forEach(b => b.classList.toggle("on", S.tela === b.dataset.tela)); $$("[data-ir-etq]").forEach(b => b.classList.toggle("on", !!S.etq));
  }

  // ------------------------------------------------------------------ relógio e avisos de horário
  // Só olha S.D (o lado aberto): aviso de trabalho nunca aparece no pessoal, nem o contrário.
  const ANTES = 30, quanto = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;
  function avisosDeHoje() {
    const h = S.hoje, ag = rotMin(horaSP()), L = [];
    for (const t of S.D.tarefas) {
      if (!t.hora || t.tipo === "habito") continue; const ehD = t.tipo === "diaria"; if (ehD ? !rotVence(t, h) || feitaEm(t, h) : t.concluida_em || t.prazo !== h) continue;
      const ini = rotMin(t.hora), vira = !ehD && t.prazo_fim > t.prazo, fim = vira ? 1440 : t.hora_fim ? rotMin(t.hora_fim) : ini + 5; if (ini === null || ag < ini - ANTES) continue;
      const f = ag < ini ? "perto" : ag < fim ? "agora" : "passou"; L.push({ t, f, falta: ini - ag, passou: ag - (t.hora_fim ? fim : ini) });
    }
    const ord = { agora: 0, perto: 1, passou: 2 }, fora = ler("planner_avisos", {}); return L.filter(a => fora.d !== h || !(fora.x || []).includes(a.t.id + "|" + a.t.hora + "|" + a.f)).sort((a, b) => ord[a.f] - ord[b.f] || a.t.hora.localeCompare(b.t.hora));
  }
  function avisos() {
    const el = $("#avisos"); if (!el || !S.D) return; const L = avisosDeHoje(), max = S.todosAv ? 99 : 3;
    const frase = ({ t, f, falta, passou }) => { const n = `<b>${esc(t.titulo)}</b>`; return f === "perto" ? `${falta === 1 ? "Falta 1 min" : `Faltam ${quanto(falta)}`} para ${n}, às ${t.hora}` : f === "agora" ? (t.hora_fim ? `Está na hora: ${n}, das ${t.hora} às ${t.hora_fim}` : `É agora: ${n}, às ${t.hora}`) : `Passou do horário: ${n} era ${t.hora_fim ? `das ${t.hora} às ${t.hora_fim}` : `às ${t.hora}`} e ainda não foi concluída${passou >= 1 ? ` <small>(há ${quanto(passou)})</small>` : ""}`; };
    const html = L.slice(0, max).map(a => `<div class="av ${a.f}"><svg viewBox="0 0 24 24" aria-hidden="true">${a.f === "passou" ? `<path d="M12 4l9 16H3zM12 10v4M12 17v.1"/>` : `<path d="M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20.500h4"/>`}</svg><p>${frase(a)}</p><span><button type="button" class="av-ok" data-feito="${a.t.id}">Concluir</button><button type="button" class="av-ver" data-edita="${a.t.id}">Abrir</button><button type="button" class="av-x" data-avx="${a.t.id}|${a.t.hora}|${a.f}" aria-label="Dispensar aviso">×</button></span></div>`).join("") + (L.length > max ? `<button type="button" class="av-mais" data-avmais>Ver mais ${L.length - max}</button>` : "");
    if (el._h !== html) { el._h = html; el.innerHTML = html; }
  }
  let minuto = ""; function tique() {
    const [h, m, s] = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(new Date()).split(":"), r = $("#relogio"), hm = h + ":" + m;
    $("small", r).textContent = s; if (hm === minuto) return; minuto = hm; $("b", r).textContent = hm; r.dateTime = hm; $(".ph", r).setAttribute("transform", `rotate(${(h % 12) * 30 + m / 2} 12 12)`); $(".pm", r).setAttribute("transform", `rotate(${m * 6} 12 12)`); $("#travaHora").textContent = hm; if (!virou()) { avisos(); if (S.D && S.tela === "agenda") AG?.agora(); }
  }

  // ------------------------------------------------------------------ janelas e avisos
  function abrirModal(html) { const m = $("#modal"); S.aoFechar = null; $("#modalBody").innerHTML = html; clearTimeout(m._t); m.classList.remove("saindo"); m.hidden = false; $(".modal-box").scrollTop = 0; document.body.classList.add("comModal"); }
  function fecharModal() { const m = $("#modal"), box = $("#modalBody"); if (m.hidden || m.classList.contains("saindo")) return; m.classList.add("saindo"); box.onclick = box.onkeydown = box.oninput = box.onchange = null; const f = S.aoFechar; S.aoFechar = null; f?.(); setTimeout(perguntarOntem, 250); document.body.classList.remove("comModal"); clearTimeout(m._t); m._t = setTimeout(() => { m.hidden = true; m.classList.remove("saindo"); }, 180); }
  let toastT; function toast(msg, op) {
    const el = $("#toast"), ac = op && typeof op === "object" ? op : null; el.className = "toast" + (op === "erro" ? " erro" : ""); el.innerHTML = `<span class="t-ico">${op === "erro" ? "!" : "✓"}</span><span class="t-msg">${esc(msg)}</span>${ac ? `<button type="button" class="t-acao">${esc(ac.acao)}</button>` : ""}`; el.hidden = false; void el.offsetWidth; el.classList.add("in");
    const f = () => { el.classList.remove("in"); setTimeout(() => { if (!el.classList.contains("in")) el.hidden = true; }, 220); }; if (ac) $(".t-acao", el).onclick = () => { f(); ac.fn(); }; clearTimeout(toastT); toastT = setTimeout(f, ac || op === "erro" ? 6000 : 2400);
  }
  const erroTela = e => { $("#app").innerHTML = `<div class="card empty"><b>Não deu para carregar suas tarefas.</b><br>${esc(e.message)}<br><br><button class="btn" id="tenta">Tentar de novo</button></div>`; $("#tenta").onclick = () => { esqueleto(); sincronizar(); }; };
  const esqueleto = () => { $("#app").innerHTML = `<div class="pq pq-sk" aria-busy="true">${"<section class='pq-col'><i></i><i></i><i></i></section>".repeat(3)}</div>`; };

  // ------------------------------------------------------------------ editor
  const campo = (r, h, x = "") => `<div class="row campo" ${x}><label class="mut">${r}</label>${h}</div>`;
  /** occ = dia da diária: permite pular ou mudar só aquele dia (padrão: hoje). */
  function editar(id, novo, occ = S.hoje) {
    const t = id ? S.D.tarefas.find(x => x.id === id) : null; if (id && !t) return; const tipo = t ? t.tipo : novo.tipo, ciclo = tipo === "afazer" && (t || novo).repete === "ciclo", T = ciclo ? { ...TIPOS.afazer, um: "ciclo" } : TIPOS[tipo], b = t || { botao_mais: true, botao_menos: false, zera: "diaria", repete: "semanal", dias: "seg;ter;qua;qui;sex", cada: 1, inicio: S.hoje, modo_mes: "dia", ...novo };
    let itens = lista(b).map(i => ({ ...i })), links = linksDe(b).map(l => ({ ...l })), exc = new Set(String(b.excecoes || "").split(";").filter(Boolean)), et = new Set(etqsDe(b)), mexeuEt = !!t || (b.etqMao !== undefined ? b.etqMao : et.size > 0), dias = new Set(String(b.dias || "").split(";").filter(Boolean));
    if (!t) etqFiltro().forEach(i => et.add(i));
    const tog = (idc, r, on) => `<label class="pe-tg"><input type="checkbox" id="${idc}" ${on ? "checked" : ""}><span>${r}</span></label>`;
    const meio = tipo === "habito" ? `<div class="row campo"><label class="mut">Botões</label><div class="pe-tgs">${tog("pMais", "+ fiz", b.botao_mais !== false)}${tog("pMenos", "− escorreguei", b.botao_menos === true)}</div></div>
        <div class="row duas"><div>${campo("Contador zera", `<select id="pZera">${[["diaria", "todo dia"], ["semanal", "toda semana"], ["mensal", "todo mês"]].map(([v, n]) => `<option value="${v}" ${b.zera === v ? "selected" : ""}>${n}</option>`).join("")}</select>`)}</div><div>${campo("Meta · opcional", `<input type="number" id="pMeta" min="1" max="999" inputmode="numeric" value="${Number(b.meta) || ""}" placeholder="Ex.: 8">`)}</div></div><div id="pContaB" hidden><div class="ag-tipo" role="group" aria-label="Contar"><span class="mut">Contar</span><button type="button" class="chip" data-conta="dia">por dia</button><button type="button" class="chip" data-conta="vez">por vez</button></div><p class="mut pe-prev" id="pContaT"></p></div>`
      : tipo === "diaria" ? `<div class="row duas"><div>${campo("Repete", `<select id="pRep">${[["diaria", "por dia"], ["semanal", "por semana"], ["mensal", "por mês"], ["anual", "por ano"]].map(([v, n]) => `<option value="${v}" ${b.repete === v ? "selected" : ""}>${n}</option>`).join("")}</select>`)}</div><div>${campo("A cada", `<div class="pe-cada"><input type="number" id="pCada" min="1" max="365" inputmode="numeric" value="${Number(b.cada) || 1}"><span id="pCadaU"></span></div>`)}</div></div>
        <div class="row campo" id="pDiasB"><label class="mut">Dias</label><div class="pe-dias">${[1, 2, 3, 4, 5, 6, 0].map(i => `<button type="button" data-dia="${ROT_DIAS[i]}" aria-label="${ROT_DIAS_N[i]}">${ROT_DIAS_N[i][0].toUpperCase()}</button>`).join("")}</div></div>
        ${campo("No mês, repete", `<select id="pModo"></select>`, `id="pModoB"`)}
        <div class="row duas"><div>${campo("Começa em", `<input type="date" id="pIni" value="${esc(b.inicio || S.hoje)}">`)}</div><div>${campo("Até quando · opcional", `<input type="date" id="pAte" value="${esc(b.ate || "")}">`)}</div></div>
        <div class="row"><div>${campo("Horário · opcional", `<div class="ag-dh2"><input type="time" id="pHora" value="${esc(b.hora || "")}" aria-label="Começa às"><input type="time" id="pHoraF" value="${esc(b.hora_fim || "")}" aria-label="Termina às"></div>`)}</div></div>
        <p class="mut pe-prev" id="pPrev"></p><p class="pe-ch" id="pCh" hidden></p><div id="pExcs"></div>${tog("pPausa", "Pausar esta diária", b.pausada === true)}`
      : `<div ${ciclo ? "hidden" : ""}><div class="row duas"><div>${campo("Dia · opcional", `<input type="date" id="pPrazo" value="${esc(b.prazo || "")}">`)}</div><div>${campo("Até o dia · se durar mais", `<input type="date" id="pPrazoF" value="${esc(b.prazo_fim || "")}">`)}</div></div>
        <div class="row"><div>${campo("Horário · opcional", `<div class="ag-dh2"><input type="time" id="pHora" value="${esc(b.hora || "")}" aria-label="Começa às"><input type="time" id="pHoraF" value="${esc(b.hora_fim || "")}" aria-label="Termina às"></div>`)}</div></div>
        <div class="pe-rap"><button type="button" class="chip" data-pz="${S.hoje}">Hoje</button><button type="button" class="chip" data-pz="${rotMais(S.hoje, 1)}">Amanhã</button><button type="button" class="chip" data-pz="${rotMais(S.hoje, 7 - (rotDow(S.hoje) + 6) % 7)}">Segunda</button><button type="button" class="chip" data-pz="">Sem data</button></div><p class="pe-ch" id="pCh" hidden></p></div>${ciclo ? `<p class="mut pe-prev">O card mostra a etapa da vez. Quando você conclui, passa para a próxima; no fim, recomeça.</p>` : ""}`;
    abrirModal(`<div class="mhd"><h3>${b.deOcc ? "Só em " + ddmm(b.deOcc.occ) : t ? "Editar " + T.um : `Nov${tipo === "diaria" ? "a" : "o"} ${T.um}`}</h3><button type="button" class="xbtn" data-fecha aria-label="Fechar">×</button></div>
      ${t || b.deOcc || tipo === "habito" ? "" : `<div class="ag-tipo" role="group" aria-label="O que criar">${[["afazer", "Uma vez"], ["diaria", "Repete"], ["ciclo", "Ciclo"]].map(([k, r]) => `<button type="button" class="chip ${k === (ciclo ? "ciclo" : tipo) ? "on" : ""}" data-vira="${k}">${r}</button>`).join("")}</div>`}
      ${t && !ciclo && tipo !== "habito" && (tipo === "afazer" || (rotVence(t, occ || S.hoje) && (occ || S.hoje) <= S.hoje)) ? `<div class="pe-occ"><button type="button" class="btn ghost small" data-conclui>${(tipo === "afazer" ? t.concluida_em : feitaEm(t, occ || S.hoje)) ? "Desmarcar" : "Marcar como feito"}${occ && occ !== S.hoje && tipo === "diaria" ? " em " + ddmm(occ) : ""}</button></div>` : ""}
      ${t && tipo === "diaria" && occ && rotVence(t, occ) ? `<div class="pe-occ"><span>${occ === S.hoje ? "Só hoje" : "Só em " + ddmm(occ)}:</span><button type="button" class="btn ghost small" data-occ="pula">Pular</button><button type="button" class="btn ghost small" data-occ="muda">Mudar</button></div>` : ""}
      ${t && !ciclo ? `<div class="pe-fica"><span class="mut">Fica em</span><div class="ag-tipo" role="group" aria-label="Fica em">${Object.entries(TIPOS).map(([k, x]) => `<button type="button" class="chip ${k === tipo ? "on" : ""}" data-leva="${k}" aria-pressed="${k === tipo}">${x.n}</button>`).join("")}</div></div>` : ""}
      <div id="pForm">${campo("Título", `<input type="text" id="pTit" maxlength="200" value="${esc(b.titulo || "")}" placeholder="${T.ph}">`)}
      <div class="row campo"><label class="mut">Tema</label><div id="pEt"></div></div>
      ${campo("Notas", `<textarea id="pNotas" rows="3" maxlength="4000" placeholder="${tipo === "habito" ? "Ex.: 1 - 6h00, 300 ml" : "A frase do que é para fazer, links, endereço…"}">${esc(b.notas || "")}</textarea>`)}
      ${meio}${tipo === "habito" ? "" : `<div class="row campo"><label class="mut">${ciclo ? "Etapas, na ordem" : "Lista de itens"}</label><ul class="pe-li" id="pItens"></ul><div class="pe-soma"><input type="text" id="pItem" maxlength="200" placeholder="${ciclo ? "Adicionar etapa" : "Adicionar item"}" autocomplete="off" enterkeyhint="enter"><button type="button" data-soma="pItem" aria-label="Adicionar item"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div></div>
      ${campo("Local ou link da reunião · opcional", `<input type="text" id="pLoc" maxlength="500" value="${esc(b.local || "")}" placeholder="Endereço ou link">`)}<p class="ag-lk" id="pLk"></p>
      <div class="row campo"><label class="mut">Links</label><ul class="pe-li" id="pLinks"></ul><div class="pe-lkn pe-soma"><input type="url" id="pLink" maxlength="2000" placeholder="Colar link" autocomplete="off" enterkeyhint="enter"><button type="button" data-soma="pLink" aria-label="Adicionar link"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div></div>`}
      <div class="row erro" id="pErro" hidden></div>
      <div class="row acoes macoes"><div>${t ? `<button type="button" class="btn ghost small perigo" id="pExc">Excluir</button><button type="button" class="btn ghost small" id="pTopo">Mover para o topo</button>` : ""}</div><div><button type="button" class="btn ghost" data-fecha>Cancelar</button> <button type="button" class="btn" id="pSalvar">Salvar</button></div></div></div>`);
    const chipT = e => `<button type="button" class="chip tema cor${corEtq(e.id)} ${et.has(e.id) ? "on" : ""}" data-e="${e.id}" aria-pressed="${et.has(e.id)}">${esc(e.nome)}</button>`;
    let etN = null;   // tema novo sendo digitado (null = campo fechado)
    const pEt = () => { etN = $("#pEtN")?.value ?? etN; const T = temas(), sub = T.filter(x => x.n && (et.has(x.e.junto) || et.has(x.e.id))); $("#pEt").innerHTML = `<div class="pe-et">${T.filter(x => !x.n).map(x => chipT(x.e)).join("")}${etN === null ? `<button type="button" class="chip" data-e-novo>+ Novo</button>` : `<span class="pe-soma pe-etl"><input type="text" id="pEtN" class="pe-etn" maxlength="40" placeholder="Nome do tema" aria-label="Nome do tema novo" autocomplete="off" enterkeyhint="done" value="${esc(etN)}"><button type="button" data-soma="pEtN" aria-label="Adicionar tema"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></span>`}</div>${sub.length ? `<div class="pe-et sub">${sub.map(x => chipT(x.e)).join("")}</div>` : ""}`; };
    const pIt = () => { const u = $("#pItens"); if (u) u.innerHTML = itens.map((i, k) => `<li><input type="text" value="${esc(i.t)}" data-it="${k}" enterkeyhint="enter" maxlength="200" aria-label="Item ${k + 1}">${ciclo && k ? `<button type="button" data-it-up="${k}" aria-label="Subir">↑</button>` : ""}<button type="button" data-it-x="${k}" aria-label="Tirar item">×</button></li>`).join(""); };
    const pLks = () => { const u = $("#pLinks"); if (!u) return; u.innerHTML = links.map((l, k) => `<li><input type="text" value="${esc(l.t || "")}" data-lk="${k}" maxlength="120" aria-label="Nome do link ${k + 1}" title="${esc(l.u)}"><a href="${esc(l.u)}" target="_blank" rel="noopener">Abrir</a><button type="button" data-lk-x="${k}" aria-label="Tirar link">×</button></li>`).join(""); const v = $("#pLoc").value.trim(), m = v && mapa(v); $("#pLk").innerHTML = m ? `<a href="${esc(m.u)}" target="_blank" rel="noopener">${/^https?:/i.test(v) ? esc(m.n) : "Ver no mapa"}</a>` : ""; };
    const addLink = () => { const i = $("#pLink"); let v = i?.value.trim(); if (!v) return true; if (!/^https?:\/\//i.test(v)) v = "https://" + v; try { const u = new URL(v); if (!u.hostname.includes(".")) throw 0; links.push({ t: u.hostname.replace(/^www\./, ""), u: u.href }); } catch (e) { toast("Esse link não parece válido.", "erro"); return false; } i.value = ""; pLks(); return true; };
    // choque de horário enquanto preenche: só avisa, não impede
    const pCh = () => {
      const el = $("#pCh"); if (!el) return; const hh = $("#pHora").value, f = { id: id || "novo", tipo, hora: hh, hora_fim: $("#pHoraF").value > hh ? $("#pHoraF").value : "", ...(tipo === "diaria" ? { ...forma(), excecoes: [...exc].join(";") } : { prazo: $("#pPrazo").value, prazo_fim: $("#pPrazoF").value }) }, M = new Map();
      if (tipo === "afazer" && f.prazo && hh) { const z = $("#pHoraF").value; if (!f.prazo_fim && z && z < hh && hh >= "18:00" && z <= "08:00") f.prazo_fim = rotMais(f.prazo, 1); if (f.prazo_fim > f.prazo) f.hora_fim = z; }   // mesma regra do Salvar
      const ds = !hh ? [] : tipo === "diaria" ? rotProximas(f, S.hoje, 10) : f.prazo ? Array.from({ length: Math.min(31, f.prazo_fim > f.prazo ? rotDif(f.prazo_fim, f.prazo) + 1 : 1) }, (_, k) => rotMais(f.prazo, k)) : []; for (const d of ds) { const no = rotNoDia(f, d); if (!no) continue; const a = { ...no, id: f.id, ok: b.choque_ok }; for (const o of S.D.tarefas) { if (o.id === f.id || o.tipo === "habito" || o.concluida_em) continue; const p = rotNoDia(o, d); if (!p) continue; const c = rotChoques([a, { ...p, id: o.id, ok: o.choque_ok }])[0]; if (c) (M.get(o.id) || M.set(o.id, { o, p, ds: [], ok: c.sabido }).get(o.id)).ds.push(d); } }
      const L = [...M.values()]; el.hidden = !L.length; el.classList.toggle("sei", L.every(x => x.ok)); el.innerHTML = L.slice(0, 4).map(x => `Bate com ${S.etq && !passa(x.o) ? "outro compromisso" : `<b>${esc(x.o.titulo)}</b>`}, ${rotHm(x.p.ini)}–${rotHm(x.p.fim % 1440)}${tipo === "diaria" ? `, a partir de ${ddmm(x.ds[0])}` : ""}${x.ok ? " (já conhecido)" : ""}`).join("<br>");
    };
    const pExc = () => { const el = $("#pExcs"); if (el) el.innerHTML = [...exc].filter(d => d >= S.hoje).length ? `<p class="mut pe-prev">Dias pulados: ${[...exc].filter(d => d >= S.hoje).sort().map(d => `<button type="button" class="chip" data-exc="${d}" aria-label="Voltar a fazer em ${ddmm(d)}">${ddmm(d)} ×</button>`).join(" ")}</p>` : ""; };
    const forma = () => ({ ate: $("#pAte").value || "", repete: $("#pRep").value, cada: Math.max(1, Math.min(365, parseInt($("#pCada").value, 10) || 1)), dias: ROT_DIAS.filter(d => dias.has(d)).join(";"), modo_mes: $("#pModo").value || "dia", inicio: $("#pIni").value || S.hoje, pausada: $("#pPausa").checked });
    const pRep = () => {
      if (tipo !== "diaria") return; const r = $("#pRep").value, ini = $("#pIni").value || S.hoje, d = Number(ini.slice(8)), n = parseInt($("#pCada").value, 10) || 1, sel = $("#pModo").value || b.modo_mes || "dia";
      $("#pCadaU").textContent = { diaria: ["dia", "dias"], semanal: ["semana", "semanas"], mensal: ["mês", "meses"], anual: ["ano", "anos"] }[r][n === 1 ? 0 : 1]; $("#pDiasB").hidden = r !== "semanal"; $("#pModoB").hidden = r !== "mensal";
      $("#pModo").innerHTML = `<option value="dia">no dia ${d}</option><option value="semana">${esc(rotTexto({ repete: "mensal", modo_mes: "semana", inicio: ini }).replace(/^(\S+ (sábado|domingo))/, "no $1").replace(/^(\S+ (segunda|terça|quarta|quinta|sexta))/, "na $1"))}</option>`; $("#pModo").value = sel;
      $$("[data-dia]").forEach(x => { x.classList.toggle("on", dias.has(x.dataset.dia)); x.setAttribute("aria-pressed", dias.has(x.dataset.dia)); });
      const f = forma(), px = rotProximas(f, S.hoje, 4); $("#pPrev").textContent = f.pausada ? "Pausada: não aparece em nenhum dia." : px.length ? "Próximas: " + px.map(ddmm).join(", ") : "Marque pelo menos um dia.";
    };
    // a regra escolhe (a meta cabe uma vez por dia?); ela só troca se quiser
    let conta = b.conta || ""; const pConta = () => {
      const B = $("#pContaB"); if (!B) return; const f = { meta: parseInt($("#pMeta").value, 10) || 0, zera: $("#pZera").value, conta }, k = rotConta(f), n = { semanal: "7 bolinhas, uma para cada dia da semana", mensal: "uma bolinha para cada dia do mês" }[f.zera] || "uma bolinha";
      B.hidden = f.meta < 1 || !$("#pMais").checked; $(".ag-tipo", B).hidden = !rotCabe(f) || (f.zera === "diaria"); $$("[data-conta]", B).forEach(x => { x.classList.toggle("on", x.dataset.conta === k); x.setAttribute("aria-pressed", x.dataset.conta === k); });
      $("#pContaT").textContent = k === "dia" ? `Vai mostrar ${n}.` : f.meta <= 31 ? `Vai mostrar ${f.meta} bolinhas, uma para cada vez.` : "Vai mostrar uma barra que enche a cada vez.";
    };
    pEt(); pIt(); pLks(); pRep(); pCh(); pExc(); pConta();
    const box = $("#modalBody"); box.oninput = e => { if (["pMeta", "pZera", "pMais"].includes(e.target.id)) pConta(); const k = e.target.dataset.it; if (k != null) itens[k].t = e.target.value; if (e.target.id === "pTit" && !mexeuEt && tipo !== "habito") { et = new Set([...rotEtiquetas(e.target.value, S.etqs), ...etqFiltro()]); pEt(); } if (e.target.dataset.lk != null) links[e.target.dataset.lk].t = e.target.value; if (e.target.id === "pLoc") pLks(); if (["pCada", "pIni", "pAte"].includes(e.target.id)) pRep(); if (["pCada", "pIni", "pAte", "pHora", "pHoraF", "pPrazo", "pPrazoF"].includes(e.target.id)) pCh(); };
    let hAnt = b.hora || "";
    box.onchange = e => { if (["pRep", "pModo", "pPausa"].includes(e.target.id)) { pRep(); pCh(); }
      if (e.target.id === "pHora") { const v = e.target.value, f = $("#pHoraF"), a = rotMin(hAnt), z = rotMin(f.value); if (!v) f.value = ""; else if (z !== null && a !== null && z > a) { const n = z + rotMin(v) - a; f.value = n < 1440 ? rotHm(n) : ""; } hAnt = v; pCh(); }   // o fim anda junto com o começo
      if (e.target.id === "pTit" && tipo !== "habito") e.target.value = rotTitulo(e.target.value); };
    // o tema digitado vale com Enter, com o + e também ao salvar, mover ou tocar em outro tema: nunca se perde calado
    const addEt = () => { const i = $("#pEtN"); if (!i) return; const n = i.value.trim(); i.remove(); etN = null; if (n) { const ja = S.D.etiquetas.find(y => rotSem(y.nome) === rotSem(n)); comJunto((ja || criar("etiquetas", { nome: n, junto: "", ordem: S.D.etiquetas.length + 1 })).id).forEach(y => et.add(y)); mexeuEt = true; } pEt(); };
    const addItem = () => { const i = $("#pItem"), v = i?.value.trim(); if (v) { itens.push({ id: uuid().slice(0, 8), t: v, f: false }); i.value = ""; pIt(); } };
    box.onkeydown = e => { if (e.key !== "Enter" || e.target.tagName !== "INPUT") return; e.preventDefault(); if (e.target.id === "pEtN") return addEt(); if (e.target.id === "pItem") return addItem(); if (e.target.id === "pLink") return addLink(); if (e.target.dataset.lk != null) return $("#pLink").focus(); if (e.target.dataset.it != null) return $("#pItem").focus(); $("#pSalvar").click(); };
    // Lista e links: adicionar deixa o cursor no lugar, pronto para o próximo. O + não fecha o teclado.
    const somar = c => { if (c === "pEtN") return addEt(); const i = $("#" + c); if (c === "pItem") addItem(); else addLink(); i.focus(); i.scrollIntoView({ block: "nearest" }); };
    // Há teclado de tablet que mostra "Próximo" e pula de campo sem avisar Enter: se havia texto e ninguém tocou na tela nem usou Tab, adiciona e volta
    let dedo = 0, tab = 0; box.onpointerdown = e => { dedo = Date.now(); if (e.target.closest("[data-soma]")) e.preventDefault(); }; box.addEventListener("keydown", e => { if (e.key === "Tab") tab = Date.now(); }, { capture: true, signal: (S.pulo?.abort(), S.pulo = new AbortController()).signal });
    box.addEventListener("focusout", e => { const c = e.target.id; if ((c !== "pItem" && c !== "pLink" && c !== "pEtN") || !e.target.value.trim() || !/^(INPUT|TEXTAREA|SELECT)$/.test(e.relatedTarget?.tagName || "") || Date.now() - dedo < 700 || Date.now() - tab < 300) return; setTimeout(() => { if ($("#" + c)) somar(c); }); }, { signal: S.pulo.signal });
    box.onclick = e => {
      const q = s => e.target.closest(s); let x;
      if (q("[data-fecha]")) return fecharModal();
      if (x = q("[data-soma]")) return somar(x.dataset.soma);
      if ($("#pEtN") && q("[data-e],[data-vira],[data-leva],#pSalvar")) addEt();   // e o toque segue valendo
      if (x = q("[data-conta]")) { conta = x.dataset.conta === rotConta({ meta: $("#pMeta").value, zera: $("#pZera").value }) ? "" : x.dataset.conta; return pConta(); }
      if (x = q("[data-pz]")) { $("#pPrazo").value = x.dataset.pz; if (!x.dataset.pz) $("#pHora").value = $("#pHoraF").value = ""; $("#pPrazoF").value = ""; pCh(); return; }
      if (x = q("[data-vira]")) { const k0 = x.dataset.vira, k = k0 === "ciclo" ? "afazer" : k0; if (k0 === (ciclo ? "ciclo" : tipo)) return; if (!addLink()) return; const d = tipo === "afazer" ? $("#pPrazo").value || S.hoje : $("#pIni").value || S.hoje; addItem(); return editar(null, { tipo: k, ...(k0 === "ciclo" ? { repete: "ciclo" } : {}), etqMao: mexeuEt, prazo_fim: tipo === "afazer" ? $("#pPrazoF").value : b.prazo_fim, ate: tipo === "diaria" ? $("#pAte").value : b.ate, titulo: $("#pTit").value, notas: $("#pNotas").value, etiquetas: [...et].join(";"), checklist: JSON.stringify(itens), links: JSON.stringify(links), local: $("#pLoc").value, hora: $("#pHora").value, hora_fim: $("#pHoraF").value, ...(k === "afazer" ? { prazo: k0 === "ciclo" || (ciclo && !$("#pPrazo").value) ? "" : d } : { inicio: d, dias: ROT_DIAS[rotDow(d)] }) }); }
      if (x = q("[data-leva]")) {
        if (x.dataset.leva === tipo) return; addItem(); if (!addLink()) return; const g = s => $(s)?.value.trim() || "", ex = { titulo: g("#pTit") || t.titulo, notas: g("#pNotas"), etiquetas: [...et].join(";") };
        if (tipo !== "habito") Object.assign(ex, { checklist: JSON.stringify(itens.filter(i => i.t.trim()).map(i => ({ id: i.id, t: i.t.trim(), f: !!i.f }))), links: JSON.stringify(links.map(l => ({ t: (l.t || "").trim() || l.u, u: l.u }))), local: g("#pLoc"), hora: g("#pHora"), hora_fim: g("#pHora") && g("#pHoraF") });
        fecharModal(); return levar(id, x.dataset.leva, ex);
      }
      if (q("[data-conclui]")) { if (tipo === "diaria") marcar(t, occ || S.hoje, { feita: !feitaEm(t, occ || S.hoje) }); else atualizar("tarefas", id, { concluida_em: t.concluida_em ? "" : new Date().toISOString() }); fecharModal(); return pintar(); }
      if (x = q("[data-occ]")) {
        const v = t.excecoes || ""; if (x.dataset.occ === "pula") { atualizar("tarefas", id, { excecoes: comExc(v, occ) }); fecharModal(); pintar(); return toast(`Pulado em ${ddmm(occ)}.`, { acao: "Desfazer", fn: () => { atualizar("tarefas", id, { excecoes: v }); pintar(); } }); }
        const fe = itensFeitosEm(t, occ); return editar(null, { tipo: "afazer", deOcc: { id, occ, feita: feitaEm(t, occ) }, titulo: t.titulo, notas: t.notas || "", etiquetas: t.etiquetas || "", checklist: JSON.stringify(lista(t).map(i => ({ ...i, f: fe.has(i.id) }))), links: t.links || "[]", local: t.local || "", prazo: occ, hora: t.hora || "", hora_fim: t.hora_fim || "", choque_ok: t.choque_ok || "" });   // só grava no Salvar
      }
      if (x = q("[data-exc]")) { exc.delete(x.dataset.exc); pExc(); return pCh(); }
      if (x = q("[data-lk-x]")) { links.splice(Number(x.dataset.lkX), 1); return pLks(); }
      if (x = q("[data-dia]")) { dias.has(x.dataset.dia) ? dias.delete(x.dataset.dia) : dias.add(x.dataset.dia); pRep(); return pCh(); }
      if (x = q("[data-it-up]")) { const k = Number(x.dataset.itUp); [itens[k - 1], itens[k]] = [itens[k], itens[k - 1]]; return pIt(); }
      if (x = q("[data-it-x]")) { itens.splice(Number(x.dataset.itX), 1); return pIt(); }
      if (x = q("[data-e]")) { const i = x.dataset.e; mexeuEt = true; if (et.has(i)) { et.delete(i); S.etqs.filter(y => y.junto === i).forEach(y => et.delete(y.id)); } else comJunto(i).forEach(y => et.add(y)); return pEt(); }
      if (q("[data-e-novo]")) { etN = ""; pEt(); return $("#pEtN").focus(); }
      if (q("#pTopo")) { atualizar("tarefas", id, { ordem: Math.min(0, ...S.D.tarefas.map(y => Number(y.ordem) || 0)) - 1 }); fecharModal(); return pintar(); }
      if (x = q("#pExc")) { if (!x.dataset.ok) { x.dataset.ok = 1; x.textContent = "Confirmar exclusão"; return; } excluir("tarefas", id); fecharModal(); pintar(); return toast("Excluído."); }
      if (q("#pSalvar")) {
        addItem(); if (!addLink()) return; const erro = m => { const y = $("#pErro"); y.textContent = m; y.hidden = false; }, tit = tipo === "habito" ? $("#pTit").value.trim() : rotTitulo($("#pTit").value); if (!tit) { $("#pTit").focus(); return erro("Dê um título."); }
        const reg = { titulo: tit, notas: $("#pNotas").value.trim(), etiquetas: [...et].join(";") };
        if (tipo === "habito") { Object.assign(reg, { botao_mais: $("#pMais").checked, botao_menos: $("#pMenos").checked, zera: $("#pZera").value, conta, meta: Math.max(0, parseInt($("#pMeta").value, 10) || 0) || "" }); if (!reg.botao_mais && !reg.botao_menos) return erro("Deixe pelo menos um botão ligado."); }
        else { reg.checklist = JSON.stringify(itens.filter(i => i.t.trim()).map(i => ({ id: i.id, t: i.t.trim(), f: !!i.f }))); reg.hora = $("#pHora").value || ""; reg.hora_fim = reg.hora ? $("#pHoraF").value || "" : ""; reg.links = JSON.stringify(links.map(l => ({ t: (l.t || "").trim() || l.u, u: l.u }))); reg.local = $("#pLoc").value.trim(); }
        if (tipo === "diaria") { Object.assign(reg, forma(), { excecoes: [...exc].sort().join(";") }); if (reg.hora_fim && reg.hora_fim <= reg.hora) return erro("O fim precisa ser depois do começo."); if (reg.ate && reg.ate < reg.inicio) return erro("A repetição termina antes de começar."); if (reg.repete === "semanal" && !reg.dias && !reg.pausada) return erro("Marque pelo menos um dia da semana."); }
        if (ciclo) { const L = json(reg.checklist, []); if (L.length < 2) { $("#pItem").focus(); return erro("Coloque pelo menos duas etapas."); } Object.assign(reg, { repete: "ciclo", hora: "", hora_fim: "", prazo: "", prazo_fim: "" }); if (L.every(i => i.f)) reg.checklist = JSON.stringify(L.map(i => ({ ...i, f: false }))); }
        else if (tipo === "afazer") {
          reg.prazo = $("#pPrazo").value || (reg.hora && !(t && !t.prazo && t.hora === reg.hora) ? S.hoje : ""); reg.prazo_fim = $("#pPrazoF").value || ""; if (reg.prazo_fim && (!reg.prazo || reg.prazo_fim < reg.prazo)) return erro("O último dia precisa ser depois do primeiro."); if (reg.prazo_fim === reg.prazo) reg.prazo_fim = "";
          if (t && reg.prazo_fim && reg.prazo_fim === t.prazo_fim && t.hora_fim && t.hora_fim <= t.hora && t.prazo_fim === rotMais(t.prazo, 1) && (reg.hora_fim > reg.hora || !reg.hora_fim)) reg.prazo_fim = "";   // deixou de virar a noite: volta a ser um dia só
          if (reg.hora_fim && !reg.prazo_fim && reg.hora_fim <= reg.hora) { if (reg.hora_fim < reg.hora && reg.hora >= "18:00" && reg.hora_fim <= "08:00") reg.prazo_fim = rotMais(reg.prazo, 1); else return erro("O fim precisa ser depois do começo."); }   // 22h às 2h: termina no dia seguinte
        }
        if (b.deOcc) { const m = S.D.tarefas.find(y => y.id === b.deOcc.id), v = m?.excecoes || "", c = criar("tarefas", { tipo, ordem: Number(m?.ordem) || 0, ...reg, choque_ok: reg.hora === b.hora && reg.prazo === b.prazo ? b.choque_ok : "", concluida_em: b.deOcc.feita ? new Date().toISOString() : "" }); if (m) atualizar("tarefas", m.id, { excecoes: comExc(v, b.deOcc.occ) }); fecharModal(); pintar(); return toast(`Mudou só em ${ddmm(b.deOcc.occ)}.`, { acao: "Desfazer", fn: () => { excluir("tarefas", c.id); if (m) atualizar("tarefas", m.id, { excecoes: v }); pintar(); } }); }
        if (t) atualizar("tarefas", id, reg); else mostrar(criar("tarefas", { tipo, ordem: Math.min(0, ...S.D.tarefas.map(y => Number(y.ordem) || 0)) - 1, ...reg }));
        const d = tipo === "habito" ? "" : tipo === "afazer" ? reg.prazo : rotProximas(reg, S.hoje, 1)[0] || "", on = d && `${d === S.hoje ? "hoje" : d === rotMais(S.hoje, 1) ? "amanhã" : ROT_DIAS[rotDow(d)].replace("sab", "sáb") + " " + ddmm(d)}${reg.hora ? " às " + reg.hora : ""}`;
        fecharModal(); S.col = tipo; pintar(); toast((t ? "Salvo" : `${T.um[0].toUpperCase() + T.um.slice(1)} ${tipo === "diaria" ? "criada" : "criado"}`) + (on ? `: ${on}.` : "."), AG && d && !(S.tela === "agenda" && AG.mostra(d)) ? { acao: "Ver na agenda", fn: () => { irTela("agenda"); AG.ir(d); window.scrollTo({ top: 0 }); } } : undefined);
      }
    };
    if (!t && matchMedia("(min-width:701px)").matches) $("#pTit").focus();
  }
  /** Leva um card para outra coluna. É o mesmo card (mesmo id): o histórico fica, e o que a coluna nova não mostra (lista, horário) continua guardado. "extra" = o que estava digitado no editor. */
  function levar(id, para, extra = {}) {
    const t = S.D.tarefas.find(x => x.id === id); if (!t || !TIPOS[para] || t.tipo === para) return; if (ehCiclo(t)) return toast("O ciclo fica nos Afazeres, porque anda junto com os Estudos.", "erro");
    const c = { ...extra, tipo: para, ordem: Math.min(0, ...S.D.tarefas.map(y => Number(y.ordem) || 0)) - 1, concluida_em: "", prazo: "", prazo_fim: "" }, v = k => c[k] ?? t[k]; let dias = "";
    if (para === "diaria") {
      if (!(["diaria", "mensal", "anual"].includes(t.repete) || (t.repete === "semanal" && t.dias))) Object.assign(c, { repete: "semanal", cada: 1, dias: ROT_DIAS.join(";"), modo_mes: "dia" });   // nunca foi diária: todo dia
      Object.assign(c, { inicio: S.hoje, pausada: false }); if (v("hora_fim") && v("hora_fim") <= v("hora")) c.hora_fim = "";
    } else Object.assign(c, { ate: "", excecoes: "" });
    if (para === "habito") Object.assign(c, { zera: t.zera || "diaria", botao_mais: t.botao_mais === true || t.botao_menos !== true, botao_menos: t.botao_menos === true });
    const antes = { choque_ok: t.choque_ok || "" }; for (const k in c) antes[k] = t[k] ?? null; S.saindo.delete(id);
    atualizar("tarefas", id, c); if (para === "diaria") dias = `, ${rotTexto(t)}`; S.col = para; guardar("planner_col", para); mostrar(t); pintar();
    toast(`Foi para ${TIPOS[para].n}${dias}.`, { acao: "Desfazer", fn: () => { atualizar("tarefas", id, antes); S.col = antes.tipo; guardar("planner_col", S.col); mostrar(t); pintar(); } });
  }
  // tarefa nova sempre aparece: se o filtro ou a busca a esconderia, eles saem da frente
  const mostrar = t => { if (daColuna(t.tipo).includes(t)) return; if (!passa(t)) { S.busca = ""; $("#pBusca").value = ""; if (!passa(t)) S.etq = ""; } if (!daColuna(t.tipo).includes(t)) S.filtro[t.tipo] = t.tipo === "diaria" && !rotVence(t, S.hoje) ? "outras" : ""; };
  function novoRapido(tipo, texto) {
    const tit = tipo === "habito" ? texto.trim() : rotTitulo(texto); if (!tit) return; const et = new Set([...(tipo === "habito" ? [] : rotEtiquetas(tit, S.etqs)), ...etqFiltro()]);
    const extra = tipo === "habito" ? { botao_mais: true, botao_menos: false, zera: "diaria" } : tipo === "diaria" ? { repete: "semanal", cada: 1, dias: ROT_DIAS.join(";"), inicio: S.hoje, modo_mes: "dia", pausada: false } : {};
    const t = criar("tarefas", { tipo, titulo: tit, notas: "", etiquetas: [...et].join(";"), checklist: "[]", hora: "", ordem: Math.min(0, ...S.D.tarefas.map(y => Number(y.ordem) || 0)) - 1, ...extra });
    mostrar(t); $(`[data-novo="${tipo}"]`).value = ""; pintar(); toast(tipo === "diaria" ? "Diária criada para todo dia." : tipo === "habito" ? "Hábito criado." : "Afazer criado.", { acao: "Detalhes", fn: () => editar(t.id) });
  }
  function editarEtiquetas() {
    const linhas = () => temas().map(({ e }) => `<li><input type="text" value="${esc(e.nome)}" data-en="${e.id}" maxlength="40" aria-label="Nome do tema"><button type="button" class="pe-cor cor${corEtq(e.id)}" data-ec="${e.id}" aria-label="Trocar a cor de ${esc(e.nome)}" title="Trocar a cor"></button><select data-ej="${e.id}" aria-label="Marcar junto"><option value="">tema principal</option>${S.etqs.filter(x => x.id !== e.id && (x.id === e.junto || (!x.junto && !S.etqs.some(f => f.junto === e.id)))).map(x => `<option value="${x.id}" ${e.junto === x.id ? "selected" : ""}>dentro de ${esc(x.nome)}</option>`).join("")}</select><button type="button" data-ex="${e.id}" aria-label="Excluir ${esc(e.nome)}">×</button></li>`).join("");
    abrirModal(`<div class="mhd"><h3>Temas</h3><button type="button" class="xbtn" data-fecha aria-label="Fechar">×</button></div><p class="mut" style="margin-top:0">Toque na bolinha para trocar a cor. Se a primeira parte do título for o nome de um tema, ele é marcado sozinho. Um tema pode ficar dentro de outro (Academia dentro de Saúde).</p><ul class="pe-ets" id="pEts">${linhas()}</ul><div class="pe-soma"><input type="text" id="pEtA" maxlength="40" placeholder="Novo tema" aria-label="Novo tema" autocomplete="off" enterkeyhint="enter"><button type="button" data-soma="pEtA" aria-label="Adicionar tema"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div><div class="row acoes macoes"><div></div><div><button type="button" class="btn" data-fecha data-pronto>Pronto</button></div></div>`);
    const box = $("#modalBody"), re = () => { $("#pEts").innerHTML = linhas(); pintar(); }; box.oninput = null;
    box.onchange = e => { const n = e.target.dataset.en, j = e.target.dataset.ej; if (n) { const v = e.target.value.trim(); if (!v || S.D.etiquetas.some(x => x.id !== n && rotSem(x.nome) === rotSem(v))) { toast(v ? "Já existe um tema com esse nome." : "O tema precisa de um nome.", "erro"); return re(); } atualizar("etiquetas", n, { nome: v }); re(); } if (j) { atualizar("etiquetas", j, { junto: e.target.value }); re(); } };
    const novo = () => { const i = $("#pEtA"), v = i.value.trim(); if (!v) return true; if (S.D.etiquetas.some(x => rotSem(x.nome) === rotSem(v))) return toast("Já existe um tema com esse nome.", "erro"), false; criar("etiquetas", { nome: v, junto: "", ordem: S.D.etiquetas.length + 1 }); i.value = ""; re(); return true; };
    box.onkeydown = e => { if (e.key !== "Enter") return; e.preventDefault(); if (e.target.id !== "pEtA") return e.target.blur(); novo(); };
    box.onpointerdown = e => { if (e.target.closest("[data-soma]")) e.preventDefault(); };
    box.onclick = e => { if (e.target.closest("[data-soma]")) { novo(); return $("#pEtA").focus(); } if (e.target.closest("[data-pronto]") && !novo()) return; if (e.target.closest("[data-fecha]")) return fecharModal(); const c = e.target.closest("[data-ec]"); if (c) { const li = c.closest("li"), ab = li.nextElementSibling?.classList.contains("pe-pal"); $$(".pe-pal").forEach(y => y.remove()); if (!ab) li.insertAdjacentHTML("afterend", `<li class="pe-pal">${Array.from({ length: CORES }, (_, k) => `<button type="button" class="pe-cor cor${k + 1}${corEtq(c.dataset.ec) === k + 1 ? " on" : ""}" data-ecv="${c.dataset.ec}|${k + 1}" aria-label="Cor ${k + 1}"></button>`).join("")}</li>`); return; } const cv = e.target.closest("[data-ecv]"); if (cv) { const [id, k] = cv.dataset.ecv.split("|"); atualizar("etiquetas", id, { cor: Number(k) }); return re(); } const x = e.target.closest("[data-ex]"); if (!x) return; if (!x.dataset.ok) { x.dataset.ok = 1; x.textContent = "Excluir?"; x.classList.add("sim"); return; } const id = x.dataset.ex; S.D.tarefas.forEach(t => { t.etiquetas = String(t.etiquetas || "").split(";").filter(i => i && i !== id).join(";"); }); S.D.etiquetas.forEach(y => { if (y.junto === id) y.junto = ""; }); if (S.etq === id) S.etq = ""; excluir("etiquetas", id); re(); };
  }
  // Primeira abertura do dia: pergunta o que ficou sem marcar ontem (como o Habitica), sem punição nenhuma.
  function perguntarOntem() {
    if (S.apres || !S.D || S.sincDia !== S.hoje || S.D.ultimo_dia === S.hoje || !$("#modal").hidden) return; const ult = S.D.ultimo_dia, dia = S.hoje, fim = () => { S.D.ultimo_dia = dia; gravar("prod_dia", { dia, espaco: S.esp }); }, on = rotMais(S.hoje, -1);
    const L = ult ? S.D.tarefas.filter(t => t.tipo === "diaria" && rotVence(t, on) && !feitaEm(t, on) && String(t.criado_em || "").slice(0, 10) <= on) : []; if (!L.length) return fim();
    abrirModal(`<div class="mhd"><h3>Ficou algo de ontem?</h3><button type="button" class="xbtn" data-fecha aria-label="Fechar">×</button></div><p class="mut" style="margin-top:0">Marque o que você fez ontem (${ddmm(on)}) e esqueceu de registrar.</p><ul class="pe-on">${L.map(t => `<li><label><input type="checkbox" value="${t.id}"> <span>${esc(t.titulo)}</span></label></li>`).join("")}</ul><div class="row acoes macoes"><div></div><div><button type="button" class="btn" data-ok>Começar o dia</button></div></div>`);
    S.aoFechar = fim; $("#modalBody").onclick = e => { if (!e.target.closest("[data-ok],[data-fecha]")) return; if (e.target.closest("[data-ok]")) $$(".pe-on input:checked").forEach(i => marcar(S.D.tarefas.find(t => t.id === i.value), on, { feita: true })); fecharModal(); pintar(); };
  }

  // ------------------------------------------------------------------ privacidade: tela bloqueada (cadeado) e detalhes desfocados (olho)
  const raizH = document.documentElement, marca = (k, on) => { try { on ? localStorage.setItem(k, "1") : localStorage.removeItem(k); } catch (e) { /* ok */ } };
  const travada = () => raizH.classList.contains("travada");
  function travar() { marca("planner_trava", true); raizH.classList.add("travada"); $("#iTrava").value = ""; $("#eTrava").textContent = ""; $("#iTrava").focus(); }
  function destravar() { marca("planner_trava", false); raizH.classList.remove("travada"); $("#iTrava").value = ""; $("#eTrava").textContent = ""; }
  const nevoa = on => { marca("planner_nevoa", on); raizH.classList.toggle("nevoa", on); $("#btnNevoa").classList.toggle("on", on); $("#btnNevoa").setAttribute("aria-pressed", on); };
  $("#fTrava").onsubmit = async e => {
    e.preventDefault(); const i = $("#iTrava"), er = $("#eTrava"), b = $("#bTrava"), v = i.value; if (b.disabled) return; if (!API.configurada()) return destravar(); if (!v.trim()) { er.textContent = "Digite a senha."; return; } b.disabled = true; b.textContent = "Conferindo…"; er.textContent = "";
    try { await API.conferir(v); destravar(); fresco(15); }
    catch (x) { if (x.codigo === "sem_senha") { destravar(); toast("Você ainda não escolheu a senha, então o cadeado abre para qualquer pessoa. Crie na planilha: Planner > Escolher minha senha.", "erro"); } else { er.textContent = x.codigo === "senha" ? "Senha errada. Tente de novo." : x.codigo ? x.message : "Sem conexão. Para desbloquear é preciso internet."; i.value = ""; i.focus(); } }
    finally { b.disabled = false; b.textContent = "Desbloquear"; }
  };
  // com a tela bloqueada, nada de fora do cadeado responde; no celular, o primeiro toque num item desfocado só mostra
  let vendoT; ["click", "keydown"].forEach(ev => window.addEventListener(ev, e => {
    if (travada()) { if (!e.target.closest?.("#trava") && e.key !== "Tab") { e.preventDefault(); e.stopImmediatePropagation(); if (ev === "keydown") $("#iTrava").focus(); } return; }
    if (ev !== "click" || !raizH.classList.contains("nevoa") || !matchMedia("(hover: none)").matches) return;
    const c = e.target.closest?.(".pt, .av, .agd-ev, #nav a.tem-ini"); if (!c || c.classList.contains("vendo")) return; e.preventDefault(); e.stopImmediatePropagation(); $$(".vendo").forEach(x => x.classList.remove("vendo")); c.classList.add("vendo"); clearTimeout(vendoT); vendoT = setTimeout(() => c.classList.remove("vendo"), 6000);
  }, true));
  window.addEventListener("storage", e => { if (e.key === "planner_trava") { if (e.newValue === "1") { raizH.classList.add("travada"); $("#iTrava").value = ""; } else raizH.classList.remove("travada"); } if (e.key === "planner_nevoa") nevoa(e.newValue === "1"); });

  // ------------------------------------------------------------------ toques
  const vib = () => { try { navigator.vibrate?.(12); } catch (e) { /* sem vibração */ } };
  document.addEventListener("click", e => {
    const q = s => e.target.closest?.(s); let x; const T = id => S.D.tarefas.find(t => t.id === id);
    if (x = q("[data-espaco]")) { if (x.closest("#espaco")) return pedirTroca(x.dataset.espaco); }
    if (q("#btnTrava")) return travar();
    if (q("#btnNevoa")) { const on = !raizH.classList.contains("nevoa"); nevoa(on); return toast(on ? (matchMedia("(hover: none)").matches ? "Desfocado. Toque num card para ler." : "Desfocado. Passe o mouse para ler.") : "Tudo visível de novo."); }
    if (q("#btnTema")) { const d = document.documentElement, es = !d.classList.contains("escuro"); d.classList.toggle("escuro", es); try { localStorage.setItem("planner_tema", es ? "escuro" : "claro"); } catch (er) { /* ok */ } return; }
    if (q("#sideTg")) { const m = !document.documentElement.classList.contains("side-min"); document.documentElement.classList.toggle("side-min", m); try { localStorage.setItem("planner_menu", m ? "1" : "0"); } catch (er) { /* ok */ } return; }
    if (q("[data-ir-etq]")) { $("#nav").classList.toggle("open"); return; }
    if (q("[data-sai]")) { e.preventDefault(); $("#nav").classList.remove("open"); return sair(); }
    if (q("[data-exemplo]")) { S.apres = true; guardar("planner_apres", "1"); window.__APRES = true; return carregar(); }
    if (!q("#nav")) $("#nav").classList.remove("open");
    if (e.target.id === "modal") return fecharModal();
    if (!S.D) return;
    if (q("[data-apres]")) { e.preventDefault(); $("#nav").classList.remove("open"); S.apres = !S.apres; guardar("planner_apres", S.apres ? "1" : "0"); window.__APRES = S.apres; S.etq = ""; S.busca = ""; $("#pBusca").value = ""; carregar(); return toast(S.apres ? "Mostrando tarefas de exemplo" : "Suas tarefas de volta"); }
    if (q("#tabbar [data-novo-abre]") && S.tela === "agenda" && AG) return AG.novoAtual();
    if (x = q("[data-novo-abre]")) { const i = $(`[data-novo="${x.dataset.novoAbre}"]`), v = i?.value.trim() || ""; if (i) i.value = ""; const tp = x.dataset.novoAbre === "atual" ? S.col : x.dataset.novoAbre; return editar(null, { tipo: tp, titulo: tp === "habito" ? v : rotTitulo(v), etiquetas: v && tp !== "habito" ? rotEtiquetas(v, S.etqs).join(";") : "" }); }
    if (x = q("[data-tela]")) { e.preventDefault(); $("#nav").classList.remove("open"); irTela(x.dataset.tela); pintar(); return window.scrollTo({ top: 0 }); }
    if (x = q("#tabbar [data-col]")) { irTela("quadro"); S.col = x.dataset.col; guardar("planner_col", S.col); pintar(); return window.scrollTo({ top: 0 }); }
    if (x = q("[data-etq]")) { e.preventDefault(); S.etq = S.etq === x.dataset.etq ? "" : x.dataset.etq; $("#nav").classList.remove("open"); return pintar(); }
    if (q("[data-etq-edita]")) { e.preventDefault(); $("#nav").classList.remove("open"); return editarEtiquetas(); }
    if (q("[data-limpa]")) { S.etq = ""; S.busca = ""; $("#pBusca").value = ""; return pintar(); }
    if (x = q("[data-filtro]")) { const [k, v] = x.dataset.filtro.split("|"); S.filtro[k] = v; return pintar(); }
    if (q("[data-avmais]")) { S.todosAv = true; return avisos(); }
    if (x = q("[data-avx]")) { const a = ler("planner_avisos", {}); guardar("planner_avisos", { d: S.hoje, x: [...(a.d === S.hoje ? a.x || [] : []), x.dataset.avx] }); return avisos(); }
    if (x = q("[data-abre]")) { const k = x.dataset.abre; S.aberto.has(k) ? S.aberto.delete(k) : S.aberto.add(k); return pintar(); }
    if (x = q("[data-bola]")) { const [id, d] = x.dataset.bola.split("|"), t = T(id); if (!t) return; vib(); const st = rotBolinhas(t, regs(t), S.hoje).dias?.find(y => y.d === d)?.st; porDia(t, d, !st ? "on" : st === "on" && t.botao_menos === true ? "off" : ""); return pintar(); }
    if (x = q("[data-tiram]")) { const t = T(x.dataset.tiram); if (!t) return; vib(); const ini = rotPeriodo(t, S.hoje).ini, r = regs(t).filter(y => Number(y.menos) > 0 && y.data >= ini && y.data <= S.hoje).sort((a, b) => b.data.localeCompare(a.data))[0]; if (r) marcar(t, r.data, { menos: -1 }); return pintar(); }
    if (x = q("[data-mais],[data-menos],[data-tira]")) { const d = x.dataset, t = T(d.mais || d.menos || d.tira); if (!t) return; vib(); S.toque = t.id;
      if (Number(t.meta) > 0 && t.botao_mais !== false && rotConta(t) === "dia") { const st = d.menos ? "off" : "on"; if (rotBolinhas(t, regs(t), S.hoje).dias.find(y => y.d === S.hoje).st === st) toast("Hoje já está marcado. Para mudar, toque na bolinha."); else porDia(t, S.hoje, st); return pintar(); } if (d.menos) marcar(t, S.hoje, { menos: 1 }); else if (d.mais) marcar(t, S.hoje, { mais: 1 }); else { const r = regDia(t, S.hoje)?.mais > 0 ? regDia(t, S.hoje) : regs(t).filter(r => Number(r.mais) > 0).sort((a, b) => b.data.localeCompare(a.data))[0]; if (r) marcar(t, r.data, { mais: -1 }); } return pintar(); }
    if (x = q("[data-item]")) { const [id, it] = x.dataset.item.split("|"), t = T(id); if (!t) return; vib(); S.toque = it; marcar(t, S.hoje, { itens: { [it]: !itensFeitos(t).has(it) } }); if (ehCiclo(t) && fechaVolta(t)) toast("Volta completa! Recomeçou do início."); return pintar(); }
    if (x = q("[data-pula]")) { const t = T(x.dataset.pula); if (!t) return; vib(); return andar(t, true); }
    if (x = q("[data-feito]")) {
      const t = T(x.dataset.feito); if (!t) return; vib(); S.toque = t.id; if (ehCiclo(t) && lista(t).length) return andar(t);
      if (t.tipo === "diaria") { marcar(t, S.hoje, { feita: !feitaEm(t, S.hoje) }); return pintar(); }
      const era = t.concluida_em || "", por = v => { atualizar("tarefas", t.id, { concluida_em: v }); S.saindo.delete(t.id); pintar(); }; if (era) return por("");
      S.saindo.add(t.id); atualizar("tarefas", t.id, { concluida_em: new Date().toISOString() }); pintar(); setTimeout(() => { if (S.saindo.delete(t.id) && $("#modal").hidden) pintar(); }, 900); return toast("Concluído.", { acao: "Desfazer", fn: () => por("") });
    }
    if (q(".pt-notas a, .pt-li a, .pt-lks a")) return;
    if (x = q("[data-edita]")) return editar(x.dataset.edita);
  });
  document.addEventListener("input", e => { if (e.target.id === "pBusca") { S.busca = e.target.value.trim(); clearTimeout(S.bt); S.bt = setTimeout(pintar, 140); } });
  document.addEventListener("keydown", e => {
    if (e.target.closest?.("#espaco") && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); return pedirTroca(e.key === "ArrowRight" ? "trabalho" : "pessoal"); }
    if (e.key === "Escape") { if (!$("#modal").hidden) return fecharModal(); $("#nav").classList.remove("open"); }
    if (e.target.dataset?.novo && e.key === "Enter") { e.preventDefault(); return novoRapido(e.target.dataset.novo, e.target.value); }
    if (e.target.dataset?.edita && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); editar(e.target.dataset.edita); }
    if (e.key === "/" && $("#modal").hidden && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); $("#pBusca").focus(); }
  });
  // Arrastar: dentro da coluna muda a ordem; solto em outra coluna (ou, no celular, no nome dela embaixo) o card vai para lá.
  // As diárias de hoje seguem o horário, então ali a ordem não muda.
  let arr = null; const podeArr = tp => !(tp === "diaria" && !S.filtro.diaria) && !["data", "feitos"].includes(S.filtro[tp]);
  const alvo = el => $$(".alvo").forEach(x => x !== el && x.classList.remove("alvo")) || el?.classList.add("alvo"), destino = e => { const el = e.target.closest?.(".pq-col, #tabbar [data-col]"), tp = el?.dataset.tipo || el?.dataset.col; return el && tp !== arr.tp ? { el, tp } : null; };
  document.addEventListener("dragstart", e => { const c = e.target.closest?.(".pt"), tp = c?.closest(".pq-col")?.dataset.tipo; if (!c) return; arr = { id: c.dataset.id, tp }; c.classList.add("leva"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ""); });
  document.addEventListener("dragover", e => {
    if (!arr) return; const d = destino(e); alvo(d?.el); if (d) return e.preventDefault(); const c = e.target.closest?.(".pt"); if (!c || !podeArr(arr.tp)) return; e.preventDefault();
    const el = $(`.pt[data-id="${arr.id}"]`), r = c.getBoundingClientRect(); if (el && c !== el) c[e.clientY > r.top + r.height / 2 ? "after" : "before"](el);
  });
  document.addEventListener("drop", e => { if (!arr) return; e.preventDefault(); const d = destino(e); if (d) arr.para = d.tp; });
  document.addEventListener("dragend", () => { alvo(null); if (!arr) return; if (arr.para || !podeArr(arr.tp)) { const a = arr; arr = null; return a.para ? levar(a.id, a.para) : pintar(); } const ids = $$(`.pq-col[data-tipo="${arr.tp}"] .pt`).map(c => c.dataset.id), k = ids.indexOf(arr.id), o = i => ids[i] ? Number(S.D.tarefas.find(t => t.id === ids[i]).ordem) || 0 : null, a = o(k - 1), d = o(k + 1), id = arr.id; arr = null; if (a == null && d == null) return pintar(); let v = a == null ? d - 1 : d == null ? a + 1 : (a + d) / 2; if (a != null && d != null && !(a < d)) { ids.forEach((x, i) => { if ((Number(S.D.tarefas.find(t => t.id === x).ordem) || 0) !== i) atualizar("tarefas", x, { ordem: i }); }); return pintar(); } if (v !== (Number(S.D.tarefas.find(t => t.id === id).ordem) || 0)) atualizar("tarefas", id, { ordem: v }); pintar(); });
  // virou o dia ou voltou para a tela: recomeça as diárias e busca o que mudou em outro aparelho
  const virou = () => { if (hojeSP() === S.hoje) return false; S.hoje = hojeSP(); if (S.D) { pintar(); sincronizar(true); } return true; };
  const fresco = s => { if (!document.hidden && !virou() && Date.now() - (S.sinc || 0) > s * 1000 && $("#modal").hidden && !arr && !S.levando) sincronizar(true); };
  setInterval(() => fresco(90), 30000); document.addEventListener("visibilitychange", () => fresco(15)); window.addEventListener("focus", () => fresco(15));
  // outra aba deste navegador mudou algo: usa o que ela guardou
  window.addEventListener("storage", e => { if (S.apres || (e.key !== "planner_chave" && e.key !== null)) return; if (!API.configurada()) entrada(); else if (document.body.classList.contains("entrada")) carregar(); });   // saiu ou entrou em outra aba
  window.addEventListener("storage", e => { if (e.key !== "planner_cache" || !API.configurada() || S.apres || !e.newValue) return; const c = json(e.newValue, null); if (c?.D?.tarefas) { sincT++; abrirDados(c.D); pintar(); } });

  // ------------------------------------------------------------------ apresentação: exemplos de uma pessoa fictícia
  function exemplo() {
    const h = S.hoje, E = ["Trabalho", "Casa", "Saúde", "Estudos", "Lazer"].map((nome, i) => ({ id: "e" + i, nome, junto: "", cor: [2, 6, 5, 8, 10][i], ordem: i })), T = [], R = [], add = (tipo, titulo, etiquetas, o = {}) => { const id = "x" + T.length; T.push({ id, tipo, titulo, etiquetas, notas: "", checklist: "[]", hora: "", ordem: T.length, criado_em: rotMais(h, -60), inicio: rotMais(h, -60), botao_mais: true, botao_menos: false, zera: "diaria", repete: "semanal", cada: 1, dias: ROT_DIAS.join(";"), ...o }); return id; }, reg = (id, d, o) => R.push({ id: "r" + R.length, id_tarefa: id, data: d, ...o });
    const ag = add("habito", "Beber água", "e2", { meta: 6, notas: "1 - 7h, 300 ml\n2 - 9h, 300 ml\n3 - 11h, 300 ml\n4 - 14h, 300 ml\n5 - 16h, 300 ml\n6 - 19h, 300 ml" }); reg(ag, h, { mais: 2 }); const le = add("habito", "Ler antes de dormir", "e4", { zera: "semanal", meta: 4 }); reg(le, rotMais(h, -1), { mais: 1 }); const ac = add("habito", "Academia", "e2", { zera: "semanal", meta: 5, botao_menos: true }), sg = rotMais(h, -((rotDow(h) + 6) % 7)); for (let i = 0, d = sg; d < h; d = rotMais(d, 1), i++) reg(ac, d, i % 3 === 1 ? { menos: 1 } : { mais: 1 }); add("habito", "Café sem açúcar", "e2", { botao_menos: true });
    const d1 = add("diaria", "TRABALHO | AGENDA | REVISAR O DIA", "e0", { hora: "08:00", notas: "Separar as três prioridades." }), d2 = add("diaria", "SAÚDE | TREINO | ACADEMIA", "e2", { hora: "18:30", checklist: JSON.stringify([{ id: "a", t: "Aquecimento" }, { id: "b", t: "Força" }, { id: "c", t: "Alongamento" }]) }); add("diaria", "CASA | PLANTAS | REGAR", "e1", { repete: "diaria", cada: 2, inicio: rotMais(h, -4) });
    for (let i = 0; i < 9; i++) reg(d1, rotMais(h, -i), { feita: true }); for (let i = 1; i < 5; i++) reg(d2, rotMais(h, -i), { feita: true }); reg(d2, h, { itens: '["a"]', feita: false });
    add("afazer", "SAÚDE | CONSULTA | CHECK-UP", "e2", { prazo: rotMais(h, 1), hora: "14:00", hora_fim: "15:00", local: "Clínica Central" }); add("afazer", "ESTUDOS | CURSO | ENTREGAR ATIVIDADE", "e3", { prazo: h, checklist: JSON.stringify([{ id: "a", t: "Ler o capítulo", f: true }, { id: "b", t: "Escrever o resumo", f: false }]), links: JSON.stringify([{ t: "Material", u: "https://example.com/material" }]) }); add("afazer", "CASA | COMPRA | LUMINÁRIA", "e1"); add("afazer", "ESTUDOS | CICLO | CONCURSO", "e3", { repete: "ciclo", meta: 1, checklist: JSON.stringify(["Português", "Matemática", "Informática", "Redação"].map((t, i) => ({ id: "c" + i, t, f: i < 1 }))) });
    E.push({ id: "e9", nome: "Reuniões", junto: "", cor: 8, ordem: 9 }); const rl = add("habito", "Organizar a mesa", "e0", { meta: 1 }); reg(rl, h, { mais: 1 }); add("diaria", "REUNIÕES | EQUIPE | ALINHAMENTO", "e9", { hora: "10:00", hora_fim: "10:30" }); add("afazer", "TRABALHO | RELATÓRIO | ENVIAR", "e0", { prazo: h, hora: "17:00" }); add("afazer", "REUNIÕES | CLIENTE | PREPARAR PAUTA", "e9", { prazo: rotMais(h, 2) });
    const tr = new Set(["e0", "e9"]); [...E.map(e => [e, e.id]), ...T.map(t => [t, t.etiquetas])].forEach(([r, id]) => { r.espaco = tr.has(id) ? "trabalho" : "pessoal"; });
    return { etiquetas: E, tarefas: T, registros: R, ultimo_dia: h, ultimo_dia_trabalho: h };
  }
  // ------------------------------------------------------------------ entrada: a senha é digitada uma vez; o aparelho guarda só a chave interna
  // senha trocada na planilha: pede de novo e guarda o que ainda não foi enviado
  const chaveMudou = () => { API.guardarChave(""); const n = FILA.n(); entrada("Digite a sua senha de novo." + (n ? ` ${n === 1 ? "Sua última alteração será enviada" : `Suas ${n} últimas alterações serão enviadas`} assim que você entrar.` : "")); };
  function entrada(msg = "") {
    semDados(); S.sess = (S.sess || 0) + 1; destravar(); fecharModal(); $("#nav").innerHTML = ""; document.body.classList.add("entrada");
    if (!API.endereco()) { $("#app").innerHTML = `<div class="ent"><h1>${esc(NOME)}</h1><p>Falta ligar o site à planilha: coloque o endereço do App da Web em <b>config.js</b>.</p><button type="button" class="btn ghost" data-exemplo>Ver com tarefas de exemplo</button></div>`; return; }
    $("#app").innerHTML = `<form class="ent" id="fEnt"><h1>${esc(NOME)}</h1><p>Digite a sua senha. É só na primeira vez em cada aparelho.</p><input type="password" id="iChave" autocomplete="current-password" autocapitalize="off" spellcheck="false" placeholder="Sua senha" aria-label="Sua senha"><p class="erro" id="eEnt" role="alert">${esc(msg)}</p><button type="submit" class="btn" id="bEnt">Entrar</button><button type="button" class="btn ghost" data-exemplo>Ver com tarefas de exemplo</button><p class="mut">Esqueceu a senha? Na planilha, menu <b>Planner</b>, opção <b>Escolher minha senha</b>, e crie outra.</p></form>`;
    $("#fEnt").onsubmit = async e => {
      e.preventDefault(); const v = $("#iChave").value.trim(), er = $("#eEnt"), b = $("#bEnt"); if (!v) { er.textContent = "Digite a senha."; return; } b.disabled = true; b.textContent = "Entrando…"; er.textContent = "";
      try { await API.entrar(v); document.body.classList.remove("entrada"); await carregar(); FILA.enviar(); }
      catch (x) { er.textContent = x.codigo === "senha" ? "Senha errada. Confira e tente de novo." : x.message; b.disabled = false; b.textContent = "Entrar"; }
    };
    if (matchMedia("(min-width:701px)").matches) $("#iChave").focus();
  }
  function sair() {
    const n = FILA.n(); abrirModal(`<div class="mhd"><h3>Sair deste aparelho?</h3><button type="button" class="xbtn" data-fecha aria-label="Fechar">×</button></div><p class="mut">${n ? `Ainda ${n === 1 ? "há 1 alteração que não foi salva" : `há ${n} alterações que não foram salvas`} na planilha. Se sair agora, ${n === 1 ? "ela se perde" : "elas se perdem"}.` : "Suas tarefas continuam salvas na planilha. Para voltar, é só digitar a senha."}</p><div class="row acoes macoes"><div></div><div><button type="button" class="btn ghost" data-fecha>Ficar</button> <button type="button" class="btn" data-sim>Sair</button></div></div>`);
    $("#modalBody").onclick = e => { if (e.target.closest("[data-fecha]")) return fecharModal(); if (e.target.closest("[data-sim]")) { fecharModal(); FILA.limpar(); API.guardarChave(""); try { indexedDB.deleteDatabase("flashcards"); localStorage.removeItem("planner_cache"); localStorage.removeItem("estudos_cache"); localStorage.removeItem("flashcards_cache"); } catch (er) { /* ok */ } entrada(); } };
  }
  async function carregar() {
    document.body.classList.remove("entrada"); window.__APRES = S.apres; if (!S.apres) S.esp = ler("planner_espaco", "pessoal") === "trabalho" ? "trabalho" : "pessoal"; chaveEspaco(); if (S.apres) { abrirDados(exemplo()); return pintar(); }
    if (!API.configurada()) return entrada();
    const c = ler("planner_cache", null); if (c?.D?.tarefas) { abrirDados(c.D); pintar(); } else { semDados(); esqueleto(); } await sincronizar(!!c);
  }
  // ------------------------------------------------------------------ agenda (agenda.js): a mesma lista de cards, em dias e horas
  const AG = window.PlannerAgenda?.({ S, $, $$, esc, ddmm, ler, guardar, horaSP, vib, passa, corDe, feitaEm, itensFeitosEm, regs, lista, comExc, criar, atualizar, excluir, marcar, pintar, topo, editar, abrirModal, fecharModal, toast, solta: () => { if (S.repinta) { S.repinta = false; pintar(); } } });
  nevoa(raizH.classList.contains("nevoa")); if (travada()) $("#iTrava").focus(); tique(); setInterval(tique, 1000); document.title = NOME; $$(".brand-nome").forEach(b => { b.textContent = NOME; });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  carregar();
})();
