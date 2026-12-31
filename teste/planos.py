# Teste dos cronogramas por edital (coluna da esquerda). Na pasta do projeto: python3 teste/planos.py [copia.json]   (dados inventados; a cópia real, se houver, fica fora do repositório)
import subprocess,time,json,sys,urllib.request
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["node","teste/servidor.js","8921","8922"],stdout=subprocess.DEVNULL); time.sleep(1.2); B="http://127.0.0.1:8921/"; A="http://127.0.0.1:8922"; er=[]; n=0
g=lambda p:urllib.request.urlopen(A+p).read().decode()
def ok(m):
    global n; n+=1; print(" ok",n,m)
def aba(t): a=json.loads(g("/__est")).get(t,[[]]); return [dict(zip(a[0],l+[""]*(len(a[0])-len(l)))) for l in a[1:]]
ch=g("/__chave"); g("/__senha?gatinha2026")
def P(acao,**k):
    r=json.loads(urllib.request.urlopen(urllib.request.Request(A+"/exec",data=json.dumps({"acao":acao,"chave":ch,**k}).encode())).read()); return r
def ate(q,js):
    for _ in range(250):
        if q.evaluate(js): return
        time.sleep(.1)
    raise AssertionError(js)
def vazia(q): ate(q,"FilaProd.n()===0"); time.sleep(.2)
def nova(b,**k):
    c=b.new_context(**{"viewport":{"width":1440,"height":900},"locale":"pt-BR","timezone_id":"America/Sao_Paulo",**k}); q=c.new_page(); q.on("pageerror",lambda e:er.append(str(e)) if "ViewTransition" not in str(e) else None); q.on("console",lambda m:er.append(m.text) if m.type=="error" and "ERR_" not in m.text else None); return c,q
def entra(q): q.goto(B+"estudos/"); q.fill("#iChave","gatinha2026"); q.press("#iChave","Enter"); q.wait_for_selector("#lado li")
M=[("mat-aaaa-0000","Português"),("mat-bbbb-0000","Informática"),("mat-cccc-0000","Vendas")]
T=[(0,"Substantivo",1),(0,"Adjetivo",1),(0,"Verbos",0),(0,"Crase",1),(0,"Regência Verbal",0),(0,"Regência Nominal",0),(1,"Proteção: antimalware e firewall",1),(1,"Lei nº 13.709 (LGPD)",1),(2,"Técnicas de vendas",1)]
ASS=[dict(id=f"ass-aaaa-{k:04d}",id_materia=M[m][0],ordem=k,grupo="",titulo=t,revisao=False,**({"teo1":"ok","fla1":"ok","rev1":"ok","que1":"ok","t1":10,"a1":8,"d1":"2026-05-0%d"%(k+1)} if v else {})) for k,(m,t,v) in enumerate(T)]
tp=lambda *L:json.dumps([dict(n="",t=t) for t in L])
ED=[dict(id="edi-bacen-01",nome="Bacen",arquivo="",prova="2027-04-11",ordem=1),dict(id="edi-itait-01",nome="Itaitinga",arquivo="",prova="",ordem=2)]
EM=[dict(id="edm-1-xxxxx",id_edital="edi-bacen-01",ordem=1,grupo="",nome="Língua Portuguesa",questoes=10,peso=1,topicos=tp("Emprego do sinal indicativo de crase","Regência verbal e nominal"),junto=""),
 dict(id="edm-2-xxxxx",id_edital="edi-bacen-01",ordem=2,grupo="",nome="Letramento em Tecnologia",questoes=5,peso=1,topicos=tp("Medidas de proteção: firewall e cópias de segurança (backup)","Lei Geral de Proteção de Dados (LGPD)","Banco de dados"),junto=""),
 dict(id="edm-3-xxxxx",id_edital="edi-itait-01",ordem=1,grupo="",nome="Língua Portuguesa Nível Médio",questoes=5,peso=1,topicos=tp("Crase","Acentuação gráfica"),junto=""),
 dict(id="edm-4-xxxxx",id_edital="edi-itait-01",ordem=2,grupo="",nome="Técnico Administrativo",questoes=10,peso=3,topicos=tp("Atos administrativos","Serviços públicos"),junto="")]
