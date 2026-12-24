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
