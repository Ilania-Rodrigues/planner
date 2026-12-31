# Planner: notas para o Claude

Planner pessoal em português: hábitos, diárias e afazeres (organização do Habitica, sem pontos, ouro ou recompensas). Fale com a dona em português simples, sem jargão.

**Lista do que falta fazer: `BACKLOG.md`.** Leia quando ela falar em backlog, pendências, "o que falta" ou citar um item por número. Pedido novo para depois: acrescente lá.

## Como funciona
- **Site**: arquivos estáticos na raiz deste repositório, publicados pelo GitHub Pages (branch `main`, pasta `/ (root)`). Sem etapa de compilação: editou, enviou, publicou.
- **Dados**: uma planilha no Google Drive da dona, abas `etiquetas` (na tela, "temas"), `tarefas` e `tarefa_registros` (o que foi feito em cada dia).
- **Ligação**: `apps-script/Codigo.gs` fica dentro da planilha (Extensões > Apps Script) e é publicado como App da Web. O site chama esse endereço por POST.

| Arquivo | Para quê |
|---|---|
| `config.js` | endereço da API, nome e cor (`areia`, `rosa`, `lilas`, `verde`, `azul`, `bebe`). Único arquivo pessoal |
| `index.html`, `estilo.css`, `app.js` | tela, visual e comportamento |
| `api.js` | conversa com a planilha e guarda a chave interna no aparelho |
| `fila.js` | gravações ficam no aparelho até a planilha confirmar (funciona sem internet) |
| `rotina.js` | cálculo das repetições (funções puras) |
| `agenda.js`, `agenda.css` | a Agenda: outra visão dos mesmos cards (dia, semana, mês) |
| `sw.js` | cópia do site para abrir rápido e sem internet |
| `teste/` | planilha simulada (`servidor.js`) teste completo (`testar.py`) e da Agenda (`agenda.py`) |

## Os sites irmãos
| Pasta | O que é |
|---|---|
| `vida/` | menu "Vida da Ilania": cada gatinha abre um site, com o nome em cima da cabeça. Abre sem senha porque não tem dado nenhum: nunca mostre dado dela ali |
| `estudos/` | cronograma do concurso (veio de uma planilha Excel que ela deixou de usar). Resumo, Matérias (1ª, 2ª e 3ª fase), Ciclo e Simulados |
| `flashcards/` | cartões com repetição, no estilo do Anki. Baralhos (lista em árvore, quantos níveis quiser), Criar, Cartões e Análises |
| `financas/` | por enquanto só "em manutenção" |
| `arte/gatinhas.py` | desenha as gatinhas do menu (não é publicado como página) |

