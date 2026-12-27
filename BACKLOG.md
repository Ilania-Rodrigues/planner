# O que falta fazer

Lista da dona. **Não começar sem ela pedir.** Quando ela disser "vamos fazer o 1" ou "o que falta?", é daqui. Ao terminar um item, passe para "Feito", com a data. Este repositório é público: nada de dado pessoal, link de curso ou conteúdo dela aqui.

## Para fazer

### 1. Lista nos cards do Planner: "próximo" no tablet pula de campo (correção)
Pedido em 27/12/2026. No computador, digitar o item e dar Enter já deixa pronto para o próximo. No tablet, ao tocar em "próximo" no teclado, o cursor vai para o campo seguinte do card.
- **Causa provável (lida no código, ainda não testada num tablet):** o campo `#pItem` (`app.js`, editor do card) só trata a tecla Enter e não tem `enterkeyhint`. Como há outro campo depois, o teclado mostra "Próximo", que muda de campo sozinho e não avisa Enter. O `#pLink` tem o mesmo risco.
- **Ideia:** `enterkeyhint="enter"` nos dois, um botão + ao lado do campo e não perder o que foi digitado se o cursor sair. Vale também para as etapas do ciclo.
- **Pronto quando:** ela adicionar três itens seguidos no tablet sem o cursor sair do lugar.

### 2. Conteúdos do curso de Inglês nos Estudos (dados)
Pedido em 27/12/2026. A matéria Inglês existe no site de Estudos com um assunto só.
- **Perguntar antes:** de onde vem a lista (link, foto ou print das aulas), se separa por módulo e se cada aula conta como assunto do edital.
- Mostrar a lista para ela antes de gravar. Os dados vão para a `DB_ESTUDOS`, nunca para cá.

### 3. Página nova de flashcards, inspirada no AnkiWeb e no AnkiDroid (novidade)
Pedido em 27/12/2026.
- **Perguntar antes:** se ela já tem baralhos no Anki para trazer, se os baralhos seguem as matérias dos Estudos e se a página terá gatinha própria no menu.
- **Lembrar:** planilha própria (`DB_...` nova), visual e nome nossos (inspirado, não copiado), funcionar no celular, no tablet e sem internet. Mostrar esboço e deixar ela escolher.
- Conversa com o que já existe: marca Flashcards dos assuntos nos Estudos e a diária "Flashcard" do Planner.

## Feito
(ainda nada desta lista)
