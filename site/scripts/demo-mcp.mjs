// The kit can run entirely from its combined static build. A fresh checkout or
// a split deployment gets a disposable build without touching release assets.
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { docsHttpServer } from '../mcp/http.mjs';
import { buildMcp } from './build-mcp.mjs';
import { previewAssets } from './preview-assets.mjs';

const site = fileURLToPath(new URL('../', import.meta.url));
const configured = process.env.DOCS_MCP_PORT;
const preferred = Number(configured ?? 8787);
if (!Number.isInteger(preferred) || preferred < 1 || preferred > 65535)
  throw Error('Invalid DOCS_MCP_PORT');

// Reserve the port during a build so every command uses the selected address.
const reservation = createServer((socket) => socket.destroy());
try {
  reservation.listen(preferred, '127.0.0.1');
  await once(reservation, 'listening');
} catch (error) {
  if (error.code !== 'EADDRINUSE' || configured !== undefined) throw error;
  reservation.listen(0, '127.0.0.1');
  await once(reservation, 'listening');
}
const { port } = reservation.address();
const origin = 'http://127.0.0.1:' + port;

function loadDemo() {
  const dist = join(site, 'dist');
  if (
    !process.argv.includes('--fresh') &&
    existsSync(join(dist, 'mcp-docs.json')) &&
    existsSync(join(dist, 'demo/index.html')) &&
    readFileSync(join(dist, 'index.html'), 'utf8').includes('href="/docs/ai/"')
  )
    return previewAssets(dist, origin);

  const output = mkdtempSync(join(site, '.docs-demo-'));
  const env = {
    ...process.env,
    SITE_URL: origin,
    DOCS_URL: '',
    DOCS_ONLY: 'false',
    KIVRI_PAGES: 'false',
  };
  try {
    execFileSync(
      process.execPath,
      [
        join(site, 'node_modules/astro/bin/astro.mjs'),
        'build',
        '--force',
        '--outDir',
        output,
        '--silent',
      ],
      { cwd: site, env, stdio: 'inherit' },
    );
    // A clean checkout has no public/demo. Build into this preview only.
    const args = ['run', 'build:demo', '--', '--outDir', join(output, 'demo')];
    const npm = process.env.npm_execpath;
    execFileSync(npm ? process.execPath : 'npm', npm ? [npm, ...args] : args, {
      cwd: join(site, '../admin'),
      env,
      stdio: 'inherit',
    });
    buildMcp(output);
    return previewAssets(output, origin);
  } finally {
    rmSync(output, { force: true, recursive: true });
  }
}

const { snapshot, preview } = loadDemo();
reservation.close();
await once(reservation, 'close');
const server = docsHttpServer(snapshot, { preview });
server.listen(port, '127.0.0.1', () => {
  console.log('Install for AI agent →', origin + '/');
  console.log('Docs MCP →', origin + '/mcp');
  console.log('Press Ctrl+C to stop.');
});
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close());
