# Teste da aba Meta. Na pasta do projeto: python3 teste/metas.py   (dados inventados, com o relógio do navegador adiantado)
import subprocess,time,json,urllib.request,datetime as dt
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["node","teste/servidor.js","8941","8942"],stdout=subprocess.DEVNULL); time.sleep(1.2); B="http://127.0.0.1:8941/"; A="http://127.0.0.1:8942"; er=[]; n=0
g=lambda p:urllib.request.urlopen(A+p).read().decode()
def ok(m):
    global n; n+=1; print(" ok",n,m)
def aba(t): a=json.loads(g("/__est")).get(t,[[]]); return [dict(zip(a[0],l+[""]*(len(a[0])-len(l)))) for l in a[1:]]
ch=g("/__chave"); g("/__senha?gatinha2026")
def P(acao,**k): return json.loads(urllib.request.urlopen(urllib.request.Request(A+"/exec",data=json.dumps({"acao":acao,"chave":ch,**k}).encode())).read())
def ate(q,js):
    for _ in range(250):
        if q.evaluate(js): return
        time.sleep(.1)
    raise AssertionError(js)
def vazia(q): ate(q,"FilaProd.n()===0"); time.sleep(.2)
def nova(b,dia,**k):
    c=b.new_context(**{"viewport":{"width":1440,"height":900},"locale":"pt-BR","timezone_id":"America/Sao_Paulo",**k}); q=c.new_page(); q.clock.install(time=dt.datetime.fromisoformat(dia+"T15:00:00+00:00")); q.on("pageerror",lambda e:er.append(str(e)) if "ViewTransition" not in str(e) else None); q.on("console",lambda m:er.append(m.text) if m.type=="error" and "ERR_" not in m.text else None); q.add_locator_handler(q.locator("#caixa h2",has_text="Colocar estas datas no Planner?"),lambda: q.click("#caixa [data-fecha]")); return c,q
def entra(q): q.goto(B+"estudos/"); q.fill("#iChave","gatinha2026"); q.press("#iChave","Enter"); q.wait_for_selector("#lado li"); q.click("#lado li:nth-child(2) .pl-b"); q.click("[data-aba=meta]"); q.wait_for_selector(".pv-topo"); time.sleep(.3); vazia(q)
PL="pla-metas-0001"; MA=[("mat-adm-0001","Administrativo"),("mat-por-0001","Português"),("mat-orc-0001","Orçamento")]
AS=[dict(id=f"ass-{m[4:7]}-{k:04d}",id_materia=m,ordem=k,grupo="",titulo=f"{x} assunto {k}",revisao=False,cai=("edi-um-00001;edi-dois-001" if m!="mat-orc-0001" else "edi-dois-001")) for m,x in MA for k in range(1,9)]
AS[8].update(teo1="ok",fla1="ok",rev1="ok",que1="ok",t1=20,a1=8,d1="2026-12-01")
tp=json.dumps([dict(n="",t="x")]); EM=[dict(id=f"edm-{e}-{i}xxxx",id_edital=e2,ordem=i,grupo="",nome=x,questoes=qt,peso=1,topicos=tp,junto="") for e,e2,L in (("a","edi-um-00001",[("Administrativo",20),("Português",10)]),("b","edi-dois-001",[("Administrativo",10),("Português",10),("Orçamento",5)])) for i,(x,qt) in enumerate(L)]
DIAS=lambda q:q.evaluate("[...document.querySelectorAll('.me-d')].map(d=>[d.querySelector('h3').firstChild.textContent,[...d.querySelectorAll('li')].map(l=>l.innerText.replace(/\\s+/g,' '))])")
sem=lambda:[x for x in aba("est_semanas") if x["id_plano"]=="meta:"+PL]
def snap(d):
    M={}; [M.update(json.loads(x["marcas"])) for x in sem()]; return json.loads(M["D|"+d]) if "D|"+d in M else None
