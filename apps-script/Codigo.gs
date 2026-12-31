/**
 * Planner: banco de dados na planilha e porta de entrada (App da Web) para o site.
 * Este arquivo fica DENTRO da planilha (Extensões > Apps Script). Rode instalar() uma vez.
 */

// Temas criados na instalação. Pode mudar antes de rodar instalar(); depois, edite pelo próprio Planner.
const TEMAS_INICIAIS = ["Trabalho", "Casa", "Saúde", "Estudos", "Pessoal", "Lazer"];

const FUSO = "America/Sao_Paulo", DIAS_HISTORICO = 400;
// colunas de cada aba. t = texto, n = número, b = sim/não. Tudo é gravado como texto simples, para a planilha não "corrigir" datas e horas.
const ABAS = {
  etiquetas: "id:t nome:t junto:t cor:n ordem:n criado_em:t atualizado_em:t espaco:t",
  tarefas: "id:t tipo:t titulo:t notas:t etiquetas:t checklist:t links:t local:t hora:t hora_fim:t ordem:n botao_mais:b botao_menos:b zera:t meta:n repete:t cada:n dias:t modo_mes:t inicio:t ate:t excecoes:t pausada:b prazo:t prazo_fim:t concluida_em:t criado_em:t atualizado_em:t espaco:t choque_ok:t conta:t",
  tarefa_registros: "id:t id_tarefa:t data:t mais:n menos:n feita:b itens:t envios:t criado_em:t atualizado_em:t"
};
// Site de Estudos (pasta estudos/): banco de dados PRÓPRIO, a planilha DB_ESTUDOS. Nunca misturar com a DB_PLANNER.
// O endereço da planilha não é segredo: ela é privada, só a conta da dona abre.
const DB_ESTUDOS = "147RMTCS43U_rQ6gMiEK0tGlbb0YBn-896pDSBFt37gg";
const ABAS_ESTUDOS = {
  // Marcas: "ok", "na" (não se aplica) ou vazio. t/a = total e acertos; rt/ra = reforço; 1, 2 e 3 = fases.
  // id_plano: de qual cronograma (est_planos). Vazio = "plano-base", o primeiro, que já existia antes da coluna. elo: chaves que ligam o mesmo assunto em cronogramas diferentes. cai: editais em que o assunto cai
  est_planos: "id:t nome:t editais:t ordem:n ativo:b ciclo:t volta:n apagado:t criado_em:t atualizado_em:t",
  est_materias: "id:t nome:t ordem:n ciclo:b nota:t criado_em:t atualizado_em:t id_plano:t",
  est_assuntos: "id:t id_materia:t ordem:n grupo:t titulo:t revisao:b material:t semana:t nota:t link:t d1:t teo1:t fla1:t rev1:t que1:t t1:n a1:n rt1:n ra1:n d2:t fla2:t que2:t t2:n a2:n rt2:n ra2:n d3:t fla3:t que3:t t3:n a3:n rt3:n ra3:n criado_em:t atualizado_em:t elo:t cai:t",
  est_simulados: "id:t nome:t data:t itens:t redacao:n criado_em:t atualizado_em:t id_plano:t id_edital:t",
  est_semanas: "id:t inicio:t marcas:t criado_em:t atualizado_em:t id_plano:t",
  // Editais: um registro por edital e um por matéria dele. topicos: lista em JSON. junto: chave escolhida à mão para dizer "é a mesma matéria que"
  est_editais: "id:t nome:t arquivo:t prova:t ordem:n criado_em:t atualizado_em:t datas:t regras:t",
  est_edital_materias: "id:t id_edital:t ordem:n grupo:t nome:t questoes:n peso:n topicos:t junto:t criado_em:t atualizado_em:t"
};
// Site de Flashcards (pasta flashcards/): também tem banco PRÓPRIO, a planilha DB_FLASHCARDS.
const DB_FLASHCARDS = "1qgV7oJGzP0kIpMwrKleYs7MkIPF2nEiCOLkgGmeTEMM";
const ABAS_FLASHCARDS = {
  // id_pai: o baralho de cima (vazio = primeiro nível). Quantos níveis quiser, como no Anki
  fla_baralhos: "id:t id_pai:t nome:t ordem:n novas:n revisoes:n nota:t criado_em:t atualizado_em:t",
  // fase: nova, aprender, revisar ou reaprender. vence: dia (revisar) ou instante (passos de minutos). facil: a "facilidade" do Anki
  fla_cartas: "id:t id_baralho:t ordem:n frente:t verso:t fase:t passos:n vence:t dias:n facil:n lapsos:n vistas:n teimosa:b pausada:b enterrada:t ultima:t criado_em:t atualizado_em:t html:b bandeira:n etiquetas:t",
  fla_respostas: "id:t id_carta:t id_baralho:t dia:t quando:t botao:t fase:t dias:n segundos:n desfeita:b criado_em:t atualizado_em:t antes:n",
  // riscos da caneta guardados num cartão (um registro por cartão; dados em JSON, só números)
  fla_riscos: "id:t id_carta:t dados:t criado_em:t atualizado_em:t",
  // imagens dos cartões (cabem numa célula) e os ajustes das regras (um registro só, em JSON)
  fla_imagens: "id:t nome:t dados:t criado_em:t atualizado_em:t",
  fla_ajustes: "id:t dados:t criado_em:t atualizado_em:t"
};
const VERSAO_ABAS = "8";   // aumente ao acrescentar aba ou coluna em ABAS, ABAS_ESTUDOS ou ABAS_FLASHCARDS
const TODAS = Object.assign({}, ABAS, ABAS_ESTUDOS, ABAS_FLASHCARDS), COLUNAS = Object.keys(TODAS).reduce((o, k) => { o[k] = TODAS[k].split(" ").map(c => { const p = c.split(":"); return { nome: p[0], tipo: p[1] }; }); return o; }, {});

