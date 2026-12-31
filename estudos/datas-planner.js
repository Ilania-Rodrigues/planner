/* "Colocar estas datas no Planner?": leva as datas do edital para a Agenda do Planner (pedido da dona, 31/12/2026). Sempre pergunta, nunca manda sozinho.
   Cada data vira um afazer no lado Pessoal, com o tema Estudos. O id do card fica na própria data (est_editais.datas, campo p): por isso uma data corrigida muda o mesmo card.
   Antes de oferecer, olha o que já existe no Planner (inclusive cards feitos à mão) para não repetir. */
"use strict";
window.DATAS_PLANNER = P => {
  const { $, $$, S, esc, json, uuid, PL } = P, L = window.LEITOR, sem = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), dm = d => d.slice(8, 10) + "/" + d.slice(5, 7), entre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), fimD = x => x.ate && x.ate > x.d ? x.ate : x.d;
  // assunto da data: serve para reconhecer um card que ela (ou alguém) já criou com outras palavras
  const SINAIS = [["isencao", /isen[cç]|isent/], ["inscricao", /inscri|inscrev/], ["taxa", /\btaxa|pagar|pagamento|boleto/], ["local", /\bloca(l|is)\b/], ["gabarito", /gabarit/], ["recurso", /recurs/], ["resultado", /resultado/], ["titulos", /titulos/]], sinais = t => SINAIS.filter(s => s[1].test(sem(t))).map(s => s[0]);
  const GERAIS = new Set(["edital", "banco", "brasil", "concurs", "prefeit", "municip", "federal", "publico", "estado", "nacional", "tribuna"]);
  /** O card fala deste edital? "BANCO CENTRAL" = "Banco Central do Brasil"; "ITAITINGA" = "Edital Itaitinga". */
  function doEdital(c, e) { const N = L.palavras(e.nome, true), T = new Set(L.palavras(c.titulo, true)), F = N.filter(w => !GERAIS.has(w)); return F.length ? F.some(w => T.has(w)) : N.length > 0 && N.every(w => T.has(w)); }
  /** Como a data fica no card. Período longo (inscrições de um mês) vira o último dia, que é o que não pode passar. */
  function alvo(x, e) {
    const f = fimD(x), longo = entre(x.d, f) > 7; return { titulo: `ESTUDOS | ${e.nome.replace(/^edital\s+(d[aeo]s?\s+)?/i, "").toUpperCase()} | ${x.t}${longo ? " (último dia)" : ""}`.slice(0, 300), prazo: longo ? f : x.d, prazo_fim: longo || f === x.d ? "" : f, hora: longo ? x.hf || "" : x.h || x.hf || "", hora_fim: longo || !x.h ? "" : x.hf || "", notas: longo ? `Vai de ${dm(x.d)}${x.h ? ` às ${x.h}` : ""} a ${dm(f)}${x.hf ? ` às ${x.hf}` : ""}.` : "" };
  }
  const bate = (c, x) => { const f = fimD(x), cf = c.prazo_fim || c.prazo; return c.prazo === x.d || c.prazo === f || !!c.prazo && c.prazo <= x.d && cf >= f; };
  function achar(x, e, C) {
    const p = x.p && C.find(c => c.id === x.p); if (p) return p; const s = sinais(x.t), prova = P.ehProva(x.t); let m = null, n = 0;
    C.forEach(c => { if (!c.prazo || !bate(c, x) || !doEdital(c, e)) return; const k = sinais(c.titulo), i = k.filter(y => s.includes(y)).length, v = i ? 1 + i : prova && !k.length ? 1 : 0; if (v > n) { n = v; m = c; } }); return m;
  }
  /** Já vem marcado só o que ela precisa fazer ou não pode perder. Resultado, recurso, títulos e PcD ficam para ela escolher. */
  const importa = x => { const s = sem(x.t); return P.ehProva(x.t) || !/resultado|recurso|impugna|pcd|especial|titulos|biopsico|publicacao|convoca/.test(s) && /isen|inscri|taxa|pag(ar|amento)|loca(l|is)|gabarito/.test(s); };
  const lista = e => { const D = json(e.datas, []).filter(x => x && x.d); if (e.prova && !D.some(x => x.d === e.prova && P.ehProva(x.t))) D.push({ t: "Prova", d: e.prova }); return D.sort((a, b) => a.d.localeCompare(b.d)); };
  const quando = x => `${dm(x.d)}${fimD(x) > x.d ? ` a ${dm(fimD(x))}` : ""}${x.h || x.hf ? `, ${[x.h, x.hf].filter(Boolean).join(" às ")}` : ""}`;
  /** depois = veio de um "Salvar": sem data daqui para a frente, não pergunta. antes = as datas de antes de salvar: um card feito à mão é reconhecido pela data antiga. */
  async function perguntar(id, depois, antes = []) {
    const e = PL.edital(id), h = P.hoje(); if (!e || depois && !lista(e).some(x => fimD(x) >= h)) return; const vez = uuid();
    P.janela(`<div data-vez="${vez}">${P.topoJ("Colocar estas datas no Planner?")}<p class="mut">Vendo o que já está lá…</p></div>`); const aberta = () => !!$(`#caixa [data-vez="${vez}"]`); let r; await new Promise(f => setTimeout(f, 0));
    try { r = await window.PlannerAPI.chamar("prod_carregar"); } catch (er) { if (aberta()) $("#caixa .mut").textContent = "Não consegui olhar o Planner agora. As datas estão salvas aqui. Quando a internet voltar, toque em “Colocar no Planner” na Agenda do edital."; return; }
    if (!aberta()) return; const C = r.tarefas.filter(t => t.tipo === "afazer" && t.espaco !== "trabalho" && t.repete !== "ciclo"), tema = r.etiquetas.find(t => t.espaco !== "trabalho" && sem(t.nome) === "estudos"), D = lista(e).filter(x => fimD(x) >= h), velha = x => antes.find(y => sem(y.t) === sem(x.t)) || P.ehProva(x.t) && antes.find(y => P.ehProva(y.t)), I = D.map(x => { let c = achar(x, e, C); const v = !c && velha(x); if (v) c = achar(v, e, C); const a = alvo(x, e), mudou = !!c && !c.concluida_em && (!bate(c, x) || c.id === x.p && !!a.hora && c.hora !== a.hora); return { x, c, a, mudou, novo: !c }; }), N = I.filter(i => i.novo), M = I.filter(i => i.mudou), J = I.filter(i => i.c && !i.mudou);
    if (!N.length && !M.length) { P.fechar(); return P.toast(D.length ? "As datas deste edital já estão no Planner." : "Não há data daqui para a frente neste edital."); }
    const lin = (i, k, on, extra = "") => `<label class="ck pl-par"><input type="checkbox" name="${k}" ${on ? "checked" : ""}><span><b class="seg">${esc(i.x.t)}</b><small>${extra || quando(i.x)}</small></span></label>`;
    P.janela(`<form autocomplete="off">${P.topoJ("Colocar estas datas no Planner?")}<p class="mut">${esc(e.nome)}. Cada uma vira um card nos Afazeres, no lado Pessoal, e aparece na Agenda.</p>
      ${M.length ? `<h3 class="pl-h">Mudaram de data</h3>${M.map((i, k) => lin(i, "m" + k, true, `Está em ${dm(i.c.prazo)}${i.c.hora ? `, ${i.c.hora}` : ""}. Passa para ${quando(i.x)}. É o mesmo card.`)).join("")}` : ""}
      ${N.length ? `${M.length ? '<h3 class="pl-h">Novas</h3>' : ""}${N.length > 3 ? '<p class="pl-lk"><button type="button" data-dp="todas">Marcar todas</button></p>' : ""}${N.map((i, k) => lin(i, "n" + k, !i.x.p && importa(i.x), i.x.p ? `${quando(i.x)}. Você já apagou este card do Planner.` : "")).join("")}` : ""}
      ${J.length ? `<details class="pl-det"><summary>${J.length} ${J.length === 1 ? "já está" : "já estão"} no Planner</summary><ul class="pl-onde">${J.map(i => `<li class="seg">${esc(i.x.t)}: ${quando(i.x)}</li>`).join("")}</ul></details>` : ""}<p class="erro" id="eJ" role="alert"></p><div class="jp"><span></span><button type="button" class="btn ghost" data-fecha>Agora não</button><button type="submit" class="btn">Colocar no Planner</button></div></form>`); $("#caixa").classList.add("larga");
    $("#caixa").onclick = ev => { const b = ev.target.closest("[data-dp]"); if (!b) return; const X = $$("#caixa [name^=n]"), on = X.some(i => !i.checked); X.forEach(i => { i.checked = on; }); b.textContent = on ? "Desmarcar todas" : "Marcar todas"; };
    $("#caixa").onsubmit = ev => {
      ev.preventDefault(); const F = new FormData(ev.target), nN = N.filter((i, k) => F.get("n" + k)), nM = M.filter((i, k) => F.get("m" + k)); if (!nN.length && !nM.length) { $("#eJ").textContent = "Marque pelo menos uma data, ou toque em Agora não."; return; }
      let o = Math.min(0, ...C.map(t => Number(t.ordem) || 0)); const novos = [], liga = new Map(J.map(i => [i.x, i.c.id])); [...nN].reverse().forEach(i => { const c = { id: uuid(), tipo: "afazer", ...i.a, etiquetas: tema ? tema.id : "", checklist: "[]", links: "[]", ordem: --o, espaco: "pessoal" }; novos.push(c); liga.set(i.x, c.id); P.gravar("criar", { tabela: "tarefas", registro: c }); });
      nM.forEach(i => { const { titulo, notas, ...d } = i.a; Object.assign(i.c, d); P.gravar("atualizar", { tabela: "tarefas", id: i.c.id, campos: d }); });
      const T = lista(PL.edital(id)).map(x => { const y = [...liga].find(([z]) => z.t === x.t && z.d === x.d); return y ? { ...x, p: y[1] } : x; }).filter(x => x.p || json(PL.edital(id).datas, []).some(z => z.t === x.t && z.d === x.d)); PL.garantir(id); P.mudar("est_editais", PL.edital(id), { datas: JSON.stringify(T) });
      // a cópia do Planner neste aparelho muda junto, para já aparecer lá, até sem internet
      try { const g = JSON.parse(localStorage.getItem("planner_cache")); if (g?.D?.tarefas) { novos.forEach(c => { if (!g.D.tarefas.some(t => t.id === c.id)) g.D.tarefas.push(c); }); nM.forEach(i => { const t = g.D.tarefas.find(y => y.id === i.c.id); if (t) Object.assign(t, i.c); }); localStorage.setItem("planner_cache", JSON.stringify(g)); } } catch (er) { /* sem cópia: o Planner baixa ao abrir */ }
      P.fechar(); P.pintar(); const t = [nN.length ? `${nN.length} ${nN.length === 1 ? "data foi" : "datas foram"} para o Planner` : "", nM.length ? `${nM.length} ${nM.length === 1 ? "card atualizado" : "cards atualizados"}` : ""].filter(Boolean).join(", "); P.toast(t + ".");
    };
  }
  /** Datas lidas de novo do arquivo perdem o id do card: recupera pela data de mesmo nome. */
  const manter = (novas, velhas) => { const V = velhas.filter(x => x.p); return novas.map(x => { if (x.p) return x; const i = V.findIndex(y => sem(y.t) === sem(x.t)), k = i >= 0 ? i : P.ehProva(x.t) ? V.findIndex(y => P.ehProva(y.t)) : -1; return k < 0 ? x : { ...x, p: V.splice(k, 1)[0].p }; }); };
  document.addEventListener("click", e => { const b = e.target.closest('[data-dp="abre"]'); if (b && S.D) perguntar(b.dataset.id); });
  return { perguntar, manter };
};
