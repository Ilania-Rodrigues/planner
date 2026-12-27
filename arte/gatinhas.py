# Gatinhas do menu, estilo pelúcia (sem contorno). Desenhos originais, em SVG, com o movimento no CSS (vida/gatas.css).
# Rodar na raiz do projeto: python3 arte/gatinhas.py  -> atualiza vida/index.html, vida/gata-estudante.svg, vida/gata-financas.svg e gata-desenho.js
# Gatinha nova: um "if quem" em B(), a cor em COR e uma linha em MENU.
import re
n=[0]
def uid(): n[0]+=1; return f'i{n[0]}'
def an(c,x,y,g,ex=""): return f'<g class="{c}" style="transform-origin:{x}px {y}px;{ex}">{g}</g>'
def tr(t,g): return f'<g transform="{t}">{g}</g>'
E='#453a4d'
COR={'siames':dict(f='#fff4e6',l='#84695f',d='#a5877c',d2='#a5877c',o='#f3b3bf',s='#ecd6c0',t='#a5877c'),'calico':dict(f='#fffdfb',l='#8b7480',d='#f6b877',d2='#9a8e9c',o='#ffc2d0',s='#e9dfe6',t='#f6b877'),
     'laranja':dict(f='#ffd3a1',l='#a86f42',d='#f4a65f',d2='#f4a65f',o='#ffb7ae',s='#f0b57c',t='#ffd3a1'),
     'cinza':dict(f='#ccd4e4',l='#66708c',d='#a3aec7',d2='#a3aec7',o='#ffc2d0',s='#a9b4cb',t='#ccd4e4')}
# estilo: w = contorno (0 = sem), k = cor do contorno
def ct(cor,st,w=None): return '' if st=='B' else f'stroke="{COR[cor]["l"]}" stroke-width="{w or (4 if st=="A" else 5.5)}"'
def ctx(l,st,w=None): return '' if st=='B' else f'stroke="{l}" stroke-width="{w or (3.6 if st=="A" else 5)}"'
HEAD='M0-58C48-58 82-35 82 8 82 46 46 62 0 62S-82 46-82 8C-82-35-48-58 0-58Z'
def olhos(tipo):
    def ab(x): return f'<ellipse cx="{x}" cy="15" rx="10.5" ry="12.5" fill="{E}"/><circle cx="{x+3.6}" cy="10" r="4.300" fill="#fff"/><circle cx="{x-3.500}" cy="20" r="2.300" fill="#fff"/>'
    def fe(x,s=1): return f'<path d="M{x-11} {15+4*s}q11-{14 if s>0 else -12} 22 0" fill="none" stroke="{E}" stroke-width="4.400"/>'
    def so(x): return f'<path d="M{x-11} 14q11 10 22 0" fill="none" stroke="{E}" stroke-width="4.400"/>'
    A=an('pisca',0,16,ab(-35)+ab(35))
    return {'aberto':f'<g class="oa">{A}</g><g class="of">{fe(-35)}{fe(35)}</g>','feliz':fe(-35)+fe(35),'sono':f'<g class="oa">{so(-35)}{so(35)}</g><g class="of acorda">{ab(-35)+ab(35)}</g>'}[tipo]