// ------------------------------------------------------------------ instalação e menu da planilha
/** Cria as abas e a chave de acesso. Pode rodar de novo: não apaga nada e não troca a chave. */
function instalar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(); PropertiesService.getScriptProperties().setProperty("PLANILHA", ss.getId());
  Object.keys(ABAS).forEach(nome => {
    const cols = COLUNAS[nome].map(c => c.nome); let sh = ss.getSheetByName(nome); if (!sh) sh = ss.insertSheet(nome);
    if (sh.getMaxColumns() < cols.length) sh.insertColumnsAfter(sh.getMaxColumns(), cols.length - sh.getMaxColumns());
    const tem = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String).filter(String) : [], falta = cols.filter(c => tem.indexOf(c) < 0), cab = tem.concat(falta);
    if (sh.getMaxColumns() < cab.length) sh.insertColumnsAfter(sh.getMaxColumns(), cab.length - sh.getMaxColumns());
    sh.getRange(1, 1, sh.getMaxRows(), cab.length).setNumberFormat("@"); if (falta.length) sh.getRange(1, 1, 1, cab.length).setValues([cab]);
    sh.setFrozenRows(1); sh.getRange(1, 1, 1, cab.length).setFontWeight("bold");
  });
  if (!ler_("etiquetas").length) TEMAS_INICIAIS.forEach((nome, i) => gravarNova_("etiquetas", { id: Utilities.getUuid(), nome: nome, junto: "", ordem: i + 1, espaco: semAcento_(nome) === "trabalho" ? "trabalho" : "pessoal" }));
  separarEspacos_();
  const p = PropertiesService.getScriptProperties(); if (!p.getProperty("CHAVE")) p.setProperty("CHAVE", novaChave_());
  console.log("Pronto. Para escolher a sua senha: volte à planilha, recarregue a página e use o menu Planner > Escolher minha senha.");
}
/** Pessoal ou Trabalho: o que ainda não tem lado ganha um. O tema "Trabalho" (e o que é só dele) vai para Trabalho; o resto é Pessoal. */
const ESPACOS = ["pessoal", "trabalho"], espaco_ = r => r.espaco === "trabalho" ? "trabalho" : "pessoal";
function separarEspacos_() {
  const E = ler_("etiquetas"), raiz = E.filter(x => semAcento_(x.r.nome) === "trabalho").map(x => x.r.id);
  E.filter(x => ESPACOS.indexOf(x.r.espaco) < 0).forEach(x => { x.r.espaco = raiz.indexOf(x.r.id) >= 0 || raiz.indexOf(x.r.junto) >= 0 ? "trabalho" : "pessoal"; gravarLinha_("etiquetas", x.linha, x.r); });
  const lado = {}; E.forEach(x => { lado[x.r.id] = espaco_(x.r); });
  ler_("tarefas").filter(x => ESPACOS.indexOf(x.r.espaco) < 0).forEach(x => { const ids = String(x.r.etiquetas).split(";").filter(i => lado[i]); x.r.espaco = ids.length && ids.every(i => lado[i] === "trabalho") ? "trabalho" : "pessoal"; x.r.etiquetas = ids.filter(i => lado[i] === x.r.espaco).join(";"); gravarLinha_("tarefas", x.linha, x.r); });
}
function onOpen() { SpreadsheetApp.getUi().createMenu("Planner").addItem("Escolher minha senha", "escolherSenha").addItem("Sair de todos os aparelhos", "sairDeTodos").addToUi(); }
/** A dona escolhe a senha aqui. Trocar a senha tira os aparelhos que já estavam dentro. */
function escolherSenha() {
  const ui = SpreadsheetApp.getUi(), p = PropertiesService.getScriptProperties(), tinha = !!p.getProperty("SENHA");
  const r = ui.prompt("Escolher minha senha", "Digite a senha que você quer usar para entrar no Planner (6 letras ou números, no mínimo). Não use a mesma do e-mail ou do banco.", ui.ButtonSet.OK_CANCEL); if (r.getSelectedButton() !== ui.Button.OK) return;
  try { definirSenha_(r.getResponseText()); } catch (e) { ui.alert("Senha não trocada", e.message, ui.ButtonSet.OK); return; }
  ui.alert("Senha salva", tinha ? "Todos os aparelhos vão pedir a senha nova." : "Já pode entrar no Planner com ela.", ui.ButtonSet.OK);
}
function sairDeTodos() {
  const ui = SpreadsheetApp.getUi(); if (ui.alert("Sair de todos os aparelhos?", "Todos vão pedir a senha de novo. Suas tarefas não mudam.", ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  PropertiesService.getScriptProperties().setProperty("CHAVE", novaChave_()); ui.alert("Feito", "Agora é só entrar de novo com a sua senha.", ui.ButtonSet.OK);
}
/** Guarda só o embaralhado da senha, nunca a senha. */
function definirSenha_(s) {
  const n = senha_(s), p = PropertiesService.getScriptProperties(); if (n.length < 6) throw erro_("validacao", "A senha precisa ter pelo menos 6 letras ou números.");
  if (/^(.)\1+$/.test(n) || "01234567890".indexOf(n) >= 0 || "09876543210".indexOf(n) >= 0 || ["planner", "ilania", "ilaniarodrigues", "senha123", "qwerty", "abcdef", "abc123"].indexOf(n) >= 0) throw erro_("validacao", "Essa é fácil demais de adivinhar. Misture uma palavra com números.");
  const sal = Utilities.getUuid(), tinha = !!p.getProperty("SENHA"); p.setProperty("SENHA", sal + "|" + embaralha_(sal, n)); if (tinha || !p.getProperty("CHAVE")) p.setProperty("CHAVE", novaChave_()); CacheService.getScriptCache().remove("erros");
}
const senha_ = s => semAcento_(s).replace(/[\s-]/g, "");   // maiúscula, acento e espaço não importam
function embaralha_(sal, n) { let h = n; for (let i = 0; i < 200; i++) h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sal + h + n).map(b => ((b & 255) + 256).toString(16).slice(1)).join(""); return h; }
/** Senha certa devolve a chave interna do aparelho (longa, a dona nem vê). 10 erros seguidos fecham a porta por 15 minutos; quem já está dentro continua. */
function entrar_(req) {
  const guardada = PropertiesService.getScriptProperties().getProperty("SENHA"); if (!guardada) throw erro_("sem_senha", "Você ainda não escolheu a sua senha. Na planilha: menu Planner > Escolher minha senha.");
  return trava_(() => {
    const c = CacheService.getScriptCache(), n = Number(c.get("erros")) || 0; if (n >= 10) throw erro_("espera", "Muitas tentativas erradas. Espere 15 minutos e tente de novo.");
    const [sal, h] = guardada.split("|"); if (embaralha_(sal, senha_(req.senha)) !== h) { c.put("erros", String(n + 1), 900); throw erro_("senha", "Senha errada."); }
    c.remove("erros"); return { chave: PropertiesService.getScriptProperties().getProperty("CHAVE") };
  });
}
/** 20 letras e números, sem os que confundem (0/o, 1/l/i), em grupos de 5. */
function novaChave_() {
  const L = "abcdefghjkmnpqrstuvwxyz23456789", b = []; while (b.length < 20) Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid()).forEach(x => { const v = x & 255; if (v < 248 && b.length < 20) b.push(L[v % 31]); });
  return b.join("").replace(/(.{5})(?=.)/g, "$1-");
}

