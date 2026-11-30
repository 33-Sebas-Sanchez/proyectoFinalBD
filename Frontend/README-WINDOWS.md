# Pixecodex en Windows (Docker Desktop)

Pixecodex puede arrancar desde **Windows PowerShell** con un solo comando. Docker
Desktop construye el frontend y los seis microservicios; **no se crea una base de
datos local**. Todos los servicios se conectan a Neon por TLS.

## Requisitos

1. Windows 10/11 de 64 bits con virtualización habilitada.
2. Docker Desktop instalado y abierto, virtualización habilitada y, de ser posible,
   8 GB de memoria disponibles para Docker. Docker Desktop configura su motor WSL 2;
   no hace falta abrir Ubuntu, usar terminal Linux ni instalar Java, Node.js, Maven
   o PostgreSQL en Windows.
3. Acceso a las credenciales de Neon del proyecto, entregadas por un canal
   seguro. `claves_neon.txt` no está incluido en el repositorio ni se sube a GitHub.

## Primer arranque

1. Descarga el repositorio desde GitHub (o clónalo) y extrae/abre la carpeta raíz
   `proyectoFinalBD`.
2. Coloca el archivo `claves_neon.txt` en esa carpeta raíz. Alternativamente,
   pide al responsable el `Backend/.env` generado de forma segura.
3. Inicia Docker Desktop y espera a que indique **Engine running**.
4. Abre PowerShell en la carpeta raíz y ejecuta:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1
```

La primera ejecución descarga las imágenes base y compila los contenedores; puede
tardar varios minutos. Cuando aparezcan los servicios iniciados, abre:

- Pixecodex: <http://localhost:5173>
- Salud de servicios: `http://localhost:8081/api/health` hasta `8086/api/health`

Credenciales demo sembradas en Neon: `user1` / `pwd1`.

## Siguientes arranques y apagado

```powershell
# Arrancar de nuevo
powershell -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1

# Detener los seis servicios y el frontend
powershell -NoProfile -ExecutionPolicy Bypass -File .\stop-windows.ps1
```

`Backend/.env` se genera desde `claves_neon.txt` y está ignorado por Git. El
script no muestra las contraseñas. No compartas ni subas ese archivo.

## Qué hace Docker Compose

- Construye los seis microservicios Java 25 desde sus Dockerfiles existentes.
- Ejecuta el frontend como una SPA servida por Nginx.
- Publica los puertos `8081–8086` y `5173` en el equipo.
- Conecta los microservicios entre sí por la red interna de Docker.
- Conecta todos los servicios a las seis bases Neon; `reportes` usa la base cloud
  llamada `reportes` y sus cinco enlaces FDW apuntan también a Neon.
- **No crea un contenedor PostgreSQL ni guarda datos de la aplicación en Docker.**

`run-windows.ps1` comprueba las seis APIs y las 12 vistas de Neon antes de
mostrar la URL. Para administración directa de las bases, usa la consola de Neon.
No ejecutes `local-db.sh` ni vuelvas a cargar las bases operacionales para este flujo.

## Problemas comunes

- **Docker no responde:** abre Docker Desktop y espera a que el motor termine de
  iniciar; vuelve a correr `run-windows.ps1`.
- **Faltan credenciales:** coloca `claves_neon.txt` en la raíz o proporciona
  `Backend/.env` por un canal seguro.
- **El puerto está ocupado:** detén la instancia previa con `stop-windows.ps1`.
- **Neon no conecta:** confirma acceso a Internet y revisa las seis conexiones en
  la consola Neon. El script indica qué API no pudo completar su consulta.
