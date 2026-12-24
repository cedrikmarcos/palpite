# Glossário pós-jogo
O jogo oferece um verbete educativo local conciso (classe gramatical, uma acepção comum e, quando disponível, exemplo original). As definições são redações originais, não são transcrições de verbetes comerciais. Alguns termos polissêmicos podem ter outras acepções e classes; o conteúdo não se pretende exaustivo.

Referências lexicográficas consultadas para validar o significado de palavras históricas (Caldas Aulete e, como segunda referência, Priberam):
- [Aulete — fosso](https://www.aulete.com.br/fosso)
- [Priberam — fosso](https://dicionario.priberam.org/fosso)
- [Aulete — morim](https://www.aulete.com.br/morim)
- [Aulete — couto](https://www.aulete.com.br/couto)

Os links individuais de consulta externa apontam para o Caldas Aulete, dicionário da língua portuguesa brasileira; não se redistribuem verbetes de terceiros. Para palavras não contempladas pelo pequeno glossário, o painel oferece a consulta do verbete externo sem tentar inventar significados ou classes gramaticais. A consulta ao dicionário só acontece por decisão explícita do jogador depois da conclusão da rodada. Não há chamadas externas automáticas.

Integração: incluir postgame.css e carregar postgame.js antes do script principal; inserir um elemento <section id="postgame" hidden></section> no main (não conflitar com seletores genéricos de modal). Chamar PalpitePostgame.render({done,word: done ? displayWord(id,current().rules) : '',shareText: done ? msg : ''}) em todo render, inclusive antes do início. O compartilhamento usa apenas a grade de emojis e o cabeçalho com dados não reveladores; se a API clipboard falhar, disponibiliza o placar para cópia manual.
