# ONLYOFFICE no Caixa Hub — modo nativo, sem Docker

O Caixa Hub agora tenta configurar o ONLYOFFICE automaticamente. A URL manual deixou de ser obrigatória quando o Document Server está instalado no servidor.

## Fluxo automático

1. Inicie o Caixa Hub em modo servidor.
2. A rotina de inicialização procura o ONLYOFFICE Document Server no próprio servidor e na rede local.
3. Se encontrar a API do editor, salva automaticamente:
   - URL do Document Server;
   - URL da ponte Caixa Hub;
   - porta da ponte local;
   - modo nativo ativo.
4. A Biblioteca passa a abrir DOCX/XLSX/PPTX/PDF no editor avançado.

## Instalar sem Docker

O Document Server não roda como uma dependência Node comum. Ele é um serviço Office completo com NGINX/PostgreSQL/RabbitMQ e conversores. Para rodar junto com o sistema, instale como serviço nativo no servidor Linux:

```bash
sudo bash tools/onlyoffice/install-onlyoffice-native-debian.sh 8088
```

Depois abra a Biblioteca > ONLYOFFICE > Detectar e configurar sozinho.

## Portas usadas

- ONLYOFFICE nativo: `8088` por padrão neste pacote.
- Ponte Caixa Hub: `3035` por padrão.

## Sem Docker

Este pacote não sobe container Docker. O script incluso chama a instalação oficial por pacotes nativos quando disponível e seleciona a opção de pacotes, não container.
