/* Lê um edital e separa matérias, questões e tópicos; e compara editais. Funções puras: não gravam nada e não mandam o arquivo para lugar nenhum.
   O PDF é aberto no próprio aparelho com a biblioteca pdf.js (pasta pdf/, licença Apache 2.0), carregada só quando precisa. */
"use strict";
(() => {
  const sem = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase(), limpo = s => String(s || "").replace(/\s+/g, " ").trim();
  // ------------------------------------------------------------------ abrir o arquivo
  async function linhasPDF(dados, passo) {
    const base = new URL("pdf/", document.baseURI).href, L = await import(base + "pdf.min.mjs"); L.GlobalWorkerOptions.workerSrc = base + "pdf.worker.min.mjs";
    const d = await L.getDocument({ data: dados, isEvalSupported: false, useSystemFonts: true }).promise, P = [];
    try {
      for (let n = 1; n <= d.numPages; n++) {
        const c = await (await d.getPage(n)).getTextContent(), R = []; let a = null;
        for (const t of c.items) {
          if (t.str === undefined) continue; const x = t.transform[4], y = t.transform[5]; if (!t.str.trim()) { if (a && t.str && Math.abs(a.y - y) < 3) a.s += " "; continue; }
          if (a && Math.abs(a.y - y) < 3) a.s += (x - a.fim > 1 && !/\s$/.test(a.s) ? " " : "") + t.str; else { a = { y, s: t.str }; R.push(a); } a.fim = x + t.width;
        }
        P.push(R.map(r => limpo(r.s)).filter(Boolean)); passo?.(n, d.numPages);
      }
    } finally { d.destroy?.(); }
    return semRepetidas(P);
  }
  /** Tira o cabeçalho e o rodapé, que se repetem em quase toda página, e os números de página. */
  function semRepetidas(P) {
    const C = {}, k = s => sem(s).replace(/\d+/g, "#"); P.forEach(p => new Set(p.map(k)).forEach(x => { C[x] = (C[x] || 0) + 1; })); const lim = Math.max(3, P.length * .4);
    return P.flatMap(p => p.filter((s, i) => !(C[k(s)] >= lim && (i < 5 || i >= p.length - 4)) && !(/^(p[áa]gina\s*)?\d{1,3}(\s*(de|\/)\s*\d{1,3})?$/i.test(s) && (i < 2 || i >= p.length - 2))));
  }
  const linhasTexto = t => String(t || "").split(/\r?\n/).map(limpo).filter(Boolean);

  // ------------------------------------------------------------------ achar matérias e tópicos
  const GRUPO = /^(m[oó]dulo|conhecimentos? (gerais|geral|b[aá]sicos?|comuns|espec[ií]ficos?)|cargos?\b|n[ií]vel|provas?\b|parte|bloco|eixo|grupo|[aá]rea\b|disciplinas?$|para (todos|os cargos)|comum a)/i;
  const LIGA = /(\b(E|DE|DA|DO|DAS|DOS|EM|NA|NO|À|AO|COM|PARA)|[,\-–/])$/, PROG = /(conte[uú]dos? program[aá]ticos?|objetos? de avalia[cç][aã]o|programas? das? (provas?|disciplinas?|mat[eé]rias?))/i;
  const CONHECE = /^(no[cç][oõ]es (b[aá]sicas )?de )?(l[ií]ngua (portuguesa|inglesa)|portugu[eê]s|ingl[eê]s|racioc[ií]nio l[oó]gico[\wÀ-ÿ\s\-]{0,30}|matem[aá]tica( financeira| e racioc[ií]nio l[oó]gico)?|inform[aá]tica|tecnologia da informa[cç][aã]o[\wÀ-ÿ\s]{0,30}|conhecimentos banc[aá]rios|atualidades[\wÀ-ÿ\s]{0,30}|direito (constitucional|administrativo|penal|civil)|[eé]tica[\wÀ-ÿ\s]{0,30}|legisla[cç][aã]o[\wÀ-ÿ\s]{0,40}|vendas e negocia[cç][aã]o|reda[cç][aã]o|contabilidade|economia|estat[ií]stica|arquivologia)\s*(:|$)/i;
  const letras = s => s.replace(/[^A-Za-zÀ-ÿ]/g, ""), caixaAlta = s => { const l = letras(s); return l.length >= 4 && l === l.toUpperCase(); };
  /** "LÍNGUA PORTUGUESA: 1. ..." no meio de uma linha vai para a linha de baixo. */
  const quebrar = L => L.flatMap(s => s.replace(/([.;:]\s+)((?:[A-ZÀ-Ý][A-ZÀ-Ý\-]*[\s,]+){1,14}[A-ZÀ-Ý\-]{3,}\s*:|[A-ZÀ-Ý]{10,}\s*:)/g, "$1\n$2").split("\n").map(limpo).filter(Boolean));
  function secao(L) {
    const ini = L.map((s, i) => PROG.test(s) && s.length < 130 && (/^anexo/i.test(s) || caixaAlta(s) || /^\d*[\d.]*\s*(d[aeo]s? )?(conte[uú]dos? prog|objetos? de aval)/i.test(s)) ? i : -1).filter(i => i >= 0); let bom = null;
    ini.forEach(i => { let f = L.findIndex((s, j) => j > i && /^anexo\s+([ivxl]+|\d+)\b/i.test(s) && caixaAlta(s) && !PROG.test(s)); if (f < 0) f = L.length; const M = separar(L.slice(i + 1, f)), n = M.reduce((t, m) => t + m.topicos.length, 0); if (!bom || n > bom.n) bom = { n, M }; });
    return bom?.n ? bom.M : null;
  }
  function separar(L0) {
    const L = quebrar(L0), corta = s => { const i = s.indexOf(":"); return i > 0 && caixaAlta(s.slice(0, i)) && i < 125 && letras(s.slice(0, i)).length >= 6 ? [s.slice(0, i), s.slice(i + 1)] : null; };
    const altas = L.filter(s => (corta(s) && !GRUPO.test(s)) || (caixaAlta(s) && !GRUPO.test(s) && letras(s).length >= 6 && !/[.;]$/.test(s))).length, mista = altas < 2, M = []; let grupo = "", m = null, abre = false;   // abre: título ainda sem texto
    const nova = n => { m = { nome: limpo(n).replace(/^(\d+[\d.]*|[IVX]+)\s*[.)\-–]+\s*/, "").replace(/[\s:.\-–]+$/, ""), grupo, txt: [] }; M.push(m); abre = true; };
    L.forEach((s, i) => {
      const ant = L[i - 1] || "", c = corta(s), fimFrase = !i || abre || !m || /[.:;]$/.test(ant) || GRUPO.test(ant);
      if (caixaAlta((c || [s])[0]) && GRUPO.test(s.replace(/^[\d.]+\s*/, "")) && fimFrase) { grupo = limpo((c || [s])[0]); m = null; abre = false; if (c && limpo(c[1])) { if (caixaAlta(c[1])) grupo += ": " + limpo(c[1]); else { nova(c[0]); m.txt.push(c[1]); abre = false; } } return; }
      if (abre && m && !m.txt.length && !m.pontos && (LIGA.test(ant) || /^(E|DE|DA|DO|DAS|DOS)\s/.test(s)) && caixaAlta((c || [s])[0])) { m.nome = limpo(m.nome + " " + (c || [s])[0]).replace(/[\s:.]+$/, ""); if (c) { m.pontos = true; if (limpo(c[1])) { m.txt.push(c[1]); abre = false; } } return; }
      if (c && fimFrase) { nova(c[0]); m.pontos = true; if (limpo(c[1])) { m.txt.push(c[1]); abre = false; } return; }
      if (!c && caixaAlta(s) && letras(s).length >= 6 && s.length < 125 && !/[.;]$/.test(s) && fimFrase) return nova(s);
      if (mista && CONHECE.test(s) && fimFrase) { const k = s.indexOf(":"); nova(k > 0 ? s.slice(0, k) : s); if (k > 0 && limpo(s.slice(k + 1))) { m.txt.push(s.slice(k + 1)); abre = false; } return; }
      if (!m) { if (!grupo) return; nova(grupo); } m.txt.push(s); abre = false;
    });
    return M.map(x => ({ nome: titulo(x.nome), grupo: titulo(x.grupo), topicos: topicos(x.txt) })).filter(x => x.topicos.length);
  }
  /** MAIÚSCULAS viram "Assim", com as palavrinhas em minúsculas. Siglas curtas conhecidas ficam. */
  const titulo = s => { s = limpo(s); if (!s || !caixaAlta(s)) return s; const t = s.toLowerCase().replace(/(^|[\s(\-–/:])([a-zà-ÿ]+)/g, (_, a, w) => a + (/^(e|de|da|do|das|dos|em|na|no|nas|nos|a|à|ao|com|para|por|o|as|os)$/.test(w) ? w : /^(i|ii|iii|iv|v|vi|sql|lgpd|bnb|ti|sus|bb)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))); return t[0].toUpperCase() + t.slice(1); };
  /** Separa pelos números (1, 1.1, 2...), conferindo a sequência: "Lei 8.112" ou "Windows 10" não viram tópico. Sem números, separa por marcador, ponto e vírgula ou ponto. */
  function topicos(T) {
    const s = T.reduce((a, l) => a + (/[A-Za-zÀ-ÿ]-$/.test(a) ? "" : " ") + l, "").replace(/\s+/g, " ").trim(), R = [], re = /(^|\s)(\d{1,2}(?:\.\d{1,2}){0,3})\s*(?:[.)]|\s[-–]|[-–](?=\s))?\s*(?=[A-Za-zÀ-ÿ“"(])/g; let u = null, x;
    const segue = (n, antes) => { const p = n.split(".").map(Number), fr = !antes || /[.;:)]$/.test(antes); if (p.some(v => !v)) return false; if (!u) return p.every(v => v === 1) && (!antes || /[:.;]$/.test(antes) || antes.length < 90); if (n === "1") return fr; if (p.length > u.length + 1) return false; const k = p.findIndex((v, i) => v !== u[i]); if (k < 0) return false; if (k >= u.length) return p.length === u.length + 1 && p[k] === 1; const d = p[k] - u[k]; return d >= 1 && d <= (fr ? p.length > 1 ? 9 : 3 : 1) && p.slice(k + 1).every(v => v === 1) && (fr || p.length > 1 || /^[A-ZÀ-Ý“"(]/.test(s.slice(re.lastIndex))); };
    while (x = re.exec(s)) { const antes = s.slice(0, x.index).trim(); if (segue(x[2], antes) && (/^[A-ZÀ-Ý“"(]/.test(s.slice(re.lastIndex)) || !antes || /[.;:]$/.test(antes))) { R.push({ n: x[2], de: re.lastIndex, ini: x.index }); u = x[2].split(".").map(Number); } else re.lastIndex = x.index + x[1].length + x[2].length; }
    const tira = t => limpo(t).replace(/^[•▪●○◦·\-–]\s*/, "").replace(/[\s.;]+$/, "");
    if (R.length < 2) { const m = /[•▪●◦]/.test(s) ? s.split(/[•▪●◦]/) : (s.match(/;/g) || []).length >= 2 ? s.split(/;|\.\s+(?=[A-ZÀ-Ý])/) : s.split(/\.\s+(?=[A-ZÀ-Ý])/); return m.map(t => ({ n: "", t: tira(t.replace(/^\s*\d+\s*[.)\-–]+\s*/, "")) })).filter(o => letras(o.t).length > 2); }
    const F = [], cab = tira(s.slice(0, R[0].ini)).replace(/:$/, ""); if (letras(cab).length > 2) F.push({ n: "", t: cab, g: 1 });
    R.forEach((r, i) => {
      const q = R[i + 1]; let t = s.slice(r.de, q ? q.ini : undefined), sub = ""; if (q && q.n === "1") { const k = /[.;]\s+([^.;]{4,90}):\s*$/.exec(t); if (k) { sub = k[1]; t = t.slice(0, k.index); } }
      const o = { n: r.n, t: tira(t) }; if (q && q.n.startsWith(r.n + ".")) o.g = 1; if (o.t) F.push(o); if (sub) F.push({ n: "", t: limpo(sub), g: 1 });
    }); return F;
  }

  // ------------------------------------------------------------------ questões, peso e nome
  function questoes(L, M) {
    const N = L.map(s => { const m = /^(.{4,110}?)[\s.:–\-]+(\d{1,3})(?:\s+(\d+(?:[.,]\d+)?))?(?:\s+(\d+(?:[.,]\d+)?))?\s*(?:quest[oõ]es)?$/i.exec(s); return m && { k: palavras(m[1], true), q: Number(m[2]), a: num(m[3]), b: num(m[4]) }; }).filter(x => x && x.q > 0 && x.q <= 150 && x.k.length), P = {}, todo = L.join(" ");
    for (const [k, re] of [["g", /conhecimentos? (?:gerais|b[aá]sicos)[^.]{0,70}?peso\s*(?:de\s*)?(\d+(?:[.,]\d+)?)/i], ["e", /conhecimentos? espec[ií]ficos[^.]{0,70}?peso\s*(?:de\s*)?(\d+(?:[.,]\d+)?)/i]]) { const m = re.exec(todo); if (m) P[k] = num(m[1]); }
    M.forEach(m => {
      const k = palavras(m.nome, true); let bom = null; N.forEach(x => { const i = k.filter(p => x.k.includes(p)).length, v = i / Math.max(k.length, x.k.length); if (v >= .75 && (!bom || v > bom.v)) bom = { v, x }; }); const x = bom?.x;
      m.questoes = x ? x.q : null; m.peso = x?.a && x.b && Math.abs(x.q * x.a - x.b) < .02 ? x.a : (/espec/i.test(m.grupo) ? P.e : /gera|b[aá]sic|comu/i.test(m.grupo) ? P.g : null) || 1;
    });
  }
  const num = s => s == null ? null : Number(String(s).replace(",", "."));
  const ORGAOS = ["Banco Central do Brasil", "Banco do Nordeste", "Caixa Econômica Federal", "Banco do Brasil", "Banco da Amazônia", "Banestes", "Banrisul"];
  function nomeDe(L, arquivo) { const c = sem(L.slice(0, 60).join(" ")), o = ORGAOS.map(n => [c.indexOf(sem(n)), n]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0])[0]; if (o) return o[1]; const p = L.slice(0, 15).find(s => /^(prefeitura|c[aâ]mara|governo|minist[eé]rio|tribunal|universidade|secretaria|instituto|banco)\b/i.test(s) && s.length < 90); return p ? titulo(p) : limpo(String(arquivo || "Edital").replace(/\.\w+$/, "").replace(/[_\-]+/g, " ")).slice(0, 80); }
  /** colado = a pessoa colou só o conteúdo: se não achar o título "conteúdo programático", lê o texto todo. */
  function ler(L, arquivo, colado) { const M = secao(L) || (colado ? separar(L) : null) || []; questoes(L, M); return { nome: nomeDe(L, arquivo), materias: M, vazio: !M.length && letras(L.join("")).length < 400 && !colado }; }

  // ------------------------------------------------------------------ comparar
  const PARADAS = new Set("a o e de da do das dos em na no nas nos ao aos com para por que ou se um uma os as sua seu suas seus entre sobre como nº lei n art".split(" ")), VAGAS = new Set("nocao basico basica conceito principio tipo geral gerais fundamento fundamental emprego uso dominio aplicacao caracteristica principal elemento conhecimento introducao forma modo funcao finalidade diferente outro relacao aplicado voltado".split(" "));
  const raiz = w => { w = w.replace(/oes$|aes$/, "ao").replace(/ais$/, "al").replace(/eis$/, "el").replace(/ns$/, "m").replace(/([aeiou])s$/, "$1").replace(/([rz])es$/, "$1"); return w; };
  function palavras(t, tudo) { return [...new Set(sem(t).replace(/[^a-z0-9]+/g, " ").split(" ").filter(w => w.length > 1 && !PARADAS.has(w)).map(raiz).filter(w => tudo || !VAGAS.has(w)).map(w => w.slice(0, 7)))]; }
  const IGUAIS = [["portugues", /portugu/], ["ingles", /ingles/], ["logica", /raciocinio|\blogic/], ["matfin", /matematica financeira/], ["matematica", /matematic/], ["informatica", /informatica|tecnologia|competencias? digita/], ["bancarios", /conhecimentos? bancari/], ["vendas", /vendas|negociacao/], ["mercado", /mercado financeiro/], ["redacao", /redacao|discursiva/], ["etica", /^etica|cidadania/], ["atualidades", /atualidades/]];
  /** Mesma matéria com nomes diferentes ganha a mesma chave ("Letramento em Tecnologia" = "Informática"). */
  function chave(nome) { const s = sem(nome), i = IGUAIS.find(x => x[1].test(s)); return i ? i[0] : palavras(nome).sort().join("-") || s; }
  const mesma = (a, b) => { if (a === b) return true; if (IGUAIS.some(x => x[0] === a || x[0] === b)) return false; const A = a.split("-"), B = b.split("-"), i = A.filter(x => B.includes(x)).length; return i / Math.max(A.length, B.length) >= .67; };
  /** Dois tópicos falam da mesma coisa? perto = estão na mesma matéria (aceita com menos palavras em comum). */
  function parecidos(A, B, perto) { if (!A.length || !B.length) return false; const i = A.filter(x => B.includes(x)).length, m = Math.min(A.length, B.length), M = Math.max(A.length, B.length); if (!i) return false; if (m === 1) return perto && A.concat(B).some(w => w.length >= 5 && A.includes(w) && B.includes(w)); return perto ? i >= 2 && i / m >= .6 || i / M >= .5 : i >= 2 && i / m >= .8 && i / M >= .3; }
  window.LEITOR = { linhasPDF, linhasTexto, ler, topicos, palavras, chave, mesma, parecidos, titulo };
})();