- **Visual do menu, escolhido por ela entre três esboços**: gatinhas de pelúcia (sem contorno, cabeça grande encaixada no corpo) trabalhando na mesma mesa, com fundo branco de bolinhas. Cada uma tem um nome curto em cima ("Planner", "Estudos", "Flashcards", "Finanças"). O movimento está em `vida/gatas.css`; para mudar um desenho ou criar outra gatinha, edite `arte/gatinhas.py` e rode na raiz `python3 arte/gatinhas.py`. Não edite os SVG à mão. Mudança grande de desenho: mostre esboços antes e deixe ela escolher.
- **Gatinha no topo** (aprovado por ela: só as gatinhas, sem mudar fundo nem cores): a secretária no cartão da data do Planner a estudante no aviso da matéria da vez e a siamesa nos Flashcards. `gata.js` coloca e faz reagir, `gata.css` posiciona, `gata-desenho.js` é gerado por `arte/gatinhas.py`.
- **Flashcards segue exatamente as regras de fábrica do Anki** (pedido da dona; conta clássica, sem FSRS). Tudo está em `flashcards/regras.js` (funções puras, texto nosso: o código do Anki é AGPL, não copiar). Mexeu ali, rode `pip install anki` e `python3 teste/regras_anki.py`: ele compara botão por botão com o motor oficial e precisa dar **0 diferentes**. Quatro botões, dia vira às 4h, limite do baralho de cima vale para a soma dos de dentro, dias mais vazios preferidos. O teste compara também os números da lista.
  - **Ela usa ajustes próprios, trazidos do Anki dela** (aba `fla_ajustes`, um registro em JSON; botão Ajustes): um passo de 10 min, intervalo máximo de 60 dias, 999 por dia. Sem registro, valem os de fábrica (`REGRAS.FABRICA`).
  - A coleção do Anki dela foi copiada em 27/12/2026 do arquivo .colpkg (ids `ank-...`, respostas `rl-...`). Não há sincronização: o AnkiWeb não tem porta oficial, e a senha dela não pode ficar em servidor.
  - Texto com formatação: `html = true` na carta, sempre limpo por `texto.js` antes de ir para a tela. Imagens em `fla_imagens` (até 49 mil letras por célula), baixadas uma vez e guardadas no aparelho.
  - Cópia local no IndexedDB (`flashcards`), não no localStorage: são milhares de cartas. `FLA_MARCA` muda a cada gravação e evita baixar tudo de novo.
  - `riscos.js`: a caneta risca direto; dedo e mouse só com o botão Riscar. Some ao responder, a não ser que ela guarde (`fla_riscos`).
  - `analises.js`: painel. O histórico vem somado por `fla_analise`, uma vez por dia. A conta de uma resposta existe nos dois lados: mude junto.
  - Nomes de classe: `gatas.css` é carregado junto e já usa nomes curtos (`cab`, `cor`...). Não repetir.
  - Dados na planilha `DB_FLASHCARDS` (abas `fla_...`, em `ABAS_FLASHCARDS`). O site calcula e manda resposta + novo estado (`fla_responder`); desfazer marca `desfeita`, nunca apaga. `fla_respostas` cresce sempre: ler só as últimas linhas (`ler_(nome, ultimas)`).
  - Visual: cartão da opção 2 dos esboços; a lista de baralhos é igual à do AnkiWeb (pedido dela). As cartas dela não entram neste repositório.
- `comum.css` é a base visual dos quatro; o Planner usa `estilo.css`. Mesma entrada, cadeado, olho e fila de gravação do Planner (`api.js`, `fila.js`).
- **Um banco de dados por assunto** (pedido da dona). Estudos fica na planilha `DB_ESTUDOS` (abas `est_...`, em `ABAS_ESTUDOS`), nunca na `DB_PLANNER`. `banco_(nome)` escolhe a planilha. Site novo com dados = planilha `DB_...` nova na pasta Site Pessoal.
- Um problema na `DB_ESTUDOS` não pode parar o Planner: `garantirAbas_` cuida de cada banco separado.
- **O ciclo existe uma vez só**: é o afazer do Planner (lado Pessoal) com `repete = "ciclo"` e "estudos" no título. O site de Estudos lê e anda essa mesma fila; ao concluir, marca a semana em `est_semanas`. Os nomes das matérias precisam ser iguais nos dois.
  - **Os dois sites conversam sempre** (pedido da dona: a vez no card tem que ser a vez nos Estudos, e vice-versa). Cada gravação também atualiza a cópia do outro site no aparelho (`espelharCiclo` em `app.js`, `espelhar` em `estudos.js`), então a troca aparece na hora, até sem internet. Concluir pelo Planner marca a semana dos Estudos no servidor (`semanaDoCiclo_`, com erro sempre engolido).
  - Matéria nova nos Estudos pode entrar no fim da fila (caixinha marcada); renomear lá muda também no card. Etapa criada no card sem matéria igual ganha o botão "Criar matéria". Renomear no card não muda a matéria.