/** Cria o que falta (aba ou coluna), uma vez por versão. Assim não é preciso rodar instalar() no computador. Nunca apaga nada. */
function garantirAbas_(banco) {
  // cada banco cuida do seu: um problema na DB_ESTUDOS ou na DB_FLASHCARDS nunca para o Planner
  const K = { est: "VERSAO_ABAS_ESTUDOS", fla: "VERSAO_ABAS_FLASHCARDS" }[banco] || "VERSAO_ABAS", p = PropertiesService.getScriptProperties(); if (p.getProperty(K) === VERSAO_ABAS) return;
  trava_(() => {
    if (p.getProperty(K) === VERSAO_ABAS) return;
    Object.keys({ est: ABAS_ESTUDOS, fla: ABAS_FLASHCARDS }[banco] || ABAS).forEach(nome => {
      const b = banco_(nome), sh = b.getSheetByName(nome) || b.insertSheet(nome), cab = sh.getLastColumn() ? cab_(sh).filter(String) : [], falta = COLUNAS[nome].map(c => c.nome).filter(c => cab.indexOf(c) < 0); if (!falta.length) return;
      const n = cab.length + falta.length; if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
      sh.getRange(1, cab.length + 1, sh.getMaxRows(), falta.length).setNumberFormat("@"); sh.getRange(1, cab.length + 1, 1, falta.length).setValues([falta]); if (!cab.length) { sh.setFrozenRows(1); sh.getRange(1, 1, 1, n).setFontWeight("bold"); }
    });
    p.setProperty(K, VERSAO_ABAS);
  });
}

// ------------------------------------------------------------------ App da Web
/** Abrir o endereço /exec no navegador mostra se está tudo de pé (sem dados e sem a chave). */
function doGet() {
  let ok = false; try { const ss = planilha_(); ok = Object.keys(ABAS).every(n => ss.getSheetByName(n)) && !!PropertiesService.getScriptProperties().getProperty("CHAVE"); } catch (e) { return json_({ ok: false, app: "planner", erro: String(e && e.message || e) }); }
  return json_({ ok: true, app: "planner", instalado: ok });
}
function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents), chave = PropertiesService.getScriptProperties().getProperty("CHAVE");
    if (!chave) throw erro_("chave", "O Planner ainda não foi instalado. Rode a função instalar.");
    if (req.acao === "entrar") return json_(Object.assign({ ok: true }, entrar_(req)));
    if (normal_(req.chave) !== normal_(chave)) throw erro_("chave", "Chave de acesso errada.");
    garantirAbas_(""); ["est", "fla"].forEach(b => { if (String(req.acao).indexOf(b + "_") === 0 || String(req.tabela || "").indexOf(b + "_") === 0) garantirAbas_(b); });
    const f = Object.prototype.hasOwnProperty.call(ACOES, req.acao) ? ACOES[req.acao] : null; if (!f) throw erro_("validacao", "Ação desconhecida.");
    const saida = f(req); if ((/^fla_/.test(req.acao) && !/^fla_(carregar|analise|imagens)$/.test(req.acao)) || /^fla_/.test(String(req.tabela || ""))) PropertiesService.getScriptProperties().setProperty("FLA_MARCA", String(Date.now()) + Math.floor(Math.random() * 1000));
    return json_(Object.assign({ ok: true }, saida));
  } catch (x) { return json_({ ok: false, codigo: x && x.codigo || "erro_interno", erro: String(x && x.message || x) }); }
}
const json_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const normal_ = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
function erro_(codigo, msg) { const e = new Error(msg); e.codigo = codigo; return e; }
/** Uma gravação por vez: dois aparelhos ao mesmo tempo não se atropelam. */
function trava_(f) { const l = LockService.getScriptLock(); if (!l.tryLock(20000)) throw erro_("ocupado", "Planilha ocupada. Tentando de novo."); try { const r = f(); SpreadsheetApp.flush(); return r; } finally { l.releaseLock(); } }

const agora_ = () => Utilities.formatDate(new Date(), FUSO, "yyyy-MM-dd'T'HH:mm:ssXXX"), hoje_ = () => Utilities.formatDate(new Date(), FUSO, "yyyy-MM-dd");
const ehData_ = s => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ""))) return false; const d = new Date(s + "T12:00:00Z"); return !isNaN(d) && d.toISOString().slice(0, 10) === s; };
const ehHora_ = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || ""));
const semAcento_ = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
const lista_ = s => { try { const a = JSON.parse(s || "[]"); return Array.isArray(a) ? a : null; } catch (e) { return null; } };

