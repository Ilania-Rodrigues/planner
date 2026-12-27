/* Fila de gravações: cada mudança fica guardada no aparelho até a planilha confirmar.
   Fechar a aba, ficar sem internet ou abrir outra aba não perde nada. Reenviar não duplica (o servidor confere). */
"use strict";
window.FilaProd = (() => {
  const PF = "planner_fila|", mem = new Map(), DEFINITIVO = new Set(["validacao", "nao_encontrado", "tabela_invalida"]); let seq = 0, rodando = false, timer = 0, off = false;
  const get = k => { try { const v = localStorage.getItem(k); if (v != null) return JSON.parse(v); } catch (e) { /* sem storage */ } return mem.get(k) || null; };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); mem.delete(k); } catch (e) { mem.set(k, v); } };
  const del = k => { mem.delete(k); try { localStorage.removeItem(k); } catch (e) { /* ok */ } };
  const chaves = () => { let a = [...mem.keys()]; try { a = a.concat(Object.keys(localStorage).filter(k => k.startsWith(PF))); } catch (e) { /* ok */ } return a.sort(); };
  const F = { muda: () => {}, descarte: () => {}, chave: () => {}, n: () => chaves().length, offline: () => off };
  /** Guarda uma gravação. ate = só enviar depois desse instante (para juntar toques rápidos). Devolve a chave. */
  F.add = (acao, dados, ate = 0) => { const k = PF + String(Date.now()).padStart(14, "0") + String(seq++ % 1e6).padStart(6, "0") + Math.random().toString(36).slice(2, 8); set(k, { acao, dados, ate, n: 0 }); F.muda(); F.enviar(); return k; };
  /** Junta mais um toque numa gravação que ainda não saiu. Devolve false se ela já foi (aí é preciso criar outra). */
  F.junta = (k, fn, ate) => { const x = k && get(k); if (!x || x.ate <= Date.now()) return false; fn(x.dados); x.ate = ate; set(k, x); return true; };
  F.limpar = () => { chaves().forEach(del); F.muda(); };
  const espera = ms => new Promise(r => setTimeout(r, ms)), tranca = fn => navigator.locks ? navigator.locks.request("planner_fila", fn) : fn();   // uma aba envia por vez
  F.enviar = async () => {
    if (rodando || window.__APRES || !window.PlannerAPI?.configurada() || !F.n()) return; rodando = true; clearTimeout(timer);
    try {
      await tranca(async () => {
        for (let k; (k = chaves()[0]) && !window.__APRES;) {
          const x = get(k); if (!x) { del(k); continue; } const falta = x.ate - Date.now(); if (falta > 0) { await espera(Math.min(falta + 5, 1000)); continue; }
          try { await window.PlannerAPI.chamar(x.acao, x.dados); off = false; del(k); F.muda(); }
          catch (e) {
            console.warn("fila:", e.message); if (!get(k)) continue; if (e.codigo === "chave") { F.chave(); break; } x.n++;   // apagada enquanto enviava (saiu do aparelho): não volta
            if (DEFINITIVO.has(e.codigo) || (e.codigo === "erro_interno" && x.n >= 5)) { del(k); if (!(x.acao === "excluir" && e.codigo === "nao_encontrado")) F.descarte(e, x); F.muda(); continue; }
            set(k, x); off = !e.codigo; timer = setTimeout(F.enviar, e.codigo === "ocupado" ? 3000 : 15000); break;
          }
        }
      });
    } finally { rodando = false; F.muda(); }
  };
  window.addEventListener("online", F.enviar); window.addEventListener("storage", e => { if (e.key && e.key.startsWith(PF)) F.muda(); });
  setTimeout(F.enviar, 1500); setInterval(F.enviar, 20000);
  return F;
})();
