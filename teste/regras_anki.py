# Compara flashcards/regras.js com o motor OFICIAL do Anki, resposta por resposta. pip install anki ; python3 teste/regras_anki.py [quantas cartas]
import json,os,random,subprocess,sys,tempfile,time
N=int(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1].isdigit() else 400
PROPRIOS=dict(passos=[10],repassos=[10],maximo=60)   # um conjunto de ajustes diferente do de fábrica
def rodar(modo,aj=""):
    # modo "exato": sem sorteio (ANKI_TEST_MODE); modo "folga": com sorteio, confere se o dia cai dentro da nossa faixa
    env={**os.environ,**({"ANKI_TEST_MODE":"1"} if modo=="exato" else {})}
    return subprocess.run([sys.executable,__file__,"--anki",modo,str(N),aj],env=env,capture_output=True,text=True)
if "--anki" in sys.argv:
    from anki.collection import Collection; from anki.scheduler_pb2 import SchedulingState
    modo,N=sys.argv[2],int(sys.argv[3]); random.seed(7); col=Collection(os.path.join(tempfile.mkdtemp(),"c.anki2")); assert col.v3_scheduler() and not col.get_config("fsrs")
    conf=col.decks.config_dict_for_deck_id(1); conf["new"]["perDay"]=9999; conf["rev"]["perDay"]=9999
    if len(sys.argv)>4 and sys.argv[4]: a=json.loads(sys.argv[4]); conf["new"]["delays"]=a["passos"]; conf["lapse"]["delays"]=a["repassos"]; conf["rev"]["maxIvl"]=a["maximo"]
    col.decks.update_config(conf); m=col.models.by_name("Basic")
    def est(s):
        k=s.normal.WhichOneof("kind"); x=getattr(s.normal,k)
        if k=="new": return dict(fase="nova")
        if k=="learning": return dict(fase="aprender",seg=x.scheduled_secs,passos=x.remaining_steps)
        r=x if k=="review" else x.review; o=dict(fase="revisar" if k=="review" else "reaprender",dias=r.scheduled_days,facil=round(r.ease_factor,3),lapsos=r.lapses,leech=r.leeched)
        if k=="relearning": o.update(seg=x.learning.scheduled_secs,passos=x.learning.remaining_steps)
        return o
    out=[]
    for i in range(N):
        n=col.new_note(m); n["Front"]=str(i); n["Back"]="x"; col.add_note(n,1); cid=n.cards()[0].id; atraso=0
        for passo in range(70 if i%10==0 else random.randint(4,16)):
            s=col._backend.get_scheduling_states(cid); b=random.choices(["again","hard","good","easy"],[45,5,45,5] if i%10==0 else [22,18,45,15])[0]
            out.append(dict(i=i,atraso=atraso,antes=est(s.current),b={k:est(getattr(s,k)) for k in("again","hard","good","easy")},escolha=b))
            c=col.get_card(cid); q=est(getattr(s,b)); atraso=0; w={"nova":0,"aprender":1,"revisar":2,"reaprender":3}[q["fase"]]
            c.type=w; c.queue={0:0,1:1,2:2,3:1}[w]; c.reps+=1
            if w in(1,3): c.left=q["passos"]; c.due=int(time.time())
            if w in(2,3): c.ivl=q["dias"]; c.factor=round(q["facil"]*1000); c.lapses=q["lapsos"]
            if w==2: atraso=random.choice([0,0,0,1,3,10,40]); c.due=col.sched.today-atraso; 
            col.update_card(c)
            if w==2 and q["dias"]>20000: break
    print(json.dumps(out)); sys.exit()