- **Editais** (pedido da dona, 31/12/2026; primeira estrutura, os conteúdos vêm depois). Tudo acontece dentro desta aba, em `estudos/editais.js` (tela) e `estudos/leitor.js` (funções puras: abre o PDF, separa, compara).
  - Ela solta os PDFs; a leitura é no aparelho (pdf.js em `estudos/pdf/`, licença Apache, carregada só na hora e fora da lista do `sw.js`). O arquivo não é guardado nem enviado: só matérias e tópicos, em `est_editais` e `est_edital_materias` (`DB_ESTUDOS`). Ela sempre confere antes de salvar. PDF de fotos não tem texto: o site avisa.
  - Matéria igual: `LEITOR.chave` (nomes diferentes, mesma chave); o que ela escolhe em "Igual a" fica em `junto` e vale mais. Tópico igual é por palavras parecidas, e a tela diz isso.
  - Ordem: soma da parte dos pontos (questões x peso) em cada edital, da mais pesada para a mais leve.
  - "Questões e pontos" (pedido dela, embaixo do quadro do que cai): por edital, ela digita questões, quanto vale cada uma ou o total da matéria (`peso` = total ÷ questões). Pesada, média ou leve compara com a parte que cada uma teria se todas valessem igual (1,2x e 0,8x). Porcentagem só com o edital todo preenchido. Serve de base para ela montar a ordem dos estudos.
  - O leitor preenche questões e peso quando o edital diz com clareza (`quadros` e `questoes` em `leitor.js`: entende tabela com nome quebrado em linhas e uma tabela por nível). Achou dois números para a mesma matéria: deixa vazio para ela (pedido dela).
  - Existiu uma parte "Cronograma" (passo a passo da vez) ao lado de Editais; ela mandou tirar (31/12/2026). Não recriar. Hoje "cronograma" é o conjunto de matérias de um edital, abaixo.
  - Planilha com `Codigo.gs` antigo (sem as abas novas): os editais esperam no aparelho (`estudos_editais_espera`, `comEditais` em `estudos.js`) e são enviados sozinhos depois.
  - O site não muda o ciclo nem cria matéria sozinho a partir do edital.
- **Cronogramas por edital** (pedido da dona, 31/12/2026): coluna da **esquerda** (ela corrigiu: não é na direita; faixa em cima, em tela estreita). `estudos/planos.js` (tela e regras), `estudos/montar.js` (monta a partir dos editais, funções puras).
  - `est_planos` guarda cada cronograma. Matérias, simulados e semanas têm `id_plano`; **vazio = `plano-base`**, o primeiro (o que ela já estudava antes). Nunca preencher essas linhas antigas. Em `estudos.js`, usar `mats()`, `meus()` e `daqui()`, nunca `S.D.materias` direto para mostrar.
  - Criar: ela escolhe um ou mais editais e como entra o que já estudou (tudo igual, teoria e flashcards, só teoria, zero). Assunto repetido entre editais entra uma vez (`cai` = editais, `nota` = o que inclui). Ela confere os pares antes.
  - **Atualizar um cronograma que já existe** (pedido dela, para quando sair o edital do Banco do Brasil): em "+ Novo edital", "O que fazer" > Atualizar (`atualizar` em `planos.js`). Entram os assuntos que faltam, na matéria igual ou em matéria nova; nada marcado muda, nada é renomeado nem apagado. O que não cai ganha `cai = "fora"`: fica guardado, fora da conta e do ciclo, e dá para trazer de volta no lápis do assunto.
  - O dicionário `CONCEITOS` de `montar.js` diz o que é o mesmo conteúdo com outro nome. Edital novo ligou errado ou deixou de ligar: acrescente lá, com teste.
  - **Assuntos ligados**: chave em comum em `elo` (várias separadas por `;`). Marcar um passo em um marca nos outros cronogramas; um assunto que junta vários só é marcado quando todos estão prontos. Regras de questões e de desmarcar: em Todas as matérias, abaixo.
  - **Ciclo**: cada cronograma guarda a sua fila (`ciclo`, `volta`). A do "Estudando agora" (`ativo`) é a do card do Planner; trocar guarda a fila anterior e devolve igual (`estudar`). Matéria pesada aparece 2 ou 3 vezes na fila.
  - **Apagar** só marca `apagado`: nada sai da planilha e os outros não mudam. O que está em estudo não pode ser apagado.
