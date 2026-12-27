/* Conversa com a planilha (App da Web do Apps Script). O corpo vai como text/plain para o navegador não fazer a consulta prévia (CORS), que o Apps Script não responde.
   A chave de acesso fica só no aparelho (localStorage) e vai em cada chamada. */
"use strict";
window.PlannerAPI = (() => {
  const CFG = window.PLANNER_CONFIG || {}, K = "planner_chave"; let mem = "";
  const endereco = () => /^https?:\/\//.test(CFG.api || "") ? CFG.api : "";
  const chave = () => { try { return localStorage.getItem(K) || mem; } catch (e) { return mem; } };
  const guardarChave = v => { mem = ""; try { v ? localStorage.setItem(K, v) : localStorage.removeItem(K); } catch (e) { mem = v; /* sem storage: vale até fechar */ } };
  async function chamar(acao, dados = {}, ch = chave()) {
    if (window.__APRES) throw new Error("Tarefas de exemplo: nada é salvo.");
    let r; try { r = await fetch(endereco(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...dados, acao, chave: ch }), redirect: "follow", cache: "no-store", credentials: "omit" }); }
    catch (e) { throw new Error("Não consegui falar com a planilha. Confira a internet. Se ela estiver boa, o acesso do App da Web pode não estar em “Qualquer pessoa”."); }
    const txt = await r.text(); let j; try { j = JSON.parse(txt); } catch (e) { throw new Error("A planilha não respondeu direito. Confira se o App da Web está com acesso para “Qualquer pessoa”."); }
    if (!j.ok && j.codigo === "chave" && ch !== chave() && acao !== "ping") throw new Error("A chave foi trocada enquanto isso. Tentando de novo.");   // resposta atrasada, da chave antiga
    if (!j.ok) throw Object.assign(new Error(j.erro || "Erro na planilha."), { codigo: j.codigo }); return j;
  }
  const testar = v => { window.__APRES = false; return chamar("ping", {}, v); };
  return { chamar, testar, endereco, guardarChave, configurada: () => !!endereco() && !!chave() };
})();
