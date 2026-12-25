/**
 * Runs the published API and the development gateway against a disposable LocalDB database, for
 * films of server-rendered pages. It mirrors scripts/record-demo.ps1 on its own pair of ports, and
 * always stops both processes and drops the database it created.
 *
 * Needs Windows, LocalDB, sqlcmd, the .NET SDK (`QBS_DOTNET` overrides the executable) and built
 * applications in frontend/dist.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';

const DOTNET = process.env.QBS_DOTNET || 'dotnet';
// LocalDB's client library is x64 only. On Windows on Arm the x64 runtime lives in this subfolder.
const X64 = path.join(process.env.ProgramFiles ?? '', 'dotnet', 'x64', 'dotnet.exe');
const RUNTIME = process.env.QBS_DOTNET || (fs.existsSync(X64) ? X64 : 'dotnet');
const GATEWAY_PORT = 7473;
const API_PORT = 7474;

export async function withApiStack(repoRoot, use) {
  const run = path.join(repoRoot, '.artifacts', 'video');
  const api = path.join(run, 'api');
  const dll = path.join(api, 'QuinntyneBrownStudio.Api.dll');
  fs.mkdirSync(run, { recursive: true });
  if (!fs.existsSync(dll)) {
    console.log('[api-stack] Publishing the API...');
    execFileSync(
      DOTNET,
      ['publish', path.join(repoRoot, 'backend/src/QuinntyneBrownStudio.Api'), '-c', 'Release', '-p:UseAppHost=false', '-o', api],
      // Outside the checkout, so a newer patch band than global.json names can still build it.
      { cwd: path.parse(repoRoot).root, stdio: ['ignore', 'ignore', 'inherit'] },
    );
  }

  const database = `QbsVideo_${Date.now()}`;
  const origin = `https://localhost:${GATEWAY_PORT}`;
  const account = {
    email: 'studio@quinntynebrown.example',
    password: `Qbs!${crypto.randomBytes(12).toString('hex').toUpperCase()}a`,
  };
  const env = {
    ...process.env,
    ASPNETCORE_ENVIRONMENT: 'Development',
    DOTNET_ENVIRONMENT: 'Development',
    Development__Controlled: 'true',
    Development__PhotoDirectory: path.join(run, 'photos', database),
    ConnectionStrings__Studio: `Server=(localdb)\\MSSQLLocalDB;Database=${database};Integrated Security=true;Encrypt=true;TrustServerCertificate=true`,
    ASPNETCORE_URLS: `http://127.0.0.1:${API_PORT}`,
    PublicOrigin: origin,
    QBS_API_PORT: String(API_PORT),
    QBS_GATEWAY_PORT: String(GATEWAY_PORT),
    QBS_TLS_CERT: path.join(run, 'localhost.pem'),
    QBS_TLS_KEY: path.join(run, 'localhost.key'),
  };
  const admin = { ...env, Bootstrap__Email: account.email, Bootstrap__Password: account.password };
  // Outside the checkout, so global.json does not veto an otherwise compatible runtime.
  const cwd = api;
  const log = fs.openSync(path.join(run, 'stack.log'), 'w');
  const stdio = ['ignore', log, log];
  const processes = [];
  try {
    execFileSync(RUNTIME, [dll, '--migrate'], { cwd, env: admin, stdio });
    execFileSync(RUNTIME, [dll, '--provision-admin'], { cwd, env: admin, stdio });
    if (!fs.existsSync(env.QBS_TLS_CERT))
      execFileSync(DOTNET, ['dev-certs', 'https', '--export-path', env.QBS_TLS_CERT, '--format', 'PEM', '--no-password'], { cwd: path.parse(run).root, env, stdio });
    processes.push(spawn(RUNTIME, [dll], { cwd, env, stdio }));
    processes.push(spawn(process.execPath, [path.join(repoRoot, 'scripts', 'dev-gateway.mjs')], { cwd: repoRoot, env, stdio }));
    await ready();
    return await use({ origin, account });
  } finally {
    await Promise.all(
      processes.map((child) => new Promise((done) => {
        if (child.exitCode !== null) return done();
        child.once('exit', done);
        child.kill();
      })),
    );
    fs.closeSync(log);
    try {
      execFileSync('sqlcmd', [
        '-S', '(localdb)\\MSSQLLocalDB', '-Q',
        `IF DB_ID(N'${database}') IS NOT NULL BEGIN ALTER DATABASE [${database}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [${database}]; END`,
      ], { stdio: 'ignore' });
    } catch (error) {
      console.warn(`[api-stack] Could not drop ${database}: ${error.message}`);
    }
    fs.rmSync(env.Development__PhotoDirectory, { recursive: true, force: true });
  }
}

async function ready() {
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      if ((await fetch(`http://127.0.0.1:${API_PORT}/api/health`)).ok) return;
    } catch {
      // Still starting.
    }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error('The API did not become ready. See .artifacts/video/stack.log.');
}