- **Todas as matérias** (pedido da dona, 31/12/2026), na coluna da esquerda, acima de "+ Novo edital" (`tudo` em `planos.js`). É o arquivo de tudo o que ela já estudou, com só Resumo, Matérias (fases 1, 2 e 3) e Simulados. Sem ciclo, sem agenda.
  - **Não é uma segunda cópia dos dados**: é montada na hora com os assuntos de todos os cronogramas, inclusive os apagados. O mesmo assunto (ligado por `elo`, ou mesmo título na mesma matéria) é uma linha só; vale o maior progresso. Nunca repetir (pedido dela).
  - Marca, questões, acertos e datas valem em todos os iguais (`marcar`, `preencher`). Número diferente em outro cronograma nunca é trocado sozinho: aparece em "assuntos estão diferentes" e ela decide (`igualar`). Desmarcar só vai para onde o assunto estava idêntico, para não estragar um cronograma começado do zero.
  - Assunto que junta vários (Regência = Verbal + Nominal) segue a regra antiga nas marcas, não divide questões e não soma no total (`_junta`).
  - Edital novo compara com tudo isso, inclusive o que foi apagado, e ela escolhe se vem tudo ou do zero. `elo` novo é um por cronograma, nunca um para todos.
  - Apagar matéria ou assunto com progresso só tira do cronograma: `id_plano = "arquivo"`. Apagar de vez, só pelo lápis em Todas as matérias.
  - Simulados (`historico` em `prova.js`): todos juntos, filtro por cronograma e matéria, só leitura.
- **Aba Meta** (pedido da dona, 31/12/2026; o nome foi ela que escolheu): o que estudar hoje e até a prova, em **todo cronograma**, os que existem e os novos. `estudos/metas-conta.js` (conta, funções puras) e `estudos/metas.js` (tela). Não aparece em Todas as matérias.
  - Regras dela: seguir a fila do ciclo; ver o máximo antes da prova; **15 dias antes, só revisão e questões**; 2h por dia, de segunda a sábado (padrão; muda em "Mudar o ritmo", por cronograma); meta não cumprida passa para o próximo dia.
  - Nossas: questões no próximo dia de estudo, revisão 7 dias depois, simulado no último dia da semana, semana sim, semana não. Tempo estimado: 45 min teoria e flashcards, 20 questões, 10 revisão.
  - **Nada é empurrado à mão**: a agenda é refeita todo dia com o que falta. Só a lista de hoje fica guardada, para não mudar enquanto ela marca. Cumprir é a própria marca do assunto (`teo1`, `fla1`, `que1`, `rev1`); não criar outra.
  - Com duas provas, o conteúdo da primeira tem que caber antes dela. Não cabe tudo: o que vale menos pontos pelo tempo que pede fica para o fim (`tarde`), menos o básico de orçamento (`NUCLEO`). A tela diz o que ficou de fora e que a % é de conteúdo visto, não de nota.
  - Sem data da prova: segue o ciclo e pede a data.
  - Gravado em `est_semanas`, com `id_plano = "meta:<cronograma>"` (não precisou de aba nova): `D|dia`, `S|dia`, `Z|edital|assunto` e a linha `meta-cfg-`. Quem lê `S.D.semanas` precisa passar por `daqui()`.
- **Agenda, pontos e simulados pela prova** (pedido da dona, 31/12/2026), em `estudos/prova.js`. No Resumo do cronograma aparecem a agenda e o mesmo quadro "Questões e pontos" da aba Editais (`ED.pontuacao`).
  - Agenda: `est_editais.datas` (JSON, `{ t, d, ate, h, hf }`). O leitor pega do quadro "Cronograma" do edital ou das frases (`datas` em `leitor.js`); ela pode editar ou ler o arquivo de novo. A data com "prova" também atualiza `prova`.
  - Nota mínima: `est_editais.regras` em % (`t` total, `m` cada matéria, `g` cada parte: gerais e específicos). Edital que fala em número de acertos vira %.
  - Simulado: `est_simulados.id_edital` diz com qual prova comparar. A conta usa a % de acerto de cada matéria vezes os pontos dela na prova. Passar do mínimo não é garantia de vaga, e a tela diz isso.
  - **Todo cronograma tem agenda e questões e pontos** (pedido dela), os que existem e os novos. Sem edital ligado, vale um edital feito das próprias matérias (`ed-<plano>`, matérias `em-<matéria>`, em `planos.js`): aparece vazio e só é gravado quando ela preenche algo (`PL.garantir`). Ler sempre por `PL.edital`, `PL.editais` e `PL.edmats`, nunca `S.D.edmats` direto. Matéria com 0 questões = não cai.
  - Quais editais valem para um cronograma: `est_planos.editais` (dá para mudar no lápis do cronograma).
