# Palpite Android — desenvolvimento e distribuição

## Escopo

Esta branch é experimental. A versão publicada no GitHub Pages permanece em `main`. O aplicativo reutiliza o jogo HTML/CSS/JS através do Capacitor, sem reescrever o banco nem modificar a escolha diária. O identificador provisório do aplicativo é `br.com.cedrikmarcos.palpite` (confirme antes da primeira publicação). Não há anúncios, contas, compras ou telemetria adicionados.

## Paridade e funcionamento offline

Os arquivos do jogo são empacotados no aplicativo, portanto as partidas e o dicionário não dependem de conexão. A regra existente de mudança diária à meia-noite de Brasília continua sendo a mesma em ambas as plataformas; o relógio do aparelho deve estar correto. O app instalado precisa ser atualizado quando a versão web altera o banco ou a programação futura. Nunca se deve alterar retroativamente o calendário ou os índices históricos. Compartilhamento para aplicativos externos pode exigir conexão de acordo com o destino escolhido.

## Migração do navegador para Android

1. Acesse a versão web **atualizada** (quando esta branch for aprovada e integrada).
2. Abra **Progresso** e exporte o backup completo. Guarde uma cópia em local privado.
3. No Android, antes de jogar, abra **Progresso**, importe o backup e confira as estatísticas, a rodada atual e a sequência.
4. Conserve o backup original até confirmar a migração. Não apague os dados do navegador.

O armazenamento web e o armazenamento do app são separados. A migração é uma transferência voluntária, não uma sincronização automática entre dispositivos. Em caso de conflito com progresso local, a importação deve parar em vez de sobrescrever o histórico. Limpar dados do app, desinstalá-lo ou perder acesso ao aparelho pode afetar o progresso local. Exporte backups periodicamente e antes de atualizar versões críticas.

## Compilação local

Requisitos: Node.js 22 ou superior, JDK 21, Android SDK (plataforma 36), ferramentas de build e licenças aceitas. O wrapper do Gradle é incluído. O projeto fixa o Capacitor na linha 8 e configura suporte a Android 7.0/API 24 ou superior; a compatibilidade real requer os testes abaixo. Após clonar esta branch:

```sh
npm ci
npm test
npm run android:debug
npm run android:bundle
```

Artefatos previstos: `android/app/build/outputs/apk/debug/app-debug.apk` e `android/app/build/outputs/bundle/release/app-release.aab`. A primeira execução pode baixar dependências. Para usar Android Studio: `npm run android:sync` e `npx cap open android`. Nunca edite os arquivos em `www/` ou `android/app/src/main/assets/public/`: são gerados a partir dos arquivos web da raiz. O AAB de release gerado sem credenciais permanece **não assinado**. Utilize a mesma chave de assinatura de teste para atualizar a instalação de teste.

## Testes manuais de aceitação Android (antes da publicação)

- Instalar APK de teste limpo; abrir sem rede e jogar diária, livre e arquivo.
- Exportar e importar dados reais de teste: partida parcial, vitória, derrota, replays, histórico antigo e sequência ativa; comparar informações antes/depois e conferir que o backup inválido não altera o destino.
- Fechar à força, reabrir, reiniciar aparelho e atualizar APK mantendo a mesma assinatura; progresso e tema persistem.
- Comparar a resposta da diária no navegador e Android imediatamente antes/depois de 00h de Brasília, na mesma versão de recursos; testar outros fusos.
- Testar Android com navegação por gestos e três botões, tamanhos pequenos/grandes, paisagem, escala de fonte maior e leitor de tela; verificar botões e compartilhamento nativo.
- Medir tempo de inicialização, memória e consumo em aparelho de baixo custo. Não afirmar desempenho verificado sem medição.
- Confirmar ausência de modo difícil e verbetes e que partida antiga preserva as regras e o índice original.

## Distribuição

O APK de depuração se destina a instalação e avaliação; não é o pacote de publicação. O AAB de release deve ser assinado com a chave de upload controlada pelo proprietário (nunca incluir a chave, senha ou credenciais no repositório). A publicação é uma etapa separada, condicionada à autorização de Marcos e à revisão das exigências vigentes da Play Console. O upload não é feito pelo workflow.

## Materiais de loja (rascunho)

**Nome:** Palpite

**Descrição curta:** Descubra a palavra do dia, jogue livremente e acompanhe suas estatísticas.

**Descrição completa:** Palpite é um jogo de palavras em português. Use até seis tentativas para descobrir a palavra de cinco letras. Celebre suas sequências, revisite desafios anteriores e jogue no modo livre. Acompanhe seu desempenho, personalize o tema e compartilhe seus resultados sem revelar a resposta. O jogo funciona offline e não exige cadastro.

**Categoria sugerida:** Jogos / Palavras.

Capturas da loja devem ser produzidas a partir de um APK real após os testes em aparelho; não apresentar protótipos como capturas finais. O ícone de aplicativo é fornecido junto com a configuração mobile. Confirmar identificador, classificação indicativa, contato e URL da política de privacidade antes da publicação.