CIC=[dict(id="c1",t="Português",f=True),dict(id="c2",t="Informática",f=False),dict(id="c3",t="Vendas",f=False)]
def ck():
    a=json.loads(g("/__abas"))["tarefas"]; return json.loads(next(dict(zip(a[0],l)) for l in a[1:] if l[0]=="ciclo-teste-1")["checklist"])
S=lambda i:next(x for x in aba("est_assuntos") if x["id"]==i)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); P("est_importar",dados=dict(est_materias=[dict(id=i,nome=x,ordem=k+1,ciclo=True,nota="") for k,(i,x) in enumerate(M)],est_assuntos=ASS,est_editais=ED,est_edital_materias=EM,est_simulados=[dict(id="sim-1-teste",nome="Antigo",data="2026-11-15",itens=json.dumps([dict(m=M[0][0],q=10,a=7)]))],est_semanas=[dict(id="sem-2026-01-05",inicio="2026-01-05",marcas=json.dumps({M[0][0]:"ok"}))]))
    P("criar",tabela="tarefas",registro=dict(id="ciclo-teste-1",tipo="afazer",titulo="ESTUDOS | CICLO | X",repete="ciclo",espaco="pessoal",checklist=json.dumps(CIC)))
    antes=aba("est_assuntos"); assert not P("criar",tabela="est_planos",registro=dict(id="pla-ruim-1",nome=""))["ok"]
    c,q=nova(b); entra(q); assert q.locator("#lado li").count()==1 and "Estudando agora" in q.inner_text("#lado") and "3 matérias" in q.inner_text("#lado"); q.click("#lado [data-pl=editar]"); assert q.locator("[data-apaga]").count()==0; q.fill("[name=nome]","Banco do Brasil"); q.click("#caixa [type=submit]"); vazia(q); assert [(x["id"],x["nome"],x["ativo"]) for x in aba("est_planos")]==[("plano-base","Banco do Brasil","true")] and aba("est_assuntos")==antes; ok("o que já existia vira o primeiro cronograma, com nome, sem mexer em nenhum assunto")
    q.click("[data-aba=editais]"); q.click("#app [data-pl=novo]"); q.click("#caixa [type=submit]"); assert "pelo menos um edital" in q.inner_text("#eJ"); q.check("[name=e_edi-bacen-01]"); q.check("[name=e_edi-itait-01]"); q.click("#caixa [type=submit]"); assert "Escolha como entra" in q.inner_text("#eJ"); q.check("[value=reforco]"); q.click("#caixa [type=submit]")
    t=q.inner_text("#caixa"); assert "Bacen e Itaitinga" in t and "3 matérias" in t and "8 assuntos" in t,t; assert [q.input_value(f"[name=n{i}]") for i in range(3)]==["Técnico Administrativo","Língua Portuguesa","Letramento em Tecnologia"]; [x.click() for x in q.locator("#caixa summary").all()]; q.wait_for_timeout(100); q.screenshot(path="/tmp/pl_conf.png"); par=lambda x:q.locator(".pl-par",has_text=x); assert "já visto" in par("crase").inner_text() and "Regência Nominal" in par("Regência").inner_text() and "ainda não visto" in par("Regência").inner_text() and "só uma parte" in par("firewall").inner_text() and not par("firewall").locator("input").is_checked(); q.click("#caixa [type=submit]"); vazia(q)
    pl=next(x for x in aba("est_planos") if x["id"]!="plano-base"); nm=[x for x in aba("est_materias") if x["id_plano"]==pl["id"]]; assert len(nm)==3 and pl["ativo"]=="false" and [x["t"] for x in json.loads(pl["ciclo"])].count("Técnico Administrativo")==1,pl["ciclo"]; na=[x for x in aba("est_assuntos") if x["id_materia"] in {m["id"] for m in nm}]; N=lambda x:next(y for y in na if x in y["titulo"]); assert len(na)==8 and (N("crase")["teo1"],N("crase")["fla1"],N("crase")["rev1"],N("crase")["t1"])==("ok","ok","","") and N("crase")["cai"]=="edi-bacen-01;edi-itait-01" and N("Regência")["teo1"]=="" and N("firewall")["elo"]=="" and N("LGPD")["teo1"]=="ok"
    limpa=lambda L:[{k:v for k,v in x.items() if k not in("elo","atualizado_em")} for x in L]; assert limpa(aba("est_assuntos")[:len(antes)])==limpa(antes); ok("criar: junta os dois editais por peso, separa os assuntos, traz o que já foi visto e não muda nada do antigo")
    assert "Bacen e Itaitinga" in q.inner_text("#lado li.on") and "2 assuntos você já viu" in q.inner_text("#app").replace("\n"," "),q.inner_text("#app")[:400]; assert "Vendas" not in q.inner_text("#app"); q.click("[data-aba=simulados]"); assert "Nenhum simulado" in q.inner_text("#app"); q.click("[data-novosim]"); q.locator("[name^=q_]").first.fill("5"); q.click("#caixa [type=submit]"); vazia(q); assert aba("est_simulados")[1]["id_plano"]==pl["id"]
    q.click("#lado li:first-child .pl-b"); assert "Antigo" in q.inner_text("#app") and q.locator(".gs .bloco").count()==1; q.click("[data-aba=resumo]"); assert "Vendas" in q.inner_text("#app") and "Técnico" not in q.inner_text("#app"); ok("cada cronograma mostra só as suas matérias, simulados e números")
    q.click("#lado li:nth-child(2) .pl-b"); q.click("[data-aba=materias]"); q.click(".sel >> text=Língua Portuguesa"); r=N("Regência")["id"]; cr=N("crase")["id"]; assert "Banco do Brasil: já visto, 80%" in q.inner_text(f"#a-{cr}") and "cai nos dois" in q.inner_text(f"#a-{cr}") and "só Bacen" in q.inner_text(f"#a-{r}")
    q.click(f"[data-mk='{r}|teo1']"); assert "Marcado também em Banco do Brasil" in q.inner_text("#toast"); vazia(q); assert S("ass-aaaa-0004")["teo1"]==S("ass-aaaa-0005")["teo1"]=="ok"; q.click(f"[data-mk='{r}|teo1']"); vazia(q); assert S("ass-aaaa-0004")["teo1"]==S("ass-aaaa-0005")["teo1"]==""
    q.click(f"[data-mk='{cr}|rev1']"); q.click(f"[data-mk='{cr}|rev1']"); vazia(q); assert S("ass-aaaa-0003")["rev1"]=="ok"; q.click("#lado li:first-child .pl-b"); q.click(".sel >> text=Português"); q.click("[data-mk='ass-aaaa-0004|teo1']"); vazia(q); assert S(r)["teo1"]==""; q.click("[data-mk='ass-aaaa-0005|teo1']"); vazia(q); assert S(r)["teo1"]=="ok"; ok("ligados: marca nos dois; o que junta dois só marca com os dois prontos; desmarcar não apaga o que já estava feito")
    q.click("[data-ed='ass-aaaa-0000']"); q.select_option("[name=ligar]",N("Acentuação")["id"]); q.click("#caixa [type=submit]"); vazia(q); assert S("ass-aaaa-0000")["elo"]==S(N("Acentuação")["id"])["elo"]!=""; q.click("[data-ed='ass-aaaa-0000']"); q.uncheck(f"[name=lig_{N('Acentuação')['id']}]"); q.click("#caixa [type=submit]"); vazia(q); assert S(N("Acentuação")["id"])["elo"]==""; ok("ligar e desligar um assunto à mão")
    q.click("#lado li:nth-child(2) .pl-b"); q.click("[data-aba=ciclo]"); assert "Vez em Bacen e Itaitinga" in q.inner_text(".vez") and "ainda não está no Planner" in q.inner_text("#app"); q.click("[data-andar]"); vazia(q); assert ck()==CIC; f=json.loads(next(x for x in aba("est_planos") if x["id"]==pl["id"])["ciclo"]); assert f[0]["f"] and not f[1]["f"]; w=[x for x in aba("est_semanas") if x["id_plano"]==pl["id"]]; assert len(w)==1
    q.click("[data-pl=fila]"); q.click("[data-fl=x4]") if q.locator("[data-fl=x4]").count() else None; q.select_option("#plMais","Língua Portuguesa"); q.click("[data-fl=s1]"); q.click("#caixa [type=submit]"); vazia(q); assert json.loads(next(x for x in aba("est_planos") if x["id"]==pl["id"])["ciclo"])[0]["t"]!=f[0]["t"]
    q.click("[data-pl=estudar]"); vazia(q); assert [i["t"] for i in ck()]!=[i["t"] for i in CIC]; Q=aba("est_planos"); assert [x["ativo"] for x in Q]==["false","true"] and json.loads(Q[0]["ciclo"])==CIC
    v=next(i for i in ck() if not i["f"]); P("prod_marcar",id_tarefa="ciclo-teste-1",data=time.strftime("%Y-%m-%d"),itens={v["id"]:True}); w=[x for x in aba("est_semanas") if x["id_plano"]==pl["id"]]; mid=next(x["id"] for x in nm if x["nome"]==v["t"]); assert json.loads(w[0]["marcas"]).get(mid)=="ok" and len([x for x in aba("est_semanas") if not x["id_plano"]])==1
    q.reload(); q.wait_for_selector("#lado li"); time.sleep(.8); q.click("#lado li:first-child .pl-b"); q.click("[data-pl=estudar]"); vazia(q); assert ck()==CIC; ok("ciclo: cada um guarda a sua fila; o Planner segue o escolhido e o antigo volta exatamente como estava")
    v2=c.new_page(); v2.goto(B+"vida/"); v2.evaluate("()=>{const c=JSON.parse(localStorage.estudos_cache);delete c.D.temPl;delete c.D.planos;localStorage.estudos_cache=JSON.stringify(c)}"); time.sleep(.2); assert q.locator("#lado li").count()==2 and q.is_visible("#lado"); time.sleep(1); v2.close(); ok("outra aba com o site antigo não some com a coluna")
    q.click("#lado li:nth-child(2) .pl-b"); q.click("#lado li.on [data-pl=editar]"); q.click("[data-apaga]"); q.click("[data-apaga]"); vazia(q); assert q.locator("#lado li").count()==1; assert limpa(aba("est_assuntos")[:4])==limpa(antes[:4]) and S("ass-aaaa-0004")["teo1"]=="ok"; q.click("[data-aba=materias]"); assert "Bacen" not in q.inner_text("#app"); q.click("[data-mk='ass-aaaa-0002|teo1']"); vazia(q); q.reload(); q.wait_for_selector("#lado li"); time.sleep(.6); assert q.locator("#lado li").count()==1; ok("apagar um cronograma: o outro fica inteiro"); c.close()
    if len(sys.argv)>1:
        D=json.load(open(sys.argv[1])); num=lambda r:{k:(None if v=="" else float(v) if k in("ordem","peso") else int(v)) if k in("ordem","peso","questoes","redacao") or k[:1] in "ta" and k[1:] in "123" or k[:2] in("rt","ra") and k[2:] in "123" else (v=="true") if k in("revisao","ciclo") else v for k,v in r.items()}
        P("est_importar",dados={t:[num(r) for r in L] for t,L in D.items() if t!="est_planos"})
    P("atualizar",tabela="est_planos",id=pl["id"],campos={"apagado":""})
    for tm in ("claro","escuro"):
      for nm_,w,h in (("pc",1440,900),("cel",390,844),("tab",820,1180)):
        c,q=nova(b,viewport={"width":w,"height":h}); c.add_init_script(f"localStorage.setItem('planner_tema','{tm}')"); entra(q); q.click("#lado li:nth-child(2) .pl-b")
        for t in ("resumo","materias","ciclo","editais"): q.click(f"[data-aba={t}]"); q.wait_for_timeout(250); q.screenshot(path=f"/tmp/pl_{t}_{tm}_{nm_}.png"); assert q.evaluate("document.documentElement.scrollWidth")<=w,(t,tm,nm_)
        q.evaluate("document.querySelector('[data-pl=novo]').click()"); q.wait_for_timeout(250); q.screenshot(path=f"/tmp/pl_novo_{tm}_{nm_}.png"); c.close()
    ok("telas em claro e escuro, computador, tablet e celular"); assert not er,er; print(n,"verificações passaram.")
finally: srv.terminate()