def cabeca(cor,st,tipo='aberto',rosto='',topo='',lendo=False):
    p=COR[cor]; c=ct(cor,st); u=uid(); base=p['f']
    if st=='B': base=f'url(#{u}g)'
    orl='M-72-10C-82-54-78-84-66-87C-52-90-30-68-16-52Z'; inn='M-63-32C-68-56-66-70-61-72C-53-73-41-60-33-52Z'
    cl={'calico':p['d2'],'siames':p['d']}.get(cor,p['f']); cr={'calico':p['d'],'siames':p['d']}.get(cor,p['f'])
    g=f'<defs><clipPath id="{u}"><path d="{HEAD}"/></clipPath><radialGradient id="{u}g" cx=".42" cy=".3" r=".8"><stop offset=".45" stop-color="{p["f"]}"/><stop offset="1" stop-color="{p["s"]}"/></radialGradient></defs>'
    g+=an('oe',-46,-40,f'<path d="{orl}" fill="{cl}" {c}/><path d="{inn}" fill="{p["o"]}"/>')
    g+=f'<g transform="scale(-1 1)">{an("od",-46,-40,f"""<path d="{orl}" fill="{cr}" {c}/><path d="{inn}" fill="{p["o"]}"/>""")}</g>'
    g+=f'<path d="{HEAD}" fill="{base}"/><g clip-path="url(#{u})">'
    if cor=='calico': g+=f'<path d="M14-64C16-30 44-8 90-6V-70Z" fill="{p["d"]}"/><path d="M-34-64C-34-40-54-22-90-20V-70Z" fill="{p["d2"]}"/>'
    elif cor=='siames': g+=f'<ellipse cy="36" rx="50" ry="34" fill="{p["d"]}" opacity=".38"/>'
    else: g+=f'<path d="M0-64v24M-19-62l4 18M19-62l-4 18M-88 2l18 2M-86 22l15-3M88 2l-18 2M86 22l-15-3" stroke="{p["d"]}" stroke-width="8" fill="none"/>'
    if cor=='cinza': g+='<ellipse cy="40" rx="33" ry="25" fill="#fff" opacity=".85"/>'
    if st=='B': g+=f'<ellipse cx="0" cy="66" rx="70" ry="14" fill="{p["s"]}" opacity=".55"/>'
    g+='</g>'+(f'<path d="{HEAD}" fill="none" {c}/>' if st!='B' else '')
    f=f'<ellipse cx="-57" cy="33" rx="12" ry="7.500" fill="#ff9fb6" opacity=".6"/><ellipse cx="57" cy="33" rx="12" ry="7.500" fill="#ff9fb6" opacity=".6"/>'
    ol=olhos(tipo); f+=f'<g class="lendo">{ol}</g>' if lendo else ol
    f+=f'<path d="M0 32C-7 28-7 24-3.500 23.500 -1.500 23.300 1.500 23.300 3.500 23.500 7 24 7 28 0 32Z" fill="#f27d98"/><path d="M-9 35q4.500 6 9 0 4.500 6 9 0" fill="none" stroke="{E}" stroke-width="3"/>'+rosto
    return g+f'<g class="face">{f}</g>'+topo
def rabo(cor,st,d,x,y,c='rabo'):
    p=COR[cor]; w=22
    return an(c,x,y,(f'<path d="{d}" fill="none" stroke="{p["l"]}" stroke-width="{w+(8 if st=="A" else 11)}"/>' if st!='B' else '')+f'<path d="{d}" fill="none" stroke="{p["t"] if st!="B" else p["s"] if cor!="calico" else p["d"]}" stroke-width="{w}"/>')
def braco(d,c,l,st,w=25): return (f'<path d="{d}" fill="none" stroke="{l}" stroke-width="{w+7.500}"/>' if st!='B' else '')+f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}"/>'
def mao(cor,st,x,y,r=14.5): p=COR[cor]; return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{p["f"]}" {ct(cor,st)}/>'
def laco(x,y,c,l,s=1,st='A'): k=ctx(l,st,2.600); return f'<g transform="translate({x} {y}) scale({s})"><path d="M0 0C-7-13-25-14-25-1S-8 13 0 0ZM0 0C7-13 25-14 25-1S8 13 0 0Z" fill="{c}" {k}/><circle r="6" fill="{c if st!="B" else l}" {k}/></g>'
def patinha(x,y,s,c,r=0): return f'<g transform="translate({x} {y}) rotate({r}) scale({s})" fill="{c}"><path d="M0-1C8-1 13 7 11 12S3 14 0 14-9 17-11 12-8-1 0-1Z"/><ellipse cx="-13" cy="-3" rx="4" ry="5"/><ellipse cx="-5" cy="-10" rx="4" ry="5.400"/><ellipse cx="5" cy="-10" rx="4" ry="5.400"/><ellipse cx="13" cy="-3" rx="4" ry="5"/></g>'
def oculos(c='#ef6f93'): return f'<g fill="none" stroke="{c}" stroke-width="4.600"><circle cx="-35" cy="15" r="21" fill="#fff" fill-opacity=".28"/><circle cx="35" cy="15" r="21" fill="#fff" fill-opacity=".28"/><path d="M-14 12q14-8 28 0M-56 11l-22-7M56 11l22-7"/></g>'
def capelo(st): l='#26425f'; k=ctx(l,st,3.600); return an('chapeu',0,-50,f'<path d="M-36-62V-44Q0-28 36-44V-62Z" fill="#3e648e" {k}/><path d="M0-96L70-70 0-46-70-70Z" fill="#5583b5" {k}/>'+an('borla',0,-70,f'<path d="M0-70Q40-68 54-58V-34" fill="none" stroke="#ffd15c" stroke-width="4"/><path d="M48-36h12l3 19H45Z" fill="#ffd15c" {ctx("#b98a2e",st,2.400)}/>'))
def viseira(st): k=ctx('#2f7f5c',st,3.600); return f'<path d="M-76-20C-60-58 60-58 76-20 40-34-40-34-76-20Z" fill="#4fae82" {k}/><path d="M-66-25C-84-12-60 2 0 2S84-12 66-25C36-34-36-34-66-25Z" fill="#8fe0b8" fill-opacity=".88" {k}/><path d="M-44-20q20-7 40-7" stroke="#fff" stroke-width="5" opacity=".75" fill="none"/>'
def moeda(x,y,r=15,st='A',c='moeda'): return f'<g transform="translate({x} {y})">{an(c,0,0,f"""<circle r="{r}" fill="#ffd15c" {ctx("#b98222",st,3)}/><circle r="{r*.66:.1f}" fill="none" stroke="#d99f2f" stroke-width="2"/>{patinha(0,-1,r/30,"#c98d1f")}""")}</g>'
def porco(x,y,s,st):
    k=ctx('#c95f80',st,4); return f'<g transform="translate({x} {y}) scale({s})">{an("porco",0,34,f"""<path d="M-22 20v18M22 20v18" stroke="#c95f80" stroke-width="{18 if st!="B" else 0}"/><path d="M-22 20v17M22 20v17" stroke="#f58fae" stroke-width="12"/><path d="M42 2q14-3 9-13" fill="none" stroke="#e87a9b" stroke-width="5"/><ellipse rx="44" ry="34" fill="#ffb3c8" {k}/><path d="M-32-22l-8-18 21 7Z" fill="#ff9ab6" {k}/><ellipse cx="-35" cy="4" rx="12" ry="10" fill="#ff8fae" {k}/><circle cx="-38" cy="4" r="2" fill="#a8456a"/><circle cx="-31" cy="4" r="2" fill="#a8456a"/><circle cx="-20" cy="-8" r="3.800" fill="{E}"/><path d="M-4-28h20" stroke="#a8456a" stroke-width="5"/>""")}</g>'
