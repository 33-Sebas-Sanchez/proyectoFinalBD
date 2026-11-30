# Pixecodex en Windows (instalación y ejecución desde cero)

Pixecodex está completamente dockerizado para arrancar desde **cero** en Windows 10/11
sin necesidad de instalar Java, Maven, Node.js, PostgreSQL ni configurar credenciales
externas.

## Qué se necesita en un Windows limpio

- Windows 10/11 de 64 bits (o ARM64) con virtualización habilitada en BIOS/UEFI.
- Conexión a Internet la primera vez (para descargar Docker Desktop e imágenes/dependencias).
- Permisos de administrador únicamente si Docker Desktop y WSL 2 aún no están instalados.

## Arranque en un paso

1. Descarga el repositorio (ZIP o `git clone`) y abre la carpeta `proyectoFinalBD`.
2. Haz **doble clic en [`iniciar-windows.bat`](../iniciar-windows.bat)**
   (o ejecuta en PowerShell:
   `powershell -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1`).

### Qué hace automáticamente

1. Si falta **Docker Desktop** (o **WSL 2**), ejecuta `install-windows.ps1` para
   habilitar WSL 2 e instalar Docker Desktop (vía `winget` o descarga directa oficial).
   Si Windows solicita reiniciar después de habilitar WSL 2, reinicia y vuelve a
   abrir `iniciar-windows.bat`.
2. Si Docker Desktop está instalado pero cerrado, lo inicia y espera a que el
   motor esté listo.
3. Construye y levanta todo el stack autocontenido en [`compose.yaml`](../compose.yaml):
   - **PostgreSQL 18** con las 6 bases de datos, particiones por sede, datos
     semilla, roles RBAC, enlaces `postgres_fdw` y 12 vistas corporativas.
   - **6 microservicios Spring Boot** (`http://localhost:8081`–`8086`).
   - **Frontend Pixecodex** en Nginx (`http://localhost:5173`).
4. Verifica que los 6 servicios y las 12 vistas de reportes respondan y abre
   automáticamente <http://localhost:5173> en tu navegador.

Credenciales demo: `user1` / `pwd1`.

## Detener o reiniciar datos

```powershell
# Detener todo conservando los datos en el volumen Docker (o doble clic en detener-windows.bat)
powershell -NoProfile -ExecutionPolicy Bypass -File .\stop-windows.ps1

# Detener y borrar el volumen de BD para reiniciar desde cero con los datos semilla
powershell -NoProfile -ExecutionPolicy Bypass -File .\stop-windows.ps1 -LimpiarDatos
```

## Modo opcional con Neon (cloud)

Si prefieres conectar los microservicios a las bases en la nube de Neon en lugar
del contenedor PostgreSQL local, coloca `claves_neon.txt` en la raíz del repo y ejecuta:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Neon
```

## Problemas comunes

- **Windows pidió reiniciar tras instalar WSL 2:** reinicia el equipo y vuelve a
  hacer doble clic en `iniciar-windows.bat`.
- **Docker Desktop muestra una ventana de bienvenida/términos:** acepta los
  términos en la ventana de Docker Desktop; el script continuará automáticamente en
  cuanto el motor arranque.
- **Error de virtualización:** habilita Intel VT-x / AMD-V en la BIOS/UEFI del equipo.
- **Puerto ocupado (`5173`, `5433`, `8081–8086`):** detén instancias previas con
  `detener-windows.bat` o cierra el proceso que ocupe ese puerto.
