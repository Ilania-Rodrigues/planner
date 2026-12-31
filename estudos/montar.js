/* Monta um cronograma novo a partir dos editais: junta o que se repete, separa os assuntos e acha o que já existe nos outros cronogramas.
   Funções puras (não gravam nada). O dicionário CONCEITOS diz que "Emprego das classes de palavras" e "Substantivo" são o mesmo conteúdo. Conteúdo novo que não ligar direito: acrescente aqui. */
"use strict";
(() => {
  const L = window.LEITOR, sem = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase(), PORT = ["portugues"], EXATAS = ["logica", "matematica", "matfin"];
  const CLASSES = ["substantivo", "adjetivo", "artigo", "numeral", "pronome", "verbo", "adverbio", "preposicao", "conjuncao"];
  // [conceito, expressão, matérias em que vale (vazio = todas)]
  const CONCEITOS = [
    ["interpretacao", /interpretac.*text|compreens.*text/, PORT], ["tipologia", /tipologia|tipos? (e generos )?textua|generos textuais/, PORT], ["ortografia", /ortograf/, PORT], ["acentuacao", /acentuac/, PORT], ["crase", /\bcrase/, PORT],
    ["substantivo", /^substantivo|: .*substantivo,/, PORT], ["adjetivo", /^adjetivo|substantivo, adjetivo/, PORT], ["artigo", /^artigo/, PORT], ["numeral", /\bnumeral/, PORT], ["pronome", /^pronomes? |\bpronome,/, PORT], ["verbo", /^verbos?$|tempos e modos|conjugacao verbal|, verbo,/, PORT], ["adverbio", /adverbio/, PORT], ["preposicao", /preposic/, PORT], ["conjuncao", /conjunc/, PORT],
    ["vozes", /vozes (verbais|do verbo)/, PORT], ["coesao", /coesao|coerencia|sequenciacao textual|conectores/, PORT], ["coordenacao", /relacoes de coordena|coordenada|cordenada/, PORT], ["subordinacao", /relacoes de subordina|subordinada/, PORT],
    ["concordancia-verbal", /concordancia (nominal e )?verbal/, PORT], ["concordancia-nominal", /concordancia (verbal e )?nominal/, PORT], ["regencia-verbal", /regencia (nominal e )?verbal/, PORT], ["regencia-nominal", /regencia (verbal e )?nominal/, PORT], ["pontuacao", /pontuac/, PORT], ["colocacao", /colocac.*pron/, PORT], ["significacao", /significac|sinonim|antonim|sentido proprio|figurado/, PORT],
    ["proposicoes", /proposicoes simples|logic[ao] propo?r?[cs]ional|sentencial|: proposicoes$|^proposicoes$/, EXATAS], ["conectivos", /conectivos/, EXATAS], ["tabela-verdade", /tabelas?[ -]verdade/, EXATAS], ["tautologia", /tautolog|contingencia/, EXATAS], ["equivalencia", /equivalencias?(?! (de capita|financeira))/, EXATAS], ["negacao", /negac|de morgan/, EXATAS], ["argumentacao", /argumenta/, EXATAS], ["diagramas", /diagramas? logic/, EXATAS], ["primeira-ordem", /(primeira|1.) ordem|quantificador/, EXATAS],
    ["sequencias", /sequencias/, EXATAS], ["contagem", /contagem|multiplicativ|principios fundamentais/, EXATAS], ["arranjo", /arranjo/, EXATAS], ["combinacao", /comb[iu]na?c(ao|oes)|combunac/, EXATAS], ["permutacao", /permuta/, EXATAS], ["probabilidade", /probabilidade/, EXATAS], ["conjuntos", /conjuntos/, EXATAS], ["venn", /venn/, EXATAS], ["estatistica", /\bmedias?\b|\bmoda\b|mediana|dispersao/, EXATAS], ["graficos", /graficos e tabelas/, EXATAS],
    ["equacoes", /equacoes/, EXATAS], ["progressoes", /progress/, EXATAS], ["medidas", /sistemas?( legal)? de medidas/, EXATAS], ["razao", /\brazao|\brazoes/, EXATAS], ["proporcao", /grandezas|divisao proporcional/, EXATAS], ["regra-de-tres", /regra de tres/, EXATAS], ["porcentagem", /porcent/, EXATAS], ["mmc", /\bmmc\b|\bmdc\b/, EXATAS], ["divisibilidade", /divisibilidade|multiplos/, EXATAS], ["figuras", /figuras planas/, EXATAS],
    ["juros-simples", /juros simples/, EXATAS], ["juros-compostos", /juros compostos/, EXATAS], ["taxas", /taxas (nomina|proporcion|equivalen)/, EXATAS], ["capitalizacao", /capitalizacao/, EXATAS], ["equivalencia-de-capitais", /equivalencia (de capita|financeira)/, EXATAS], ["fluxo-de-caixa", /fluxos? de caixa/, EXATAS], ["desconto-simples", /descontos? simples/, EXATAS], ["desconto-composto", /descontos?( simples e)? compostos?/, EXATAS], ["sac", /\bsac\b/, EXATAS], ["price", /price/, EXATAS], ["sam", /\bsam\b/, EXATAS], ["investimentos", /\bvpl\b|\btir\b|payback/, EXATAS], ["inflacao", /inflacao/, EXATAS],
    ["sistemas-operacionais", /sistemas? operaciona/], ["office", /planilhas|editor(es)? de texto/], ["internet", /\binternet\b(?! banking)(?!\s*\))|navegador/], ["email", /correio eletr/], ["seguranca-da-informacao", /(conceitos|fundamentos|objetivos|mecanismos)\b.{0,60}seguranca da informacao|seguranca da informacao: fundamentos|e seguranca da informacao$/], ["protecao", /firewall/], ["backup", /backup/], ["criptografia", /criptografia/], ["ameacas", /\bmalware|phishing/], ["lgpd", /lgpd|13\.?709/],
    ["etica-e-moral", /etica e moral|etica, moral/], ["valores", /etica, principios e valores|valores e virtudes/], ["atos-administrativos", /\batos administrativos/], ["licitacoes", /14\.?133|licitac|compras e contratos|compras e contratac/], ["administracao-direta-e-indireta", /administracao direta|descentralizacao; desconcentracao/], ["arquivo", /arquivologia|gestao de documentos|arquivamento de documentos/], ["atendimento", /atendimento ao (publico|cidadao)/], ["materiais", /administracao de materiais: receb/], ["redacao-oficial", /redacao oficial/], ["improbidade", /8\.?429|improbidade/], ["regime-disciplinar", /regime disciplinar/]
  ];
  function conceitos(texto, materia) { const s = sem(texto), k = L.chave(materia || ""), R = CONCEITOS.filter(c => (!c[2] || c[2].includes(k)) && c[1].test(s)).map(c => c[0]); if (PORT.includes(k) && /classes? (de palavras|gram)/.test(s)) R.push(...CLASSES); return [...new Set(R)]; }
  const dentro = (A, B) => A.length > 0 && A.every(x => B.includes(x));
  const nomeLimpo = n => String(n).replace(/\s*[-–(]?\s*n[ií]vel\s+(de\s+)?(m[eé]dio|t[eé]cnico|superior|fundamental).*$/i, "").trim() || n;
  /** Tópico enorme (várias frases) vira um assunto por frase; o começo, antes dos dois-pontos, vira o grupo. */
  function partir(t, grupo) {
    const k = t.indexOf(":"), cab = k > 0 && k < 110 ? t.slice(0, k).trim() : "", corpo = cab ? t.slice(k + 1).trim() : t, P = corpo.split(/\.\s+(?=[A-ZÀ-Ý])/).map(x => x.trim()).filter(Boolean); if (cab && t.length > 260 && P.length >= 3) return P.map(x => ({ t: x, grupo: cab }));
    const Q = corpo.split(/;\s+(?:e\s+)?/).map(x => x.trim()).filter(Boolean); if (cab && t.length > 200 && Q.length >= 3) return Q.map(x => ({ t: x[0].toUpperCase() + x.slice(1), grupo: cab })); return [{ t, grupo }];
  }
  /** editais: [{ id, nome, materias: [{ nome, questoes, peso, junto, topicos }] }]. Devolve as matérias da mais pesada para a mais leve: [{ nome, parte, cai: [ids], assuntos: [{ titulo, grupo, cai, inclui, c, w }] }] */
  function montar(editais) {
    const G = [], tot = {}; editais.forEach(e => { tot[e.id] = e.materias.every(m => m.questoes != null) ? e.materias.reduce((n, m) => n + m.questoes * (m.peso || 1), 0) : 0; });
    editais.forEach(e => e.materias.forEach(m => {
      const k = m.junto || L.chave(nomeLimpo(m.nome)); let g = G.find(x => m.junto ? x.k === k : L.mesma(x.k, k)); if (!g) G.push(g = { k, nome: nomeLimpo(m.nome), parte: 0, cai: [], assuntos: [] }); if (!g.cai.includes(e.id)) g.cai.push(e.id);
      g.parte += (tot[e.id] ? m.questoes * (m.peso || 1) / tot[e.id] : 1 / e.materias.length) / editais.length; let grupo = "";
      m.topicos.forEach(t => { if (t.g) { grupo = t.t; return; } partir(t.t, grupo).forEach(x => g.assuntos.push({ titulo: x.t, grupo: x.grupo, cai: [e.id], inclui: [], c: conceitos(x.t, m.nome), w: L.palavras(x.t), mat: g })); });
    }));
    G.sort((a, b) => b.parte - a.parte);
    // o que se repete entre editais fica uma vez só: o assunto menor entra no maior, se tudo dele já estiver lá
    const T = G.flatMap(g => g.assuntos), fora = new Set(), junta = (a, b) => { fora.add(b); if (sem(a.titulo) !== sem(b.titulo)) a.inclui.push(b.titulo, ...b.inclui); b.cai.forEach(i => { if (!a.cai.includes(i)) a.cai.push(i); }); };
    T.forEach(a => T.forEach(b => { if (a === b || fora.has(a) || fora.has(b) || a.cai.some(i => b.cai.includes(i)) && !b.cai.every(i => a.cai.includes(i) && a.cai.length > 1)) return; const perto = a.mat === b.mat; if (dentro(b.c, a.c) && (perto || a.c.length === b.c.length) && (a.c.length > b.c.length || a.titulo.length >= b.titulo.length)) return junta(a, b); if (!a.c.length && !b.c.length && a.titulo.length >= b.titulo.length && perto && L.parecidos(a.w, b.w, false)) junta(a, b); }));
    G.forEach(g => { g.assuntos = g.assuntos.filter(a => !fora.has(a)); g.cai = [...new Set([...g.cai, ...g.assuntos.flatMap(a => a.cai)])]; }); return G.filter(g => g.assuntos.length);
  }
  /** Para cada assunto novo, os que já existem e fazem parte dele. antigos: [{ ref, titulo, grupo, materia, p }], p = cronograma. inteiro = tudo do assunto novo já está coberto; se não, é "só uma parte".
      grupos = os que cobrem tudo sozinhos, um grupo por cronograma. maior = quando não há igual, os antigos que incluem este (Regência inclui Regência Verbal). */
  function ligar(G, antigos) {
    const V = antigos.map(a => { let c = conceitos(a.titulo, a.materia); if (!c.length && a.grupo && L.chave(a.materia) === "matfin") { const d = conceitos(a.grupo, a.materia); if (d.length === 1) c = d; } return { a, c, w: L.palavras(a.titulo), k: L.chave(a.materia) }; });
    G.forEach(g => g.assuntos.forEach(n => {
      let R = n.c.length ? V.filter(v => dentro(v.c, n.c)) : [], tem = new Set(R.flatMap(v => v.c)), inteiro = R.length > 0 && n.c.every(x => tem.has(x));
      if (!R.length && !n.c.length) { R = V.filter(v => !v.c.length && L.parecidos(n.w, v.w, false) && L.mesma(v.k, g.k)); inteiro = R.length > 0 && n.w.filter(x => R.some(v => v.w.includes(x))).length / Math.max(1, n.w.length) >= .7; }
      const G0 = {}; R.forEach(v => (G0[v.a.p || ""] ||= []).push(v)); const cobre = X => n.c.length ? n.c.every(x => X.some(v => v.c.includes(x))) : n.w.filter(x => X.some(v => v.w.includes(x))).length / Math.max(1, n.w.length) >= .7;
      n.liga = R.map(v => v.a); n.inteiro = inteiro; n.grupos = inteiro ? Object.values(G0).filter(cobre).map(X => X.map(v => v.a)) : []; n.maior = !inteiro && n.c.length ? V.filter(v => v.c.length > n.c.length && dentro(n.c, v.c)).map(v => v.a) : [];
    })); return G;
  }
  /** Fila do ciclo: da mais pesada para a mais leve; a que pesa bem mais que a média aparece 2 ou 3 vezes, espalhada. */
  function fila(G) { const m = 1 / G.length, R = []; G.forEach((g, i) => { const n = Math.max(1, Math.min(3, Math.round(g.parte / m))); for (let j = 0; j < n; j++) R.push({ p: (j + i / G.length) / n, i, nome: g.nome }); }); R.sort((a, b) => a.p - b.p || a.i - b.i); const S = R.map(x => x.nome); for (let i = 1; i < S.length - 1; i++) if (S[i] === S[i - 1]) [S[i], S[i + 1]] = [S[i + 1], S[i]]; return S; }
  window.MONTAR = { montar, ligar, fila, conceitos, partir, nomeLimpo };
})();
