/* Motor das repetições (funções puras, sem tela). Datas em texto aaaa-mm-dd. */
const ROT_DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"], ROT_DIAS_N = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"], ROT_ORD = ["", "primeira", "segunda", "terceira", "quarta", "última"];
const rotDt = s => new Date(String(s).slice(0, 10) + "T12:00:00Z"), rotIso = d => d.toISOString().slice(0, 10);
const rotMais = (s, n) => { const d = rotDt(s); d.setUTCDate(d.getUTCDate() + n); return rotIso(d); };
const rotDif = (a, b) => Math.round((rotDt(a) - rotDt(b)) / 864e5);
const rotDow = s => rotDt(s).getUTCDay(), rotUlt = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();   // m = 1..12
const rotSem = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

/** A diária t é para fazer no dia? repete: diaria | semanal | mensal | anual; cada = a cada X; dias = "seg;ter"; modo_mes: dia | semana */
function rotVence(t, dia) {
  if (t.pausada === true) return false;
  const ini = String(t.inicio || "").slice(0, 10); if (!ini || dia < ini || (t.ate && dia > t.ate) || (t.excecoes && String(t.excecoes).split(";").indexOf(dia) >= 0)) return false;
  const x = Math.max(1, Math.round(Number(t.cada) || 1)), r = t.repete || "semanal";
  if (r === "diaria") return rotDif(dia, ini) % x === 0;
  if (r === "semanal") {
    if (!String(t.dias || "").split(";").includes(ROT_DIAS[rotDow(dia)])) return false;
    const dom = s => rotMais(s, -rotDow(s)); return (rotDif(dom(dia), dom(ini)) / 7) % x === 0;
  }
  const [yi, mi, di] = ini.split("-").map(Number), [y, m, d] = dia.split("-").map(Number), meses = (y - yi) * 12 + m - mi;
  if (r === "anual") return m === mi && (y - yi) % x === 0 && d === Math.min(di, rotUlt(y, m));
  if (meses % x) return false;
  if (t.modo_mes === "semana") {   // ex.: segunda terça-feira do mês; 5ª = última
    if (rotDow(dia) !== rotDow(ini)) return false; const n = Math.ceil(di / 7);
    return n >= 5 ? d + 7 > rotUlt(y, m) : Math.ceil(d / 7) === n;
  }
  return d === Math.min(di, rotUlt(y, m));   // dia 31 num mês de 30: vale o último dia
}
function rotProximas(t, de, n) {
  const x = Math.max(1, Number(t.cada) || 1), lim = Math.min(40000, 800 + n * x * ({ anual: 366, mensal: 31, semanal: 7 }[t.repete] || 1)), ini = String(t.inicio || "").slice(0, 10), out = []; for (let i = 0, d = ini > de ? ini : de; i < lim && out.length < n; i++, d = rotMais(d, 1)) if (rotVence(t, d)) out.push(d); return out; }