- **"Colocar estas datas no Planner?"** (pedido da dona, 31/12/2026), em `estudos/datas-planner.js`. Aparece ao salvar um edital novo, ao mudar datas e pelo botão da Agenda do edital. **Sempre pergunta, nunca manda sozinho** (ela gostou assim).
  - Cada data vira um afazer no lado Pessoal, tema Estudos, `ESTUDOS | EDITAL | DATA`. Período com mais de 7 dias vira o último dia. Vem marcado só o que ela precisa fazer ou não pode perder.
  - O id do card fica na data (`p`, em `est_editais.datas`): data corrigida muda o mesmo card. Cards feitos à mão são reconhecidos por edital + dia + assunto (`achar`). Card que ela apagou no Planner volta desmarcado.
  - É a única gravação dos Estudos na `DB_PLANNER` além do ciclo; as datas do edital continuam na `DB_ESTUDOS`. Criar cronograma não muda o ciclo do Planner sozinho.
- Marcas são `ok`, `na` (não precisa) ou vazio. `t`/`a` = total e acertos, `rt`/`ra` = reforço, número = fase. O 15 (30 e 40 nas outras fases) é só meta: se ela escreve os acertos sem o total, entra a meta, e ela pode trocar. Revisão cumulativa não conta no edital. Redação: mínimo 70, nota de 0 a 100.
- **Os dados de estudo dela nunca entram neste repositório** (é público). `teste/estudos.py` usa dados inventados.

## Regras que não podem quebrar
1. **A senha nunca entra no código, no chat ou em documento.** Ela é escolhida pela dona na planilha (menu Planner > Escolher minha senha) e só o embaralhado fica guardado. Entrar (`entrar_`) troca a senha por uma chave interna; 10 erros fecham a entrada por 15 minutos. Este repositório é público. Ela vive nas Propriedades do script e no aparelho da dona. Quem digita é ela.
2. Marcar manda a **mudança** (+1, item tal feito), nunca o total, e toda gravação passa por `fila.js`. É isso que evita perder toque sem internet ou com dois aparelhos.
3. O registro nasce com `id` criado no site, e o servidor ignora id repetido. Não trocar.
4. Tudo é gravado na planilha como texto simples (`@`), para o Google não transformar data e hora em outra coisa.
5. Nunca renomear nem apagar abas ou colunas. Coluna nova: acrescentar em `ABAS` no `Codigo.gs` e usar `garantirAbas_` (abaixo), que cria o que falta sem precisar do computador.

6. **Pessoal e Trabalho são duas gavetas que nunca se ligam** (pedido da dona). Coluna `espaco` em `etiquetas` e `tarefas` (`pessoal` ou `trabalho`; vazio = pessoal). No site, `S.B` guarda as duas e a tela só enxerga `S.D`, a aberta: nunca ler `S.B` para mostrar algo. No servidor, `regras_` tira tema do outro lado e `espaco` não muda depois de criado.

Trocar de lado pede a senha toda vez (`pedirTroca`), conferida na planilha. É uma cortina de tela: os dois lados usam a mesma planilha e a mesma cópia no aparelho.