const ACOES = {
  ping: () => ({}),
  prod_carregar: () => {
    const corte = Utilities.formatDate(new Date(Date.now() - DIAS_HISTORICO * 864e5), FUSO, "yyyy-MM-dd"), s = nome => ler_(nome).map(x => x.r);
    return { hoje: hoje_(), etiquetas: s("etiquetas"), tarefas: s("tarefas"), registros: s("tarefa_registros").filter(r => r.data >= corte), ultimo_dia: PropertiesService.getScriptProperties().getProperty("ULTIMO_DIA") || "", ultimo_dia_trabalho: PropertiesService.getScriptProperties().getProperty("ULTIMO_DIA_TRABALHO") || "" };
  },
  prod_dia: req => { if (!ehData_(req.dia)) throw erro_("validacao", "Dia inválido."); PropertiesService.getScriptProperties().setProperty(req.espaco === "trabalho" ? "ULTIMO_DIA_TRABALHO" : "ULTIMO_DIA", req.dia); return { dia: req.dia }; },
  /** Estudos: tudo de uma vez, mais o ciclo (que mora no Planner, lado pessoal). */
  est_carregar: () => { const s = nome => ler_(nome).map(x => x.r); return { hoje: hoje_(), planos: s("est_planos"), materias: s("est_materias"), assuntos: s("est_assuntos"), simulados: s("est_simulados"), semanas: s("est_semanas"), editais: s("est_editais"), edmats: s("est_edital_materias"), ciclo: cicloEstudos_() }; },
  /** Traz muitos registros de uma vez. O que já existe (mesmo id) não é tocado. */
  est_importar: req => importar_(["est_planos", "est_materias", "est_assuntos", "est_simulados", "est_semanas", "est_editais", "est_edital_materias"], req.dados),
  /** Liga assuntos de cronogramas diferentes de uma vez só: { id do assunto: "chave;chave" }. Só mexe na coluna elo. */
  est_ligar: req => trava_(() => {
    const mapa = req.elos || {}, sh = aba_("est_assuntos"), cab = cab_(sh), ci = cab.indexOf("id"), ce = cab.indexOf("elo"), n = sh.getLastRow() - 1; if (ci < 0 || ce < 0 || n < 1) return { feito: 0 };
    const ids = sh.getRange(2, ci + 1, n, 1).getValues(), R = sh.getRange(2, ce + 1, n, 1), v = R.getValues().map(l => [String(l[0] == null ? "" : l[0])]); let k = 0;
    ids.forEach((l, i) => { const e = mapa[String(l[0])]; if (e === undefined || !/^[\w;-]{0,4000}$/.test(String(e)) || v[i][0] === String(e)) return; v[i][0] = String(e); k++; });
    if (k) R.setNumberFormat("@").setValues(v); return { feito: k };
  }),
  /** Flashcards: tudo de uma vez. Das respostas, só as dos últimos dias (limites do dia). O histórico inteiro vem somado em fla_analise. */
  fla_carregar: req => {
    // "marca" muda a cada gravação: se nada mudou desde a última vez, não manda tudo de novo
    const marca = PropertiesService.getScriptProperties().getProperty("FLA_MARCA") || "0"; if (req.marca && req.marca === marca) return { igual: true };
    const s = nome => ler_(nome).map(x => { delete x.r.criado_em; delete x.r.atualizado_em; return x.r; }), corte = Utilities.formatDate(new Date(Date.now() - 2 * 864e5), FUSO, "yyyy-MM-dd"), perto = [];
    ler_("fla_respostas", 5000).forEach(x => { const r = x.r; if (!r.desfeita && r.dia >= corte) perto.push(r); });
    return { baralhos: s("fla_baralhos"), cartas: s("fla_cartas"), dias: {}, respostas: perto, riscos: s("fla_riscos"), ajustes: s("fla_ajustes"), marca: marca };
  },
  /** Histórico inteiro somado por dia e baralho e por hora, para a aba Análises (mesma conta de analises.js). O site soma as respostas de "corte" em diante. */
  fla_analise: () => {
    const corte = Utilities.formatDate(new Date(Date.now() - 864e5), FUSO, "yyyy-MM-dd"), D = {}, H = {}, B = ["errei", "dificil", "bom", "facil"], mais = (o, k, L) => { const a = o[k]; if (!a) o[k] = L; else for (let i = 0; i < L.length; i++) a[i] += L[i]; };
    ler_("fla_respostas").forEach(x => { const r = x.r; if (r.desfeita || !r.dia || r.dia >= corte) return; const v = r.fase === "revisar" ? 1 : 0, ok = v && r.botao !== "errei" ? 1 : 0, m = v && Number(r.antes) >= 21 ? 1 : 0; mais(D, r.dia + "|" + r.id_baralho, [1, r.fase === "nova" ? 1 : 0, v, ok, Number(r.segundos) || 0].concat(B.map(b => b === r.botao ? 1 : 0), [v - m, ok && !m ? 1 : 0, m, ok && m ? 1 : 0])); mais(H, r.id_baralho + "|" + (Number(String(r.quando).slice(11, 13)) + 21) % 24, [1, v, ok]); });
    return { corte: corte, dias: Object.keys(D).map(k => k.split("|").concat(D[k])), horas: Object.keys(H).map(k => { const p = k.split("|"); return [p[0], Number(p[1])].concat(H[k]); }) };
  },
  fla_imagens: req => { const q = {}; (req.nomes || []).forEach(n => { q[n] = 1; }); return { imagens: ler_("fla_imagens").filter(x => q[x.r.nome]).map(x => ({ nome: x.r.nome, dados: x.r.dados })) }; },
  fla_criar: req => importar_(["fla_baralhos", "fla_cartas", "fla_respostas", "fla_imagens"], { fla_imagens: req.imagens, fla_baralhos: req.baralhos, fla_cartas: req.cartas, fla_respostas: req.respostas }),
  /** Guarda a resposta e o novo estado da carta. Reenviar não duplica; resposta antiga que chega atrasada entra no histórico, mas não volta a carta no tempo. */
  fla_responder: req => trava_(() => {
    const p = Object.assign({}, req.resposta), e = req.estado || {}; if (!/^[\w-]{8,64}$/.test(String(p.id || "")) || ["errei", "dificil", "bom", "facil"].indexOf(p.botao) < 0 || !ehData_(p.dia)) throw erro_("validacao", "Resposta inválida.");
    const x = achar_("fla_cartas", p.id_carta); if (!x) throw erro_("nao_encontrado", "Essa carta não existe mais."); if (ler_("fla_respostas", 3000).some(y => y.r.id === p.id)) return { carta: x.r, repetido: true };
    if (!x.r.ultima || String(p.quando) >= x.r.ultima) { ESTADO_CARTA.forEach(c => { if (e[c] !== undefined) x.r[c] = e[c]; }); regras_("fla_cartas", x.r); x.r.atualizado_em = agora_(); gravarLinha_("fla_cartas", x.linha, x.r); } p.desfeita = false; gravarNova_("fla_respostas", p); return { carta: x.r };
  }),
  /** Desfazer: a resposta fica marcada (nada é apagado) e a carta volta a como estava. */
  fla_desfazer: req => trava_(() => {
    const p = ler_("fla_respostas", 3000).find(y => y.r.id === req.id), x = achar_("fla_cartas", req.id_carta); if (!p || !x) throw erro_("nao_encontrado", "Essa resposta não existe mais."); if (p.r.desfeita) return { repetido: true };
    p.r.desfeita = true; p.r.atualizado_em = agora_(); gravarLinha_("fla_respostas", p.linha, p.r); if (x.r.ultima === p.r.quando) { ESTADO_CARTA.forEach(c => { if (req.estado && req.estado[c] !== undefined) x.r[c] = req.estado[c]; }); regras_("fla_cartas", x.r); x.r.atualizado_em = agora_(); gravarLinha_("fla_cartas", x.linha, x.r); } return { carta: x.r };
  }),
  criar: req => trava_(() => {
    const tab = tabela_(req.tabela), r = Object.assign({}, req.registro), id = String(r.id || ""); if (!/^[\w-]{8,64}$/.test(id)) throw erro_("validacao", "Registro sem identificação.");
    const ja = achar_(tab, id); if (ja) return { registro: ja.r, repetido: true };   // reenvio da mesma gravação não duplica
    regras_(tab, r); return { registro: gravarNova_(tab, r) };
  }),
  atualizar: req => trava_(() => {
    const tab = tabela_(req.tabela), x = achar_(tab, req.id); if (!x) throw erro_("nao_encontrado", "Esse registro não existe mais.");
    const c = Object.assign({}, req.campos); delete c.id; delete c.criado_em; delete c.espaco;
    if (tab === "est_semanas" && c.marca && typeof c.marca === "object") { let m = {}; try { m = JSON.parse(x.r.marcas || "{}") || {}; } catch (e) { m = {}; } Object.keys(c.marca).forEach(k => { if (c.marca[k]) m[k] = String(c.marca[k]); else delete m[k]; }); c.marcas = JSON.stringify(m); } delete c.marca;   // chega só a mudança
    const r = Object.assign({}, x.r, c); regras_(tab, r); r.atualizado_em = agora_(); gravarLinha_(tab, x.linha, r); return { registro: r };
  }),
  excluir: req => trava_(() => {
    const tab = tabela_(req.tabela), x = achar_(tab, req.id); if (!x) throw erro_("nao_encontrado", "Esse registro não existe mais.");
    if (tab === "tarefas") apagar_("tarefa_registros", y => y.id_tarefa === req.id);
    if (tab === "etiquetas") {
      ler_("tarefas").filter(y => String(y.r.etiquetas).split(";").indexOf(req.id) >= 0).forEach(y => { y.r.etiquetas = y.r.etiquetas.split(";").filter(i => i && i !== req.id).join(";"); gravarLinha_("tarefas", y.linha, y.r); });
      ler_("etiquetas").filter(y => y.r.junto === req.id).forEach(y => { y.r.junto = ""; gravarLinha_("etiquetas", y.linha, y.r); });
    }
    if (tab === "est_editais") apagar_("est_edital_materias", y => y.id_edital === req.id); if (tab === "est_materias") apagar_("est_assuntos", y => y.id_materia === req.id); if (tab === "fla_baralhos") { const L = ler_(tab).map(y => y.r), f = [req.id]; for (let i = 0; i < f.length; i++) L.forEach(y => { if (y.id_pai === f[i] && f.indexOf(y.id) < 0) f.push(y.id); }); const C = {}; ler_("fla_cartas").forEach(y => { if (f.indexOf(y.r.id_baralho) >= 0) C[y.r.id] = 1; }); apagar_("fla_riscos", y => C[y.id_carta]); apagar_("fla_cartas", y => f.indexOf(y.id_baralho) >= 0); apagar_(tab, y => f.indexOf(y.id) > 0); }
    if (tab === "fla_cartas") apagar_("fla_riscos", y => y.id_carta === req.id);
    apagar_(tab, y => y.id === req.id); return {};
  }),
  /** Marca um dia. Toques chegam como SOMA (+1) e itens como MUDANÇA, para um aparelho não apagar o que o outro marcou; "envio" repetido não soma de novo. */
  prod_marcar: req => trava_(() => {
    if (!ehData_(req.data)) throw erro_("validacao", "Data inválida."); const t = ler_("tarefas").find(x => x.r.id === req.id_tarefa); if (!t) throw erro_("nao_encontrado", "Essa tarefa não existe mais.");
    const itens = req.itens && typeof req.itens === "object" && !Array.isArray(req.itens) ? req.itens : null, L = lista_(t.r.checklist) || [], envio = String(req.envio || "").replace(/[^\w-]/g, "").slice(0, 40);
    if (t.r.tipo === "afazer") { if (itens) { t.r.checklist = JSON.stringify(L.map(i => itens[i.id] === undefined ? i : Object.assign({}, i, { f: itens[i.id] === true }))); t.r.atualizado_em = agora_(); gravarLinha_("tarefas", t.linha, t.r); semanaDoCiclo_(t.r, itens, L, req.data); } return { tarefa: t.r }; }
    const x = ler_("tarefa_registros").find(y => y.r.id_tarefa === req.id_tarefa && y.r.data === req.data), r = x ? x.r : { id: Utilities.getUuid(), id_tarefa: req.id_tarefa, data: req.data, mais: 0, menos: 0, feita: false, itens: "" }, ja = String(r.envios || "").split(";").filter(String);
    if (envio && ja.indexOf(envio) >= 0) return { registro: r, repetido: true };
    if (req.soma) ["mais", "menos"].forEach(c => { r[c] = Math.max(0, Math.min(999, (Number(r[c]) || 0) + (Math.round(Number(req.soma[c])) || 0))); }); if (req.feita !== undefined) r.feita = req.feita === true;
    if (itens) { const on = {}; (lista_(r.itens) || []).forEach(i => { on[i] = 1; }); Object.keys(itens).forEach(i => { if (itens[i] === true) on[i] = 1; else delete on[i]; }); r.itens = JSON.stringify(L.map(i => i.id).filter(i => on[i])); }
    if (envio) r.envios = ja.concat(envio).slice(-20).join(";"); if (x) { r.atualizado_em = agora_(); gravarLinha_("tarefa_registros", x.linha, r); return { registro: r }; } return { registro: gravarNova_("tarefa_registros", r) };
  })
};
/** O card do ciclo de estudos é um só: afazer pessoal do tipo ciclo, de preferência com "estudos" ou "concurso" no título. */
function cicloEstudos_() { const L = ler_("tarefas").map(x => x.r).filter(t => t.tipo === "afazer" && t.repete === "ciclo" && !t.concluida_em && espaco_(t) === "pessoal"); return L.filter(t => /estud|concurso/.test(semAcento_(t.titulo)))[0] || L[0] || null; }
/** Matéria concluída no card do Planner também marca a semana no site de Estudos. Desfazer logo em seguida desmarca, mas só se foi este toque que marcou. Um erro aqui nunca atrapalha o Planner. */
function semanaDoCiclo_(t, itens, antes, data) {
  try {
    if (t.repete !== "ciclo") return; const c = cicloEstudos_(); if (!c || c.id !== t.id) return;
    const d = new Date(data + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); const ini = d.toISOString().slice(0, 10), planos = ler_("est_planos").map(x => x.r), at = planos.filter(p => p.ativo === true && !p.apagado)[0], pl = at ? at.id : "plano-base", meu = r => (r.id_plano || "plano-base") === pl, mats = ler_("est_materias").map(x => x.r).filter(meu), memo = CacheService.getScriptCache();
    antes.filter(i => itens[i.id] !== undefined && (i.f === true) !== (itens[i.id] === true)).forEach(i => {
      const m = mats.filter(x => x.ciclo === true && semAcento_(x.nome) === semAcento_(i.t))[0]; if (!m) return;
      const s = ler_("est_semanas").filter(x => x.r.inicio === ini && meu(x.r))[0], k = "ciclo|" + ini + "|" + m.id + "|" + i.id; let M = {}; try { M = JSON.parse(s && s.r.marcas || "{}") || {}; } catch (e) { M = {}; }
      if (itens[i.id] === true) { if (M[m.id] === "ok") return; M[m.id] = "ok"; memo.put(k, "1", 900); } else { if (!memo.get(k)) return; delete M[m.id]; memo.remove(k); }
      if (s) { s.r.marcas = JSON.stringify(M); s.r.atualizado_em = agora_(); gravarLinha_("est_semanas", s.linha, s.r); } else gravarNova_("est_semanas", { id: "sem-" + ini + (pl === "plano-base" ? "" : "-" + pl.slice(0, 8)), id_plano: pl === "plano-base" ? "" : pl, inicio: ini, marcas: JSON.stringify(M) });
    });
  } catch (e) { console.warn("semana do ciclo: " + (e && e.message || e)); }
}
function tabela_(t) { if (["etiquetas", "tarefas", "est_planos", "est_materias", "est_assuntos", "est_simulados", "est_semanas", "est_editais", "est_edital_materias", "fla_baralhos", "fla_cartas", "fla_riscos", "fla_ajustes"].indexOf(t) < 0) throw erro_("tabela_invalida", "Tabela não permitida."); return t; }