/** Quantas vezes seguidas foi feita (só conta os dias em que era para fazer; hoje ainda em aberto não quebra). feitas = Set de datas. */
function rotSequencia(t, feitas, hoje) {
  let n = 0, d = hoje; const ini = String(t.inicio || "").slice(0, 10); if (!ini) return 0;
  for (let i = 0; i < 800 && d >= ini; i++, d = rotMais(d, -1)) { if (feitas.has(d)) { n++; continue; } if (d !== hoje && rotVence(t, d)) break; }
  return n;
}
/** Contador do hábito no período atual (zera por dia, semana — começa na segunda — ou mês). regs = [{data, mais, menos}] */
function rotContador(t, regs, hoje) {
  const r = t.zera || "diaria", ini = r === "semanal" ? rotMais(hoje, -((rotDow(hoje) + 6) % 7)) : r === "mensal" ? hoje.slice(0, 8) + "01" : hoje;
  return regs.reduce((a, x) => x.data >= ini && x.data <= hoje ? { mais: a.mais + (Number(x.mais) || 0), menos: a.menos + (Number(x.menos) || 0) } : a, { mais: 0, menos: 0 });
}
/** Período do hábito: primeiro dia e quantos dias tem. */
const rotPeriodo = (t, hoje) => t.zera === "semanal" ? { ini: rotMais(hoje, -((rotDow(hoje) + 6) % 7)), n: 7 } : t.zera === "mensal" ? { ini: hoje.slice(0, 8) + "01", n: rotUlt(Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7))) } : { ini: hoje, n: 1 };
/** A meta cabe fazendo uma vez por dia? Cabe: conta por "dia" (academia 5x na semana). Não cabe: por "vez" (8 copos por dia). t.conta = o que a dona escolheu; só vale se couber. */
const rotCabe = t => (Number(t.meta) || 0) <= ({ semanal: 7, mensal: 31 }[t.zera] || 1), rotConta = t => rotCabe(t) && t.conta !== "vez" ? "dia" : "vez";
/** Estado das bolinhas de um hábito com meta. dia: "on" (fez), "off" (não fez) ou "". folga = quantos dias ainda pode faltar (negativo: não dá mais). */
function rotBolinhas(t, regs, hoje) {
  const c = rotContador(t, regs, hoje), modo = rotConta(t), m = Number(t.meta) || 0; if (modo === "vez") return { modo, meta: m, feitos: c.mais, faltas: c.menos };
  const p = rotPeriodo(t, hoje), R = new Map(regs.map(r => [r.data, r])), dias = Array.from({ length: p.n }, (_, i) => { const d = rotMais(p.ini, i), r = R.get(d); return { d, st: d > hoje || !r ? "" : Number(r.mais) > 0 ? "on" : Number(r.menos) > 0 ? "off" : "" }; });
  const n = st => dias.filter(x => x.st === st).length, meta = Math.min(m, p.n), feitos = n("on"), resta = dias.filter(x => !x.st && x.d >= hoje).length;
  return { modo, meta, feitos, faltas: n("off"), folga: feitos + resta - meta, vazios: dias.filter(x => !x.st && x.d < hoje).length, dias };
}
const rotLista = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " e " + a[a.length - 1];
/** Repetição em português: "seg a sex", "todo dia 10", "segunda terça do mês"… */
function rotTexto(t) {
  if (t.pausada === true) return "pausada";
  const x = Math.max(1, Math.round(Number(t.cada) || 1)), r = t.repete || "semanal", ini = String(t.inicio || "").slice(0, 10), d = Number(ini.slice(8)) || 1;
  if (r === "diaria") return x === 1 ? "todo dia" : `a cada ${x} dias`;
  if (r === "semanal") {
    const on = ROT_DIAS.filter(k => String(t.dias || "").split(";").includes(k)); if (!on.length) return "sem dia marcado";
    const k = on.join(""), nm = on.map(s => s === "sab" ? "sáb" : s);
    const base = on.length === 7 ? "todo dia" : k === "segterquaquisex" ? "seg a sex" : k === "domsab" ? "fim de semana" : rotLista(nm.length && on[0] === "dom" ? [...nm.slice(1), "dom"] : nm);
    return x === 1 ? base : `${base} · a cada ${x} semanas`;
  }
  if (r === "anual") return `${ini.slice(8)}/${ini.slice(5, 7)}` + (x === 1 ? " todo ano" : ` · a cada ${x} anos`);
  const quando = t.modo_mes === "semana" && ini ? `${ROT_ORD[Math.min(5, Math.ceil(d / 7))].replace(/a$/, [0, 6].includes(rotDow(ini)) ? "o" : "a")} ${ROT_DIAS_N[rotDow(ini)]} do mês` : x === 1 ? `todo dia ${d}` : `dia ${d}`;
  return x === 1 ? quando : `${quando} · a cada ${x} meses`;
}
/** Padrão de título de diárias e afazeres: ÁREA | TIPO | DETALHE, tudo em maiúsculas. */
const rotTitulo = s => String(s || "").split("|").map(p => p.trim().replace(/\s+/g, " ")).filter(Boolean).join(" | ").toLocaleUpperCase("pt-BR");
/** Etiquetas sugeridas pela primeira parte do título, mais as que vêm junto (ex.: Academia → Saúde). */
function rotEtiquetas(titulo, etiquetas) {
  const area = rotSem(String(titulo || "").split("|")[0]), e = area && etiquetas.find(x => rotSem(x.nome) === area); if (!e) return [];
  const ids = [e.id]; if (e.junto && etiquetas.some(x => x.id === e.junto) && e.junto !== e.id) ids.push(e.junto); return ids;
}
/** Notas com doses numeradas ("1 - 6h00 — 300 ml"): devolve as linhas com o número de cada dose, para riscar as já feitas. */
function rotDoses(notas) {
  const ls = String(notas || "").split("\n").map(l => { const m = /^\s*(\d{1,2})\s*[-–—.)]\s+\S/.exec(l); return { txt: l, n: m ? Number(m[1]) : 0 }; }), ns = ls.filter(l => l.n).map(l => l.n);
  return ns.length >= 2 && ns.every((n, i) => n === i + 1) ? ls.filter(l => l.txt.trim()) : null;
}
const rotMin = h => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(h || "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const rotHm = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
/**
 * Onde o card aparece neste dia: null ou {ini, fim (minutos), todo (sem horário/dia inteiro), antes, depois (continua de/para outro dia)}.
 * Diária: nos dias em que vence. Afazer: do prazo ao prazo_fim. Sem hora de término conta 30 minutos.
 */
function rotNoDia(t, dia) {
  const h1 = rotMin(t.hora), h2 = rotMin(t.hora_fim), fimDe = i => h2 !== null && h2 > i ? h2 : Math.min(1440, i + 30);
  if (t.tipo === "diaria") return !rotVence(t, dia) ? null : h1 === null ? { ini: 0, fim: 1440, todo: true, antes: false, depois: false } : { ini: h1, fim: fimDe(h1), todo: false, antes: false, depois: false };
  if (t.tipo !== "afazer" || !t.prazo) return null; const ult = t.prazo_fim && t.prazo_fim > t.prazo ? t.prazo_fim : t.prazo; if (dia < t.prazo || dia > ult) return null;
  const antes = dia > t.prazo, depois = dia < ult; if (h1 === null || (antes && depois)) return { ini: 0, fim: 1440, todo: true, antes, depois };
  if (depois) return { ini: h1, fim: 1440, todo: false, antes, depois }; if (antes && h2 === 0) return null;   // terminou à meia-noite: não ocupa o dia seguinte
  if (antes) return h2 ? { ini: 0, fim: h2, todo: false, antes, depois } : { ini: 0, fim: 1440, todo: true, antes, depois };
  return { ini: h1, fim: fimDe(h1), todo: false, antes, depois };
}
/** Último dia que o afazer ocupa de verdade (acabar às 00:00 é acabar no dia anterior). */
const rotUltimoDia = t => t.prazo_fim && t.prazo_fim > t.prazo ? (t.hora && t.hora_fim === "00:00" ? rotMais(t.prazo_fim, -1) : t.prazo_fim) : t.prazo;
/** Pares que se cruzam no horário. itens = [{id, ini, fim, todo, ok}] (ok = ids com choque já conhecido). Devolve [{a, b, ini, fim, sabido}]. */
function rotChoques(itens) {
  const L = itens.filter(i => !i.todo).sort((a, b) => a.ini - b.ini), out = [], sabe = (a, b) => String(a.ok || "").split(";").indexOf(b.id) >= 0;
  L.forEach((a, k) => { for (let m = k + 1; m < L.length && L[m].ini < a.fim; m++) { const b = L[m]; if (a.id !== b.id) out.push({ a, b, ini: b.ini, fim: Math.min(a.fim, b.fim), sabido: sabe(a, b) || sabe(b, a) }); } });
  return out;
}
if (typeof module !== "undefined") module.exports = { rotUltimoDia, rotNoDia, rotChoques, rotMin, rotHm, rotVence, rotProximas, rotSequencia, rotContador, rotTexto, rotEtiquetas, rotTitulo, rotDoses, rotMais, rotConta, rotCabe, rotBolinhas };
