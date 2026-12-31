# Teste da aba Editais e cronograma. Na pasta do projeto: python3 teste/editais.py   (editais inventados, em PDF feito na hora; precisa de reportlab)
import subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
srv=subprocess.Popen(["node","teste/servidor.js","8911","8912"],stdout=subprocess.DEVNULL); time.sleep(1.2); B="http://127.0.0.1:8911/"; A="http://127.0.0.1:8912"; er=[]; n=0
g=lambda p:urllib.request.urlopen(A+p).read().decode()
def ok(m):
    global n; n+=1; print(" ok",n,m)
def aba(t): a=json.loads(g("/__est")).get(t,[[]]); return [dict(zip(a[0],l)) for l in a[1:]]
ch=g("/__chave"); g("/__senha?gatinha2026")
def P(acao,**k): return json.loads(urllib.request.urlopen(urllib.request.Request(A+"/exec",data=json.dumps({"acao":acao,"chave":ch,**k}).encode())).read())
def pdf(nome,paginas):
    c=canvas.Canvas(nome,pagesize=A4)
    for i,L in enumerate(paginas):
        c.setFont("Helvetica",10); c.drawString(200,810,"BANCO DE TESTE | CONCURSO")
        y=780
        for l in L:
            if isinstance(l,tuple): c.drawString(150,y,l[0]); c.drawString(420,y,str(l[1]))
            else: c.drawString(50,y,l)
            y-=15
        c.drawString(290,20,str(i+1)); c.showPage()
    c.save()
X=["1.1 O concurso será regido por este edital, conforme a Lei nº 8.112/1990."]
pdf("/tmp/ed1.pdf",[["EDITAL Nº 02","Banco Central do Brasil torna público o concurso."]+X,["Cada questão de Conhecimentos Específicos terá peso 1,5 (um e meio).",("Disciplinas","Questões"),("Língua Portuguesa",10),("Letramento em Tecnologia",10),("Noções de Direito Constitucional e Administrativo",20),("Total",40)],X,
 ["ANEXO I – CONTEÚDO PROGRAMÁTICO","O conteúdo programático contempla legislação e doutrina.","MÓDULO I - CONHECIMENTOS GERAIS","LÍNGUA PORTUGUESA: 1. Compreensão e interpretação de textos. 2 Domínio da ortografia oficial. 3 Domínio da estrutura","do período. 3.1 Emprego do sinal indicativo de crase. 3.2 Emprego dos sinais de pontuação.","LETRAMENTO EM TECNOLOGIA: 1. Segurança da Informação. 1.1. Conceitos e a Lei nº 13.709/2018. 2. Inteligência"],
 ["artificial generativa.","MÓDULO II - CONHECIMENTOS ESPECÍFICOS","NOÇÕES DE DIREITO CONSTITUCIONAL E","ADMINISTRATIVO","Noções de Direito Constitucional: 1. Princípios fundamentais. 2. Direitos e garantias. Noções de Direito Administrativo:","1. Atos administrativos. 2. Lei nº 8.112/1990.","ANEXO II – MODELO DE DECLARAÇÃO","Eu declaro: 1. que li."]])
pdf("/tmp/ed2.pdf",[["Banco do Nordeste do Brasil"]+X,X,["ANEXO II - CONTEÚDOS PROGRAMÁTICOS","CONHECIMENTOS BÁSICOS","LÍNGUA PORTUGUESA: 1 - Interpretação de textos. 2 - Crase. 3 - Regência verbal.","CONHECIMENTOS ESPECÍFICOS","CONHECIMENTOS BANCÁRIOS: 1 - Sistema Financeiro Nacional: CMN; COPOM. 2 - Garantias. 3 - Lei nº 9.613."]])
pdf("/tmp/ed3.pdf",[[],[]]); open("/tmp/ed4.pdf","w").write("isto não é um pdf"); open("/tmp/ed5.docx","w").write("x")
M=[("mat-aaaa-0000","Português"),("mat-bbbb-0000","Informática"),("mat-cccc-0000","Geografia")]
As=[dict(id=f"ass-aaaa-{k:04d}",id_materia=m,ordem=k,grupo="",titulo=t,revisao=False,teo1=x,fla1=x,rev1=x,que1=x) for k,(m,t,x) in enumerate([(M[0][0],"Interpretação de texto","ok"),(M[0][0],"Crase",""),(M[0][0],"Ortografia",""),(M[1][0],"Segurança da informação","")])]
def ate(q,js):   # sem wait_for_function: a página roda com a proteção (CSP) ligada, para provar que o leitor de PDF funciona com ela
    for _ in range(200):
        if q.evaluate(js): return
        time.sleep(.1)
    raise AssertionError(js)
