// Serves the preview pages at http://127.0.0.1:8770/ and only the asset folders they use, never the rest of the project.
//   node design/storefront-study/previews/serve.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = '/design/storefront-study/previews/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const allowed = [here, '/public/brand/', '/public/art/video-concept/', '/node_modules/@fontsource/'];
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const port = Number(process.env.PORT || 8770);

http.createServer((req, res) => {
  let url;
  try { url = path.posix.normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname)); } catch { return res.writeHead(400).end(); }
  if (url === '/' || url === here) return res.writeHead(302, { Location: `${here}index.html` }).end();
  const type = types[path.extname(url)];
  if (!type || url.includes('\\') || !allowed.some(dir => url.startsWith(dir))) return res.writeHead(404).end('Not found');
  fs.readFile(path.join(root, url), (error, body) => error ? res.writeHead(404).end('Not found') : res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(body));
}).listen(port, '127.0.0.1', () => console.log(`Storefront previews: http://127.0.0.1:${port}/`));
