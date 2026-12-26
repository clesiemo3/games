// The cast and style guide, for this Mac only:  node cast/serve.mjs   then open http://localhost:5199/
// No package.json here on purpose (scripts/build.sh publishes every folder that has one), so Vite is borrowed from a game.
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { add, all, remove } from './store.mjs';

const here = dirname(fileURLToPath(import.meta.url)), repo = dirname(here), PORT = 5199;
const { createServer } = await import(join(repo, 'catnap-quilt/node_modules/vite/dist/node/index.js'));
const HOSTS = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];

function api(req, res, next) {
  // The Host check stops another website from reaching this through a name that points at this Mac.
  if (!local.includes(req.socket.remoteAddress) || !HOSTS.includes(req.headers.host)) { res.writeHead(403).end('Local only'); return; }
  if (!req.url.startsWith('/api/')) return next();
  const send = (status, body) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };
  const origin = req.headers.origin;
  if (origin && !HOSTS.includes(origin.replace(/^http:\/\//, ''))) return send(403, { error: 'Wrong origin' });
  try {
    if (req.url === '/api/characters' && req.method === 'GET') return send(200, { characters: all() });
    // Writing needs a JSON request, which another site's form cannot send.
    if (req.headers['content-type'] !== 'application/json') return send(415, { error: 'JSON only' });
    let body = '';
    req.setEncoding('utf8');
    req.on('data', d => { body += d; if (body.length > 8000) req.destroy(); });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        if (req.url === '/api/characters' && req.method === 'POST') return send(200, { character: add(data) });
        if (req.url === '/api/remove' && req.method === 'POST') return send(remove(String(data.id)) ? 200 : 404, {});
        send(404, { error: 'No such thing' });
      } catch (e) { send(400, { error: e.message }); }
    });
  } catch (e) { send(500, { error: e.message }); }
}

const server = await createServer({
  configFile: false, root: here, cacheDir: join(tmpdir(), 'games-cast-vite'),
  plugins: [{ name: 'cast-api', configureServer: s => { s.middlewares.use(api); } }],
  // Nothing is pre-bundled, so each game gets its own copy of three.js, as when it runs by itself.
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { host: '127.0.0.1', port: PORT, strictPort: true, hmr: false, fs: { allow: [repo] } },
});
await server.listen();
console.log(`Cast and style guide: http://localhost:${PORT}/`);