def vazia(q): ate(q,"FilaProd.n()===0"); time.sleep(.2)
def nova(b,**k):
    c=b.new_context(**{"viewport":{"width":1366,"height":900},"locale":"pt-BR","timezone_id":"America/Sao_Paulo",**k}); q=c.new_page(); q.on("pageerror",lambda e:er.append(str(e)) if "ViewTransition" not in str(e) else None); q.on("console",lambda m:er.append(m.text) if m.type=="error" and "ERR_" not in m.text else None); return c,q
def entra(q): q.goto(B+"estudos/"); q.fill("#iChave","gatinha2026"); q.press("#iChave","Enter"); q.wait_for_selector("#app .bloco, #app .sel")
def linha(q,t): return q.locator(".edt-t .edt-l",has_text=t).first
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); P("est_importar",dados=dict(est_materias=[dict(id=i,nome=x,ordem=k+1,ciclo=True,nota="") for k,(i,x) in enumerate(M)],est_assuntos=As))
    P("criar",tabela="tarefas",registro=dict(id="ciclo-teste-1",tipo="afazer",titulo="ESTUDOS | CICLO | X",repete="ciclo",espaco="pessoal",checklist=json.dumps([dict(id="c1",t="Português",f=False),dict(id="c2",t="Informática",f=False),dict(id="c3",t="Português",f=False)])))
    assert not P("criar",tabela="est_editais",registro=dict(id="edi-ruim-1",nome=""))["ok"] and not P("criar",tabela="est_edital_materias",registro=dict(id="edm-ruim-1",nome="x",id_edital="e",topicos="{"))["ok"]; assert "est_editais" not in json.loads(g("/__abas")); ok("abas novas só na DB_ESTUDOS, e dado errado não entra")
    c,q=nova(b); entra(q); q.click("[data-aba=editais]"); assert "Coloque aqui" in q.inner_text("#app") and q.locator(".edt-t").count()==0
    q.set_input_files("#edtArq",["/tmp/ed1.pdf","/tmp/ed2.pdf"]); q.wait_for_selector(".edt-f",timeout=30000); assert q.input_value("[name=nome]")=="Banco Central do Brasil"
    nm=[q.input_value(f"[name=n{i}]") for i in range(q.locator(".edt-m").count())]; assert nm==["Língua Portuguesa","Letramento em Tecnologia","Noções de Direito Constitucional e Administrativo"],nm; assert [q.input_value(f"[name=q{i}]") for i in range(3)]==["10","10","20"] and [q.input_value(f"[name=p{i}]") for i in range(3)]==["1","1","1,5"]
    q.screenshot(path="/tmp/ed_conferir.png"); t=q.locator(".edt-m").nth(2); t.locator("summary").click(); assert t.locator("li").all_inner_texts()==["Noções de Direito Constitucional","1. Princípios fundamentais","2. Direitos e garantias","Noções de Direito Administrativo","1. Atos administrativos","2. Lei nº 8.112/1990"],t.locator("li").all_inner_texts(); ok("PDF: matérias, questões, peso e tópicos separados; número de lei não vira tópico e o anexo seguinte fica de fora")
    q.fill("[name=prova]","2027-04-11"); q.click("#caixa [type=submit]"); ate(q,"document.querySelector('[name=nome]')?.value==='Banco do Nordeste'"); q.fill("[name=q0]","10"); q.fill("[name=q1]","abc"); q.click("#caixa [type=submit]"); assert "só com números" in q.inner_text("#eJ"); q.fill("[name=q1]","40"); q.fill("[name=p1]","2"); q.click("#caixa [type=submit]"); vazia(q)
    assert [x["nome"] for x in aba("est_editais")]==["Banco Central do Brasil","Banco do Nordeste"] and len(aba("est_edital_materias"))==5 and aba("est_edital_materias")[2]["peso"]=="1.5"; ok("dois arquivos de uma vez, conferidos um por um, e gravados")
    N=q.locator(".edt-n b").all_inner_texts(); assert N==["Conhecimentos Bancários","Noções de Direito Constitucional e Administrativo","Língua Portuguesa","Letramento em Tecnologia"],N; t=linha(q,"Língua Portuguesa").inner_text(); assert "nos dois" in t and "20% dos pontos" in t and "11% dos pontos" in t and "1 de 3 vistos" in t and "está no ciclo" in t,t; assert "não tem" in linha(q,"Bancários").inner_text() and "não cai" in linha(q,"Bancários").inner_text(); assert "0 de 1" in linha(q,"Letramento").inner_text(); ok("comparação: em ordem de peso, o que repete, e a matéria do site com outro nome")
    q.click("[data-edt=abre][data-id=portugues]"); t=linha(q,"Língua Portuguesa").inner_text(); assert "também em Banco do Nordeste" in t and "já vi no site" in t and "falta no site" in t and "está no site" in t,t; li=lambda x:q.locator(".edt-tp li",has_text=x).first.inner_text(); assert "também em" in li("indicativo de crase") and "também em" not in li("ortografia") and "falta" in li("Regência"),(li("indicativo de crase"),li("ortografia"),li("Regência"))
    for f,k in (("todos",1),("um",3),("falta",2),("",4)): q.click(f"[data-edt=filtro][data-id='{f}']"); assert q.locator(".edt-t .edt-l").count()==k,(f,q.locator(".edt-t .edt-l").count())
    ok("tópicos: repetido, já visto e o que falta; filtros")
    q.locator("[data-edt=editar]").first.click(); assert q.input_value("[name=prova]")=="2027-04-11"; q.select_option("[name=j1]",label="Geografia (meu site)"); q.uncheck("[name=u0]"); q.fill("[name=nome]","Bacen"); q.click("#caixa [type=submit]"); vazia(q); assert len(aba("est_edital_materias"))==4 and aba("est_editais")[0]["nome"]=="Bacen"; assert "sem assuntos" in linha(q,"Letramento").inner_text() and "nos dois" not in q.inner_text(".edt-t")
    q.reload(); q.wait_for_selector(".edt-t"); assert "Prova: 11/04/27" in q.inner_text(".edt-cs"); ok("editar: nome, tirar matéria e dizer que duas são a mesma; continua ao recarregar")
    q.set_input_files("#edtArq",["/tmp/ed3.pdf","/tmp/ed4.pdf","/tmp/ed5.docx"]); q.wait_for_selector(".edt-er li",timeout=20000); t=q.inner_text(".edt-er"); assert "são fotos" in t and "não consegui abrir" in t and "use o arquivo em PDF" in t,t; q.click("[data-edt=segue]")
    q.click("[data-edt=colar]"); q.fill("[name=nome]","Colado"); q.fill("[name=txt]","nada aqui"); q.click("#caixa [type=submit]"); assert "Não achei" in q.inner_text("#eJ"); q.fill("[name=txt]","Língua Portuguesa\nCrase. Pontuação. Ortografia.\nMatemática\nPorcentagem. Juros."); q.click("#caixa [type=submit]"); assert q.input_value("[name=n1]")=="Matemática"; q.click("#caixa [type=submit]"); vazia(q); assert len(aba("est_editais"))==3; ok("arquivo ruim é explicado; colar o texto funciona")
    q.locator("[data-edt=editar]").nth(2).click(); q.click("[data-apaga]"); q.click("[data-apaga]"); vazia(q); assert len(aba("est_editais"))==2 and len(aba("est_edital_materias"))==4 and len(aba("est_materias"))==3 and len(aba("est_assuntos"))==4; ok("apagar edital leva só as matérias dele; os estudos ficam")
    q.evaluate("""()=>{const d=new DataTransfer();d.items.add(new File(["ANEXO I - CONTEÚDO PROGRAMÁTICO\\nLÍNGUA INGLESA: 1. Vocabulário. 2. Gramática."],"solto.txt",{type:"text/plain"}));document.dispatchEvent(new DragEvent("drop",{dataTransfer:d,bubbles:true,cancelable:true}))}"""); q.wait_for_selector(".edt-f"); assert q.input_value("[name=n0]")=="Língua Inglesa"; q.click("[data-edt=cancela]"); assert len(aba("est_editais"))==2; ok("soltar o arquivo na página; cancelar não grava")
    q.click("[data-edt=parte][data-id=cronograma]"); t=q.inner_text("#app"); assert "Crase" in q.inner_text(".edt-ps >> xpath=..") and "Ortografia" in q.inner_text(".edt-d") and "Segurança" in q.inner_text(".edt-pr li >> nth=0") and "Ortografia" in q.inner_text(".edt-pr li >> nth=1"); assert q.locator(".edt-p.agora").inner_text()=="Teoria"
    q.click("[data-mk='ass-aaaa-0001|teo1']"); assert q.locator(".edt-p.agora").inner_text()=="Flashcards"; q.fill("[data-n2='ass-aaaa-0001|t1|a1']","9"); q.press("[data-n2='ass-aaaa-0001|t1|a1']","Tab")
    for k in ("fla1","rev1","que1"): q.click(f"[data-mk='ass-aaaa-0001|{k}']")
    assert "Assunto completo" in q.inner_text("#app"); q.click("[data-edt=outro]"); assert "Ortografia" in q.inner_text(".edt-ps >> xpath=.."); vazia(q); a=next(x for x in aba("est_assuntos") if x["id"]=="ass-aaaa-0001"); assert (a["teo1"],a["que1"],a["t1"],a["a1"])==("ok","ok","15","9")
    q.click("[data-andar]"); assert "Segurança da informação" in q.inner_text(".edt-ps >> xpath=.."); vazia(q); ok("cronograma: um passo depois do outro, na ordem do ciclo, e marca nas Matérias"); c.close()
    g("/__velho?1"); c,q=nova(b); entra(q); q.click("[data-aba=editais]"); q.click("[data-edt=colar]"); q.fill("[name=nome]","Espera"); q.fill("[name=txt]","LÍNGUA PORTUGUESA: 1. Crase. 2. Pontuação."); q.click("#caixa [type=submit]"); q.click("#caixa [type=submit]"); assert "só neste aparelho" in q.inner_text("#app"); q.locator("[data-edt=editar]").first.click(); q.fill("[name=q0]","7"); q.click("#caixa [type=submit]"); q.reload(); q.wait_for_selector(".edt-t"); time.sleep(.6); assert "7 questões" in q.inner_text(".edt-t") and len(aba("est_editais"))==2
    g("/__velho"); q.reload(); ate(q,"!localStorage.getItem('estudos_editais_espera')"); vazia(q); assert [x["nome"] for x in aba("est_editais")][-1]=="Espera" and aba("est_edital_materias")[-1]["questoes"]=="7" and len(aba("est_editais"))==3; q.reload(); time.sleep(.8); assert "só neste aparelho" not in q.inner_text("#app") and q.locator(".edt-c").count()==3; P("excluir",tabela="est_editais",id=aba("est_editais")[-1]["id"]); c.close(); ok("planilha antiga: o edital espera no aparelho e vai sozinho depois")
    for tm in ("claro","escuro"):
      for nm,w,h in (("pc",1366,900),("cel",390,844),("tab",820,1180)):
        c,q=nova(b,viewport={"width":w,"height":h}); c.add_init_script(f"localStorage.setItem('planner_tema','{tm}')"); entra(q); q.click("[data-aba=editais]"); q.wait_for_timeout(300); q.click("[data-edt=abre] >> nth=1"); q.wait_for_timeout(200); q.screenshot(path=f"/tmp/ed_{tm}_{nm}.png",full_page=True); assert q.evaluate("document.documentElement.scrollWidth")<=w,(tm,nm)
        q.click("[data-edt=editar] >> nth=0"); q.wait_for_timeout(300); q.screenshot(path=f"/tmp/edj_{tm}_{nm}.png"); q.click("[data-edt=cancela]"); q.click("[data-edt=parte][data-id=cronograma]"); q.wait_for_timeout(300); q.screenshot(path=f"/tmp/edc_{tm}_{nm}.png",full_page=True); assert q.evaluate("document.documentElement.scrollWidth")<=w,(tm,nm); c.close()
    ok("telas em claro e escuro, computador, tablet e celular"); assert not er,er; print(n,"verificações passaram.")
finally: srv.terminate()