JS=r'''
const R=require(process.argv[1]),L=JSON.parse(require("fs").readFileSync(0,"utf8")),modo=process.argv[2],ajustes=process.argv[3]?JSON.parse(process.argv[3]):undefined,MAX=ajustes?.maximo||36500,agora=Date.parse("2026-12-27T15:00:00Z"),hoje=R.diaDe(agora),N={again:"errei",hard:"dificil",good:"bom",easy:"facil"};let ruim=[],n=0,teim=0,dentro=0,cel={};
for(const x of L){const a=x.antes,c={...R.nova(),id:"c"+x.i,...a,facil:a.facil??2.5,dias:a.dias??0,passos:a.passos??0,lapsos:a.lapsos??0,vistas:1};c.vence=a.fase==="revisar"?R.soma(hoje,-x.atraso):new Date(agora).toISOString();const r=R.botoes(c,{ajustes,agora,sorteio:null});
 let piso=c.dias+1;for(const k in N){const o=r[N[k]],q=x.b[k],e=o.estado;n++;cel[a.fase+" "+N[k]]=(cel[a.fase+" "+N[k]]||0)+1;let ok=e.fase===q.fase&&(q.seg==null||q.seg===o.seg)&&(q.facil==null||Math.abs(q.facil-e.facil)<0.0011)&&(q.lapsos==null||q.lapsos===e.lapsos)&&(q.passos==null||q.passos===e.passos);
  if(k==="again"&&a.fase==="revisar"&&q.leech)teim+=e.teimosa?1:-1e6;
  if(q.dias!=null&&(q.fase==="revisar"||q.fase==="reaprender")){if(modo==="exato")ok=ok&&q.dias===e.dias;else if(a.fase==="revisar"&&k!=="again"){const at=Math.max(c.dias,1),i=k==="hard"?Math.fround(at*Math.fround(1.2)):k==="good"?Math.fround((at+x.atraso/2)*Math.fround(c.facil)):Math.fround(Math.fround((at+x.atraso)*Math.fround(c.facil))*Math.fround(1.3)),[p,u]=R.limites(i,piso,MAX);ok=ok&&q.dias>=p&&q.dias<=u;piso=q.dias+1;dentro++}else if(a.fase!=="revisar"&&k==="easy"&&a.fase!=="reaprender"){const[p,u]=R.limites(4,1,36500);ok=ok&&q.dias>=p&&q.dias<=u;dentro++}else ok=ok&&q.dias===e.dias}
  if(!ok)ruim.push({antes:a,atraso:x.atraso,botao:N[k],anki:q,nosso:{fase:e.fase,seg:o.seg,dias:e.dias,facil:e.facil,lapsos:e.lapsos,passos:e.passos}})}}
console.log(JSON.stringify({botoes:n,diferentes:ruim.length,teimosas:teim,dentro,cel,ex:ruim.slice(0,4)}))'''
import anki.buildinfo as v
# ordem do dia: quantas novas e revisões entram e em que sequência aparecem
def ordem(nn,nr,ln,lr):
    from anki.collection import Collection; col=Collection(os.path.join(tempfile.mkdtemp(),"o.anki2")); conf=col.decks.config_dict_for_deck_id(1); conf["new"]["perDay"]=ln; conf["rev"]["perDay"]=lr; col.decks.update_config(conf); m=col.models.by_name("Basic")
    for i in range(nn+nr):
        n=col.new_note(m); n["Front"]=str(i); col.add_note(n,1); c=n.cards()[0]
        if i>=nn: c.type=c.queue=2; c.ivl=5; c.factor=2500; c.due=col.sched.today; col.update_card(c)
    col.decks.select(1); q=col.sched.get_queued_cards(fetch_limit=500); return "".join("n" if x.queue==0 else "r" for x in q.cards)
OJ="const R=require(process.argv[1]),[a,b,c,d]=process.argv.slice(2).map(Number),t=Date.parse('2026-12-27T15:00:00Z'),h=R.diaDe(t),L=[];for(let i=0;i<a+b;i++)L.push({...R.nova(),id:'c'+i,ordem:i,...(i>=a?{fase:'revisar',vence:h,dias:5,facil:2.5}:{})});console.log(R.filaDoDia(L.map(x=>({...x,id_baralho:'r'})),t,[{id:'r',pai:'',novas:c,revisoes:d,feitas:{novas:0,revisoes:0}}]).principal.map(x=>x.fase==='nova'?'n':'r').join(''))"
REGRAS=os.path.abspath(os.path.join(os.path.dirname(__file__),"..","flashcards","regras.js")); casos=[(25,30,20,200),(5,40,20,200),(40,3,20,200),(30,0,20,200),(0,12,20,200),(25,195,20,200),(30,50,20,40),(10,250,20,200),(7,11,20,200)]
for c in casos: a,n=ordem(*c),subprocess.run(["node","-e",OJ,REGRAS,*map(str,c)],capture_output=True,text=True,check=True).stdout.strip(); assert a==n,(c,a,n)
# tema com subtemas: cada um com o seu limite, e o do tema por cima
LISTA=[]
def arvore(q):
    from anki.collection import Collection; col=Collection(os.path.join(tempfile.mkdtemp(),"t.anki2")); m=col.models.by_name("Basic"); D={}
    for nome,(nn,nr,ln,lr) in q.items():
        d=col.decks.id(nome); D[d]=nome[-1]; g=col.decks.add_config(nome); g["new"]["perDay"]=ln; g["rev"]["perDay"]=lr; col.decks.update_config(g); x=col.decks.get(d); x["conf"]=g["id"]; col.decks.save(x)
        for i in range(nn+nr):
            n=col.new_note(m); n["Front"]=nome+str(i); col.add_note(n,d); c=n.cards()[0]
            if i>=nn: c.type=c.queue=2; c.ivl=5; c.factor=2500; c.due=col.sched.today; col.update_card(c)
    N={}
    def anda(t,p=""):
        for f in t.children: N[p+f.name]=[f.new_count,f.learn_count,f.review_count]; anda(f,p+f.name+"::")
    anda(col.sched.deck_due_tree()); N.pop("Default",None); LISTA.append(N); col.decks.select(col.decks.id("T")); q=col.sched.get_queued_cards(fetch_limit=900).cards; return "".join("n" if x.queue==0 else "r" for x in q),"".join(D[x.card.deck_id] for x in q if x.queue==0)
