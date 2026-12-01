#!/usr/bin/env node
/**
 * Lanzador multiplataforma (Windows, macOS y Linux) sin WSL ni Docker.
 *
 * Requisitos:
 *   - Java 25+ (para los 6 microservicios Spring Boot)
 *   - Node.js 20+ y npm (para este lanzador y el frontend Vite/React)
 *   - PostgreSQL 18 accesible (Neon vía `claves_neon.txt` / `Backend/.env`, o instancia local)
 *
 * Uso:
 *   node Backend/launcher.mjs start [--build] [--neon-env]
 *   node Backend/launcher.mjs stop
 *   node Backend/launcher.mjs status
 *   node Backend/launcher.mjs env
 */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const BACKEND_DIR = path.join(REPO_ROOT, 'Backend');
const FRONTEND_DIR = path.join(REPO_ROOT, 'Frontend');
const RUNTIME_DIR = path.join(BACKEND_DIR, '.runtime');
const IS_WIN = process.platform === 'win32';

const SERVICES = [
  { name: 'catalogo-service', prefix: 'CATALOGO', port: 8081 },
  { name: 'compras-service', prefix: 'COMPRAS', port: 8082 },
  { name: 'inventarios-service', prefix: 'INVENTARIOS', port: 8083 },
  { name: 'ventas-service', prefix: 'VENTAS', port: 8084 },
  { name: 'identidad-service', prefix: 'IDENTIDAD', port: 8085 },
  { name: 'reportes-service', prefix: 'REPORTES', port: 8086 },
];

const FRONTEND_PORT = 5173;

function parseEnvFile(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx < 1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith("'") && val.endsWith("'")) ||
      (val.startsWith('"') && val.endsWith('"'))
    ) {
      val = val.slice(1, -1);
    }
    vars[key] = val;
  }
  return vars;
}

function generateNeonEnv() {
  const keyFile = path.join(REPO_ROOT, 'claves_neon.txt');
  const backendEnv = path.join(BACKEND_DIR, '.env');

  if (!fs.existsSync(keyFile)) {
    throw new Error(
      'No encuentro claves_neon.txt en la raíz del proyecto. Colócalo o crea Backend/.env manualmente.'
    );
  }

  const labels = {
    'catalogo y terceros': 'CATALOGO',
    'compras y abastecimiento': 'COMPRAS',
    'inventarios y transferencias': 'INVENTARIOS',
    'compras y ventas': 'VENTAS',
    'ventas y pagos': 'VENTAS',
    'identidad y accesos': 'IDENTIDAD',
    reportes: 'REPORTES',
  };

  const urls = {};
  let currentSection = '';

  for (const rawLine of fs.readFileSync(keyFile, 'utf8').split(/\r?\n/)) {
    const line = rawLine.replace(/^\uFEFF/, '').trim();
    if (!line || line.startsWith('#')) continue;

    const match = line.match(/^DATABASE_URL="([^"]+)"$/);
    if (match) {
      if (labels[currentSection]) {
        urls[labels[currentSection]] = match[1];
      }
      continue;
    }

    if (line.startsWith('DATABASE_URL')) continue;
    currentSection = line.toLowerCase();
  }

  const required = ['CATALOGO', 'COMPRAS', 'INVENTARIOS', 'VENTAS', 'IDENTIDAD', 'REPORTES'];
  const lines = [
    '# Generado localmente desde claves_neon.txt por Backend/launcher.mjs.',
    '# No compartir ni subir Backend/.env a GitHub.',
    '',
  ];

  for (const name of required) {
    if (!urls[name]) {
      throw new Error(`Falta la URL directa de Neon para ${name} en claves_neon.txt.`);
    }
    const parsed = new URL(urls[name]);
    let dbUser = decodeURIComponent(parsed.username);
    let dbPassword = decodeURIComponent(parsed.password);
    let dbName = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
    const port = parsed.port || '5432';

    if (!dbUser || !dbPassword) {
      throw new Error(`La URL de ${name} no contiene usuario y contraseña.`);
    }

    if (name === 'REPORTES') {
      dbName = 'reportes';
      dbUser = 'usr_reportes_app';
      dbPassword = 'Reportes#App_2026';
    }
    if (!dbName) {
      throw new Error(`La URL de ${name} no indica el nombre de la base.`);
    }

    const jdbcUrl = `jdbc:postgresql://${parsed.hostname}:${port}/${dbName}?sslmode=require`;
    lines.push(`${name}_DB_URL=${jdbcUrl}`);
    lines.push(`${name}_DB_USER=${dbUser}`);
    lines.push(`${name}_DB_PASSWORD='${dbPassword}'`);
    lines.push('');
  }

  fs.writeFileSync(backendEnv, lines.join('\n'), 'utf8');
  console.log('Backend/.env generado desde claves_neon.txt.');
}

function checkCommand(cmd, args = ['--version']) {
  const res = spawnSync(cmd, args, {
    stdio: 'pipe',
    shell: IS_WIN,
    encoding: 'utf8',
  });
  return res.status === 0;
}