def lapis(x,y,r,s=1,st='A'): k=ctx('#a87a26',st,2.600); return f'<g transform="translate({x} {y}) rotate({r}) scale({s})"><path d="M-6-52h12v42H-6Z" fill="#ffd15c" {k}/><path d="M-6-10L0 6 6-10Z" fill="#ffe9c7" {k}/><path d="M-2 0L0 6 2 0Z" fill="{E}"/><path d="M-6-60h12v9H-6Z" fill="#ff8fae" {k}/></g>'
def coracoes(): return '<g class="cor">'+''.join(f'<path style="--dx:{dx}px;--r:{r}deg;animation-delay:{d}s" transform="translate({x} {y})" d="M0 9C-16-2-9-12 0-5 9-12 16-2 0 9Z" fill="{c}"/>' for x,y,dx,r,d,c in((80,70,-26,-18,0,'#ff8fae'),(150,40,0,8,.1,'#ffb3c8'),(222,70,28,20,.05,'#ff8fae'))).replace('<path style','<path class="ch" style')+'</g>'
def cena(g,rot,extra=''): return f'<svg viewBox="0 0 300 330" role="img" aria-label="{rot}"><g stroke-linejoin="round" stroke-linecap="round">{g}{coracoes()}</g></svg>'
SOM='<ellipse class="som" cx="150" cy="311" rx="78" ry="10" fill="#24557f" opacity=".16" style="transform-origin:150px 311px"/>'

