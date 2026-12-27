# Teste completo (precisa de Node e do Playwright para Python). Na pasta do projeto: python3 teste/testar.py
import subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["node","teste/servidor.js","8903","8904"],stdout=subprocess.DEVNULL); time.sleep(1.2); B="http://127.0.0.1:8903/"; A="http://127.0.0.1:8904"; er=[]; n=0
g=lambda p:urllib.request.urlopen(A+p).read().decode()
def ok(m):
    global n; n+=1; print(" ok",n,m)
def aba(t): a=json.loads(g("/__abas"))[t]; return [dict(zip(a[0],l)) for l in a[1:]]
def T(t): return next(x for x in aba("tarefas") if x["titulo"]==t)
def nova(b,**k):
    c=b.new_context(**{"viewport":{"width":1366,"height":820},"locale":"pt-BR","timezone_id":"America/Sao_Paulo","bypass_csp":True,**k}); q=c.new_page(); q.on("pageerror",lambda e:er.append(str(e))); q.on("console",lambda m:er.append(m.text) if m.type=="error" and "ERR_" not in m.text and "Sem conexão" not in m.text and "chave" not in m.text.lower() and "Failed to fetch" not in m.text else None); return c,q
def vazia(q): q.wait_for_function("FilaProd.n()===0",timeout=20000); time.sleep(.2)
def entra(q,ch):
    q.fill("#iChave",ch); q.click("#bEnt")
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); ch=g("/__chave"); assert len(ch)==23
    c,q=nova(b); q.goto(B); q.wait_for_selector("#iChave"); q.screenshot(path="/tmp/d_ent.png"); entra(q,"errada"); q.wait_for_function("document.querySelector('#eEnt').textContent.includes('Chave errada')"); entra(q,ch.upper().replace("-"," ")); q.wait_for_selector(".pq"); q.wait_for_timeout(500); assert "Saúde" in q.inner_text("#nav"); assert "Agenda" not in q.inner_text("body") and "inan" not in q.inner_text("body"); ok("entra só com a chave certa; temas iniciais criados")
    assert not json.loads(urllib.request.urlopen(urllib.request.Request(A+"/exec",data=b'{"acao":"prod_carregar"}')).read())["ok"]; ok("sem a chave, a planilha não entrega nada")
    q.fill("[data-novo=habito]","Beber água"); q.press("[data-novo=habito]","Enter"); q.wait_for_selector("[data-tipo=habito] .pt"); [q.click("[data-mais]") for _ in range(3)]; vazia(q); q.wait_for_timeout(900); vazia(q); r=aba("tarefa_registros"); assert len(r)==1 and r[0]["mais"]=="3",r; ok("hábito: três toques contam 3")
    q.click("[data-novo-abre=diaria]"); q.fill("#pTit","saúde | treino | academia"); q.fill("#pHora","07:00"); [q.click(f"[data-dia={d}]") for d in ("sab","dom")]; q.fill("#pItem","Aquecer"); q.press("#pItem","Enter"); q.fill("#pItem","=1+1"); q.press("#pItem","Enter"); q.click("#pSalvar"); vazia(q); t=T("SAÚDE | TREINO | ACADEMIA"); sa=next(x["id"] for x in aba("etiquetas") if x["nome"]=="Saúde"); assert t["etiquetas"]==sa and t["hora"]=="07:00"; q.click("[data-tipo=diaria] [data-feito]"); q.wait_for_timeout(800); vazia(q); assert [x for x in aba("tarefa_registros") if x["id_tarefa"]==t["id"]][0]["feita"]=="true"; ok("diária com horário, lista e tema marcado pelo título")
    q.click("[data-tipo=diaria] [data-edita]"); q.click("[data-occ=pula]"); vazia(q); assert T("SAÚDE | TREINO | ACADEMIA")["excecoes"]; assert q.locator("[data-tipo=diaria] .pt").count()==0; q.click(".t-acao"); vazia(q); assert not T("SAÚDE | TREINO | ACADEMIA")["excecoes"]; ok("pular a diária só hoje (e desfazer)")
    q.click("[data-novo-abre=afazer]"); q.fill("#pTit","casa | conta | teste"); q.click("[data-pz]:nth-child(2)"); q.fill("#pHora","14:00"); q.fill("#pNotas","=SOMA(1)\nlinha 2"); q.fill("#pLink","drive.google.com/x"); q.press("#pLink","Enter"); q.fill("#pLoc","Rua A, 10"); q.click("#pSalvar"); assert "amanhã às 14:00" in q.inner_text("#toast"); vazia(q); x=T("CASA | CONTA | TESTE"); assert x["notas"]==" =SOMA(1)\nlinha 2" and "drive.google.com/x" in x["links"]; q.reload(); q.wait_for_selector("[data-tipo=afazer] .pt"); q.wait_for_timeout(500); assert "=SOMA(1)" in q.inner_text("[data-tipo=afazer]") and "Ver no mapa" not in q.inner_text("[data-tipo=afazer] .pt-c h3"); q.click("[data-tipo=afazer] [data-feito]"); vazia(q); assert T("CASA | CONTA | TESTE")["concluida_em"]; q.click(".t-acao"); vazia(q); assert not T("CASA | CONTA | TESTE")["concluida_em"]; ok("afazer com data, link e texto que parece fórmula")
    # sem internet: guarda e envia depois
    g("/__fora?1"); q.fill("[data-novo=afazer]","casa | offline"); q.press("[data-novo=afazer]","Enter"); q.wait_for_timeout(900); assert "aguardando internet" in q.inner_text("#sinc"); q.reload(); q.wait_for_selector(".pq"); assert "OFFLINE" in q.inner_text("[data-tipo=afazer]"); g("/__fora"); q.evaluate("FilaProd.enviar()"); vazia(q); assert T("CASA | OFFLINE"); ok("sem internet guarda no aparelho e envia depois")
    # temas
    q.click("[data-etq-edita]"); q.fill("#pEtA","Gatos"); q.press("#pEtA","Enter"); vazia(q); g1=next(x for x in aba("etiquetas") if x["nome"]=="Gatos"); q.click(f"[data-ec='{g1['id']}']"); q.click(f"[data-ecv='{g1['id']}|10']"); vazia(q); assert next(x for x in aba("etiquetas") if x["nome"]=="Gatos")["cor"]=="10"; q.select_option(f"[data-ej='{g1['id']}']",label="dentro de Casa"); vazia(q); q.screenshot(path="/tmp/d_temas.png"); q.click(f"[data-ex='{g1['id']}']"); q.click(f"[data-ex='{g1['id']}']"); vazia(q); assert not [x for x in aba("etiquetas") if x["nome"]=="Gatos"]; q.click(".macoes [data-fecha]"); q.wait_for_timeout(300); ok("temas: criar, cor, dentro de outro, excluir")
    q.locator("[data-tipo=afazer] [data-edita]",has_text="OFFLINE").click(); q.click("#pExc"); q.click("#pExc"); vazia(q); assert not [x for x in aba("tarefas") if "OFFLINE" in x["titulo"]]; ok("excluir")
    # exemplo não mistura com os dados
    q.click("#btnApres"); q.wait_for_selector("text=PLANTAS"); k=len(aba("tarefas")); q.fill("[data-novo=afazer]","x"); q.press("[data-novo=afazer]","Enter"); q.wait_for_timeout(500); q.click("#btnApres"); q.wait_for_timeout(700); assert "PLANTAS" not in q.inner_text("#app") and len(aba("tarefas"))==k; ok("tarefas de exemplo não gravam nada")
    # chave trocada com alteração pendente: pede a nova e envia o que faltava
    g("/__troca"); q.fill("[data-novo=afazer]","casa | pendente"); q.press("[data-novo=afazer]","Enter"); q.wait_for_selector("#iChave",timeout=8000); assert "chave mudou" in q.inner_text("#eEnt") and "enviada" in q.inner_text("#eEnt")
    q.fill("#iChave","meio-dig"); q.evaluate("window.dispatchEvent(new Event('focus'))"); q.wait_for_timeout(700); assert q.input_value("#iChave")=="meio-dig"; entra(q,"novachaveparateste22"); q.wait_for_selector(".pq"); vazia(q); assert T("CASA | PENDENTE"); ok("chave trocada: pede a nova sem perder o que estava pendente")
    # Pessoal e Trabalho: duas gavetas que nunca se ligam
    api=lambda **k:json.loads(urllib.request.urlopen(urllib.request.Request(A+"/exec",data=json.dumps({"chave":"novac-havep-arate-ste22",**k}).encode())).read())
    nav=lambda:q.inner_text("#nav"); app=lambda:q.inner_text("#app"); tr=lambda e:q.click(f"#espaco [data-espaco={e}]")
    assert "Casa" in nav() and "Trabalho" not in nav() and "CASA | PENDENTE" in app(); q.fill("[data-novo=habito]","rascunho pessoal"); tr("trabalho"); q.wait_for_timeout(300)
    assert "Trabalho" in nav() and not any(x in nav() for x in("Casa","Saúde","Estudos","Pessoal","Lazer")); assert not any(x in app() for x in("CASA","SAÚDE","Beber")); assert q.input_value("[data-novo=habito]")==""
    q.fill("[data-novo=afazer]","casa | projeto secreto"); q.press("[data-novo=afazer]","Enter"); vazia(q); s=T("CASA | PROJETO SECRETO"); assert s["espaco"]=="trabalho" and s["etiquetas"]==""
    q.click("[data-etq-edita]"); q.fill("#pEtA","Casa"); q.press("#pEtA","Enter"); vazia(q); assert sorted(x["espaco"] for x in aba("etiquetas") if x["nome"]=="Casa")==["pessoal","trabalho"]; assert q.eval_on_selector_all("#pEts [data-en]","L=>L.map(i=>i.value)")==["Trabalho","Casa"]; q.click(".macoes [data-fecha]"); q.wait_for_timeout(300)
    q.click("[data-novo-abre=afazer]"); assert "Saúde" not in q.inner_text("#modalBody") and "Lazer" not in q.inner_text("#modalBody"); q.fill("#pTit","saúde | x"); q.click("[data-pz]:nth-child(2)"); q.fill("#pHora","14:00"); assert "Bate com" not in q.inner_text("#modalBody"); q.click("[data-fecha]"); q.wait_for_timeout(300)
    q.fill("#pBusca","pendente"); q.wait_for_timeout(300); assert "PENDENTE" not in app(); tr("pessoal"); q.wait_for_timeout(300); assert q.input_value("#pBusca")=="" and "SECRETO" not in app() and "CASA | PENDENTE" in app(); q.fill("#pBusca","secreto"); q.wait_for_timeout(300); assert "SECRETO" not in app(); q.fill("#pBusca",""); q.wait_for_timeout(300)
    tr("trabalho"); q.reload(); q.wait_for_selector(".pq"); q.wait_for_timeout(700); assert "SECRETO" in app() and "PENDENTE" not in app()
    sa=next(x["id"] for x in aba("etiquetas") if x["nome"]=="Saúde"); api(acao="atualizar",tabela="tarefas",id=s["id"],campos={"etiquetas":sa,"espaco":"pessoal"}); s=T("CASA | PROJETO SECRETO"); assert s["etiquetas"]=="" and s["espaco"]=="trabalho"
    tw=next(x["id"] for x in aba("etiquetas") if x["nome"]=="Trabalho"); api(acao="atualizar",tabela="etiquetas",id=sa,campos={"junto":tw}); assert next(x for x in aba("etiquetas") if x["id"]==sa)["junto"]==""; tr("pessoal"); q.wait_for_timeout(300); ok("Pessoal e Trabalho não se misturam: menu, busca, temas, choque de horário, recarregar e a própria planilha recusa")
    # relógio e avisos de horário, cada lado com os seus
    import datetime; hj=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).strftime("%Y-%m-%d"); av=lambda:q.inner_text("#avisos") if q.locator("#avisos").count() else ""
    def hora(x): q.clock.set_fixed_time(hj+"T"+x+":00-03:00"); q.wait_for_timeout(1300)
    hora("09:15"); assert q.inner_text("#relogio b")=="09:15"; q.click("#espaco [data-espaco=trabalho]"); q.wait_for_timeout(200)
    def cria(tit,ini,fim=""):
        q.click("[data-novo-abre=afazer]"); q.fill("#pTit",tit); q.click("[data-pz]:nth-child(1)"); q.fill("#pHora",ini); q.fill("#pHoraF",fim); q.click("#pSalvar"); q.wait_for_timeout(400)
    cria("reunião | equipe","10:00"); assert av()=="",av(); hora("09:30"); assert "Faltam 30 min" in av() and "REUNIÃO | EQUIPE" in av() and "10:00" in av(); hora("09:59"); assert "Falta 1 min" in av(); hora("10:00"); assert "É agora" in av(); hora("10:20"); assert "Passou do horário" in av() and "há 20 min" in av()
    q.click("#espaco [data-espaco=pessoal]"); q.wait_for_timeout(300); assert "REUNIÃO" not in av() and "REUNIÃO" not in q.inner_text("body"); q.click("#espaco [data-espaco=trabalho]"); q.wait_for_timeout(300); assert "Passou do horário" in av()
    q.click("#avisos .av-ok"); q.wait_for_timeout(300); assert av()==""; vazia(q); assert T("REUNIÃO | EQUIPE")["concluida_em"]
    cria("cliente | visita","10:30","11:30"); assert "Faltam 10 min" in av(); q.click("#avisos .av-x"); assert av()==""; hora("11:00"); assert "Está na hora" in av(); hora("11:30"); assert "Passou do horário" in av(); q.click("#avisos .av-x"); hora("11:31"); assert av()==""; q.reload(); q.wait_for_selector(".pq"); q.wait_for_timeout(500); assert av()==""; vazia(q)
    q.click("#espaco [data-espaco=pessoal]"); q.wait_for_timeout(300); ok("relógio e avisos: 30 min antes, na hora, depois, concluir, dispensar e cada lado com os seus")
    # sair com a planilha lenta e com outra aba aberta
    q2=c.new_page(); q2.goto(B); q2.wait_for_selector(".pq"); g("/__lento?1500"); q.reload(); q.wait_for_selector(".pq"); q.click("[data-sai]"); q.click("[data-sim]"); q.wait_for_selector("#iChave"); q2.wait_for_selector("#iChave",timeout=3000); q.wait_for_timeout(2600); assert q.is_visible("#iChave") and q2.is_visible("#iChave"); g("/__lento?0"); assert q.evaluate("Object.keys(localStorage).filter(k=>/chave|cache|fila/.test(k)).length")==0; ok("sair apaga tudo do aparelho, nas duas abas, mesmo com a planilha lenta"); c.close()
    for cor in ("areia","rosa","lilas","verde","azul","bebe"):
      for tm in ("claro","escuro"):
        for nm,w,h in (("pc",1366,820),("cel",390,844)):
          c,q=nova(b,viewport={"width":w,"height":h},bypass_csp=False); c.add_init_script(f"localStorage.setItem('planner_tema','{tm}');localStorage.setItem('planner_apres','\"1\"')"); q.goto(B+f"c-{cor}/"); q.wait_for_selector(".pt >> visible=true"); q.wait_for_timeout(250); q.screenshot(path=f"/tmp/d_{cor}_{tm}_{nm}.png"); assert q.evaluate("document.documentElement.scrollWidth")<=w,(cor,tm,nm)
          if cor in("areia","rosa") and nm=="cel": q.click("[data-novo-abre=atual]"); q.wait_for_timeout(350); q.screenshot(path=f"/tmp/d_{cor}_{tm}_ed.png"); q.click(".mhd [data-fecha]"); q.wait_for_timeout(300); q.click("#tabbar [data-ir-etq]"); q.wait_for_timeout(300); q.screenshot(path=f"/tmp/d_{cor}_{tm}_menu.png")
          c.close()
    ok("seis cores, claro e escuro, computador e celular"); assert not er,er; print(n,"verificações passaram.")
finally: srv.terminate()
