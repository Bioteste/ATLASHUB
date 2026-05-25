# Atlas Hub Guardião do Navegador

Extensão Chrome Manifest V3 para conectar o navegador ao Atlas Hub rodando em segundo plano.

## Instalação manual

1. Abra `chrome://extensions`.
2. Ative o modo desenvolvedor.
3. Clique em **Carregar sem compactação**.
4. Selecione esta pasta: `src/browser-extension/caixa-hub-browser-guard`.
5. Mantenha o Atlas Hub aberto ou em segundo plano para a ponte local responder.

## Ponte local

A ponte local padrão é:

```txt
http://localhost:3200/browser-guard/health
```

## Recursos

- Nova aba Atlas Hub com logo, imagem de fundo, unidade e favoritos corporativos.
- Tela de pesquisa web personalizada.
- Tela de imagens personalizada.
- Tela de bloqueio visualmente integrada à identidade Atlas Hub.
- Favoritos corporativos carregados do sistema.
- Bloqueio de sites por política.
- Preenchimento de login/senha cadastrados no painel do Atlas Hub.
- Logs de acesso por terminal/computador.