## Bolinhas do hábito
Regra combinada com ela (27/12/2026), igual para qualquer card com meta: **a meta cabe fazendo uma vez por dia?** (`rotCabe`, `rotConta`, `rotBolinhas` em `rotina.js`)
- **Cabe: por dia.** Uma bolinha por dia do período (academia 5x na semana = 7 bolinhas, de segunda a domingo). Verde fez, vermelha não fez; o − pinta o dia. Cada dia tem uma marca só, a última vale (`porDia` manda a diferença). O card diz quantos dias ainda pode faltar. Dia sem marcar nunca vira falta sozinho. Tocar na bolinha corrige qualquer dia que já passou.
- **Não cabe: por vez.** Uma bolinha por vez (8 copos). O − põe uma vermelha a mais no fim, sem tomar lugar.
- Coluna `conta` (`dia`, `vez` ou vazio = a regra escolhe); no editor, "Contar por dia / por vez" só aparece quando os dois servem.
- Sem meta: só o número.

## Levar um card para outra coluna
Pedido da dona. `levar(id, para)` em `app.js` troca só o `tipo` do mesmo registro: `id` e histórico ficam, e lista, horário e dias continuam guardados mesmo quando a coluna nova não mostra. Três caminhos: arrastar para a coluna, segurar e soltar no nome dela na barra de baixo (celular) e "Fica em" no editor. Vira diária de todo dia, a não ser que já tenha tido dias escolhidos. Ciclo não sai dos Afazeres (é o mesmo dos Estudos). Nunca leva de Pessoal para Trabalho.

## Agenda
Pedido da dona (27/12/2026), a partir de uma receita que ela mandou. **Um card só, duas telas**: não existe tabela de eventos. `agenda.js` recebe as funções do `app.js` (objeto `P`) e só lê `S.D`; a tela aberta fica em `S.tela` (`quadro` ou `agenda`).
- Diárias entram nos dias em que vencem; afazeres, só com data. Hábito e ciclo não entram. O Mês não mostra diárias. A semana são 7 dias a partir de hoje; em tela estreita vira lista.
- Choque de horário só avisa. "Já sei" grava o id do outro em `choque_ok`. Pessoal e Trabalho nunca se comparam: choque entre os dois lados não é avisado, de propósito.
- Arrastar: mouse na hora, dedo segurando 380 ms, sempre com Desfazer. Durante o arraste `S.levando` segura a tela (`pintar` espera). Card que se repete pergunta "só este / este e os próximos / todos" e só oferece o que não perde o que já foi feito (`repetida`, `novaRegra`).
- Diária de dia futuro não tem caixinha.
- Visual aprovado por ela sem esboço: "com a nossa cara". A patinha rosa marca a hora de agora.

## Ciclo (fila que anda sozinha)
Afazer com `repete = "ciclo"`: `checklist` é a fila, a vez é do primeiro item não feito (`daVez`), concluir passa para o próximo (`andar`), "pular" manda para o fim e, ao fechar a fila, zera e soma uma volta em `meta`. Não precisou de coluna nova.

## Privacidade
Cadeado (`travar`): classe `travada` no `<html>`, aplicada em `tema.js` antes de pintar, esconde tudo e pede a senha; continua bloqueado ao recarregar e em outras abas. Olho (`nevoa`): desfoca os detalhes; aparecem com o mouse em cima ou, no celular, no primeiro toque. "Ver tarefas de exemplo" fica no menu lateral.

## Relógio e avisos
`tique()` atualiza o relógio (hora de Brasília). `avisosDeHoje()` avisa sobre diárias e afazeres de hoje com horário: 30 min antes (`ANTES`), na hora e depois, se não foi concluído. Só lê `S.D`, então cada lado vê apenas os próprios avisos. O × dispensa aquele aviso no aparelho, só hoje. Funciona com o Planner aberto; não é notificação do celular.

## Visual
Cor `bebe` (azul bebê, abre sempre claro) com gatinhos originais em SVG: `gatos.svg` (fundo), `espia.svg`, `vazio.svg`, `logo.svg`, `logo-escuro.svg`, `icone.svg`. Fonte Fredoka (licença em `fredoka-LICENCA.txt`).

