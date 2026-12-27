# O que falta fazer

Lista da dona. **Não começar sem ela pedir.** Quando ela disser "vamos fazer o 1" ou "o que falta?", é daqui. Ao terminar um item, passe para "Feito", com a data. Este repositório é público: nada de dado pessoal, link de curso ou conteúdo dela aqui.

## Para fazer

### 2. Conteúdos do curso de Inglês nos Estudos (dados)
Pedido em 27/12/2026. A matéria Inglês existe no site de Estudos com um assunto só.
- **Perguntar antes:** de onde vem a lista (link, foto ou print das aulas), se separa por módulo e se cada aula conta como assunto do edital.
- Mostrar a lista para ela antes de gravar. Os dados vão para a `DB_ESTUDOS`, nunca para cá.

### 3. Página nova de flashcards, inspirada no AnkiWeb e no AnkiDroid (novidade)
Pedido em 27/12/2026. Esboço aprovado para ser feito; a página, a planilha e o site só depois de ela escolher.
- **Decidido por ela (27/12/2026):** visual da opção 2 (pilhas coloridas, siamesa com cartões) e **regras exatamente iguais às do Anki**, com os quatro botões (Errei, Difícil, Bom, Fácil).
- **Regras de fábrica conferidas no código do Anki 26.11** (`rslib/src/scheduler/states`; licença AGPL: escrever o nosso, não copiar): passos 1 min e 10 min; Difícil no 1º passo = média (5,5 min); forma-se com 1 dia (Bom) ou 4 dias (Fácil). Revisão: Difícil x1,2; Bom x facilidade (2,5); Fácil x facilidade x1,3; cada botão no mínimo 1 dia acima do anterior. Facilidade: Errei -0,20, Difícil -0,15, Fácil +0,15, piso 1,30. Atraso: metade conta no Bom, tudo no Fácil. Errei em revisão: reaprende em 10 min e volta com 1 dia. Sorteio de dias a partir de 2,5 dias (1 dia + 15% / 10% / 5% por faixa). Teimoso aos 8 esquecimentos (só etiqueta) e a cada 4 depois. 20 novos e 200 revisões por dia; dia vira às 4h; adianta até 20 min; máximo 36.500 dias. FSRS vem desligado.
- **Falta saber:** se ela usa o FSRS.
- **Perguntar antes:** se ela já tem baralhos no Anki para trazer, se os baralhos seguem as matérias dos Estudos e se a página terá gatinha própria no menu.
- **Lembrar:** planilha própria (`DB_...` nova), visual e nome nossos (inspirado, não copiado), funcionar no celular, no tablet e sem internet. Mostrar esboço e deixar ela escolher.
- Conversa com o que já existe: marca Flashcards dos assuntos nos Estudos e a diária "Flashcard" do Planner.

## Feito
- **1. Lista nos cards: "próximo" no tablet pula de campo** (27/12/2026). `enterkeyhint="enter"`, botão + ao lado do campo (itens e links) e, se o teclado pular mesmo assim, o texto é adicionado e o cursor volta. Testado em tablet simulado; falta ela confirmar no tablet dela.
