# Atlas Hub • Navegador Protegido

Este módulo controla a extensão corporativa do Chrome integrada ao Atlas Hub.

## Ponte local

A extensão conversa com o aplicativo Electron pela ponte local fixa:

```txt
http://localhost:3200/browser-guard/health
```

Também responde em:

```txt
http://127.0.0.1:3200/browser-guard/health
```

## Telas personalizadas da extensão

A extensão agora possui identidade visual Atlas Hub e telas próprias para:

- nova aba corporativa;
- pesquisa web protegida;
- resultados de imagem em layout galeria;
- popup de diagnóstico da extensão;
- tela de site bloqueado;
- preenchimento seguro de credenciais.

## Configuração no sistema

Acesse:

```txt
Configurações > Navegador protegido
```

É possível configurar:

- nome do app exibido na extensão;
- logo da extensão;
- imagem de fundo da nova aba;
- cor principal e cor de destaque;
- URL do Atlas Hub Web;
- texto de proteção;
- texto da tela de bloqueio;
- provedores de busca web e imagem;
- favoritos corporativos;
- credenciais protegidas;
- sites bloqueados.

## Instalação no Chrome

1. Abra `chrome://extensions`.
2. Ative o modo desenvolvedor.
3. Clique em **Carregar sem compactação**.
4. Selecione a pasta:

```txt
src/browser-extension/caixa-hub-browser-guard
```

5. Mantenha o Atlas Hub rodando em segundo plano.

## Segurança

As senhas cadastradas não são exibidas ao usuário. O sistema envia a credencial somente quando o domínio acessado bate com a regra configurada. Se a opção de PIN estiver ativa, o preenchimento exige confirmação local.