## Para mudar algo
- **Site**: editar, trocar a versão em `sw.js`, rodar `python3 teste/testar.py`, `python3 teste/agenda.py`, `python3 teste/estudos.py`, `python3 teste/editais.py` (precisa de `pip install reportlab`), `python3 teste/planos.py`, `python3 teste/metas.py`, `python3 teste/datas.py` e `python3 teste/flashcards.py`, e enviar para a `main`.
- **Codigo.gs**: editar aqui, testar e enviar para a `main`; o Actions publica na mesma implantação. **Não editar no editor do Apps Script.**
- Títulos de diárias e afazeres seguem `ÁREA | TIPO | DETALHE`; se a primeira parte é o nome de um tema, ele é marcado sozinho.

## Trabalhar pela nuvem (a dona pede pelo celular)
O site é publicado pelo GitHub Pages. `apps-script/*.gs` é publicado dentro da planilha pelo workflow `planilha.yml` (Actions). "1.2", "1.4" etc. são passos do guia NUVEM.md, que não fica no repositório; o resumo da credencial está no fim.

1. **Entender.** Se o pedido é claro e fácil de desfazer (cor, texto, botão), faça e avise. Se mexe nos dados dela, apaga algo, muda a senha ou pode ser entendido de dois jeitos, pergunte antes. Se a ideia for ruim, diga e proponha outra.
2. **Atualizar a cópia** (`git pull`) e ler o que vai mudar. Nunca reescreva o arquivo inteiro para um ajuste, e nunca force o histórico (`push --force`): a trava de segurança depende dele.
3. **Mudar** só o necessário. Vários pedidos juntos: publique uma vez.
4. **Testar antes de enviar:**
   - `python3 teste/testar.py` (instale o Playwright se faltar). Se uma tela mudou de propósito, atualize o teste junto. Não apague uma verificação só para passar.
   - Tire capturas com `node teste/servidor.js 8901 8902`: claro e escuro, celular (390x844) e computador, e **olhe** as imagens. O servidor é simulado; os dados dela não entram no teste.
5. **Trocar a versão** em `sw.js` (ex.: `planner-7` vira `planner-8`) sempre que um arquivo do site mudar. Sem isso o celular continua mostrando a versão antiga. No `sw.js`, tudo é buscado com `no-cache`, inclusive a página: sem isso o navegador mistura página antiga com visual novo.
6. **Enviar para a `main`** com uma mensagem curta que diga o que mudou.
7. **Conferir no ar.** Veja se a publicação terminou sem erro e se o arquivo publicado é o novo. Só então diga "pronto".
8. **Se quebrou:** `git revert` do último envio e enviar. Primeiro o site volta a funcionar, depois se descobre o motivo.
9. **Avisar** em português simples: o que mudou para ela, o que não deu para testar e, se houver, a decisão que é dela. Uma mudança no `CLAUDE.md` acompanha toda regra nova.

### Mudança que mexe na planilha
- **Ordem:** primeiro o `Codigo.gs` (aceitando o formato antigo e o novo), depois o site. Assim nenhum aparelho fica sem funcionar no intervalo.
- **Coluna ou aba nova:** a função `instalar()` só roda no editor, no computador. Para não depender dele, faça o código criar o que falta sozinho, uma vez por versão:
```js
const VERSAO_ABAS = "2";   // aumente ao acrescentar coluna em ABAS
function garantirAbas_() {
  const p = PropertiesService.getScriptProperties(); if (p.getProperty("VERSAO_ABAS") === VERSAO_ABAS) return;
  const l = LockService.getScriptLock(); if (!l.tryLock(20000)) throw erro_("ocupado", "Planilha ocupada. Tentando de novo.");
  try {
    if (p.getProperty("VERSAO_ABAS") === VERSAO_ABAS) return;
    Object.keys(ABAS).forEach(nome => {
      const sh = planilha_().getSheetByName(nome) || planilha_().insertSheet(nome), cab = cab_(sh).filter(String), falta = COLUNAS[nome].map(c => c.nome).filter(c => cab.indexOf(c) < 0); if (!falta.length) return;
      const n = cab.length + falta.length; if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
      sh.getRange(1, cab.length + 1, sh.getMaxRows(), falta.length).setNumberFormat("@"); sh.getRange(1, cab.length + 1, 1, falta.length).setValues([falta]);
    });
    SpreadsheetApp.flush(); p.setProperty("VERSAO_ABAS", VERSAO_ABAS);
  } finally { l.releaseLock(); }
}
```
  Chame `garantirAbas_()` no `doPost`, **depois** de conferir a chave. Adapte aos nomes que o código dela usa hoje e teste no servidor simulado. Só acrescenta: nunca apague nem renomeie coluna.