AJ="const R=require(process.argv[1]),Q=JSON.parse(process.argv[2]),t=Date.parse('2026-12-27T15:00:00Z'),h=R.diaDe(t),L=[],N=[];for(const k in Q){const[a,b,c,d]=Q[k];N.push({id:k,pai:k.split('::').slice(0,-1).join('::'),novas:c,revisoes:d,feitas:{novas:0,revisoes:0}});for(let i=0;i<a+b;i++)L.push({...R.nova(),id:k+i,id_baralho:k,ordem:i,...(i>=a?{fase:'revisar',vence:h,dias:5,facil:2.5}:{})})}const P=R.filaDoDia(L,t,N).principal,G=R.contagens(L,t,N);for(const k in G)G[k]=[G[k].n,G[k].a,G[k].r];console.log(P.map(x=>x.fase==='nova'?'n':'r').join('')+' '+P.filter(x=>x.fase==='nova').map(x=>x.id_baralho.at(-1)).join('')+' '+JSON.stringify(Object.fromEntries(Object.entries(G).sort((a,b)=>a[0]<b[0]?-1:1))))"
arv=[{"T":(5,4,20,200),"T::A":(15,10,20,200),"T::B":(15,8,20,200)},{"T":(0,0,50,200),"T::A":(30,20,7,9),"T::B":(30,20,12,200)},{"T":(0,0,20,15),"T::A":(10,12,20,200),"T::B":(10,12,20,200)},{"T":(3,0,9999,9999),"T::A":(0,0,20,200),"T::B":(25,3,20,200)},{"T":(2,2,0,500),"T::A":(5,9,153,300),"T::A::C":(30,40,20,30),"T::A::C::D":(9,30,20,200),"T::B":(4,4,3,200)}]
for q in arv: a,n=" ".join(arvore(q))+" "+json.dumps(LISTA[-1],separators=(",",":"),sort_keys=True),subprocess.run(["node","-e",AJ,REGRAS,json.dumps(q)],capture_output=True,text=True,check=True).stdout.strip(); assert a.strip()==n,(q,a,n)
print(f"Temas com subtemas: {len(arv)} situações, todas iguais."); print(f"Ordem do dia: {len(casos)} situações, todas iguais.")
for aj in("",json.dumps(PROPRIOS)):
  for modo in("exato","folga"):
    p=rodar(modo,aj); assert p.returncode==0,p.stderr[-900:]
    r=json.loads(subprocess.run(["node","-e",JS,os.path.abspath(os.path.join(os.path.dirname(__file__),"..","flashcards","regras.js")),modo,aj],input=p.stdout,capture_output=True,text=True,check=True).stdout)
    print(f"Anki {v.version}, {'ajustes próprios' if aj else 'de fábrica'}, {modo}: {r['botoes']} botões comparados, {r['diferentes']} diferentes, {r['teimosas']} teimosas",json.dumps(r["cel"],ensure_ascii=False) if modo=="exato" else ""); assert modo=="folga" or r["teimosas"]>20; assert not r["diferentes"],json.dumps(r["ex"],ensure_ascii=False,indent=1)
print("Iguais ao Anki.")
