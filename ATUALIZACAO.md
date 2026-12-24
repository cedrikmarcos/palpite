# Palpite — atualização de dezembro de 2026

## Contratos de compatibilidade

- O banco original de 5.100 posições e a normalização de acentos permanecem intactos.
- O algoritmo diário usa a regra v1 até 24/12/2026, a v2 em 25/12/2026 e a v3 a partir de 26/12/2026, 00h de Brasília. A numeração, o índice inaugural e os índices das datas anteriores foram mantidos. A primeira sequência v3 exclui as respostas já publicadas.
- A v3 dispõe de 1.608 IDs de respostas e 2.567 palpites aceitos, incluindo as respostas. São listas de curadoria editorial, não uma certificação exaustiva de todos os vocábulos do idioma.
- A chave existente `palpite-v1` é preservada; o esquema 2 acrescenta `dailyArchive`, `replays`, `results`, `legacyTotals` e proveniência de registros verificáveis. O banco armazenado anteriormente não é apagado.
- `historyGames` mantém registros anteriores; colisões de virada são conservadas em `dailyArchive`. Replicações ficam em `replays[chave]` e não afetam estatísticas da diária ou do primeiro jogo. Cada registro pode ser escolhido no seletor.
- O agregado histórico anterior permanece separado, pois sua distribuição por modalidade e tentativa não era integralmente registrada. Resultados comprováveis do diário e livre atuais são recuperados uma única vez.
- O modo difícil é por partida e se torna fixo após o primeiro palpite aceito. Preferências visuais são independentes da dificuldade e dos dados legados.
- O glossário tem redações originais, com consulta voluntária ao Caldas Aulete e fallback quando não há verbete local; ver [POSTGAME.md](POSTGAME.md).

## Testes

Executar na raiz com Node.js 20 ou superior:

```sh
node --test tests/*.test.js
```

Os testes unitários e de regressão executam o código JavaScript do aplicativo em um DOM simulado isolado, com migrações representativas, mudança de data e validações de geometria para seis resoluções. Não executam palpites na produção. A validação visual real em múltiplas resoluções exige navegador instalado.

## Limitações

- Perdas anteriores provocadas por sobrescritas do software antigo não podem ser recuperadas sem backups.
- O armazenamento permanece local ao navegador, sem sincronização entre dispositivos. Abas novas detectam mudanças concorrentes e bloqueiam gravações obsoletas; abas mantidas abertas desde antes da atualização ainda executam o código antigo e devem ser recarregadas.
- O glossário local não cobre todas as respostas; a consulta externa é opcional e aparece apenas após a rodada.