/** Estudos: confere os dados antes de gravar. */
function regrasEstudos_(tab, r) {
  Object.keys(r).forEach(k => { if (typeof r[k] === "string" && r[k].length > 45000) throw erro_("validacao", "Texto grande demais."); });
  const num = (c, max) => { if (r[c] === "" || r[c] == null) { r[c] = null; return; } const n = Math.round(Number(r[c])); if (isNaN(n) || n < 0 || n > max) throw erro_("validacao", "Número inválido."); r[c] = n; }, obj = (c, v) => { try { const o = JSON.parse(r[c] || v); if (!o || typeof o !== "object") throw 0; } catch (e) { throw erro_("validacao", "Dados inválidos."); } };
  if (tab === "est_planos") { r.nome = String(r.nome || "").trim(); if (!r.nome || r.nome.length > 120) throw erro_("validacao", "Dê um nome para o cronograma."); obj("editais", "[]"); if (!lista_(r.ciclo)) throw erro_("validacao", "Fila inválida."); num("volta", 99999); }
  if (tab === "est_materias") { r.nome = String(r.nome || "").trim(); if (!r.nome) throw erro_("validacao", "Dê um nome para a matéria."); }
  if (tab === "est_assuntos") {
    r.titulo = String(r.titulo || "").trim(); if (!r.titulo) throw erro_("validacao", "Dê um nome para o assunto."); if (r.link && !/^https?:\/\//i.test(r.link)) throw erro_("validacao", "O link precisa começar com http:// ou https://.");
    [["t1", "a1"], ["rt1", "ra1"], ["t2", "a2"], ["rt2", "ra2"], ["t3", "a3"], ["rt3", "ra3"]].forEach(p => { num(p[0], 9999); num(p[1], 9999); if (r[p[0]] != null && r[p[1]] != null && r[p[1]] > r[p[0]]) throw erro_("validacao", "Os acertos não podem passar do total de questões."); });
    ["d1", "d2", "d3"].forEach(c => { if (r[c] && !ehData_(r[c])) throw erro_("validacao", "Data inválida."); });
  }
  if (tab === "est_simulados") { if (r.data && !ehData_(r.data)) throw erro_("validacao", "Data inválida."); obj("itens", "[]"); num("redacao", 1000); }
  if (tab === "est_semanas") { if (!ehData_(r.inicio)) throw erro_("validacao", "Data inválida."); obj("marcas", "{}"); }
  if (/^est_edita/.test(tab)) { r.nome = String(r.nome || "").trim(); if (!r.nome || r.nome.length > 300) throw erro_("validacao", "Dê um nome."); }
  if (tab === "est_editais") {   // datas: agenda do edital, [{ t, d, ate, h, hf }]. regras: nota mínima em %, { t: total, m: cada matéria, g: cada parte }
    if (r.prova && !ehData_(r.prova)) throw erro_("validacao", "Data inválida."); const L = lista_(r.datas); if (!L || L.some(x => !x || !String(x.t || "").trim() || !ehData_(x.d) || (x.ate && !ehData_(x.ate)) || (x.h && !ehHora_(x.h)) || (x.hf && !ehHora_(x.hf)))) throw erro_("validacao", "Confira as datas do edital."); obj("regras", "{}");
  }
  if (tab === "est_edital_materias") { if (!r.id_edital) throw erro_("validacao", "Matéria sem edital."); if (!lista_(r.topicos)) throw erro_("validacao", "Tópicos inválidos."); num("questoes", 999); const p = r.peso == null || r.peso === "" ? 1 : Number(r.peso); if (isNaN(p) || p <= 0 || p > 99) throw erro_("validacao", "Peso inválido."); r.peso = p; }
}
/** Flashcards: a conta de quando a carta volta é feita no site (flashcards/regras.js); aqui só se confere se o resultado faz sentido. */
const ESTADO_CARTA = ["fase", "passos", "vence", "dias", "facil", "lapsos", "vistas", "teimosa", "ultima"];
function regrasFlashcards_(tab, r) {
  const n = (c, a, b, v) => { const x = r[c] == null || r[c] === "" ? v : Number(r[c]); if (isNaN(x) || x < a || x > b) throw erro_("validacao", "Número inválido."); r[c] = x; };
  if (tab === "fla_ajustes") { let a = null; try { a = JSON.parse(r.dados); } catch (e) { /* cai no erro abaixo */ } const bom = (x, u) => typeof x === "number" && x >= 1 && x <= u, P = x => Array.isArray(x) && x.length && x.length < 9 && x.every(y => bom(y, 1440)); if (!a || !P(a.passos) || !P(a.repassos) || !bom(a.maximo, 36500)) throw erro_("validacao", "Ajustes inválidos."); return; }
  if (tab === "fla_imagens") { if (!r.nome || !/^data:image\/(png|jpeg|gif|webp);base64,[\w+\/=]+$/.test(String(r.dados || "")) || r.dados.length > 49000) throw erro_("validacao", "Imagem inválida."); return; }
  if (tab === "fla_riscos") { let d = null; try { d = JSON.parse(r.dados); } catch (e) { /* cai no erro abaixo */ } if (!r.id_carta || !d || !Array.isArray(d.f) || !Array.isArray(d.v) || String(r.dados).length > 45000) throw erro_("validacao", "Riscos inválidos."); return; }
  if (tab === "fla_baralhos") { r.nome = String(r.nome || "").trim(); if (!r.nome || r.nome.length > 200) throw erro_("validacao", "Dê um nome para o baralho."); n("novas", 0, 9999, 20); n("revisoes", 0, 9999, 200); r.id_pai = String(r.id_pai || ""); if (r.id_pai) { const P = {}; ler_("fla_baralhos").forEach(x => { P[x.r.id] = x.r.id_pai || "#"; }); let k = r.id_pai, v = 0; while (P[k] && k !== r.id && v++ < 99) k = P[k]; if (k !== "#") throw erro_("validacao", "Um baralho não pode ficar dentro dele mesmo."); } return; }
  r.frente = String(r.frente || "").trim(); r.verso = String(r.verso || "").trim(); if (!r.frente) throw erro_("validacao", "Escreva a frente da carta."); if (r.frente.length > 8000 || r.verso.length > 8000) throw erro_("validacao", "Texto grande demais.");
  r.fase = r.fase || "nova"; if (["nova", "aprender", "revisar", "reaprender"].indexOf(r.fase) < 0) throw erro_("validacao", "Fase inválida."); if (r.fase !== "nova" && !/^\d{4}-\d\d-\d\d(T[\d:.]+Z)?$/.test(String(r.vence || ""))) throw erro_("validacao", "Data inválida."); if (r.fase === "nova") r.vence = "";
  n("passos", 0, 99, 0); n("dias", 0, 36500, 0); n("facil", 0, 99, 0); n("lapsos", 0, 99999, 0); n("vistas", 0, 999999, 0); if (r.enterrada && !ehData_(r.enterrada)) throw erro_("validacao", "Data inválida.");
}
/** Traz muitos registros de uma vez. O que já existe (mesmo id) não é tocado. */
function importar_(tabs, dados) {
  return trava_(() => {
    const feito = {}; tabs.forEach(tab => {
      const L = dados && dados[tab]; if (!Array.isArray(L) || !L.length) return; const tem = {}; ler_(tab).forEach(x => { tem[x.r.id] = 1; });
      const novos = L.filter(r => /^[\w-]{8,64}$/.test(String(r.id || "")) && !tem[r.id] && (tem[r.id] = 1)).map(r => { const o = {}; COLUNAS[tab].forEach(c => { o[c.nome] = r[c.nome] === undefined ? null : r[c.nome]; }); if (tab === "fla_cartas" || tab === "fla_imagens" || /^est_(edita|planos)/.test(tab)) regras_(tab, o); if (tab === "fla_baralhos" && !o.id_pai) o.id_pai = ""; o.criado_em = o.atualizado_em = agora_(); return o; }); if (!novos.length) { feito[tab] = 0; return; }
      const sh = aba_(tab), n = sh.getLastRow() + 1; if (n + novos.length - 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), novos.length + 200);
      const cab = cab_(sh), v = novos.map(r => cab.map(c => paraCelula_(r[c]))); sh.getRange(n, 1, v.length, v[0].length).setNumberFormat("@").setValues(v); feito[tab] = v.length;
    }); return { feito: feito };
  });
}
/** Confere os dados antes de gravar. */
function regras_(tab, r) {
  if (/^est_/.test(tab)) return regrasEstudos_(tab, r); if (/^fla_/.test(tab)) return regrasFlashcards_(tab, r);
  // Pessoal e Trabalho nunca se ligam: tema de um lado não entra em tarefa (nem em tema) do outro
  r.espaco = espaco_(r); const mesmos = ler_("etiquetas").filter(x => espaco_(x.r) === r.espaco);
  if (tab === "etiquetas" && r.junto && !mesmos.some(x => x.r.id === r.junto)) r.junto = "";
  if (tab === "tarefas") r.etiquetas = String(r.etiquetas || "").split(";").filter(i => mesmos.some(x => x.r.id === i)).join(";");
  if (tab === "etiquetas") { r.nome = String(r.nome || "").trim(); if (!r.nome) throw erro_("validacao", "Dê um nome para o tema."); if (mesmos.some(x => x.r.id !== r.id && semAcento_(x.r.nome) === semAcento_(r.nome))) throw erro_("validacao", "Já existe o tema \"" + r.nome + "\"."); return; }
  if (["habito", "diaria", "afazer"].indexOf(r.tipo) < 0) throw erro_("validacao", "Tipo de tarefa inválido."); r.titulo = String(r.titulo || "").trim(); if (!r.titulo) throw erro_("validacao", "Dê um título para a tarefa.");
  Object.keys(r).forEach(k => { if (typeof r[k] === "string" && r[k].length > 45000) throw erro_("validacao", "Texto grande demais."); });
  ["prazo", "prazo_fim", "inicio", "ate"].forEach(c => { if (r[c] && !ehData_(r[c])) throw erro_("validacao", "Data inválida."); }); if (r.hora && !ehHora_(r.hora)) throw erro_("validacao", "Hora inválida. Use 09:30.");
  if (!r.hora || !ehHora_(r.hora_fim) || (r.hora_fim <= r.hora && !(r.tipo === "afazer" && r.prazo_fim > r.prazo))) r.hora_fim = "";
  if (r.tipo !== "afazer" || !r.prazo || !r.prazo_fim || r.prazo_fim <= r.prazo) r.prazo_fim = "";
  if (r.tipo !== "diaria") { r.ate = ""; r.excecoes = ""; } else { if (r.ate && r.inicio && r.ate < r.inicio) throw erro_("validacao", "A repetição termina antes de começar."); if (!r.repete) r.repete = "semanal"; if (!r.inicio) r.inicio = hoje_(); r.cada = Math.max(1, Math.min(365, Math.round(Number(r.cada)) || 1)); }
  if (r.tipo === "habito") { if (!r.zera) r.zera = "diaria"; if (r.botao_mais == null || r.botao_mais === "") r.botao_mais = true; if (r.botao_mais !== true && r.botao_menos !== true) throw erro_("validacao", "Deixe pelo menos um botão ligado (+ ou −)."); }
  if (!lista_(r.checklist)) throw erro_("validacao", "Lista de itens inválida."); const lk = lista_(r.links); if (!lk || lk.some(x => !/^https?:\/\//i.test(String((x || {}).u || "")))) throw erro_("validacao", "Os links precisam começar com http:// ou https://.");
}

// ------------------------------------------------------------------ planilha
/** Só abre a planilha onde foi instalado (o App da Web não enxerga a planilha "ativa": abre pelo id guardado). */
let PLAN_ = null; function planilha_() { if (!PLAN_) { const id = PropertiesService.getScriptProperties().getProperty("PLANILHA"); if (!id) throw erro_("sem_aba", "O Planner ainda não foi instalado. Rode a função instalar."); PLAN_ = SpreadsheetApp.openById(id); } return PLAN_; }
const BANCOS_ = {}; function banco_(nome) { const id = /^est_/.test(nome) ? DB_ESTUDOS : /^fla_/.test(nome) ? DB_FLASHCARDS : ""; if (!id) return planilha_(); if (!BANCOS_[id]) BANCOS_[id] = SpreadsheetApp.openById(id); return BANCOS_[id]; }   // cada assunto no seu banco
function aba_(nome) { const sh = banco_(nome).getSheetByName(nome); if (!sh) throw erro_("sem_aba", "A aba " + nome + " não existe. Rode a função instalar."); return sh; }
function cab_(sh) { return sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(v => String(v).trim()); }
/** ultimas: lê só as linhas mais novas (histórico que cresce sem parar). */
function ler_(nome, ultimas) {
  const sh = aba_(nome), tot = sh.getLastRow() - 1, n = Math.min(tot, ultimas || tot), pula = tot - n; if (n < 1) return []; const cab = cab_(sh), cols = COLUNAS[nome].map(c => ({ nome: c.nome, tipo: c.tipo, k: cab.indexOf(c.nome) }));
  return sh.getRange(2 + pula, 1, n, cab.length).getValues().map((l, i) => { const r = {}; cols.forEach(c => { r[c.nome] = deCelula_(c.tipo, c.k < 0 ? "" : l[c.k], c.nome); }); return { linha: i + 2 + pula, r: r }; }).filter(x => x.r.id);
}
/** Uma linha só: lê a coluna do id e depois a linha. Com milhares de cartas, ler tudo a cada resposta seria lento. */
function achar_(nome, id) {
  const sh = aba_(nome), n = sh.getLastRow() - 1; if (n < 1 || !id) return null; const cab = cab_(sh), col = cab.indexOf("id") + 1; if (!col) return null;
  const i = sh.getRange(2, col, n, 1).getValues().findIndex(v => String(v[0]) === String(id)); if (i < 0) return null;
  const l = sh.getRange(i + 2, 1, 1, cab.length).getValues()[0], r = {}; COLUNAS[nome].forEach(c => { const k = cab.indexOf(c.nome); r[c.nome] = deCelula_(c.tipo, k < 0 ? "" : l[k], c.nome); }); return { linha: i + 2, r: r };
}
function deCelula_(tipo, v, nome) {
  if (v instanceof Date) v = Utilities.formatDate(v, FUSO, /^hora/.test(nome) ? "HH:mm" : "yyyy-MM-dd");   // alguém mexeu na mão e a planilha virou data
  const s = String(v == null ? "" : v).replace(/^ (?=[=+'])/, ""); if (tipo === "t") return s; if (s === "") return null; if (tipo === "b") return /^(true|verdadeiro|sim|1)$/i.test(s); const n = Number(s.replace(",", ".")); return isNaN(n) ? null : n;
}
/** Texto que começa com = + ou ' ganha um espaço na frente, para a planilha não achar que é fórmula. */
function paraCelula_(v) { return v == null ? "" : String(v).replace(/^(?=[=+'])/, " "); }
function linhaDe_(sh, r) { return cab_(sh).map(c => paraCelula_(r[c])); }
function gravarLinha_(nome, linha, r) { const sh = aba_(nome), v = linhaDe_(sh, r); sh.getRange(linha, 1, 1, v.length).setNumberFormat("@").setValues([v]); }
function gravarNova_(nome, r) {
  const o = {}; COLUNAS[nome].forEach(c => { const v = r[c.nome]; o[c.nome] = v === undefined || (v === "" && c.tipo !== "t") ? (c.tipo === "t" ? "" : null) : v; }); o.criado_em = o.atualizado_em = agora_();
  const sh = aba_(nome), n = sh.getLastRow() + 1; if (n > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200); gravarLinha_(nome, n, o); return o;
}
function apagar_(nome, f) { const sh = aba_(nome); ler_(nome).filter(x => f(x.r)).map(x => x.linha).sort((a, b) => b - a).forEach(l => { if (sh.getMaxRows() <= 2) sh.insertRowsAfter(sh.getMaxRows(), 50); sh.deleteRow(l); }); }
// Este código é publicado pela nuvem (GitHub Actions). Não editar aqui no editor: a fonte é o repositório.
