# Planner: notas para o Claude

Planner pessoal em português: hábitos, diárias e afazeres (organização do Habitica, sem pontos, ouro ou recompensas). Fale com a dona em português simples, sem jargão.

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
| `sw.js` | cópia do site para abrir rápido e sem internet |
| `teste/` | planilha simulada (`servidor.js`) e teste completo (`testar.py`) |

## Regras que não podem quebrar
1. **A senha nunca entra no código, no chat ou em documento.** Ela é escolhida pela dona na planilha (menu Planner > Escolher minha senha) e só o embaralhado fica guardado. Entrar (`entrar_`) troca a senha por uma chave interna; 10 erros fecham a entrada por 15 minutos. Este repositório é público. Ela vive nas Propriedades do script e no aparelho da dona. Quem digita é ela.
2. Marcar manda a **mudança** (+1, item tal feito), nunca o total, e toda gravação passa por `fila.js`. É isso que evita perder toque sem internet ou com dois aparelhos.
3. O registro nasce com `id` criado no site, e o servidor ignora id repetido. Não trocar.
4. Tudo é gravado na planilha como texto simples (`@`), para o Google não transformar data e hora em outra coisa.
5. Nunca renomear nem apagar abas ou colunas. Coluna nova: acrescentar em `ABAS` no `Codigo.gs` e rodar `instalar()` de novo (não apaga nada).

6. **Pessoal e Trabalho são duas gavetas que nunca se ligam** (pedido da dona). Coluna `espaco` em `etiquetas` e `tarefas` (`pessoal` ou `trabalho`; vazio = pessoal). No site, `S.B` guarda as duas e a tela só enxerga `S.D`, a aberta: nunca ler `S.B` para mostrar algo. No servidor, `regras_` tira tema do outro lado e `espaco` não muda depois de criado.

Trocar de lado pede a senha toda vez (`pedirTroca`), conferida na planilha. É uma cortina de tela: os dois lados usam a mesma planilha e a mesma cópia no aparelho.

## Privacidade
Cadeado (`travar`): classe `travada` no `<html>`, aplicada em `tema.js` antes de pintar, esconde tudo e pede a senha; continua bloqueado ao recarregar e em outras abas. Olho (`nevoa`): desfoca os detalhes; aparecem com o mouse em cima ou, no celular, no primeiro toque. "Ver tarefas de exemplo" fica no menu lateral.

## Relógio e avisos
`tique()` atualiza o relógio (hora de Brasília). `avisosDeHoje()` avisa sobre diárias e afazeres de hoje com horário: 30 min antes (`ANTES`), na hora e depois, se não foi concluído. Só lê `S.D`, então cada lado vê apenas os próprios avisos. O × dispensa aquele aviso no aparelho, só hoje. Funciona com o Planner aberto; não é notificação do celular.

## Visual
Cor `bebe` (azul bebê, abre sempre claro) com gatinhos originais em SVG: `gatos.svg` (fundo), `espia.svg`, `vazio.svg`, `logo.svg`, `logo-escuro.svg`, `icone.svg`. Fonte Fredoka (licença em `fredoka-LICENCA.txt`).

## Para mudar algo
- **Site**: editar, trocar a versão em `sw.js` (`planner-6` vira `planner-7`), rodar `python3 teste/testar.py` e enviar para a `main`.
- **Codigo.gs**: colar no editor do Apps Script, salvar e ir em Implantar > **Gerenciar implantações** > lápis > Versão: **Nova versão** > Implantar. Usar "Nova implantação" mudaria o endereço e desligaria o site.
- Títulos de diárias e afazeres seguem `ÁREA | TIPO | DETALHE`; se a primeira parte é o nome de um tema, ele é marcado sozinho.