S=lambda i:next(x for x in aba("est_assuntos") if x["id"]==i)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); P("est_importar",dados=dict(est_planos=[dict(id="plano-base",nome="Antigo",editais="[]",ordem=0,ativo=True,ciclo="[]",volta=0),dict(id=PL,nome="Novo",editais=json.dumps(["edi-um-00001","edi-dois-001"]),ordem=1,ativo=False,ciclo=json.dumps([dict(id=f"c{i}",t=x,f=False) for i,x in enumerate(["Administrativo","Português","Administrativo","Orçamento"])]),volta=0)],est_materias=[dict(id="mat-velha-001",nome="História",ordem=1,ciclo=True,nota="")]+[dict(id=i,nome=x,ordem=k+1,ciclo=True,nota="",id_plano=PL) for k,(i,x) in enumerate(MA)],est_assuntos=AS+[dict(id="ass-vel-0001",id_materia="mat-velha-001",ordem=1,grupo="",titulo="Brasil",revisao=False)],est_editais=[dict(id="edi-um-00001",nome="Prova Um",arquivo="",prova="2027-02-14",ordem=1),dict(id="edi-dois-001",nome="Prova Dois",arquivo="",prova="2027-03-14",ordem=2)],est_edital_materias=EM))
    P("criar",tabela="tarefas",registro=dict(id="ciclo-teste-1",tipo="afazer",titulo="ESTUDOS | CICLO | X",repete="ciclo",espaco="pessoal",checklist=json.dumps([dict(id="c1",t="História",f=False)])))
    c,q=nova(b,"2027-01-04"); entra(q); q.click("[data-me=ajusta]"); q.fill("[name=ini]","2027-01-04"); q.click("#caixa [type=submit]"); vazia(q); q.click("[data-me=tudo]"); H=snap("2027-01-04"); assert H[0]["k"]=="t" and H[0]["m"]=="mat-adm-0001" and any(i["k"]=="t" and i["m"]=="mat-por-0001" for i in H),H
    D=DIAS(q); T=" ".join(x for _,L in D for x in L); assert D[-1][0]=="14/03" and "Prova" in D[-1][1][0]; reta=[L for d,L in D if (d[3:]=="01" and d[:2]>="30") or (d[3:]=="02" and d[:2]<"14") or (d[3:]=="02" and d[:2]>="27") or d[3:]=="03"]; assert reta and not any("Teoria" in x for L in reta for x in L),reta; dom=[d for d,L in D if dt.date(2027,int(d[3:]),int(d[:2])).weekday()==6]; assert dom==["14/02","14/03"],dom
    t=q.inner_text("#app"); assert "Conteúdo novo até 29/01" in t and "todo o conteúdo" in t and "Português assunto 1:" not in T; ok("meta segue o ciclo, para o conteúdo novo 15 dias antes de cada prova, e domingo é livre")
    a1,a2=[next(i for i in H if i["k"]=="t" and i["m"]==m)["a"] for m in ("mat-adm-0001","mat-por-0001")]; x=a1[0]; q.click(f"[data-mk='{x}|teo1']"); q.click(f"[data-mk='{x}|fla1']"); vazia(q); assert S(x)["teo1"]==S(x)["fla1"]=="ok" and snap("2027-01-04")==H; [q.click(f"[data-mk='{y}|{k}']") for y in a1[1:] for k in ("teo1","fla1")]; vazia(q); assert q.locator(".me-i.ok").count()==1 and "1 de" in q.inner_text(".rm"); q.click("[data-aba=materias]"); assert q.get_attribute(f"[data-mk='{x}|teo1']","aria-pressed")=="true"; ok("marcar na meta é a própria marca do assunto, e a lista de hoje não muda enquanto ela marca"); c.close()
    # dia seguinte: o que ficou vem na frente; o que foi visto vira questões
    c,q=nova(b,"2027-01-05"); entra(q); I=snap("2027-01-05"); f=next(i for i in I if i["a"]==a2 and i["k"]=="t"); assert f["v"]==1 and I[0]==f and any(i["k"]=="q" and set(i["a"])==set(a1) for i in I),I; assert "ficou de outro dia" in q.inner_text("#app"); z=a1[0]; q.fill(f"[data-n='{z}|t1|a1']","15"); q.fill(f"[data-n2='{z}|t1|a1']","12"); q.press(f"[data-n2='{z}|t1|a1']","Tab"); vazia(q); assert (S(z)["t1"],S(z)["a1"])==("15","12"); ok("não cumpriu: passa para o dia seguinte; questões do que já viu, com total e acertos")
    for i in I:
        for y in i["a"]:
            for k in dict(t=("teo1","fla1"),q=("que1",),r=("rev1",))[i["k"]]:
                if q.get_attribute(f"[data-mk='{y}|{k}']","aria-pressed")!="true": q.click(f"[data-mk='{y}|{k}']")
    assert "Meta de hoje cumprida" in q.inner_text("#app"); q.click("[data-me=adianta]"); vazia(q); N=snap("2027-01-05"); assert len(N)==len(I)+1 and N[-1]["k"]=="t" and not set(N[-1]["a"])&{y for i in I+H for y in i["a"]}; q.reload(); q.wait_for_selector(".pv-topo"); time.sleep(.6); assert q.locator(".me-i").count()==len(N); q.click("[data-me=tudo]"); r=[d for d,L in DIAS(q) if any("Revisão" in x and "Administrativo assunto 1" in x for x in L)]; assert r and r[0]=="11/01",r; ok("cumpriu tudo: dá para adiantar; revisão cai 7 dias depois"); q.click("[data-me=ajusta]"); q.uncheck("[name=d6]"); q.select_option("[name=min]","60"); q.click("#caixa [type=submit]"); vazia(q); M=json.loads(next(x for x in sem() if x["id"].startswith("meta-cfg"))["marcas"]); assert M=={"min":"60","dias":"1,2,3,4,5","ini":"2027-01-04"} and "1h por dia" in q.inner_text("#app") and not any(dt.date(2027,int(d[3:]),int(d[:2])).weekday()==5 for d,L in DIAS(q)); assert S(z)["teo1"]=="ok"; ok("mudar tempo e dias refaz as metas sem mexer nas marcas"); q.click("[data-aba=ciclo]"); assert q.locator(".sw thead th").count()==2; c.close()
    # reta final
    P("atualizar",tabela="est_semanas",id=next(x for x in sem() if x["id"].startswith("meta-cfg"))["id"],campos=dict(marca=dict(min="120",dias="1,2,3,4,5,6"))); [P("atualizar",tabela="est_assuntos",id=a["id"],campos=dict(teo1="ok",fla1="ok",que1="ok",rev1="ok")) for a in AS if a["id_materia"]!="mat-orc-0001"]
    c,q=nova(b,"2027-02-01"); entra(q); I=snap("2027-02-01"); assert I and all(i["k"]=="z" for i in I) and "Agora é só revisão e questões" in q.inner_text("#app"); por=[i for d,L in [(0,I)] for i in L if i["m"]=="mat-por-0001"]; q.click("[data-me=feito]"); vazia(q); assert q.locator(".me-i.ok").count()==1; M={}; [M.update(json.loads(x["marcas"])) for x in sem()]; assert all(M.get(f"Z|{I[0]['e']}|{y}")=="ok" for y in I[0]["a"]) and S(I[0]["a"][0])["que2"]==""; c.close()
    c,q=nova(b,"2027-02-02"); entra(q); J=snap("2027-02-02"); assert not {y for i in J for y in i["a"]}&set(I[0]["a"]); c.close(); c,q=nova(b,"2027-02-06"); entra(q); assert snap("2027-02-06")[0]["k"]=="s"; c.close()
    c,q=nova(b,"2027-02-08"); entra(q); J=snap("2027-02-08"); assert J[0]["k"]!="s" ; c.close(); c,q=nova(b,"2027-02-14"); entra(q); assert "Hoje é dia de prova" in q.inner_text("#app"); c.close(); c,q=nova(b,"2027-02-15"); entra(q); J=snap("2027-02-15"); assert J[0]["k"]=="t" and J[0]["m"]=="mat-orc-0001" and "Prova Um" not in q.inner_text("#app"); ok("reta final: revisão, simulado e prova; o revisado não volta; depois da primeira prova, segue para a segunda")
    # sem data da prova, e em Todas as matérias não aparece
    q.click("#lado li:nth-child(1) .pl-b"); t=q.inner_text("#app"); assert "ainda não tem a data da prova" in t and "Brasil" in t; q.click("#app [data-pv=datas]"); q.locator("#pvDatas [name=t]").first.fill("Prova"); q.locator("#pvDatas [name=d]").first.fill("2027-05-02"); q.click("#caixa [type=submit]"); vazia(q); t=q.inner_text("#app"); assert "02/05" in t and "ainda não tem" not in t,t[:600]; q.click("#lado [data-pl=todas]"); assert not q.is_visible("[data-aba=meta]") and q.locator("#abas button:visible").count()==3; c.close(); ok("cronograma sem data também tem meta, e a data pode ser colocada ali mesmo")
    for tm in ("claro","escuro"):
      for nm,w,h in (("pc",1440,900),("cel",390,844),("tab",820,1180)):
        c,q=nova(b,"2027-01-06",viewport={"width":w,"height":h}); c.add_init_script(f"localStorage.setItem('planner_tema','{tm}')"); entra(q); q.wait_for_timeout(250); q.screenshot(path=f"/tmp/me_{tm}_{nm}.png",full_page=True); assert q.evaluate("document.documentElement.scrollWidth")<=w,(tm,nm); q.click("[data-me=ajusta]"); q.wait_for_timeout(150); q.screenshot(path=f"/tmp/me_aj_{tm}_{nm}.png"); c.close()
    ok("telas em claro e escuro, computador, tablet e celular"); assert not er,er; print(n,"verificações passaram.")
finally: srv.terminate()
