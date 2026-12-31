/* Cronogramas por edital (coluna da esquerda). Cada um tem as suas matérias, assuntos, semanas, simulados e fila do ciclo.
   O que já existia antes desta tela é o "plano-base" (registros com id_plano vazio). Apagar só marca `apagado`: nada sai da planilha.
   Assuntos iguais em cronogramas diferentes têm uma chave em comum na coluna `elo`: marcar em um marca nos outros. */
"use strict";
window.PLANOS = P => {
  const { $, $$, S, esc, sem, json, uuid } = P, BASE = "plano-base", M = window.MONTAR, L = window.LEITOR, MARCAS = ["teo1", "fla1", "rev1", "que1", "fla2", "que2", "fla3", "que3"], CONTAS = ["t1", "a1", "rt1", "ra1", "t2", "a2", "rt2", "ra2", "t3", "a3", "rt3", "ra3"];
  const pid = r => r.id_plano || BASE, grava = id => id === BASE ? "" : id;
  function lista() {
    const T = S.D.planos || [], V = T.filter(p => !p.apagado); if (!T.some(p => p.id === BASE) && (!V.length || S.D.materias.some(m => pid(m) === BASE))) V.unshift({ id: BASE, nome: "Meu cronograma", editais: "[]", ordem: 0, ativo: !V.some(p => p.ativo), ciclo: "[]", volta: 0, virt: true });
    return V.sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  }
  const ativo = () => { const V = lista(); return V.find(p => p.ativo) || V[0]; }, atual = () => lista().find(p => p.id === S.plano) || ativo(), id = () => atual().id, editais = () => json(atual().editais, []).map(i => S.D.editais.find(e => e.id === i)).filter(Boolean), nome = i => lista().find(p => p.id === i)?.nome || "";
  function mudarPlano(p, c) { if (p.virt) { const { virt, ...r } = p; P.criar("est_planos", { ...r, ...c }); } else P.mudar("est_planos", p, c); }

  // ------------------------------------------------------------------ ciclo: o do Planner é o do cronograma que está sendo estudado; os outros guardam a própria fila
  const ciclo = () => { const p = atual(); return p.id === ativo().id ? S.D.ciclo : { id: p.id, checklist: p.ciclo || "[]", meta: p.volta || 0, parado: true }; };
  function mudarFila(c) { const k = ciclo(); if (!k) return; if (!k.parado) return P.mudar("tarefas", k, c); const d = {}; if (c.checklist !== undefined) d.ciclo = c.checklist; if (c.meta !== undefined) d.volta = c.meta; mudarPlano(atual(), d); }
  function estudar(novo, volta) {
    const de = ativo(); if (de.id === novo) return; const t = S.D.ciclo; mudarPlano(de, { ativo: false, ...(t ? { ciclo: t.checklist || "[]", volta: Number(t.meta) || 0 } : {}) }); const p = lista().find(x => x.id === novo);
    if (t && json(p.ciclo, []).length) P.mudar("tarefas", t, { checklist: p.ciclo, meta: p.volta || 0 }); mudarPlano(p, { ativo: true }); P.pintar(); P.toast(`Estudando agora: ${p.nome}. O ciclo do Planner já mudou.`, volta ? undefined : () => estudar(de.id, true));
  }

  // ------------------------------------------------------------------ assuntos ligados
  const chaves = a => String(a.elo || "").split(";").filter(Boolean), planoDoAss = a => { const m = P.mat(a.id_materia); return m ? pid(m) : ""; }, vivos = () => new Set(lista().map(p => p.id));
  /** Os assuntos ligados a este, nos outros cronogramas: { idPlano: [assuntos] } */
  function ligados(a) { const K = chaves(a), eu = planoDoAss(a), R = {}, v = vivos(); if (!K.length) return R; S.D.assuntos.forEach(x => { if (x === a || !x.elo) return; const p = planoDoAss(x); if (p === eu || !v.has(p) || !chaves(x).some(k => K.includes(k))) return; (R[p] ||= []).push(x); }); return R; }
  const feito = v => v === "ok" || v === "na", desfaz = new Map();
  /** Marcou aqui: marca nos ligados. Se o de lá junta vários daqui (Classes de palavras = Substantivo + Adjetivo...), só marca quando todos estiverem prontos. Desmarcar só desfaz o que este toque marcou. */
  function propagar(a, c) {
    const k0 = a.id + "|" + c, R = []; if (a[c] !== "ok") { (desfaz.get(k0) || []).forEach(i => { const x = S.D.assuntos.find(y => y.id === i); if (x && x[c] === "ok") P.mudar("est_assuntos", x, { [c]: "" }); }); desfaz.delete(k0); return []; }
    const eu = planoDoAss(a), v = vivos(); chaves(a).forEach(k => { const G = S.D.assuntos.filter(x => x.elo && chaves(x).includes(k)); if (!G.filter(x => planoDoAss(x) === eu).every(x => feito(x[c]))) return; G.forEach(x => { if (planoDoAss(x) === eu || !v.has(planoDoAss(x)) || feito(x[c])) return; P.mudar("est_assuntos", x, { [c]: "ok" }); R.push(x); }); });
    if (R.length) desfaz.set(k0, R.map(x => x.id)); return [...new Set(R.map(x => nome(planoDoAss(x))))];
  }
  const eds = a => String(a.cai || "").split(";").filter(Boolean);
  function etiquetas(a) {
    const R = ligados(a), T = Object.entries(R).map(([p, X]) => { const v = X.filter(x => x.teo1 === "ok").length, s = P.soma(X), t = v === X.length ? "já visto" : v ? `visto em parte` : "ainda não visto"; return `<i class="pl-tag${v === X.length ? " ok" : ""}" title="${esc(X.map(x => x.titulo).join("; "))}">${esc(nome(p))}: ${t}${s.t ? `, ${s.p}%` : ""}</i>`; });
    const n = json(atual().editais, []).length, e = eds(a); if (n > 1 && e.length) T.unshift(`<i class="pl-tag${e.length > 1 ? " varios" : ""}">${e.length === n ? n === 2 ? "cai nos dois" : "cai em todos" : "só " + esc(e.map(i => S.D.editais.find(x => x.id === i)?.nome || "outro").join(" e "))}</i>`); return T.length ? `<p class="pl-tags seg">${T.join("")}</p>` : "";
  }
  /** Parte "Ligado a" da janela de editar assunto. */
  function formLigar(a) {
    if (!a || lista().length < 2) return ""; const R = Object.values(ligados(a)).flat(), eu = planoDoAss(a), tem = new Set(R.map(x => x.id)), O = lista().filter(p => p.id !== eu).map(p => S.D.materias.filter(m => pid(m) === p.id).sort((x, y) => x.ordem - y.ordem).map(m => `<optgroup label="${esc(p.nome)}: ${esc(m.nome)}">${P.doMat(m.id).filter(x => !x.revisao && !tem.has(x.id)).map(x => `<option value="${x.id}">${esc(x.titulo.slice(0, 90))}</option>`).join("")}</optgroup>`).join("")).join("");
    return `<fieldset class="pl-liga"><legend>Mesmo assunto em outro cronograma (marcou em um, marca no outro)</legend>${R.map(x => `<label class="ck"><input type="checkbox" name="lig_${x.id}" checked> ${esc(x.titulo)} <small class="mut">${esc(nome(planoDoAss(x)))}</small></label>`).join("")}<select name="ligar" aria-label="Ligar a outro assunto"><option value="">+ Ligar a outro assunto…</option>${O}</select></fieldset>`;
  }
  function salvarLigar(a, F) {
    if (!a || F.ligar === undefined) return; Object.values(ligados(a)).flat().forEach(x => { if (F["lig_" + x.id]) return; const K = chaves(a); P.mudar("est_assuntos", x, { elo: chaves(x).filter(k => !K.includes(k)).join(";") }); });
    const x = F.ligar && S.D.assuntos.find(y => y.id === F.ligar); if (x) { const k = uuid().slice(0, 12); P.mudar("est_assuntos", a, { elo: [...chaves(a), k].join(";") }); P.mudar("est_assuntos", x, { elo: [...chaves(x), k].join(";") }); }
  }

  // ------------------------------------------------------------------ coluna da esquerda
  function pintarLado() {
    const el = $("#lado"); if (!el) return; if (!S.D?.temPl) { el.hidden = true; return; } el.hidden = false; const at = atual(), av = ativo();
    el.innerHTML = `<h2>Cronogramas</h2><button type="button" class="btn pl-novo" data-pl="novo">+ Novo edital</button><ul>${lista().map(p => { const Ms = S.D.materias.filter(m => pid(m) === p.id), I = new Set(Ms.map(m => m.id)), e = P.edital(S.D.assuntos.filter(a => I.has(a.id_materia))); return `<li class="${p.id === at.id ? "on" : ""}"><button type="button" class="pl-b" data-pl="abre" data-id="${p.id}" ${p.id === at.id ? 'aria-current="true"' : ""}><b class="seg">${esc(p.nome)}</b><small>${Ms.length} matérias, ${e.p ?? 0}% visto</small>${p.id === av.id ? '<i class="pl-agora">Estudando agora</i>' : ""}</button>${p.id === at.id ? `<div class="pl-ac${p.id === av.id ? " so" : ""}">${p.id !== av.id ? `<button type="button" class="btn" data-pl="estudar" data-id="${p.id}">Estudar este agora</button>` : ""}<button type="button" class="ib" data-pl="editar" data-id="${p.id}" aria-label="Editar ${esc(p.nome)}">${P.LAPIS}</button></div>` : ""}</li>`; }).join("")}</ul>`;
    $("li.on", el)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  const abrir = i => { S.plano = i; P.guardar("estudos_plano", i); S.tudo = false; if (S.aba === "editais") P.ir("resumo"); else P.pintar(); };
  function editar(i) {
    const p = lista().find(x => x.id === i), av = ativo().id === i; P.janela(`<form autocomplete="off">${P.topoJ("Editar cronograma")}${P.cpo("Nome", `<input name="nome" required maxlength="80" value="${esc(p.nome)}">`)}${S.D.editais.length ? `<fieldset><legend>Editais deste cronograma (para as datas e os pontos)</legend>${S.D.editais.map(e => `<label class="ck"><input type="checkbox" name="e_${e.id}" ${json(p.editais, []).includes(e.id) ? "checked" : ""}> ${esc(e.nome)}</label>`).join("")}</fieldset>` : ""}${av ? '<p class="mut">É o que você está estudando agora. Para apagar, escolha antes outro em “Estudar este agora”.</p>' : '<p class="mut">Apagar tira só este cronograma. O que você marcou nos outros continua igual.</p>'}<p class="erro" id="eJ" role="alert"></p><div class="jp">${av ? "" : '<button type="button" class="btn perigo" data-apaga>Apagar cronograma</button>'}<span></span><button type="button" class="btn ghost" data-fecha>Cancelar</button><button type="submit" class="btn">Salvar</button></div></form>`);
    $("#caixa").onsubmit = e => { e.preventDefault(); const D = new FormData(e.target), n = D.get("nome").trim(); if (!n) return; if (lista().some(x => x.id !== i && sem(x.nome) === sem(n))) { $("#eJ").textContent = "Já existe um cronograma com esse nome."; return; } mudarPlano(p, { nome: n, editais: JSON.stringify(S.D.editais.filter(x => D.get("e_" + x.id)).map(x => x.id)) }); P.fechar(); P.pintar(); };
    $("#caixa").onclick = e => { const b = e.target.closest("[data-apaga]"); if (b) P.certeza(b, "Toque de novo para apagar", () => { mudarPlano(p, { apagado: P.hoje() }); P.fechar(); abrir(ativo().id); P.toast(`${p.nome} saiu da lista.`, () => { const q = S.D.planos.find(x => x.id === i); P.mudar("est_planos", q, { apagado: "" }); abrir(i); }); }); };
  }

  // ------------------------------------------------------------------ criar um cronograma a partir dos editais
  const MODOS = [["igual", "Tudo igual", "Vem com as mesmas marcas e acertos: Teoria, Flashcards, Revisão e Questões."], ["reforco", "Teoria e Flashcards prontos", "Revisão e Questões ficam abertas, para você reforçar."], ["teoria", "Só a Teoria pronta", "O resto fica aberto de novo."], ["zero", "Começar tudo do zero", "Não traz nenhuma marca."]];
  function novo() {
    const E = [...S.D.editais].sort((a, b) => (a.ordem || 0) - (b.ordem || 0)); if (!E.length) { P.ir("editais"); return P.toast("Primeiro coloque o arquivo do edital aqui."); }
    P.janela(`<form autocomplete="off">${P.topoJ("Novo cronograma")}<fieldset><legend>Quais editais entram?</legend>${E.map(e => `<label class="ck pl-op"><input type="checkbox" name="e_${e.id}"> <span><b>${esc(e.nome)}</b>${e.prova ? ` <small class="mut">prova em ${P.dma(e.prova)}</small>` : ""}</span></label>`).join("")}</fieldset><p class="pl-lk"><button type="button" data-pl="arquivo">Colocar outro arquivo de edital</button></p>${P.cpo("Nome", '<input name="nome" maxlength="80" placeholder="Usa o nome dos editais">')}
      <fieldset><legend>O que você já estudou nos outros cronogramas entra como?</legend>${MODOS.map(m => `<label class="ck pl-op"><input type="radio" name="modo" value="${m[0]}"> <span><b>${m[1]}</b><small class="mut">${m[2]}</small></span></label>`).join("")}</fieldset><p class="erro" id="eJ" role="alert"></p><div class="jp"><span></span><button type="button" class="btn ghost" data-fecha>Cancelar</button><button type="submit" class="btn">Montar</button></div></form>`);
    $("#caixa").onsubmit = ev => {
      ev.preventDefault(); const F = Object.fromEntries(new FormData(ev.target)), X = E.filter(e => F["e_" + e.id]), er = t => { $("#eJ").textContent = t; }; if (!X.length) return er("Escolha pelo menos um edital."); if (!F.modo) return er("Escolha como entra o que você já estudou."); const n = (F.nome.trim() || X.map(e => e.nome).join(" e ")).slice(0, 80); if (lista().some(p => sem(p.nome) === sem(n))) return er("Já existe um cronograma com esse nome. Escreva outro.");
      const v = vivos(), G = M.ligar(M.montar(X.map(e => ({ id: e.id, nome: e.nome, materias: S.D.edmats.filter(m => m.id_edital === e.id).sort((a, b) => a.ordem - b.ordem).map(m => ({ nome: m.nome, questoes: m.questoes, peso: m.peso, junto: m.junto, topicos: json(m.topicos, []) })) }))), S.D.assuntos.filter(a => !a.revisao && v.has(planoDoAss(a))).map(a => ({ ref: a, titulo: a.titulo, grupo: a.grupo, materia: P.mat(a.id_materia).nome }))); conferir(n, X, F.modo, G);
    };
  }
  const visto = n => n.liga.length && n.liga.every(x => x.ref.teo1 === "ok");
  function conferir(n, X, modo, G) {
    let i = 0; G.forEach(g => g.assuntos.forEach(a => { a.i = i++; })); const T = G.flatMap(g => g.assuntos), li = T.filter(a => a.liga.length && a.inteiro).length;
    const lin = a => `<label class="ck pl-par${a.inteiro ? "" : " parte"}"><input type="checkbox" name="l${a.i}" ${a.inteiro ? "checked" : ""}><span><b>${esc(a.titulo)}</b><small>= ${esc(a.liga.slice(0, 6).map(x => x.titulo).join("; "))}${a.liga.length > 6 ? ` e mais ${a.liga.length - 6}` : ""}</small></span><i class="pl-tag${visto(a) ? " ok" : ""}">${a.inteiro ? visto(a) ? "já visto" : a.liga.some(x => x.ref.teo1 === "ok") ? "visto em parte" : "ainda não visto" : "é só uma parte"}</i></label>`;
    P.janela(`<form autocomplete="off">${P.topoJ(esc(n))}<p class="mut">Montei <b>${G.length} matérias</b> e <b>${T.length} assuntos</b>, da mais pesada para a mais leve. <b>${li}</b> deles você já tem em outro cronograma. Abra cada matéria e desmarque o que não for o mesmo assunto.</p><div class="pl-ms">${G.map((g, k) => { const R = g.assuntos.filter(a => a.liga.length); return `<div class="pl-m"><label class="ck"><input type="checkbox" name="m${k}" checked aria-label="Usar ${esc(g.nome)}"></label><input name="n${k}" maxlength="80" aria-label="Matéria" value="${esc(g.nome.slice(0, 80))}"><span class="mut">${Math.round(g.parte * 100)}% dos pontos, ${g.assuntos.length} assuntos</span>${R.length ? `<details><summary>${R.length} parecidos com o que você já tem</summary>${R.map(lin).join("")}</details>` : ""}</div>`; }).join("")}</div><p class="erro" id="eJ" role="alert"></p><div class="jp"><span></span><button type="button" class="btn ghost" data-pl="novo">Voltar</button><button type="submit" class="btn">Criar cronograma</button></div></form>`); $("#caixa").classList.add("larga");
    $("#caixa").onsubmit = ev => {
      ev.preventDefault(); const F = Object.fromEntries(new FormData(ev.target)), U = G.map((g, k) => ({ ...g, k, nome: String(F["n" + k] || "").trim() })).filter(g => F["m" + g.k]), er = t => { $("#eJ").textContent = t; }; if (!U.length) return er("Deixe pelo menos uma matéria marcada."); if (U.some(g => !g.nome)) return er("Há uma matéria sem nome."); if (new Set(U.map(g => sem(g.nome))).size < U.length) return er("Duas matérias estão com o mesmo nome.");
      const pl = { id: uuid(), nome: n, editais: JSON.stringify(X.map(e => e.id)), ordem: Math.max(0, ...lista().map(p => p.ordem || 0)) + 1, ativo: false, ciclo: JSON.stringify(M.fila(U).map(t => ({ id: uuid().slice(0, 8), t, f: false }))), volta: 0, apagado: "" }, Ms = [], As = [], elos = {}, SEP = X.map(e => e.id);
      U.forEach((g, o) => { const m = { id: uuid(), nome: g.nome, ordem: o + 1, ciclo: true, nota: "", id_plano: pl.id }; Ms.push(m); g.assuntos.forEach((a, j) => { const r = { id: uuid(), id_materia: m.id, ordem: j + 1, grupo: a.grupo.slice(0, 200), titulo: a.titulo.slice(0, 300), revisao: false, nota: [a.titulo.length > 300 ? a.titulo : "", a.inclui.length ? "Inclui: " + [...new Set(a.inclui)].join("; ") : ""].filter(Boolean).join("\n").slice(0, 4000), cai: SEP.filter(x => a.cai.includes(x)).join(";"), elo: "" };
        if (a.liga.length && F["l" + a.i]) { const k = uuid().slice(0, 12), R = a.liga.map(x => x.ref); r.elo = k; R.forEach(x => { x.elo = [...chaves(x), k].join(";"); elos[x.id] = x.elo; }); if (a.inteiro) trazer(r, R, modo); } As.push(r); }); });
      (S.D.planos ||= []).push(pl); S.D.materias.push(...Ms); S.D.assuntos.push(...As); P.gravar("est_importar", { dados: { est_planos: [pl], est_materias: Ms, est_assuntos: As } }); if (Object.keys(elos).length) P.gravar("est_ligar", { elos });
      P.fechar(); S.plano = pl.id; P.guardar("estudos_plano", pl.id); P.ir("resumo"); P.toast(`${n} criado: ${Ms.length} matérias e ${As.length} assuntos.`);
    };
  }
  /** Traz o que já foi feito. Só vale a marca que TODOS os assuntos ligados têm. */
  function trazer(r, R, modo) {
    if (modo === "zero") return; const C = modo === "igual" ? MARCAS : modo === "reforco" ? ["teo1", "fla1"] : ["teo1"]; C.forEach(c => { if (R.every(x => feito(x[c])) && R.some(x => x[c] === "ok")) r[c] = "ok"; }); if (modo !== "igual") return;
    CONTAS.forEach(c => { const f = c.slice(-1); if (r[f === "1" ? "teo1" : "que" + f] !== "ok") return; const V = R.map(x => x[c]).filter(v => v != null); if (V.length) r[c] = V.reduce((a, b) => a + b, 0); }); ["1", "2", "3"].forEach(f => { const D = R.map(x => x["d" + f]).filter(Boolean).sort(); if (D.length === R.length) r["d" + f] = D.at(-1); });
  }

  // ------------------------------------------------------------------ mudar a ordem da fila do ciclo
  function editarFila() {
    const c = ciclo(); if (!c) return; let F = json(c.checklist, []); const des = () => { $("#plFila").innerHTML = F.map((i, k) => `<li><span class="seg">${esc(i.t)}</span><button type="button" class="ib" data-fl="s${k}" ${k ? "" : "disabled"} aria-label="Subir ${esc(i.t)}">↑</button><button type="button" class="ib" data-fl="d${k}" ${k < F.length - 1 ? "" : "disabled"} aria-label="Descer ${esc(i.t)}">↓</button><button type="button" class="ib" data-fl="x${k}" aria-label="Tirar ${esc(i.t)}">×</button></li>`).join(""); };
    P.janela(`<form autocomplete="off">${P.topoJ("Ordem do ciclo")}<p class="mut">A mesma matéria pode aparecer mais de uma vez.${c.parado ? "" : " Muda também no card do Planner."}</p><ol id="plFila" class="pl-fila"></ol><select id="plMais" aria-label="Colocar matéria na fila"><option value="">+ Colocar matéria no fim…</option>${P.mats().map(m => `<option>${esc(m.nome)}</option>`).join("")}</select><p class="erro" id="eJ" role="alert"></p><div class="jp"><span></span><button type="button" class="btn ghost" data-fecha>Cancelar</button><button type="submit" class="btn">Salvar</button></div></form>`); des();
    $("#caixa").onclick = e => { const b = e.target.closest("[data-fl]"); if (!b) return; const a = b.dataset.fl[0], k = Number(b.dataset.fl.slice(1)); if (a === "x") F.splice(k, 1); else { const j = a === "s" ? k - 1 : k + 1; [F[k], F[j]] = [F[j], F[k]]; } des(); }; $("#plMais").onchange = e => { if (e.target.value) F.push({ id: uuid().slice(0, 8), t: e.target.value, f: false }); e.target.value = ""; des(); };
    $("#caixa").onsubmit = e => { e.preventDefault(); if (!F.length) { $("#eJ").textContent = "Deixe pelo menos uma matéria."; return; } if (F.every(i => i.f)) F = F.map(i => ({ ...i, f: false })); mudarFila({ checklist: JSON.stringify(F) }); P.fechar(); P.pintar(); };
  }

  document.addEventListener("click", e => { const b = e.target.closest("[data-pl]"); if (!b || !S.D) return; const i = b.dataset.id; ({ novo, abre: () => abrir(i), estudar: () => estudar(i), editar: () => editar(i), fila: editarFila, arquivo: () => { P.fechar(); P.ir("editais"); $("#edtArq")?.click(); } })[b.dataset.pl]?.(); });
  return { editais, BASE, pid, grava, lista, ativo, atual, id, nome, ciclo, mudarFila, propagar, etiquetas, formLigar, salvarLigar, pintarLado, ligados };
};
