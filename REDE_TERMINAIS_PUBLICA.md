# Rede pública/VPN dos terminais

Nesta versão, o terminal não deve usar `localhost` quando estiver em outra rede.

## Cenário configurado

- Servidor Atlas Hub na nuvem/VPN: `localhost:1578` na própria máquina do servidor.
- URL pública/VPN para os terminais: `https://sistematerminais.biotesteinline.shop`.
- O terminal converte automaticamente `https://` para `wss://` ao abrir o WebSocket.

## Nginx/Cloudflared

Aponte `https://sistematerminais.biotesteinline.shop` para o serviço local do servidor em `127.0.0.1:1578` com suporte a WebSocket.

Exemplo Nginx:

```nginx
location / {
  proxy_pass http://127.0.0.1:1578;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_read_timeout 86400;
}
```

## Terminal

Na tela Configurar Terminal use:

- URL pública/VPN do servidor: `https://sistematerminais.biotesteinline.shop`
- Porta local do servidor: `1578`

Se a URL já tem `https://`, o campo porta não é anexado automaticamente. Para porta pública explícita, use `https://sistematerminais.biotesteinline.shop:1578`.
