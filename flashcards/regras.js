/* Quando cada carta volta: as mesmas regras de fábrica do Anki (conta clássica, sem FSRS), reescritas aqui.
   Funções puras, sem tela nem planilha. teste/regras_anki.py compara com o motor oficial do Anki, resposta por resposta. */
"use strict";
(raiz => {
  const DIA = 86400, INICIO = 2.5, PISO = 1.3, VEZ_DIFICIL = 1.2, VEZ_FACIL = 1.3, FORMA_BOM = 1, FORMA_FACIL = 4, TEIMOSA = 8, ADIANTA = 1200, VIRADA = 4, FUSO_H = -3;
  /** O que dá para ajustar, com os valores de fábrica do Anki (passos em minutos, máximo em dias). */
  const FABRICA = { passos: [1, 10], repassos: [10], maximo: 36500, novas: 20, revisoes: 200 };
  const f = Math.fround, arred = v => Math.floor(v + 0.5), prende = (v, a, b) => Math.min(Math.max(v, a), b), mil = v => Math.round(v * 1000) / 1000;

  // ---------------------------------------------------------------- o dia vira às 4h da manhã (horário de Brasília)
  const diaDe = ms => new Date(ms + (FUSO_H - VIRADA) * 36e5).toISOString().slice(0, 10);
  const soma = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), entre = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
  const viradaDe = d => Date.parse(soma(d, 1) + "T00:00:00Z") + (VIRADA - FUSO_H) * 36e5;

  // ---------------------------------------------------------------- sorteio: cartas aprendidas juntas não voltam sempre no mesmo dia
  const semente = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const FAIXAS = [[2.5, 7, 0.15], [7, 20, 0.1], [20, Infinity, 0.05]];
  const folga = i => i < 2.5 ? 0 : FAIXAS.reduce((s, [a, b, k]) => f(s + f(f(k) * Math.max(f(Math.min(i, b) - a), 0))), 1);
  function limites(i, min, max) { min = Math.min(min, max); i = prende(i, min, max); const d = folga(i); let a = prende(arred(f(i - d)), min, max), b = prende(arred(f(i + d)), min, max); if (a === b && b > 2 && b < max) b = a + 1; return [a, b]; }
  /** Escolhe o dia dentro da folga. Com a carga dos próximos dias, prefere os dias mais vazios (até 90 dias); sem ela, sorteio simples; sem sorteio, o valor exato. */
  function escolhe(i, min, max, x) {
    min = Math.max(min, 1); if (x.sorteio == null) return prende(arred(i), Math.min(min, max), max); const [a, b] = limites(i, min, max);
    if (x.carga && Math.floor(i) <= 90 && min <= 90) { const P = []; let t = 0; for (let d = a; d <= b; d++) { const n = x.carga(d); const w = n ? Math.pow(1 / n, 2.15) * Math.pow(1 / d, 3) : 1; P.push(w); t += w; } let r = x.sorteio * t; for (let k = 0; k < P.length; k++) if ((r -= P[k]) < 0) return a + k; return b; }
    return Math.floor(a + x.sorteio * (1 + b - a));
  }

  // ---------------------------------------------------------------- os quatro botões
  const nova = () => ({ fase: "nova", passos: 0, vence: "", dias: 0, facil: 0, lapsos: 0, vistas: 0, teimosa: false, ultima: "" });
  const arredDias = s => s > DIA ? arred(f(s / DIA)) * DIA : s;
  const indice = (P, faltam) => Math.min(Math.max(P.length - faltam, 0), P.length - 1);
  const dificilSeg = (P, k) => k > 0 ? P[k] : arredDias(P.length > 1 ? Math.floor((P[0] + P[1]) / 2) : Math.min(Math.floor(P[0] * 3 / 2), P[0] + DIA));
  const teima = l => l >= TEIMOSA && (l - TEIMOSA) % Math.ceil(TEIMOSA / 2) === 0;
  /** x: { ajustes (ou de fábrica), agora (ms), sorteio (0 a 1, ou null para valores exatos), carga(dia) }. Devolve { errei, dificil, bom, facil }, cada um { seg } ou { dias } e o novo "estado". */
  function botoes(c, x) {
    const aj = { ...FABRICA, ...x.ajustes }, PASSOS = aj.passos.map(m => Math.round(m * 60)), REPASSOS = aj.repassos.map(m => Math.round(m * 60)), MAXIMO = aj.maximo, hoje = diaDe(x.agora), E = c.fase, R = {}, base = { vistas: c.vistas + 1, ultima: new Date(x.agora).toISOString() };
    const minutos = (fase, seg, faltam, o) => { const ate = Math.floor((viradaDe(hoje) - x.agora) / 1000); let vence; if (seg >= ate) vence = soma(hoje, Math.floor((seg - ate) / DIA) + 1); else { const mais = x.sorteio == null ? 0 : Math.floor(x.sorteio * Math.floor(Math.min(seg * 0.25, 300))); vence = new Date(x.agora + (seg + mais) * 1000).toISOString(); } return { seg, estado: { ...c, ...o, ...base, fase, passos: faltam, vence } }; };
    const dias = (d, o) => ({ dias: d, estado: { ...c, ...o, ...base, fase: "revisar", passos: 0, dias: d, vence: soma(hoje, d) } });
    if (E === "nova" || E === "aprender") {
      const P = PASSOS, k = E === "nova" ? 0 : indice(P, c.passos), z = E === "nova" ? P.length : c.passos, o = { facil: INICIO, dias: 0 };
      R.errei = minutos("aprender", P[0], P.length, o); R.dificil = minutos("aprender", dificilSeg(P, k), z, o);
      R.bom = k + 1 < P.length ? minutos("aprender", P[k + 1], P.length - k - 1, o) : dias(escolhe(FORMA_BOM, 1, MAXIMO, x), o); R.facil = dias(escolhe(FORMA_FACIL, 1, MAXIMO, x), o); return R;
    }
    if (E === "reaprender") {
      const P = REPASSOS, k = indice(P, c.passos); R.errei = minutos("reaprender", P[0], P.length, { dias: 1 }); R.dificil = minutos("reaprender", dificilSeg(P, k), c.passos, {});
      R.bom = k + 1 < P.length ? minutos("reaprender", P[k + 1], P.length - k - 1, {}) : dias(c.dias, {}); R.facil = dias(c.dias + 1, {}); return R;
    }
    const atual = Math.max(c.dias, 1), atraso = Math.max(entre(c.vence, hoje), 0), e = c.facil, l = c.lapsos + 1;
    R.errei = minutos("reaprender", REPASSOS[0], REPASSOS.length, { dias: 1, lapsos: l, facil: mil(Math.max(e - 0.2, PISO)), teimosa: c.teimosa || teima(l) });
    const h = escolhe(f(atual * f(VEZ_DIFICIL)), c.dias + 1, MAXIMO, x), b = escolhe(f(f(atual + atraso / 2) * f(e)), h + 1, MAXIMO, x), z = escolhe(f(f(f(atual + atraso) * f(e)) * f(VEZ_FACIL)), b + 1, MAXIMO, x);
    R.dificil = dias(h, { facil: mil(Math.max(e - 0.15, PISO)) }); R.bom = dias(b, {}); R.facil = dias(z, { facil: mil(e + 0.15) }); return R;
  }

  // ---------------------------------------------------------------- a ordem do dia
  /** Mistura duas filas por igual, na mesma proporção do Anki. */
  function mistura(A, B) { const r = f((A.length + 1) / (B.length + 1)), S = []; let i = 0, j = 0; while (i < A.length || j < B.length) S.push(j >= B.length || (i < A.length && !(f((j + 1) * r) < i + 1)) ? A[i++] : B[j++]); return S; }
  const livre = (c, hoje) => !c.pausada && !(c.enterrada && c.enterrada >= hoje), minutosHoje = c => (c.fase === "aprender" || c.fase === "reaprender") && c.vence.length > 10;
  /** Fila de um tema com seus subtemas. nos: [{ id, pai, novas, revisoes, feitas: { novas, revisoes } }] na ordem da tela, começando pela raiz.
      Cada carta gasta o limite do seu baralho e o do tema acima, como no Anki. */
  function filaDoDia(cartas, agora, nos) {
    const hoje = diaDe(agora), M = {}; nos.forEach(n => { const r = n.revisoes - n.feitas.revisoes - n.feitas.novas; M[n.id] = { pai: n.pai, rev: Math.max(0, r), nov: Math.max(0, Math.min(n.novas - n.feitas.novas, r)) }; });
    const sobe = id => { const L = []; for (let n = M[id]; n; n = M[n.pai]) L.push(n); return L; }, pode = (id, k) => sobe(id).every(n => n[k] > 0), L = cartas.filter(c => M[c.id_baralho] && livre(c, hoje));
    const sorte = {}, dado = c => sorte[c.id] ??= semente(c.id + hoje), porDia = (a, b) => a.vence < b.vence ? -1 : a.vence > b.vence ? 1 : dado(a) - dado(b);
    const pega = F => F.sort(porDia).filter(c => { if (!pode(c.id_baralho, "rev")) return false; sobe(c.id_baralho).forEach(n => { n.rev--; n.nov = Math.min(n.nov, n.rev); }); return true; });
    const passo = pega(L.filter(c => (c.fase === "aprender" || c.fase === "reaprender") && c.vence.length === 10 && c.vence <= hoje)), revisar = pega(L.filter(c => c.fase === "revisar" && c.vence <= hoje)), novas = [];
    nos.forEach(n => L.filter(c => c.id_baralho === n.id && c.fase === "nova").sort((a, b) => a.ordem - b.ordem || (a.id < b.id ? -1 : 1)).every(c => { if (!pode(n.id, "nov")) return false; sobe(n.id).forEach(y => y.nov--); novas.push(c); return true; }));
    return { minutos: L.filter(c => minutosHoje(c)), principal: mistura(mistura(revisar, passo), novas), n: { novas: novas.length, revisar: revisar.length, passo: passo.length } };
  }
  /** Os números da lista de baralhos: { id: { n, a, r } }. Cada baralho soma os de dentro e respeita só o próprio limite, como na lista do Anki. */
  function contagens(cartas, agora, nos) {
    const hoje = diaDe(agora), lim = agora + ADIANTA * 1000, Q = {}, F = {}, S = {}; nos.forEach(n => { Q[n.id] = { n: 0, a: 0, p: 0, r: 0 }; (F[n.pai || ""] ??= []).push(n); });
    cartas.forEach(c => { const q = Q[c.id_baralho]; if (!q || !livre(c, hoje)) return; if (c.fase === "nova") q.n++; else if (minutosHoje(c)) { if (Date.parse(c.vence) <= lim) q.a++; } else if (c.vence <= hoje) c.fase === "revisar" ? q.r++ : q.p++; });
    const soma1 = n => { const q = { ...Q[n.id] }; (F[n.id] || []).forEach(f => { const x = soma1(f); q.n += x.n; q.a += x.a; q.p += x.p; q.r += x.r; }); let rev = Math.max(0, n.revisoes - n.feitas.revisoes - n.feitas.novas); const nov = Math.max(0, Math.min(n.novas - n.feitas.novas, rev)); q.p = Math.min(q.p, rev); q.r = Math.min(q.r, rev -= q.p); q.n = Math.min(q.n, nov, rev - q.r); S[n.id] = { n: q.n, a: q.a + q.p, r: q.r, t: q.n + q.a + q.p + q.r }; return q; };
    (F[""] || []).forEach(soma1); return S;
  }
  const rotulo = r => { if (r.seg != null) { const m = r.seg / 60; return m < 60 ? `${Math.ceil(m)} min` : m < 1440 ? `${arred(m / 60)} h` : rotulo({ dias: arred(m / 1440) }); } const d = r.dias, um = v => (Math.round(v * 10) / 10).toLocaleString("pt-BR"); if (d < 30) return d === 1 ? "1 dia" : `${d} dias`; if (d < 365) { const v = um(d / 30); return v === "1" ? "1 mês" : v + " meses"; } const v = um(d / 365); return v === "1" ? "1 ano" : v + " anos"; };
  const API = { nova, botoes, rotulo, filaDoDia, contagens, mistura, limites, escolhe, semente, diaDe, soma, entre, viradaDe, minutosHoje, livre, ADIANTA, FABRICA };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else raiz.REGRAS = API;
})(typeof window !== "undefined" ? window : globalThis);
