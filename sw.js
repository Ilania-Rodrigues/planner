// Guarda os arquivos do site (nunca os dados) para abrir na hora, mesmo com internet fraca. Rede primeiro; se passar de 2,5 s, usa a cópia.
// Ao mudar qualquer arquivo do site, troque a versão.
const VERSAO = "planner-33";
const ARQS = ["./", "index.html", "estilo.css", "config.js", "tema.js", "api.js", "fila.js", "rotina.js", "agenda.js", "agenda.css", "app.js", "manifest.webmanifest", "icone.svg", "icone-192.png", "logo.svg", "logo-escuro.svg", "gatos.svg", "espia.svg", "vazio.svg", "fredoka-latin.woff2", "figtree-latin.woff2", "figtree-latin-ext.woff2",
  "comum.css", "gata.css", "gata.js", "gata-desenho.js", "vida/", "vida/vida.css", "vida/vida.js", "vida/titulo.svg", "vida/titulo-escuro.svg", "vida/gata-estudante.svg", "vida/gata-financas.svg", "vida/gatas.css", "estudos/", "estudos/estudos.css", "estudos/estudos.js", "estudos/editais.css", "estudos/editais.js", "estudos/leitor.js", "estudos/planos.css", "estudos/planos.js", "estudos/montar.js", "estudos/prova.css", "estudos/prova.js", "estudos/metas.css", "estudos/metas-conta.js", "estudos/metas.js", "estudos/datas-planner.js", "financas/",
  "flashcards/", "flashcards/flashcards.css", "flashcards/flashcards.js", "flashcards/regras.js", "flashcards/texto.js", "flashcards/riscos.js", "flashcards/analises.js"];
self.addEventListener("install", e => e.waitUntil((async () => { const c = await caches.open(VERSAO); await Promise.all(ARQS.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => null))); await self.skipWaiting(); })()));
self.addEventListener("activate", e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith("planner-") && k !== VERSAO) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url); if (req.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSAO), copia = () => c.match(req, { ignoreSearch: true }).then(r => r || (req.mode === "navigate" ? c.match("index.html") : undefined));
    // "no-cache" também na página: senão o navegador junta a página antiga com o visual novo por até 10 minutos
    const rede = fetch(req.mode === "navigate" ? new Request(req.url, { cache: "no-cache", credentials: "same-origin" }) : new Request(req, { cache: "no-cache" })).then(r => { if (r.redirected && req.mode === "navigate") return Response.redirect(r.url, 302); if (r.ok && r.type === "basic") c.put(req, r.clone()); return r; }); rede.catch(() => {});
    try { return (await Promise.race([rede, new Promise(s => setTimeout(s, 2500, null))])) || (await copia()) || await rede; } catch (er) { return (await copia()) || Response.error(); }
  })());
});
