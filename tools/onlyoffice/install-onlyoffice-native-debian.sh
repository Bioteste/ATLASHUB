#!/usr/bin/env bash
set -euo pipefail

# Caixa Hub + ONLYOFFICE Docs native installer (sem Docker)
# Uso: sudo bash tools/onlyoffice/install-onlyoffice-native-debian.sh [PORTA]
# Exemplo: sudo bash tools/onlyoffice/install-onlyoffice-native-debian.sh 8088

PORT="${1:-8088}"
INSTALL_DIR="/tmp/caixa-hub-onlyoffice-native"
SCRIPT_URL="https://download.onlyoffice.com/docs/docs-install.sh"

if [[ "${EUID}" -ne 0 ]]; then
  echo "ERRO: execute como root/sudo. Ex.: sudo bash tools/onlyoffice/install-onlyoffice-native-debian.sh ${PORT}"
  exit 1
fi

if [[ "$(uname -s)" != "Linux" ]]; then
  echo "ERRO: o ONLYOFFICE Document Server nativo deve ser instalado em Linux 64 bits."
  exit 1
fi

mkdir -p "${INSTALL_DIR}"
cd "${INSTALL_DIR}"

if ! command -v curl >/dev/null 2>&1; then
  apt-get update
  apt-get install -y curl ca-certificates
fi

curl -fsSL "${SCRIPT_URL}" -o docs-install.sh
chmod +x docs-install.sh

echo "==> Instalando ONLYOFFICE Docs sem Docker, via pacotes DEB/RPM oficiais..."
echo "==> Porta desejada: ${PORT}"
# A resposta N seleciona instalação por pacotes nativos quando o script perguntar Docker? [Y/N]
printf 'N\n' | bash docs-install.sh -dp "${PORT}"

systemctl enable onlyoffice-documentserver >/dev/null 2>&1 || true
systemctl restart onlyoffice-documentserver >/dev/null 2>&1 || true
systemctl restart nginx >/dev/null 2>&1 || true

sleep 3

echo "==> Testando API local..."
if curl -fsSL "http://127.0.0.1:${PORT}/web-apps/apps/api/documents/api.js" >/dev/null; then
  echo "OK: ONLYOFFICE Docs nativo ativo em http://127.0.0.1:${PORT}"
else
  echo "AVISO: não consegui acessar a API em http://127.0.0.1:${PORT}. Confira systemctl status onlyoffice-documentserver e nginx."
fi

echo "Finalizado. Abra o Caixa Hub no modo servidor; a Biblioteca detecta e configura automaticamente."
