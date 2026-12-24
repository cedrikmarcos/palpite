# Relatório de validação inicial — Android Palpite

Data: 24/12/2026. Base: arquivos do commit GitHub `216ed7067f08a42e0ca078716bef2b2a91959096`, verificados por SHA de blob.

## Verificações executadas localmente

- `node --test tests/*.test.js`: **36 testes aprovados**; incluem cronologia de desafios, regras linguísticas, histórico, migração de legado, conflitos, dados inválidos, rollback, tema/contraste e adaptadores de compartilhamento/vibração.
- Browser smoke em Chromium: seis resoluções (320×568, 360×800, 390×844, 430×932, 844×390 e 1280×800), com navegação, persistência e sem erros JavaScript. Sessões de teste isoladas, sem dados reais de jogadores.
- `npm run android:sync`: empacotamento dos arquivos locais e registro dos plugins Capacitor Clipboard, Haptics e Share concluídos.
- `tests/mobile-browser.cjs`: diária coincidente em Brasília e Tóquio no mesmo instante, migração via interface real para destino simulado, sequência igual, placa compartilhada pela ponte simulada, jogo livre offline após carregamento e persistência após recarga.
- Interface native simulada: 320×568, 360×800, 412×915 e 640×360, sem transbordamento horizontal, com rolagem em telas pequenas/paisagem e alvos de toque preservados.

## Limites

Chromium não é um dispositivo Android. A ponte nativa foi simulada; instalação, comportamento real do WebView, ciclo de vida, leitor de tela, compartilhamento, vibração, assinatura, atualização de APK e medições de desempenho ainda precisam ser conferidos em aparelhos reais. A compilação automatizada deve disponibilizar o APK de debug e o AAB não assinado no GitHub Actions após execução bem-sucedida; workflow configurado não equivale a pacote já compilado.

Não houve alteração do banco ou do algoritmo de seleção diária. Não houve publicação na Google Play, integração à branch main nem migração de dados reais de jogadores.

Tentativa de compilação nativa local: SDK e Gradle disponíveis após preparação; o Gradle não conseguiu resolver o Android Gradle Plugin 8.13.0 nos repositórios Maven devido à rede restrita (falha de conexão antes da compilação). Nenhum APK/AAB local confirmado nessa execução. O workflow Android é a alternativa para compilação em ambiente com acesso a dependências.

## Resultado final da compilação no GitHub Actions

Execução [51648090532](https://github.com/cedrikmarcos/palpite/actions/runs/51648090532), commit `3835854018b53374b39f17aa2a0060b997a9204f`: **regressão e compilação Android concluídas com sucesso**. O runner executou os 36 testes, ambos os testes Chromium e o Gradle. A primeira tentativa de CI falhou por incompatibilidade do Playwright com Ubuntu 26.04, e a segunda por dependência obsoleta do setup do SDK; ambas foram corrigidas.

- APK debug: [palpite-debug-apk](https://github.com/cedrikmarcos/palpite/actions/runs/51648090532/artifacts/17794096138), 3.977.047 bytes extraído, assinatura v2 verificada com apksigner, SHA-256 `af2a3a3008e215f197f224f3d304fa6db833882274e1ec1c4c263360fc64f99c`.
- AAB release sem assinatura: [palpite-release-unsigned-aab](https://github.com/cedrikmarcos/palpite/actions/runs/51648090532/artifacts/17794375361), 2.906.497 bytes extraído, SHA-256 `e214c978b783269db588ffa3eb59cbb663258f97f33fe37941221bc9df2d0e62`.
- ZIPs baixados e hashes conferidos com os do GitHub; integridade dos arquivos internos verificada. Os 11 arquivos web nos dois pacotes são idênticos byte a byte aos da compilação local. Manifesto do APK confirma ID `br.com.cedrikmarcos.palpite`, versão 1.0, API mínima 24, alvo 36.
- Artefatos de teste retidos pelo GitHub até 24/03/2027; instalar em aparelho Android ainda é uma etapa pendente.
