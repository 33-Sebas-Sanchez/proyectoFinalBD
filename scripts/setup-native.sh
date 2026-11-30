#!/usr/bin/env bash
# Instala Java 25 y Node.js LTS si faltan en macOS o Linux, sin usar Docker ni WSL.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
START_APP=false
FORCE_BUILD=false

for arg in "$@"; do
  case "$arg" in
    --start) START_APP=true ;;
    --build) FORCE_BUILD=true ;;
  esac
done

has_cmd() {
  command -v "$1" >/dev/null 2>&1
}

install_macos() {
  if ! has_cmd brew; then
    echo "Homebrew no está instalado. Instálalo desde https://brew.sh o instala Java 25 y Node.js LTS manualmente."
    exit 1
  fi
  if ! has_cmd java; then
    echo "Instalando Eclipse Temurin JDK 25 con Homebrew..."
    brew install --cask temurin@25
  else
    echo "Java ya está disponible."
  fi
  if ! has_cmd node; then
    echo "Instalando Node.js LTS con Homebrew..."
    brew install node
  else
    echo "Node.js ya está disponible."
  fi
}

install_linux() {
  local need_java=false
  local need_node=false
  has_cmd java || need_java=true
  has_cmd node || need_node=true

  if [[ "$need_java" == "false" && "$need_node" == "false" ]]; then
    echo "Java y Node.js ya están disponibles."
    return 0
  fi

  if has_cmd apt-get; then
    echo "Actualizando índices apt..."
    sudo apt-get update -y
    if [[ "$need_node" == "true" ]]; then
      echo "Instalando Node.js y npm..."
      sudo apt-get install -y nodejs npm
    fi
    if [[ "$need_java" == "true" ]]; then
      echo "Intentando instalar OpenJDK 25 (o JDK disponible en repositorios)..."
      sudo apt-get install -y openjdk-25-jdk || {
        echo "openjdk-25-jdk no está en tus repositorios apt. Instala Temurin 25 desde https://adoptium.net/es/temurin/releases/?version=25"
        exit 1
      }
    fi
  elif has_cmd dnf; then
    [[ "$need_node" == "true" ]] && sudo dnf install -y nodejs npm
    [[ "$need_java" == "true" ]] && sudo dnf install -y java-25-openjdk-devel
  elif has_cmd pacman; then
    [[ "$need_node" == "true" ]] && sudo pacman -S --noconfirm nodejs npm
    [[ "$need_java" == "true" ]] && sudo pacman -S --noconfirm jdk-openjdk
  else
    echo "Gestor de paquetes no soportado automáticamente. Instala Java 25 (Adoptium Temurin) y Node.js LTS manualmente."
    exit 1
  fi
}

case "$(uname -s)" in
  Darwin) install_macos ;;
  Linux)  install_linux ;;
  *)
    echo "Sistema no soportado por este script. En Windows usa: powershell -ExecutionPolicy Bypass -File .\\scripts\\setup-native.ps1"
    exit 1
    ;;
esac

if [[ "$START_APP" == "true" ]]; then
  if [[ "$FORCE_BUILD" == "true" ]]; then
    node "$SCRIPT_DIR/launcher.mjs" start --build
  else
    node "$SCRIPT_DIR/launcher.mjs" start
  fi
else
  echo ""
  echo "Entorno nativo listo. Para iniciar la aplicación ejecuta:"
  echo "  node scripts/launcher.mjs start"
fi
