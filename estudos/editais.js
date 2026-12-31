/* Aba Editais: recebe os arquivos, mostra o que cai em cada um e o que se repete.
   A leitura e a comparação estão em leitor.js. Aqui só a tela. O arquivo não é guardado: só as matérias e os tópicos vão para a DB_ESTUDOS. */
"use strict";
window.EDITAIS = P => {
  const { $, $$, S, esc, dma, uuid, json, janela, fechar, toast, pintar, gravar, mudar, certeza, topoJ, cpo, edital, doMat, mats, fila, meus, PL } = P, L = window.LEITOR;
  const V = { filtro: "", abertos: new Set(), lendo: "", espera: [] };
  const eds = () => [...S.D.editais].sort((a, b) => (a.ordem || 0) - (b.ordem || 0)), doEd = id => PL.edmats(id), tops = m => json(m.topicos, []), pontos = m => (m.questoes || 0) * (m.peso || 1), dec = n => String(n ?? "").replace(".", ","), pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  /** Total de pontos do edital; 0 enquanto faltar o número de questões de alguma matéria (porcentagem pela metade engana). */
  const falta = M => M.filter(m => m.questoes == null).length, total = M => falta(M) ? 0 : M.reduce((n, m) => n + pontos(m), 0), red = n => Math.round(n * 100) / 100;
  // ------------------------------------------------------------------ comparação
  /** Junta as matérias iguais de todos os editais e do site. Cada grupo: { k, nome, ed: { idEdital: [matérias] }, minhas: [matérias do site], parte } */
  function grupos() {
    const E = eds(), G = [], acha = k => G.find(g => L.mesma(g.k, k)); E.forEach(e => { const M = doEd(e.id), tot = total(M); M.forEach(m => { const k = m.junto || L.chave(m.nome); let g = m.junto ? G.find(x => x.k === k) : acha(k); if (!g) G.push(g = { k, nome: m.nome, ed: {}, minhas: [], parte: 0 }); (g.ed[e.id] ||= []).push(m); if (tot) g.parte += pontos(m) / tot; }); });
    mats().forEach(m => { const g = acha(L.chave(m.nome)); if (g) g.minhas.push(m); }); G.forEach(g => { g.n = Object.keys(g.ed).length; }); return G.sort((a, b) => b.parte - a.parte || b.n - a.n || a.nome.localeCompare(b.nome, "pt-BR"));
  }
  /** Para cada tópico: em quais outros editais aparece e qual assunto do site parece ser o mesmo. */
  function topicosDe(g) {
    const E = Object.keys(g.ed), T = {}; E.forEach(e => { T[e] = g.ed[e].flatMap(m => tops(m).map(t => ({ ...t, w: L.palavras(t.t) }))); }); const minhas = g.minhas.map(m => m.id), A = meus().filter(a => !a.revisao).map(a => ({ a, w: L.palavras(a.titulo), perto: minhas.includes(a.id_materia) })).sort((x, y) => y.perto - x.perto);
    E.forEach(e => T[e].forEach(t => { if (t.g) return; t.em = E.filter(o => o !== e && T[o].some(x => !x.g && L.parecidos(t.w, x.w, true))); t.meu = A.find(x => L.parecidos(t.w, x.w, x.perto))?.a; })); return T;
  }
  const nomeEd = id => S.D.editais.find(e => e.id === id)?.nome || "", noCiclo = g => g.minhas.some(m => fila().some(i => P.sem(i.t) === P.sem(m.nome)));

  // ------------------------------------------------------------------ tela
  const seta = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>', folha = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V5M7.500 9.500L12 5l4.500 4.500M5 15v4h14v-4"/></svg>';
  const lugar = () => `<section class="bloco edt-solta" id="edtSolta"><input type="file" id="edtArq" multiple accept=".pdf,.txt,application/pdf,text/plain" hidden>${V.lendo ? `<img src="../vazio.svg" alt="" width="96"><div><h2>Lendo o edital…</h2><p id="edtPasso" role="status">${esc(V.lendo)}</p></div>` : `<img src="../vazio.svg" alt="" width="96"><div><h2>${eds().length ? "Colocar mais um edital" : "Coloque aqui os seus editais"}</h2><p>Solte os arquivos aqui ou escolha no aparelho. Pode ser mais de um. Eu separo as matérias e você confere antes de salvar.</p></div><div class="vb"><button type="button" class="btn" data-edt="escolher">${folha} Escolher arquivos</button><button type="button" class="btn ghost" data-edt="colar">Colar o texto</button></div>`}</section>`;
  function cartoes() { const E = eds(); return E.length ? `<div class="edt-cs">${E.map(e => { const M = doEd(e.id), q = M.reduce((n, m) => n + (m.questoes || 0), 0), t = M.reduce((n, m) => n + tops(m).filter(x => !x.g).length, 0); return `<article class="bloco edt-c"><div class="mh"><h3 class="seg">${esc(e.nome)}</h3><button type="button" class="ib" data-edt="editar" data-id="${e.id}" aria-label="Editar ${esc(e.nome)}">${P.LAPIS}</button></div><p class="mut">${[pl(M.length, "matéria", "matérias"), q && pl(q, "questão", "questões"), pl(t, "tópico", "tópicos")].filter(Boolean).join(", ")}${e.prova ? `<br>Prova: <b>${dma(e.prova)}</b>` : ""}</p></article>`; }).join("")}</div>` : ""; }
  function comparar() {
    const E = eds(); if (!E.length) return ""; const G = grupos(), n = E.length, Fs = [["", "Tudo", () => true], ...(n > 1 ? [["todos", n === 2 ? "Cai nos dois" : "Cai em todos", g => g.n === n], ["um", "Cai em um só", g => g.n === 1]] : []), ["falta", `Falta em ${esc(PL.atual().nome)}`, g => !g.minhas.length]]; if (!Fs.some(f => f[0] === V.filtro)) V.filtro = ""; const F = Fs.find(f => f[0] === V.filtro)[2], M = G.filter(F);
    return `<section class="bloco" id="edtComp"><div class="bt"><h2>O que cai em cada um</h2><p>Da matéria que vale mais para a que vale menos. Toque em uma para ver os tópicos.</p></div><div class="edt-fs" role="radiogroup" aria-label="Mostrar">${Fs.map(f => `<button type="button" role="radio" aria-checked="${f[0] === V.filtro}" data-edt="filtro" data-id="${f[0]}">${f[1]} <i>${G.filter(f[2]).length}</i></button>`).join("")}</div>
      <div class="edt-t" style="--n:${n}"><div class="edt-h" aria-hidden="true"><span>Matéria</span>${E.map(e => `<span class="seg">${esc(e.nome)}</span>`).join("")}<span class="seg">${esc(PL.atual().nome)}</span><span></span></div>${M.map(g => linha(g, E)).join("") || `<p class="vazio">Nada aqui.</p>`}</div></section>`;
  }
  function linha(g, E) {
    const ab = V.abertos.has(g.k), md = g.minhas.map(m => edital(doMat(m.id))).reduce((a, x) => ({ f: a.f + x.f, n: a.n + x.n }), { f: 0, n: 0 });
    const cel = e => { const M = g.ed[e.id]; if (!M) return `<span class="edt-x nao"><small>${esc(e.nome)}</small>não cai</span>`; const tot = total(doEd(e.id)), q = M.reduce((n, m) => n + (m.questoes || 0), 0), p = tot && q ? Math.round(M.reduce((n, m) => n + pontos(m), 0) / tot * 100) : null; return `<span class="edt-x"><small>${esc(e.nome)}</small>${q ? `<b>${pl(q, "questão", "questões")}</b>${p != null ? `<em>${p}% dos pontos</em>` : ""}` : `<b>cai</b><em>sem nº de questões</em>`}</span>`; };
    return `<article class="edt-l${ab ? " ab" : ""}"><button type="button" class="edt-b" data-edt="abre" data-id="${esc(g.k)}" aria-expanded="${ab}"><span class="edt-n"><b class="seg">${esc(g.nome)}</b>${E.length > 1 && g.n === E.length ? `<i class="edt-tag ok">${E.length === 2 ? "nos dois" : "em todos"}</i>` : ""}</span>${E.map(cel).join("")}<span class="edt-x meu${g.minhas.length ? "" : " falta"}"><small>${esc(PL.atual().nome)}</small>${g.minhas.length ? `<b>${md.n ? `${md.f} de ${md.n} vistos` : "sem assuntos"}</b><em>${noCiclo(g) ? "está no ciclo" : "fora do ciclo"}</em>` : "<b>não tem</b>"}</span>${seta}</button>${ab ? topicosTela(g, E) : ""}</article>`;
  }
  function topicosTela(g, E) {
    const T = topicosDe(g), varios = E.length > 1; return `<div class="edt-tp">${E.filter(e => T[e.id]).map(e => `<div><h4 class="seg">${esc(e.nome)}${g.ed[e.id].some(m => m.nome !== g.nome) ? `: ${esc(g.ed[e.id].map(m => m.nome).join(" e "))}` : ""}</h4><ul>${T[e.id].map(t => t.g ? `<li class="g seg">${esc(t.n ? t.n + ". " : "")}${esc(t.t)}</li>` : `<li><span class="seg">${esc(t.t)}</span><span class="edt-ts">${varios && t.em.length ? `<i class="edt-tag ok">também em ${esc(t.em.map(nomeEd).join(" e "))}</i>` : ""}${t.meu ? `<i class="edt-tag${t.meu.teo1 === "ok" ? " ok" : ""}" title="${esc(t.meu.titulo)}">${t.meu.teo1 === "ok" ? "já visto" : "ainda não visto"}</i>` : `<i class="edt-tag falta">falta</i>`}</span></li>`).join("")}</ul></div>`).join("")}<p class="mut">A comparação dos tópicos é pelas palavras parecidas, então confira os que ficarem estranhos.</p></div>`;
  }
  // ------------------------------------------------------------------ questões e pontos, por edital
  const NIVEL = { a: ["pesada", "Vale bem mais que a média"], m: ["média", "Vale perto da média"], l: ["leve", "Vale menos que a média"] };
  /** Pesada, média ou leve: compara com a parte que cada matéria teria se todas valessem igual. */
  const parte = (m, M) => { const t = total(M), N = M.filter(x => pontos(x) > 0).length; if (!t || m.questoes === 0) return m.questoes === 0 && t ? '<span class="edt-pt vz"><em class="nc">não cai</em></span>' : '<span class="edt-pt vz"></span>'; const p = pontos(m) / t, r = p * N, n = r >= 1.2 ? "a" : r > .8 ? "m" : "l"; return `<span class="edt-pt"><span class="ba"><i style="width:${Math.min(100, Math.round(p / Math.max(...M.map(x => pontos(x) / t)) * 100))}%"></i></span><em>${Math.round(p * 100)}%</em><i class="edt-tag n${n}" title="${NIVEL[n][1]}">${NIVEL[n][0]}</i></span>`; };
  const soma = M => { const f = falta(M), q = M.reduce((n, m) => n + (m.questoes || 0), 0); return f ? `Falta preencher ${f === M.length ? "as questões" : pl(f, "matéria", "matérias")}. Com tudo preenchido, aparece o que é pesado e o que é leve.` : `<b>${pl(q, "questão", "questões")}</b>, <b>${dec(red(total(M)))} pontos</b> no total.`; };
  const cxp = (m, c, r, v) => `<label class="edt-k">${r}<input data-edq="${m.id}|${c}" inputmode="${c === "q" ? "numeric" : "decimal"}" maxlength="6" enterkeyhint="next" aria-label="${esc(m.nome)}: ${r}" value="${v}"></label>`;
  const val = { q: m => m.questoes ?? "", p: m => m.questoes == null && (m.peso || 1) === 1 ? "" : dec(red(m.peso || 1)), t: m => m.questoes == null ? "" : dec(red(pontos(m))) };
  const minimo = e => { const r = json(e.regras, {}), c = (k, t) => `<label>${t}<input data-edr="${e.id}|${k}" inputmode="numeric" maxlength="3" aria-label="${esc(e.nome)}: mínimo ${t}" value="${r[k] ?? ""}">%</label>`; return `<div class="edt-min"><span>Mínimo para não ser eliminada:</span>${c("t", "no total")}${c("m", "em cada matéria")}${new Set(doEd(e.id).map(m => m.grupo).filter(Boolean)).size > 1 ? c("g", "em cada parte") : ""}</div>`; };
  function anotarMin(i) { const [id, k] = i.dataset.edr.split("|"); PL.garantir(id); const e = PL.edital(id), s = i.value.trim().replace("%", ""), n = Number(s); if (s && !(n > 0 && n <= 100)) { i.classList.add("ruim"); return toast("O mínimo vai de 1 a 100%.", true); } i.classList.remove("ruim"); const r = json(e.regras, {}); if (s) r[k] = n; else delete r[k]; mudar("est_editais", e, { regras: JSON.stringify(r) }); }
  function pontuacao(E = eds()) {
    if (!E.length) return ""; return `<section class="bloco"><div class="bt"><h2>Questões e pontos</h2><p>Escreva quantas questões caem e quanto vale cada uma. Se o edital só disser o total de pontos da matéria, escreva o total que eu faço a conta. O que eu achar no edital já vem preenchido; sem o valor, conto 1 ponto por questão. Se a matéria não cai, coloque 0.</p></div>${E.map(e => { const M = doEd(e.id), O = total(M) ? [...M].sort((a, b) => pontos(b) - pontos(a)) : M; return `<div class="edt-qe"><h3 class="seg">${esc(e.nome)}</h3><p class="mut" data-edsoma="${e.id}" role="status">${soma(M)}</p>${minimo(e)}${O.map(m => `<div class="edt-l edt-ql"><b class="seg">${esc(m.nome)}</b>${cxp(m, "q", "Questões", val.q(m))}${cxp(m, "p", "Cada uma vale", val.p(m))}${cxp(m, "t", "Total de pontos", val.t(m))}<span data-edparte="${m.id}">${parte(m, M)}</span></div>`).join("")}</div>`; }).join("")}</section>`;
  }
  /** Grava a caixinha e atualiza só as contas em volta: não redesenha as caixas, para o teclado do celular não fechar. */
  function anotar(i) {
    const [id, c] = i.dataset.edq.split("|"), acha = () => S.D.edmats.find(x => x.id === id); if (!acha()) PL.editais().forEach(e => { if (doEd(e.id).some(x => x.id === id)) PL.garantir(e.id); }); const m = acha(); if (!m) return; const s = i.value.trim().replace(",", "."), n = s === "" ? null : Number(s), ruim = t => { i.classList.add("ruim"); toast(t, true); }; let C;
    if (n != null && !(n >= 0)) return ruim("Use só números."); if (c === "q") { if (n != null && (n % 1 || n > 999)) return ruim("O número de questões precisa ser inteiro."); C = { questoes: n }; }
    else if (c === "p") { if (n != null && !(n > 0 && n <= 99)) return ruim("Cada questão precisa valer mais que zero."); C = { peso: n ?? 1 }; }
    else { if (n == null) { i.value = val.t(m); return; } if (!m.questoes) return ruim("Escreva primeiro quantas questões caem."); if (!(n > 0 && n / m.questoes <= 99)) return ruim("Confira o total de pontos."); C = { peso: n / m.questoes }; }
    i.classList.remove("ruim"); if (Object.keys(C).some(k => (C[k] ?? null) !== (m[k] ?? null))) mudar("est_edital_materias", m, C);
    ["q", "p", "t"].forEach(k => { const x = $(`[data-edq="${id}|${k}"]`); if (x && x !== document.activeElement) { x.value = val[k](m); x.classList.remove("ruim"); } });
    const M = doEd(m.id_edital); M.forEach(x => { const e = $(`[data-edparte="${x.id}"]`); if (e) e.innerHTML = parte(x, M); }); const e = $(`[data-edsoma="${m.id_edital}"]`); if (e) e.innerHTML = soma(M); const cp = $("#edtComp"); if (cp) cp.outerHTML = comparar(); const cs = $(".edt-cs"); if (cs) cs.outerHTML = cartoes();
  }
  const criaPlano = () => S.D.temPl && eds().length ? `<section class="bloco pl-cria"><div><h2>Montar os estudos</h2><p>Escolha os editais e eu monto as matérias por peso, aproveitando o que você já viu.</p></div><button type="button" class="btn" data-pl="novo">Criar novo cronograma</button></section>` : "";
  const tela = () => lugar() + (!S.D.temEd && eds().length ? `<p class="bloco edt-av">Por enquanto estes editais estão guardados só neste aparelho. Quando a planilha for atualizada, eles vão para lá sozinhos.</p>` : "") + cartoes() + criaPlano() + comparar() + pontuacao();
  const repinta = () => { if (S.aba === "editais") pintar(); };

  // ------------------------------------------------------------------ receber os arquivos
  async function receber(F) {
    const A = [...F].filter(f => f && f.size); if (!A.length || V.lendo) return; const prontos = [], erros = [];
    for (const f of A) {
      const nome = f.name || "arquivo"; V.lendo = nome; repinta();
      try {
        const pdf = /\.pdf$/i.test(nome) || f.type === "application/pdf"; if (!pdf && !/\.txt$/i.test(nome) && f.type !== "text/plain") { erros.push(`${nome}: use o arquivo em PDF, ou copie e cole o texto.`); continue; }
        const li = pdf ? await L.linhasPDF(new Uint8Array(await f.arrayBuffer()), (n, t) => { const e = $("#edtPasso"); if (e) e.textContent = `${nome}: página ${n} de ${t}`; }) : L.linhasTexto(await f.text()), r = L.ler(li, nome, !pdf);
        if (r.vazio) erros.push(`${nome}: as páginas são fotos, sem texto para ler. Procure o PDF original no site da banca.`); else if (!r.materias.length) erros.push(`${nome}: não achei o conteúdo programático. Copie essa parte e use “Colar o texto”.`); else prontos.push({ ...r, arquivo: nome });
      } catch (e) { console.warn("edital:", e); erros.push(e?.name === "PasswordException" ? `${nome}: o arquivo tem senha.` : !navigator.onLine ? `${nome}: a primeira leitura precisa de internet.` : `${nome}: não consegui abrir este arquivo.`); }
    }
    V.lendo = ""; repinta(); V.espera.push(...prontos); if (erros.length) return avisar(erros); proximo();
  }
  function avisar(E) { janela(`${topoJ("Não deu para ler")}<ul class="edt-er">${E.map(e => `<li>${esc(e)}</li>`).join("")}</ul><div class="jp"><span></span><button type="button" class="btn" data-edt="segue">Entendi</button></div>`); }
  function proximo() { const r = V.espera.shift(); if (r) conferir(r); }
  function colar() {
    janela(`<form autocomplete="off">${topoJ("Colar o texto do edital")}${cpo("Nome", `<input name="nome" required maxlength="80" placeholder="Ex.: BNB">`)}${cpo("Conteúdo programático, com o nome das matérias", `<textarea name="txt" rows="10" required></textarea>`)}<p class="erro" id="eJ" role="alert"></p><div class="jp"><span></span><button type="button" class="btn ghost" data-fecha>Cancelar</button><button type="submit" class="btn">Separar matérias</button></div></form>`);
    $("#caixa").onsubmit = e => { e.preventDefault(); const F = new FormData(e.target), r = L.ler(L.linhasTexto(F.get("txt")), "", true); if (!r.materias.length) { $("#eJ").textContent = "Não achei nenhuma matéria. Deixe o nome de cada matéria em uma linha, seguido dos tópicos."; return; } conferir({ ...r, nome: String(F.get("nome")).trim(), arquivo: "texto colado" }); };
  }
  /** Mesma janela para conferir um edital novo (r) e para editar um já salvo (e). */
  function conferir(r, e) {
    const M = e ? doEd(e.id).map(m => ({ ...m, topicos: tops(m) })) : r.materias, op = new Map(); eds().filter(x => x.id !== e?.id).forEach(x => doEd(x.id).forEach(m => { const k = m.junto || L.chave(m.nome); if (!op.has(k)) op.set(k, `${m.nome} (${x.nome})`); })); mats().forEach(m => { const k = L.chave(m.nome); if (!op.has(k)) op.set(k, `${m.nome} (meu site)`); }); let g = null;
    const sel = (m, i) => { const J = m.junto || ""; return `<select name="j${i}" aria-label="É a mesma matéria que"><option value="">Igual a: automático</option><option value="so-${m.id || uuid()}" ${J.startsWith("so-") ? "selected" : ""}>Nenhuma, é separada</option>${[...op].map(([k, n]) => `<option value="${esc(k)}" ${J === k ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`; };
    janela(`<form autocomplete="off" class="edt-f">${topoJ(e ? "Editar edital" : "Confira o edital")}${e ? "" : `<p class="mut">${esc(r.arquivo)}: encontrei ${pl(M.length, "matéria", "matérias")}. Desmarque o que for de outro cargo e corrija o que precisar.</p>`}<div class="d2">${cpo("Nome", `<input name="nome" required maxlength="80" value="${esc(e ? e.nome : r.nome)}">`)}${cpo("Dia da prova (se já souber)", `<input type="date" name="prova" value="${esc(e ? e.prova : (r.datas || []).find(x => P.ehProva(x.t))?.d)}">`)}</div>${!e && r.datas?.length ? `<details class="pv-foi"><summary>Achei ${pl(r.datas.length, "data", "datas")} para a agenda</summary><ul class="edt-er">${r.datas.map(x => `<li><b>${dma(x.d)}${x.ate ? " a " + dma(x.ate) : ""}</b> ${esc(x.t)}</li>`).join("")}</ul></details>` : ""}
      <div class="edt-ms">${M.map((m, i) => { let h = ""; if (m.grupo !== g) { g = m.grupo; if (g) h = `<h3>${esc(g)}</h3>`; } const n = m.topicos.filter(t => !t.g).length; return `${h}<div class="edt-m"><label class="ck"><input type="checkbox" name="u${i}" checked aria-label="Usar ${esc(m.nome)}"></label><input name="n${i}" maxlength="200" aria-label="Matéria" value="${esc(m.nome)}"><label class="edt-k">Questões<input name="q${i}" inputmode="numeric" maxlength="3" value="${m.questoes ?? ""}"></label><label class="edt-k">Peso<input name="p${i}" inputmode="decimal" maxlength="5" value="${dec(m.peso || 1)}"></label>${sel(m, i)}<details><summary>${pl(n, "tópico", "tópicos")}</summary><ul>${m.topicos.map(t => `<li class="${t.g ? "g" : ""}">${esc(t.n ? t.n + ". " : "")}${esc(t.t)}</li>`).join("")}</ul></details></div>`; }).join("")}</div>
      <p class="erro" id="eJ" role="alert"></p><div class="jp">${e ? `<button type="button" class="btn perigo" data-apaga>Apagar edital</button>` : ""}<span></span><button type="button" class="btn ghost" data-edt="cancela">Cancelar</button><button type="submit" class="btn">Salvar</button></div></form>`); $("#caixa").classList.add("larga");
    $("#caixa").onclick = ev => { const b = ev.target.closest("[data-apaga]"); if (b) certeza(b, "Toque de novo para apagar", () => { P.apagar("est_editais", e.id); fechar(); pintar(); toast("Edital apagado."); }); };
    $("#caixa").onsubmit = ev => {
      ev.preventDefault(); const F = Object.fromEntries(new FormData(ev.target)), er = t => { $("#eJ").textContent = t; }, nome = F.nome.trim(), R = []; if (!nome) return er("Dê um nome para o edital."); if (S.D.editais.some(x => x.id !== e?.id && P.sem(x.nome) === P.sem(nome))) return er("Já existe um edital com esse nome. Mude o nome ou apague o antigo.");
      for (let i = 0; i < M.length; i++) { if (!F["u" + i]) continue; const n = F["n" + i].trim(), q = F["q" + i].trim(), p = Number((F["p" + i].trim() || "1").replace(",", ".")); if (!n) return er("Há uma matéria sem nome."); if (q && !/^\d+$/.test(q)) return er(`${n}: questões só com números.`); if (!(p > 0 && p <= 99)) return er(`${n}: confira o peso.`); R.push({ i, nome: n, questoes: q ? Number(q) : null, peso: p, junto: F["j" + i] }); }
      if (!R.length) return er("Deixe pelo menos uma matéria marcada.");
      if (e) {
        const c = { nome, prova: F.prova }; if (c.nome !== e.nome || c.prova !== (e.prova || "")) mudar("est_editais", e, c);
        M.forEach((m, i) => { const n = R.find(x => x.i === i), at = S.D.edmats.find(x => x.id === m.id); if (!at) return; if (!n) { if (!PL.ehProprio(e.id)) return P.apagar("est_edital_materias", m.id); if (at.questoes !== 0) mudar("est_edital_materias", at, { questoes: 0 }); return; }   // edital feito das matérias: tirar = não cai na prova
          const c2 = {}; ["nome", "questoes", "peso", "junto"].forEach(k => { if ((n[k] ?? "") !== (at[k] ?? "")) c2[k] = n[k]; }); if (Object.keys(c2).length) mudar("est_edital_materias", at, c2); });
      } else {
        const ed = { id: uuid(), nome, arquivo: r.arquivo, prova: F.prova, datas: JSON.stringify(r.datas || []), regras: JSON.stringify(r.regras || {}), ordem: Math.max(0, ...S.D.editais.map(x => x.ordem || 0)) + 1 }, Ms = [];
        for (const x of R) { const m = M[x.i], t = JSON.stringify(m.topicos); if (t.length > 44000) return er(`${x.nome}: tem texto demais para uma matéria só. Desmarque e cole essa parte separada.`); Ms.push({ id: uuid(), id_edital: ed.id, ordem: x.i + 1, grupo: m.grupo, nome: x.nome, questoes: x.questoes, peso: x.peso, topicos: t, junto: x.junto }); }
        S.D.editais.push(ed); S.D.edmats.push(...Ms); gravar("est_importar", { dados: { est_editais: [ed], est_edital_materias: Ms } });
      }
      fechar(); S.aba = "editais"; pintar(); toast(e ? "Salvo." : `${nome} salvo com ${pl(R.length, "matéria", "matérias")}.`);
    };
  }

  // ------------------------------------------------------------------ toques e arrastar arquivos
  document.addEventListener("click", ev => {
    const b = ev.target.closest("[data-edt]"); if (!b || !S.D) return; const id = b.dataset.id;
    ({ escolher: () => $("#edtArq").click(), colar, segue: () => { fechar(); }, cancela: () => fechar(), editar: () => conferir(null, S.D.editais.find(e => e.id === id)), filtro: () => { V.filtro = id; pintar(); }, abre: () => { V.abertos.has(id) ? V.abertos.delete(id) : V.abertos.add(id); pintar(); $$('[data-edt="abre"]').find(x => x.dataset.id === id)?.focus({ preventScroll: true }); } })[b.dataset.edt]?.();
  });
  new MutationObserver(() => { if ($("#modal").hidden && V.espera.length) proximo(); }).observe($("#modal"), { attributes: true, attributeFilter: ["hidden"] });   // vários arquivos: fechou um, abre o próximo
  document.addEventListener("focusin", ev => { if (ev.target.matches?.("[data-edq],[data-edr]")) { const i = ev.target; setTimeout(() => { if (document.activeElement === i) i.select(); }, 0); } });   // digitar troca o número, não emenda
  document.addEventListener("keydown", ev => { if (ev.key !== "Enter" || !ev.target.matches?.("[data-edq]")) return; ev.preventDefault(); const L = $$("[data-edq]"), c = ev.target.dataset.edq.split("|")[1], x = L.slice(L.indexOf(ev.target) + 1).find(y => y.dataset.edq.endsWith("|" + c)); x ? (x.focus(), x.select()) : ev.target.blur(); });
  document.addEventListener("change", ev => { if (ev.target.dataset?.edq) return anotar(ev.target); if (ev.target.dataset?.edr) return anotarMin(ev.target); if (ev.target.id === "edtArq") { const F = [...ev.target.files]; ev.target.value = ""; receber(F); } });
  const arq = e => S.aba === "editais" && S.D && [...(e.dataTransfer?.types || [])].includes("Files");
  document.addEventListener("dragover", e => { if (!arq(e)) return; e.preventDefault(); $("#edtSolta")?.classList.add("em"); }); document.addEventListener("dragleave", e => { if (!e.relatedTarget) $("#edtSolta")?.classList.remove("em"); });
  document.addEventListener("drop", e => { if (!arq(e)) return; e.preventDefault(); $("#edtSolta")?.classList.remove("em"); if (!$("#modal").hidden || document.documentElement.classList.contains("travada")) return; receber(e.dataTransfer.files); });
  return { tela, pontuacao };
};