# ---------- 2. pelúcia: sem contorno, trabalhando na mesinha
def B(quem,mesinha=True):
    st='B'; cor={'p':'calico','e':'laranja','f':'cinza','c':'siames'}[quem]; p=COR[cor]
    z,zs={'p':('#7fb9ee','#5d9bd6'),'e':('#ff9db9','#ea7c9d'),'f':('#6cc39a','#4aa67b'),'c':('#a99be8','#8b7bd6')}[quem]
    CORPO='M84 262C80 206 110 170 150 170S220 206 216 262Z'; mesa='<rect x="-400" y="254" width="1100" height="22" fill="#e2b184"/><rect x="-400" y="254" width="1100" height="6" fill="#f3cda6"/><rect x="-400" y="276" width="1100" height="70" fill="#c9925f"/><rect x="-400" y="276" width="1100" height="7" fill="#b17c4b" opacity=".6"/>'
    corpo=an('resp',150,262,f'<path d="{CORPO}" fill="{z}"/><path d="M106 192Q150 226 194 192 178 172 150 172T106 192Z" fill="{zs}" opacity=".55"/>')
    def H(i=0,**k): return an('cab '+('olhabaixo' if i else ''),150,176,tr('translate(150 124) scale(.98)',cabeca(cor,st,**k)))
    if quem=='p':
        tras='<g transform="translate(246 254)"><path d="M-20 0L-15-30H15L20 0Z" transform="scale(1 -1) translate(0 0)" fill="none"/><path d="M-17-30H17L13 0H-13Z" fill="#ff9db9"/>'+an('planta',0,-30,'<path d="M0-30C-4-58-26-60-30-54-28-38-12-32 0-30ZM0-30C2-66 24-72 30-64 30-46 14-34 0-30ZM0-30C-10-62 0-82 6-82 14-66 8-44 0-30Z" fill="#7fcba6"/>')+'</g>'
        fr='<g transform="translate(148 262)"><path d="M-66 8L-54-26Q-26-34 0-24 26-34 54-26L66 8Q32-2 0 8-32-2-66 8Z" fill="#fff"/><path d="M0-24V8" stroke="#d5e3f1" stroke-width="3"/><path d="M-66 8Q-32-2 0 8 32-2 66 8V13Q32 3 0 13-32 3-66 13Z" fill="#5d9bd6"/><g fill="none" stroke-width="3.600"><path d="M-36-17h24M-39-8h26" stroke="#b9d4ec"/><path class="risca" pathLength="1" d="M12-17h30M13-8h32" stroke="#ff7f9f"/></g></g>'
        fr+=an('escreve2',200,232,lapis(172,250,38,.95,st)+braco('M214 246Q222 226 198 232',z,zs,st,28)+mao(cor,st,193,234,15))+braco('M90 232Q92 250 104 254',z,zs,st,28)+mao(cor,st,106,254,15)
        fr+='<g transform="translate(38 240)"><path d="M-20-16H20Q20 16 0 16T-20-16Z" fill="#ffd9e4"/><path d="M19-10q14 0 12 10T14 6" fill="none" stroke="#ffd9e4" stroke-width="5"/><g fill="none" stroke="#b5d0e8" stroke-width="4" opacity=".9"><path class="vapor" d="M-7-24q-6-8 0-15t0-15"/><path class="vapor v2" d="M7-24q-6-8 0-15t0-15"/></g></g>'
        cab=H(1,rosto=oculos('#5d7fb0'))
    if quem=='e':
        tras='<g><rect x="226" y="238" width="70" height="16" rx="4" fill="#7fcba6"/><rect x="232" y="222" width="60" height="16" rx="4" fill="#ffd15c"/><rect x="224" y="206" width="64" height="16" rx="4" fill="#7fb9ee"/><path d="M236 214h38M242 230h36M236 246h44" stroke="#fff" stroke-width="3" opacity=".8"/></g>'
        fr='<g>'+'<path d="M150 214Q118 196 84 206V262Q118 252 150 268 182 252 216 262V206Q182 196 150 214Z" fill="#fff"/><path class="folha" d="M150 213Q120 198 92 206V254Q120 246 150 262Z" fill="#e6effa" style="transform-origin:150px 235px"/><path d="M150 220Q118 204 78 212V268Q118 260 150 274 182 260 222 268V212Q182 204 150 220Z" fill="#8a7fd6"/><path d="M150 220V274" stroke="#6f64bd" stroke-width="4"/>'+patinha(184,238,.85,'#fff',5)+'</g>'+mao(cor,st,80,240,16)+mao(cor,st,220,240,16)
        cab=H(0,topo=tr('rotate(-7) translate(0 2)',capelo(st)),lendo=True)
        if mesinha: fr='<g transform="translate(34 254)"><path d="M-18 0h36l-4-8h-28Z" fill="#ffd15c"/><path d="M0-8L-8-52 18-78" fill="none" stroke="#ffd15c" stroke-width="7"/><path class="luz" d="M14-84L62-26H-4Z" fill="#fff3bf" opacity=".6"/><path d="M4-92L34-72 12-62Q-4-74 4-92Z" fill="#ffb84d"/></g>'+fr
    if quem=='f':
        tras='<g fill="#ffd15c"><g>'+''.join(f'<rect x="{x}" y="{246-9*i}" width="34" height="8" rx="4" fill="{"#ffd15c" if i%2 else "#f3bb3c"}"/>' for x,q in((14,6),(52,3)) for i in range(q))+'</g></g>'
        fr='<g transform="translate(456 0) scale(-1 1)">'+porco(228,226,.88,st)+'</g>'+f'<g transform="translate(118 262) skewX(-8)"><rect x="-30" y="-16" width="60" height="22" rx="5" fill="#56718f"/><rect x="-25" y="-13" width="50" height="6" rx="2" fill="#d6f3e4"/><path d="M-22-2h4M-12-2h4M-2-2h4M8-2h4M18-2h4" stroke="#fff" stroke-width="4"/></g>'+braco('M90 230Q90 248 104 252',z,zs,st,28)+an('batuca',104,252,mao(cor,st,106,252,15))
        fr+=moeda(226,150,14,st,'cai')+an('solta',206,226,braco('M206 226Q226 212 224 186',z,zs,st,28)+mao(cor,st,224,180,15))
        cab=H(0,topo=viseira(st))
    if quem=='c':
        ct=lambda x,y,g,c,t,k='':an('leque '+k,150,300,f'<g transform="translate({x} {y}) rotate({g})"><rect x="-27" y="-38" width="54" height="74" rx="9" fill="{c}"/><rect x="-21" y="-32" width="42" height="62" rx="6" fill="#fff"/>{t}</g>')
        tras='<g transform="translate(40 254)"><rect x="-24" y="-12" width="48" height="12" rx="4" fill="#7fb9ee"/><rect x="-21" y="-24" width="48" height="12" rx="4" fill="#ff9db9"/><rect x="-25" y="-36" width="48" height="12" rx="4" fill="#ffd15c"/></g><g transform="translate(258 254)"><rect x="-22" y="-44" width="44" height="44" rx="8" fill="#6cc39a"/><path d="M-9-24l7 7 13-14" fill="none" stroke="#fff" stroke-width="6"/></g>'
        fr=ct(112,236,-18,'#ff9db9',patinha(0,0,1,'#ffc2d0'),'l1')+ct(188,236,18,'#7fb9ee',patinha(0,0,1,'#bcdcf6'),'l3')+ct(150,226,0,'#8b7bd6','<path d="M-9-10q0-11 9-11t9 9q0 6-9 11v5" fill="none" stroke="#8b7bd6" stroke-width="6"/><circle cy="15" r="4" fill="#8b7bd6"/>','l2')+mao(cor,st,112,262,16)+mao(cor,st,188,262,16)
        cab=H(0,topo=laco(48,-50,'#ff9db9','#ef6f93',.95,st))
    gato=an('entra',150,262,an('pulinho',150,262,corpo+cab))
    return '<ellipse class="bola" cx="150" cy="172" rx="138" ry="124"/>'*mesinha+(tras if mesinha else '')+gato+(mesa if mesinha else '')+fr