- **Não edite mais no editor do Apps Script.** O repositório é a fonte. Se alguém editar lá, a publicação para e avisa, para não perder nada.

### Tarefas dela (dados)
- **Ler** a planilha para fazer resumo: pode, quando ela pedir.
- **Criar ou mudar tarefas:** o normal é ela fazer no Planner. Se ela pedir para você fazer, mostre antes o que vai gravar; tudo como texto, `id` novo e único, datas `aaaa-mm-dd`, horas `hh:mm`, colunas na ordem do cabeçalho. Nunca apague linhas.

---

## O que ainda precisa dela
| Situação | O que fazer |
|---|---|
| O código passa a usar um serviço novo do Google (e-mail, agenda, Drive) | Ela autoriza no editor do Apps Script, num computador. A publicação avisa e mantém a versão anterior no ar. Evite quando houver outro jeito |
| Senha ou chave do Planner | Só ela vê e troca |
| Credencial vencida ou cancelada | Repetir o 1.4 |

**Credencial vencida e ela sem computador para renovar (feito em 31/12/2026, com o sim dela):** dá para publicar pelo Chrome dela, no editor do Apps Script. Só com autorização na hora. Conferir que o código de lá é igual ao último publicado, trocar pelo `Codigo.gs` já enviado à `main` (igual, letra por letra), salvar, Implantar > Gerenciar implantações > editar a mesma > Nova versão, e conferir os sites. Se quebrar, voltar para a versão anterior na mesma janela. A credencial continua vencida no Actions até ela renovar.

## Se der problema
| Aviso no Actions | O que fazer |
|---|---|
| "Falta o segredo…" | Criar o segredo com o nome exato (1.4, item 5) |
| "Ligue a API do Apps Script" | 1.4, item 1 |
| "O acesso ao Google venceu ou foi retirado" | Repetir o 1.4. Costuma acontecer depois de trocar a senha do Google ou de muito tempo sem uso |
| "tem mudança que NUNCA esteve no repositório" | Alguém editou no editor. Traga essa versão para `apps-script/` e envie |
| "A implantação de config.js não é deste projeto" | `SCRIPT_ID` de outro projeto, ou `config.js` com endereço antigo |
| "não responde bem ANTES da publicação" | Abrir a URL `/exec` em janela anônima. Se o `doGet` foi mudado, ele precisa continuar devolvendo `"ok":true` |
| "Voltei para a versão X" | O site segue funcionando. Corrija e envie de novo |
| O Actions passou e o site está igual | Faltou trocar a versão em `sw.js` |

**Para cancelar tudo:** ela remove "clasp" em https://myaccount.google.com/permissions e apaga os dois segredos no GitHub. O Planner continua funcionando.

**Credencial (resumo do 1.4, feito por ela no computador):** API ligada em https://script.google.com/home/usersettings; no PowerShell, `$f = "$env:TEMP\.planner-cred.json"` (o clasp exige nome começando com **ponto**), `npx.cmd --yes @google/clasp@2.4.2 -A $f login`, copiar com `Get-Content $f -Raw | Set-Clipboard`, colar no segredo `CLASPRC_JSON` do GitHub e apagar com `Remove-Item $f; Set-Clipboard " "`. `SCRIPT_ID` é o número que aparece no endereço do editor do Apps Script.

**Conferir sem mudar nada:** `gh workflow run planilha.yml -f modo=conferir`.