function assertPrerequisites() {
  if (!checkCommand('java', ['-version'])) {
    throw new Error(
      'Java no está instalado o no está en el PATH. Instala JDK 25 (por ejemplo Eclipse Temurin) y vuelve a intentar.'
    );
  }
  const npmCmd = IS_WIN ? 'npm.cmd' : 'npm';
  if (!checkCommand(npmCmd, ['--version'])) {
    throw new Error(
      'npm no está disponible en el PATH. Instala Node.js LTS (incluye npm) y vuelve a intentar.'
    );
  }
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function readPid(pidFile) {
  if (!fs.existsSync(pidFile)) return null;
  const raw = fs.readFileSync(pidFile, 'utf8').trim();
  const pid = Number.parseInt(raw, 10);
  return Number.isInteger(pid) ? pid : null;
}

function killPidTree(pid) {
  if (!isPidAlive(pid)) return;
  if (IS_WIN) {
    spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    try {
      process.kill(-pid, 'SIGTERM');
    } catch {
      try {
        process.kill(pid, 'SIGTERM');
      } catch {
        // already stopped
      }
    }
  }
}

function checkHttp(url, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 400);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForHttp(url, maxSeconds = 120) {
  const deadline = Date.now() + maxSeconds * 1000;
  while (Date.now() < deadline) {
    if (await checkHttp(url)) return true;
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

function spawnDetached(command, args, { cwd, env, logFile, pidFile }) {
  const outFd = fs.openSync(logFile, 'a');
  const child = spawn(command, args, {
    cwd,
    env,
    detached: true,
    shell: IS_WIN && command.endsWith('.cmd'),
    stdio: ['ignore', outFd, outFd],
    windowsHide: true,
  });
  child.unref();
  fs.closeSync(outFd);
  fs.writeFileSync(pidFile, `${child.pid}\n`, 'utf8');
  return child.pid;
}

function buildBackendIfNeeded(forceBuild) {
  const missingJar = SERVICES.some(
    (svc) => !fs.existsSync(path.join(BACKEND_DIR, svc.name, 'target', `${svc.name}-0.0.1-SNAPSHOT.jar`))
  );
  if (!forceBuild && !missingJar) return;

  console.log('Empaquetando microservicios Spring Boot con Maven Wrapper...');
  const mvnw = IS_WIN ? 'mvnw.cmd' : './mvnw';
  const res = spawnSync(mvnw, ['-q', '-B', '-DskipTests', 'package'], {
    cwd: BACKEND_DIR,
    stdio: 'inherit',
    shell: IS_WIN,
  });
  if (res.status !== 0) {
    throw new Error('Falló la compilación de los microservicios (mvnw package).');
  }
}

function prepareEnvs(forceNeonEnv) {
  const backendEnvPath = path.join(BACKEND_DIR, '.env');
  const keyFile = path.join(REPO_ROOT, 'claves_neon.txt');

  if (forceNeonEnv || (!fs.existsSync(backendEnvPath) && fs.existsSync(keyFile))) {
    generateNeonEnv();
  } else if (!fs.existsSync(backendEnvPath)) {
    console.log('Aviso: Backend/.env no existe; se usarán los valores por defecto de localhost.');
  }

  const frontendEnvPath = path.join(FRONTEND_DIR, '.env');
  const frontendExamplePath = path.join(FRONTEND_DIR, '.env.example');
  if (!fs.existsSync(frontendEnvPath) && fs.existsSync(frontendExamplePath)) {
    fs.copyFileSync(frontendExamplePath, frontendEnvPath);
    console.log('Frontend/.env creado desde Frontend/.env.example.');
  }
}

function ensureFrontendDependencies() {
  const nodeModules = path.join(FRONTEND_DIR, 'node_modules');
  if (fs.existsSync(nodeModules)) return;
  console.log('Instalando dependencias del Frontend (npm install)...');
  const npmCmd = IS_WIN ? 'npm.cmd' : 'npm';
  const res = spawnSync(npmCmd, ['install'], {
    cwd: FRONTEND_DIR,
    stdio: 'inherit',
    shell: IS_WIN,
  });
  if (res.status !== 0) {
    throw new Error('Falló npm install en Frontend/.');
  }
}

async function startAll({ forceBuild, forceNeonEnv }) {
  assertPrerequisites();
  prepareEnvs(forceNeonEnv);
  buildBackendIfNeeded(forceBuild);
  ensureFrontendDependencies();

  fs.mkdirSync(RUNTIME_DIR, { recursive: true });
  const backendEnv = parseEnvFile(path.join(BACKEND_DIR, '.env'));

  for (const svc of SERVICES) {
    const pidFile = path.join(RUNTIME_DIR, `${svc.name}.pid`);
    const existingPid = readPid(pidFile);
    if (existingPid && isPidAlive(existingPid)) {
      console.log(`${svc.name} ya está corriendo (PID ${existingPid}, puerto ${svc.port})`);
      continue;
    }

    const serviceEnv = { ...process.env, ...backendEnv };
    if (backendEnv[`${svc.prefix}_DB_URL`]) serviceEnv.DB_URL = backendEnv[`${svc.prefix}_DB_URL`];
    if (backendEnv[`${svc.prefix}_DB_USER`]) serviceEnv.DB_USER = backendEnv[`${svc.prefix}_DB_USER`];
    if (backendEnv[`${svc.prefix}_DB_PASSWORD`]) {
      serviceEnv.DB_PASSWORD = backendEnv[`${svc.prefix}_DB_PASSWORD`];
    }

    const jar = path.join(svc.name, 'target', `${svc.name}-0.0.1-SNAPSHOT.jar`);
    const logFile = path.join(RUNTIME_DIR, `${svc.name}.log`);
    const pid = spawnDetached('java', ['-XX:MaxRAMPercentage=25', '-jar', jar], {
      cwd: BACKEND_DIR,
      env: serviceEnv,
      logFile,
      pidFile,
    });
    console.log(`Iniciado ${svc.name} en puerto ${svc.port} (PID ${pid})`);
  }

  const fePidFile = path.join(RUNTIME_DIR, 'frontend.pid');
  const existingFePid = readPid(fePidFile);
  if (existingFePid && isPidAlive(existingFePid)) {
    console.log(`frontend ya está corriendo (PID ${existingFePid}, puerto ${FRONTEND_PORT})`);
  } else {
    const viteBin = path.join(FRONTEND_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
    const feLog = path.join(RUNTIME_DIR, 'frontend.log');
    const feCmd = fs.existsSync(viteBin) ? process.execPath : IS_WIN ? 'npm.cmd' : 'npm';
    const feArgs = fs.existsSync(viteBin)
      ? [viteBin, '--host', '0.0.0.0']
      : ['run', 'dev', '--', '--host', '0.0.0.0'];
    const fePid = spawnDetached(feCmd, feArgs, {
      cwd: FRONTEND_DIR,
      env: process.env,
      logFile: feLog,
      pidFile: fePidFile,
    });
    console.log(`Iniciado frontend en puerto ${FRONTEND_PORT} (PID ${fePid})`);
  }

  console.log('Esperando a que los servicios respondan (en frío puede tardar ~60-90 s)...');
  for (const svc of SERVICES) {
    const ok = await waitForHttp(`http://localhost:${svc.port}/api/health`, 120);
    console.log(
      ok
        ? `  ✓ ${svc.name} listo en http://localhost:${svc.port}/api/health`
        : `  ! ${svc.name} aún iniciando; revisa Backend/.runtime/${svc.name}.log`
    );
  }

  const feOk = await waitForHttp(`http://localhost:${FRONTEND_PORT}`, 30);
  console.log(
    feOk
      ? `  ✓ Frontend listo en http://localhost:${FRONTEND_PORT}`
      : `  ! Frontend aún iniciando; revisa Backend/.runtime/frontend.log`
  );
}

function stopAll() {
  if (!fs.existsSync(RUNTIME_DIR)) {
    console.log('No hay servicios registrados en Backend/.runtime.');
    return;
  }

  const targets = [...SERVICES.map((s) => s.name), 'frontend'];
  for (const name of targets) {
    const pidFile = path.join(RUNTIME_DIR, `${name}.pid`);
    const pid = readPid(pidFile);
    if (pid && isPidAlive(pid)) {
      killPidTree(pid);
      console.log(`Detenido ${name} (PID ${pid})`);
    }
    if (fs.existsSync(pidFile)) fs.unlinkSync(pidFile);
  }
}

async function statusAll() {
  for (const svc of SERVICES) {
    const pid = readPid(path.join(RUNTIME_DIR, `${svc.name}.pid`));
    if (pid && isPidAlive(pid)) {
      const ok = await checkHttp(`http://localhost:${svc.port}/api/health`);
      console.log(
        ok
          ? `${svc.name}: activo y respondiendo (PID ${pid}, http://localhost:${svc.port}/api/health)`
          : `${svc.name}: iniciando sin puerto HTTP abierto aún (PID ${pid}, puerto ${svc.port})`
      );
    } else {
      console.log(`${svc.name}: detenido`);
    }
  }

  const fePid = readPid(path.join(RUNTIME_DIR, 'frontend.pid'));
  if (fePid && isPidAlive(fePid)) {
    const ok = await checkHttp(`http://localhost:${FRONTEND_PORT}`);
    console.log(
      ok
        ? `frontend: activo y respondiendo (PID ${fePid}, http://localhost:${FRONTEND_PORT})`
        : `frontend: iniciando (PID ${fePid}, puerto ${FRONTEND_PORT})`
    );
  } else {
    console.log('frontend: detenido');
  }
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  const flags = new Set(args.slice(1));

  try {
    if (cmd === 'start') {
      await startAll({
        forceBuild: flags.has('--build'),
        forceNeonEnv: flags.has('--neon-env'),
      });
    } else if (cmd === 'stop') {
      stopAll();
    } else if (cmd === 'status') {
      await statusAll();
    } else if (cmd === 'env') {
      generateNeonEnv();
    } else {
      console.log('Uso: node Backend/launcher.mjs <start [--build] [--neon-env] | stop | status | env>');
      process.exitCode = 1;
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exitCode = 1;
  }
}

main();