MENU=[('p','Planner','../',''),('e','Estudos','../estudos/',''),('c','Flashcards','../flashcards/',''),('f','Finanças','../financas/','em manutenção')]
if __name__=='__main__':
    css=open('vida/gatas.css').read()
    h=''.join(f'\n      <a class="g g{k}" href="{u}"><b>{nm}</b>{cena(B(k),"").replace(chr(32)+"role=\"img\" aria-label=\"\"",chr(32)+"aria-hidden=\"true\"").replace("0 0 300 330","0 18 300 288")}{f"<small>{x}</small>" if x else ""}</a>' for k,nm,u,x in MENU)
    p=open('vida/index.html').read(); p=re.sub(r'(<nav class="gatas"[^>]*>).*?(\n    </nav>)',lambda m:m[1]+h+m[2],p,flags=re.S); open('vida/index.html','w').write(p)
    # figuras soltas, para as outras páginas: o movimento vai junto dentro do arquivo
    for q,arq,cx in(('e','estudante','44 18 212 258'),('f','financas','0 18 300 288')):
        g=cena(B(q,q=='f'),'').replace('role="img" aria-label=""','xmlns="http://www.w3.org/2000/svg"').replace('0 0 300 330',cx).replace('<ellipse class="bola"','<ellipse fill="#c5ecd8" class="bola"')
        open(f'vida/gata-{arq}.svg','w').write(g.replace('<g stroke-linejoin','<style>'+re.sub(r'/\*.*?\*/|\n','',css,flags=re.S)+'</style><g stroke-linejoin',1))
    # as que ficam no topo do Planner, dos Estudos e dos Flashcards (gata.js coloca no lugar e faz reagir); a xícara sai para não tapar o texto
    import json; topo={q:cena(B(q,False),'').replace(' role="img" aria-label=""',' aria-hidden="true"').replace('0 0 300 330','44 18 212 258').replace('<g transform="translate(38 240)">','<g transform="translate(38 240)" display="none">') for q in 'pec'}
    open('gata-desenho.js','w').write('// Gerado por arte/gatinhas.py. Não editar à mão.\nwindow.GATAS = '+json.dumps(topo,ensure_ascii=False)+';\n')
