/* Agenda do edital (datas) e comparação dos simulados com a prova de verdade. Usa os editais do cronograma aberto.
   As datas ficam em est_editais.datas (JSON) e a nota mínima em est_editais.regras: { t: % no total, m: % em cada matéria, g: % em cada parte }. */
"use strict";
window.PROVA = P => {
  const { $, $$, S, esc, json, uuid } = P, L = window.LEITOR, dias = (a, b) => Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 864e5), sm = d => ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][new Date(d + "T12:00:00Z").getUTCDay()], pl = (n, a, b) => `${n} ${n === 1 ? a : b}`, dec = n => String(Math.round(n * 10) / 10).replace(".", ",");
  const editais = () => P.PL.editais(), datasDe = e => json(e.datas, []).filter(x => x && x.d), EPROVA = /prova/i, NAOPROVA = /local|locais|gabarit|recurs|t[ií]tulo|result|cart[aã]o|convoca|imagem|espelho/i, ehProva = t => EPROVA.test(t) && !NAOPROVA.test(t);
  let tudo = false;

  // ------------------------------------------------------------------ agenda
  function itens() {
    return editais().flatMap(e => { const D = datasDe(e).map(x => ({ ...x, e })); if (e.prova && !D.some(x => x.d === e.prova && ehProva(x.t))) D.push({ d: e.prova, t: "Prova", e }); return D; }).map(x => ({ ...x, fim: x.ate && x.ate > x.d ? x.ate : x.d, prova: ehProva(x.t) })).sort((a, b) => a.d.localeCompare(b.d) || a.fim.localeCompare(b.fim));
  }
  function quando(x, h) {
    if (x.fim < h) return ["passou", ""]; if (x.d > h) { const n = dias(h, x.d); return [n === 1 ? "é amanhã" : `faltam ${n} dias`, n <= 7 ? "perto" : ""]; }
    if (x.fim === x.d) return ["é hoje", "agora"]; const n = dias(h, x.fim); return [n === 0 ? "último dia" : n === 1 ? "termina amanhã" : `aberto, faltam ${n} dias`, "agora"];
  }
  const linha = (x, h, n) => { const [t, c] = quando(x, h); return `<li class="pv-d ${c}${x.prova ? " prova" : ""}${x.fim < h ? " foi" : ""}"><span class="pv-q"><b>${P.dm(x.d)}${x.fim > x.d ? ` a ${P.dm(x.fim)}` : ""}</b><small>${x.fim > x.d ? `${sm(x.d)} a ${sm(x.fim)}` : sm(x.d)}${x.h ? `, ${x.h}` : ""}${x.hf ? ` ${x.h ? "às" : "até"} ${x.hf}` : ""}</small></span><span class="pv-t"><b class="seg">${esc(x.t)}</b>${n > 1 ? `<small class="seg">${esc(x.e.nome)}</small>` : ""}</span><i class="pv-f">${t}</i></li>`; };
  function agenda() {
    const E = editais(); if (!E.length) return ""; const h = P.hoje(), T = itens(), V = T.filter(x => x.fim >= h).sort((a, b) => (a.d < h ? a.fim : a.d).localeCompare(b.d < h ? b.fim : b.d)), F = T.filter(x => x.fim < h), pv = V.filter(x => x.prova);
    return `<section class="bloco"><div class="bt pv-topo"><div><h2>Agenda do edital</h2><p>${pv.length ? pv.map(x => `<b>${dias(h, x.d)} dias</b> para a prova${E.length > 1 ? ` de ${esc(x.e.nome)}` : ""}`).filter((x, i, a) => a.indexOf(x) === i).join(". ") + "." : "Inscrição, isenção, recursos e prova. Coloque as datas à mão ou leia do arquivo do edital."}</p></div><div class="pv-ed">${E.map(e => `<button type="button" class="btn ghost" data-pv="datas" data-id="${e.id}">${E.length > 1 ? `Datas: ${esc(e.nome)}` : "Editar datas"}</button>`).join("")}${E.filter(e => e.prova && e.prova >= h || datasDe(e).some(x => (x.ate || x.d) >= h)).map((e, i, a) => `<button type="button" class="btn ghost" data-dp="abre" data-id="${e.id}">${a.length > 1 ? `No Planner: ${esc(e.nome)}` : "Colocar no Planner"}</button>`).join("")}</div></div>
      ${V.length ? `<ul class="pv-l">${V.slice(0, tudo ? 999 : 6).map(x => linha(x, h, E.length)).join("")}</ul>` : `<p class="mut">Nenhuma data daqui para a frente. Toque em ${E.length > 1 ? "Datas" : "Editar datas"} para colocar.</p>`}
      ${V.length > 6 ? `<button type="button" class="btn ghost" data-pv="tudo">${tudo ? "Mostrar menos" : `Ver todas (${V.length})`}</button>` : ""}${F.length ? `<details class="pv-foi"><summary>${pl(F.length, "data já passou", "datas já passaram")}</summary><ul class="pv-l">${F.map(x => linha(x, h, E.length)).join("")}</ul></details>` : ""}</section>`;
  }
  function editarDatas(id, lidas) {
    const e = P.PL.edital(id); if (!e) return; let D = lidas ? P.manter(lidas, datasDe(e)) : datasDe(e); const lin = x => `<div class="pv-e" data-p="${esc(x.p)}"><input name="t" maxlength="160" aria-label="O que é" placeholder="Ex.: Pedido de isenção" value="${esc(x.t)}"><label>De<input type="date" name="d" value="${esc(x.d)}"></label><label>Até<input type="date" name="ate" value="${esc(x.ate)}"></label><label>Hora<input type="time" name="h" value="${esc(x.h)}"></label><label>Até<input type="time" name="hf" value="${esc(x.hf)}"></label><button type="button" class="ib" data-pv="tira" aria-label="Tirar">×</button></div>`;
    P.janela(`<form autocomplete="off">${P.topoJ(`Datas: ${esc(e.nome)}`)}<p class="mut">${lidas ? `Encontrei ${pl(D.length, "data", "datas")} no arquivo. Confira com o edital antes de salvar.` : "Deixe “até” vazio quando for um dia só."}</p><div id="pvDatas">${D.map(lin).join("")}</div><div class="vb"><button type="button" class="btn ghost" data-pv="mais">+ Data</button><button type="button" class="btn ghost" data-pv="ler" data-id="${id}">Ler do arquivo do edital</button></div><p class="erro" id="eJ" role="alert"></p><div class="jp"><span></span><button type="button" class="btn ghost" data-fecha>Cancelar</button><button type="submit" class="btn">Salvar</button></div></form>`); $("#caixa").classList.add("larga");
    $("#caixa").onclick = ev => { const b = ev.target.closest("[data-pv]"); if (!b) return; if (b.dataset.pv === "tira") b.closest(".pv-e").remove(); if (b.dataset.pv === "mais") { $("#pvDatas").insertAdjacentHTML("beforeend", lin({})); $("#pvDatas").lastElementChild.querySelector("input").focus(); } }; if (!D.length) $("#pvDatas").innerHTML = lin({});
    $("#caixa").onsubmit = ev => {
      ev.preventDefault(); const R = [], er = t => { $("#eJ").textContent = t; }; for (const r of $$("#pvDatas .pv-e")) { const v = n => r.querySelector(`[name=${n}]`).value.trim(), x = { t: v("t"), d: v("d"), ate: v("ate"), h: v("h"), hf: v("hf"), p: r.dataset.p || "" }; if (!x.t && !x.d) continue; if (!x.t) return er("Há uma data sem nome."); if (!x.d) return er(`${x.t}: escolha o dia.`); if (x.ate && x.ate < x.d) return er(`${x.t}: termina antes de começar.`); if (x.ate === x.d) x.ate = ""; Object.keys(x).forEach(k => { if (!x[k]) delete x[k]; }); R.push(x); }
      R.sort((a, b) => a.d.localeCompare(b.d)); const pv = R.find(x => ehProva(x.t)), limpa = L => JSON.stringify(L.map(({ p, ...x }) => x)), mudou = limpa(R) !== limpa(datasDe(e)), c = { datas: JSON.stringify(R) }; if (pv && pv.d !== e.prova) c.prova = pv.d; const antes = datasDe(e); P.PL.garantir(id); P.mudar("est_editais", P.PL.edital(id), c); P.fechar(); P.pintar(); P.toast("Datas salvas."); if (mudou) P.perguntar(id, true, antes);
    };
  }
  /** Lê de novo o PDF só para pegar as datas (o arquivo não fica guardado em lugar nenhum). */
  function lerArquivo(id) {
    const i = document.createElement("input"); i.type = "file"; i.accept = ".pdf,application/pdf"; i.onchange = async () => {
      const f = i.files[0]; if (!f) return; P.toast("Lendo o edital…"); try { const D = L.datas(await L.linhasPDF(new Uint8Array(await f.arrayBuffer()))); if (!D.length) return P.toast("Não achei as datas nesse arquivo. Dá para escrever à mão.", true); editarDatas(id, D); } catch (e) { console.warn("datas:", e); P.toast("Não consegui abrir este arquivo.", true); }
    }; i.click();
  }

  // ------------------------------------------------------------------ simulado comparado com a prova
  const doEd = id => P.PL.edmats(id), pts = m => (m.questoes || 0) * (m.peso || 1), completo = id => { const M = doEd(id); return M.length > 0 && M.every(m => m.questoes != null) && M.some(m => m.questoes > 0); };
  /** As matérias do cronograma que correspondem a uma matéria do edital (nomes podem ser diferentes). */
  let dono = null; const suas = () => dono ? S.D.materias.filter(x => P.PL.pid(x) === dono.p || dono.I.includes(x.id)) : P.mats();
  const minhas = m => { if (P.PL.ehProprio(m.id_edital)) return suas().filter(x => "em-" + x.id === m.id); const k = m.junto || L.chave(window.MONTAR.nomeLimpo(m.nome)); return suas().filter(x => L.mesma(k, L.chave(x.nome))); };
  /** O edital que serve de modelo: o da prova mais próxima. */
  const modelo = () => { const h = P.hoje(), E = editais().filter(e => completo(e.id)); return E.filter(e => e.prova && e.prova >= h).sort((a, b) => a.prova.localeCompare(b.prova))[0] || E[0]; };
  /** Pontos de cada matéria do cronograma nesta prova (para a aba Meta). Sem o edital todo preenchido, todas valem igual. 0 = não cai. */
  function partes(id) { const R = {}, ok = completo(id); doEd(id).forEach(m => { const X = minhas(m), v = m.questoes === 0 ? 0 : ok ? pts(m) : 1; X.forEach(x => { R[x.id] = (R[x.id] || 0) + v / X.length; }); }); return R; }
  function avaliar(s) { dono = { p: P.PL.pid(s), I: json(s.itens, []).map(i => i.m) }; try { return conta(s); } finally { dono = null; } }
  function conta(s) {
    const e = S.D.editais.find(x => x.id === s.id_edital); if (!e || !completo(e.id)) return null; const I = json(s.itens, []), R = json(e.regras, {}), usados = new Set(), G = {}, linhas = doEd(e.id).map(m => { const X = minhas(m).filter(x => !usados.has(x.id)), it = I.filter(i => X.some(x => x.id === i.m) && i.q > 0); it.forEach(i => usados.add(i.m)); const q = it.reduce((n, i) => n + i.q, 0), a = it.reduce((n, i) => n + (i.a || 0), 0); return { m, q, a, caiu: q > 0, vale: pts(m), fez: q ? a / q * pts(m) : 0, p: q ? Math.round(a / q * 100) : null, ids: X.map(x => x.id) }; });
    const C = linhas.filter(l => l.caiu); if (!C.length) return { e, linhas, vazio: true }; const vale = C.reduce((n, l) => n + l.vale, 0), fez = C.reduce((n, l) => n + l.fez, 0), pc = fez / vale * 100, ruim = [];
    if (R.t && pc < R.t) ruim.push(`total com ${dec(pc)}% (precisa de ${R.t}%)`); if (R.m) C.filter(l => l.a / l.q * 100 < R.m).forEach(l => ruim.push(`${l.m.nome} com ${l.p}% (precisa de ${R.m}%)`)); if (R.g) { C.forEach(l => { const g = G[l.m.grupo] ||= { v: 0, f: 0 }; g.v += l.vale; g.f += l.fez; }); Object.entries(G).forEach(([n, g]) => { if (g.f / g.v * 100 < R.g) ruim.push(`${n || "uma parte"} com ${dec(g.f / g.v * 100)}% (precisa de ${R.g}%)`); }); }
    return { e, linhas, C, vale, fez, pc, ruim, regra: !!(R.t || R.m || R.g), falta: linhas.filter(l => !l.caiu && l.m.questoes > 0), outras: C.filter(l => l.q !== l.m.questoes), pior: [...C].sort((a, b) => (b.vale - b.fez) - (a.vale - a.fez))[0] };
  }
  function resultado(s) {
    const r = avaliar(s); if (!r) return !P.PL.todas() && editais().length && !s.id_edital ? `<p class="mut pv-dica">Toque no lápis e escolha a prova em “Comparar com” para saber se foi bem.</p>` : ""; if (r.vazio) return `<p class="mut">Nenhuma matéria deste simulado cai em ${esc(r.e.nome)}.</p>`; const tudoCaiu = !r.falta.length;
    return `<div class="pv-r"><p class="pv-g"><b>${dec(r.fez)}</b> de ${dec(r.vale)} pontos <span class="pc ${P.tom(Math.round(r.pc))}">${Math.round(r.pc)}%</span><small class="seg">Se fosse a prova de ${esc(r.e.nome)}${tudoCaiu ? "" : ", só com o que caiu aqui"}</small></p>
      ${r.regra ? r.ruim.length ? `<p class="pv-s mau"><b>Abaixo do mínimo:</b> ${esc(r.ruim.join("; "))}.</p>` : `<p class="pv-s ok"><b>Passou do mínimo do edital.</b> A vaga ainda depende da classificação.</p>` : `<p class="pv-s">Falta a nota mínima deste edital. Escreva em Questões e pontos, no Resumo.</p>`}
      ${r.pior && r.pior.vale - r.pior.fez >= 1 ? `<p>Onde dá para ganhar mais: <b class="seg">${esc(r.pior.m.nome)}</b>, faltaram ${dec(r.pior.vale - r.pior.fez)} pontos.</p>` : ""}
      ${r.outras.length || r.falta.length ? `<details><summary>${r.falta.length ? "Não cobriu a prova inteira" : "Número de questões diferente da prova"}</summary>${r.falta.length ? `<p>Não caiu neste simulado: ${esc(r.falta.map(l => `${l.m.nome} (${l.m.questoes} na prova)`).join("; "))}.</p>` : ""}${r.outras.length ? `<p>Quantidade diferente: ${esc(r.outras.map(l => `${l.m.nome} (${l.q} aqui, ${l.m.questoes} na prova)`).join("; "))}. A conta acima já ajusta isso.</p>` : ""}</details>` : `<p class="mut">Mesmo número de questões da prova.</p>`}</div>`;
  }
  /** "Comparar com" na janela do simulado: preenche as questões iguais às da prova. */
  const seletor = s => { const E = editais().filter(e => completo(e.id)); if (!E.length) return ""; const at = s ? s.id_edital || "" : modelo()?.id || ""; return P.cpo("Comparar com a prova de", `<select name="id_edital" id="pvSel"><option value="">Não comparar</option>${E.map(e => `<option value="${e.id}" ${e.id === at ? "selected" : ""}>${esc(e.nome)}</option>`).join("")}</select>`); };
  /** Questões por matéria do cronograma, segundo o edital. Matéria dividida em duas no site recebe tudo na primeira. */
  const questoes = id => { const Q = {}; if (id) doEd(id).forEach(m => { const x = minhas(m).find(y => Q[y.id] == null); if (x) Q[x.id] = m.questoes || null; }); return Q; };
  function ligarForm(s) {
    const sel = $("#pvSel"); if (!sel) return; const aplica = ini => { const Q = questoes(sel.value); $$("#caixa .ts.ed tbody tr").forEach(tr => { const i = tr.querySelector("[name^=q_]"), id = i.name.slice(2), a = tr.querySelector("[name^=a_]"); if (!(ini && s) && !i.dataset.mexeu) i.value = Q[id] ?? (sel.value ? "" : i.value); tr.hidden = !!sel.value && Q[id] == null && !i.value && !a.value; }); };
    $("#caixa .ts.ed").addEventListener("input", e => { e.target.dataset.mexeu = 1; }); sel.onchange = () => aplica(false); aplica(true);
  }

  // ------------------------------------------------------------------ Todas as matérias: histórico dos simulados de todos os cronogramas, inclusive dos apagados
  const F = { p: "", m: "" };
  function historico() {
    const T0 = S.D.simulados.map(s => ({ s, p: P.PL.pid(s), I: json(s.itens, []).filter(i => i.q > 0).map(i => ({ ...i, g: P.PL.tudo().grupo(i.m) || { id: "?", nome: "Matéria apagada" } })) })).sort((a, b) => String(a.s.data).localeCompare(String(b.s.data))); if (!T0.length) return `<section class="bloco vazio"><img src="../vazio.svg" alt="" width="130"><p>Nenhum simulado ainda. Os que você registrar em qualquer cronograma aparecem aqui.</p></section>`;
    const Ps = [...new Set(T0.map(x => x.p))], Ms = [...new Map(T0.flatMap(x => x.I.map(i => [i.g.id, i.g.nome])))].sort((a, b) => a[1].localeCompare(b[1])); if (!Ps.includes(F.p)) F.p = ""; if (!Ms.some(m => m[0] === F.m)) F.m = "";
    const soma = I => { const q = I.reduce((n, i) => n + i.q, 0), a = I.reduce((n, i) => n + (i.a || 0), 0); return { q, a, p: q ? Math.round(a / q * 100) : null }; }, dif = (a, b) => b == null || a == null ? "" : a === b ? "igual" : `${a > b ? "subiu" : "caiu"} ${Math.abs(a - b)}`, pil = p => `<span class="pc ${P.tom(p)}">${p == null ? "–" : p + "%"}</span>`;
    const V = T0.filter(x => !F.p || x.p === F.p).map(x => ({ ...x, I: x.I.filter(i => !F.m || i.g.id === F.m) })).filter(x => x.I.length).map(x => ({ ...x, t: soma(x.I) })), tot = soma(V.flatMap(x => x.I)), ult = V.at(-1), mel = V.reduce((m, x) => !m || x.t.p > m.t.p ? x : m, null), onde = x => esc(P.PL.nomeTodo(x.p)) + (P.PL.vivo(x.p) ? "" : " (apagado)"), dt = s => s.data ? s.data.slice(8, 10) + "/" + s.data.slice(5, 7) + "/" + s.data.slice(2, 4) : "";
    const PM = Ms.map(([id, n]) => { const L = V.map(x => soma(x.I.filter(i => i.g.id === id))).filter(t => t.q); return { id, n, L, t: soma(L) }; }).filter(m => m.L.length).sort((a, b) => a.t.p - b.t.p);
    const sel = (n, r, t, L) => `<label class="cp"><span>${r}</span><select data-hf="${n}"><option value="">${t}</option>${L.map(([v, x]) => `<option value="${esc(v)}" ${F[n] === v ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`;
    return `<section class="bloco"><div class="bt"><h2>Desempenho nos simulados</h2><p>Os simulados de todos os cronogramas, inclusive dos que você apagar.</p></div><div class="d2">${sel("p", "Cronograma", "Todos", Ps.map(p => [p, P.PL.nomeTodo(p) + (P.PL.vivo(p) ? "" : " (apagado)")]))}${sel("m", "Matéria", "Todas", Ms)}</div>
      ${V.length ? `<p class="pv-g"><b>${tot.a}</b> de ${tot.q} questões ${pil(tot.p)}<small>em ${V.length} ${V.length === 1 ? "simulado" : "simulados"}</small></p>${V.length > 1 ? `<p>${mel === ult ? `O último, de ${dt(ult.s)}, foi o melhor até agora: ${ult.t.p}%.` : `Melhor: ${mel.t.p}%, em ${dt(mel.s)}. Último: ${ult.t.p}%, em ${dt(ult.s)}.`}</p>` : ""}
      <h3 class="pl-h">Do mais antigo para o mais novo</h3><div class="lm">${V.map((x, k) => `<div class="li"><b class="seg">${esc(x.s.nome || "Simulado")}<small class="pl-lin mut">${[dt(x.s), onde(x)].filter(Boolean).join(", ")}</small></b><span class="ba"><i style="width:${x.t.p}%"></i></span><em>${k ? dif(x.t.p, V[k - 1].t.p) : ""}</em><span class="qa">${x.t.a}/${x.t.q}</span>${pil(x.t.p)}</div>`).join("")}</div>` : "<p>Nenhum simulado com esse filtro.</p>"}</section>
    ${PM.length && !F.m ? `<section class="bloco"><div class="bt"><h2>Por matéria</h2><p>Da mais fraca para a mais forte: as de cima são as que mais pedem estudo. Toque em uma para ver só ela.</p></div><div class="lm">${PM.map(m => `<button type="button" class="li" data-hm="${m.id}"><b class="seg">${esc(m.n)}</b><span class="ba"><i style="width:${m.t.p}%"></i></span><em>${m.L.length > 1 ? dif(m.L.at(-1).p, m.L.at(-2).p) : ""}</em><span class="qa">${m.t.a}/${m.t.q}</span>${pil(m.t.p)}</button>`).join("")}</div></section>` : ""}`;
  }
  document.addEventListener("change", e => { const k = e.target.dataset?.hf; if (k) { F[k] = e.target.value; P.pintar(); } });
  document.addEventListener("click", e => { const h = e.target.closest("[data-hm]"); if (h && S.D) { F.m = h.dataset.hm; P.pintar(); window.scrollTo(0, 0); } });

  document.addEventListener("click", e => { const b = e.target.closest("[data-pv]"); if (!b || !S.D) return; if (b.dataset.pv === "datas") editarDatas(b.dataset.id); if (b.dataset.pv === "tudo") { tudo = !tudo; P.pintar(); } if (b.dataset.pv === "ler") lerArquivo(b.dataset.id); });
  return { partes, historico, filtroP: () => F.p, agenda, resultado, seletor, ligarForm, avaliar, ehProva };
};
