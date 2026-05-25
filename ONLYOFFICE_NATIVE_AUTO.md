# ONLYOFFICE nativo automático no Caixa Hub

Este pacote usa o ONLYOFFICE Docs como **serviço nativo**, sem Docker.

## Como o Caixa Hub usa isso

Quando o servidor do Caixa Hub inicia, ele tenta detectar automaticamente o ONLYOFFICE Document Server em URLs locais e da rede, como:

- `http://127.0.0.1:8088`
- `http://127.0.0.1:8080`
- `http://127.0.0.1`
- `http://IP-DO-SERVIDOR:8088`

Se encontrar a API `/web-apps/apps/api/documents/api.js`, ele salva a configuração sozinho e libera o editor avançado da Biblioteca.

## Instalação sem Docker

O ONLYOFFICE Docs não é uma dependência JavaScript pequena; ele é um servidor Office completo. Para rodar junto do Caixa Hub sem Docker, instale como pacote nativo no servidor Linux:

```bash
sudo bash tools/onlyoffice/install-onlyoffice-native-debian.sh 8088
```

Depois disso, inicie o Caixa Hub como servidor. A Biblioteca vai detectar automaticamente.

## Windows

O Caixa Hub pode rodar no Windows, mas o ONLYOFFICE Document Server nativo é pensado para servidor Linux. Em uma rede com terminais Windows, instale o ONLYOFFICE no computador/servidor Linux principal e deixe os terminais acessarem pela rede.

## Importante sobre JWT

Se o seu Document Server exigir JWT, configure o mesmo segredo na tela ONLYOFFICE da Biblioteca. Em ambiente local fechado, o sistema consegue funcionar sem token se o serviço estiver sem JWT obrigatório.
