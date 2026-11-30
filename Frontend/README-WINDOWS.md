# Pixecodex en Windows (WSL 2)

La aplicación puede ejecutarse desde Windows usando **WSL 2 + Ubuntu**. Los
microservicios corren como procesos de desarrollo en WSL, pero **las seis bases
y todos sus datos permanecen en Neon**. No instales ni inicies PostgreSQL local
para este flujo.

## 1. Preparar WSL

En PowerShell como administrador:

```powershell
wsl --install -d Ubuntu
```

Reinicia Windows si lo solicita y abre Ubuntu desde el menú Inicio.

## 2. Instalar herramientas dentro de Ubuntu

```bash
sudo apt update
sudo apt install -y git curl unzip zip build-essential
```

Instala Node.js 22 con NVM:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.bashrc
nvm install 22
nvm use 22
```

Instala JDK 25 (Temurin) con SDKMAN. En `sdk list java`, elige la versión
`25.x.x-tem` disponible:

```bash
curl -s "https://get.sdkman.io" | bash
source "$HOME/.sdkman/bin/sdkman-init.sh"
sdk list java | grep -E '25.*tem'
# Copia aquí un identificador 25.x.x-tem que aparezca en la lista
sdk install java 25.0.1-tem
```

Comprueba las versiones:

```bash
node --version   # v22.x
java --version   # 25.x
```

## 3. Obtener el proyecto y las claves de Neon

Clona la rama aprobada en el sistema de archivos de Ubuntu (no bajo `/mnt/c`,
para evitar problemas de rendimiento):

```bash
git clone --branch feature/frontend-pixelart https://github.com/usuario/repositorio.git ~/proyectoFinalBD
cd ~/proyectoFinalBD
```

Solicita al responsable del proyecto una copia segura de `claves_neon.txt` y
colócala en la raíz del repositorio. **No se sube a GitHub**; está excluida por
`.gitignore`.

Verifica las seis conexiones antes de arrancar:

```bash
./"Scripts sql/neon-db.sh" status
```

Deben aparecer las cinco bases operacionales y `reportes`, con 12 vistas y 31
tablas externas. Genera el archivo local de conexión del backend:

```bash
./"Scripts sql/neon-db.sh" env
```

Esto crea `Backend/.env` (también ignorado por Git). El script ajusta la URL de
reportes al nombre real de la base cloud `reportes`.

> No ejecutes `neon-db.sh init` sobre las bases ya pobladas: esa opción vuelve a
> cargar datos operacionales. Solo se usa al crear un entorno Neon vacío.

## 4. Iniciar el backend conectado a Neon

```bash
cd ~/proyectoFinalBD/Backend
./run-all.sh start
./run-all.sh status
```

Espera a que los seis servicios indiquen que están listos en los puertos `8081`
a `8086`. Los servicios se ejecutan en WSL, pero sus conexiones PostgreSQL son
remotas y usan TLS hacia Neon.

## 5. Iniciar Pixecodex

En otra terminal de Ubuntu/WSL:

```bash
cd ~/proyectoFinalBD/Frontend
cp .env.example .env
npm install
npm run dev -- --host 0.0.0.0
```

Abre en Windows: <http://localhost:5173>.

## Detener servicios

```bash
cd ~/proyectoFinalBD/Backend
./run-all.sh stop
```

No se debe ejecutar `Scripts sql/local-db.sh`; el modo de este proyecto usa
exclusivamente Neon como almacenamiento de datos.
