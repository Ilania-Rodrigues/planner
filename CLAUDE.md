# Planner: notas para o Claude

Planner pessoal em português: hábitos, diárias e afazeres (organização do Habitica, sem pontos, ouro ou recompensas). Fale com a dona em português simples, sem jargão.

## Como funciona
- **Site**: arquivos estáticos na raiz deste repositório, publicados pelo GitHub Pages (branch `main`, pasta `/ (root)`). Sem etapa de compilação: editou, enviou, publicou.
- **Dados**: uma planilha no Google Drive da dona, abas `etiquetas` (na tela, "temas"), `tarefas` e `tarefa_registros` (o que foi feito em cada dia).
- **Ligação**: `apps-script/Codigo.gs` fica dentro da planilha (Extensões > Apps Script) e é publicado como App da Web. O site chama esse endereço por POST.

| Arquivo | Para quê |
|---|---|
| `config.js` | endereço da API, nome e cor (`areia`, `rosa`, `lilas`, `verde`, `azul`). Único arquivo pessoal |
| `index.html`, `estilo.css`, `app.js` | tela, visual e comportamento |
| `api.js` | conversa com a planilha e guarda a chave no aparelho |
| `fila.js` | gravações ficam no aparelho até a planilha confirmar (funciona sem internet) |
| `rotina.js` | cálculo das repetições (funções puras) |
| `sw.js` | cópia do site para abrir rápido e sem internet |
| `teste/` | planilha simulada (`servidor.js`) e teste completo (`testar.py`) |

## Regras que não podem quebrar
1. **A chave de acesso nunca entra no código, no chat ou em documento.** Este repositório é público. Ela vive nas Propriedades do script e no aparelho da dona. Quem digita é ela.
2. Marcar manda a **mudança** (+1, item tal feito), nunca o total, e toda gravação passa por `fila.js`. É isso que evita perder toque sem internet ou com dois aparelhos.
3. O registro nasce com `id` criado no site, e o servidor ignora id repetido. Não trocar.
4. Tudo é gravado na planilha como texto simples (`@`), para o Google não transformar data e hora em outra coisa.
5. Nunca renomear nem apagar abas ou colunas. Coluna nova: acrescentar em `ABAS` no `Codigo.gs` e rodar `instalar()` de novo (não apaga nada).

## Para mudar algo
- **Site**: editar, trocar a versão em `sw.js` (`planner-1` vira `planner-2`), rodar `python3 teste/testar.py` e enviar para a `main`.
- **Codigo.gs**: colar no editor do Apps Script, salvar e ir em Implantar > **Gerenciar implantações** > lápis > Versão: **Nova versão** > Implantar. Usar "Nova implantação" mudaria o endereço e desligaria o site.
- Títulos de diárias e afazeres seguem `ÁREA | TIPO | DETALHE`; se a primeira parte é o nome de um tema, ele é marcado sozinho.
