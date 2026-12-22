import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const root = fileURLToPath(new URL('../', import.meta.url));
const dataDirectory = join(root, 'data');
const databasePath = join(dataDirectory, 'custom-sneakers.sqlite');
const port = Number(process.env.API_PORT ?? 4174);
const variantsData = JSON.parse(await readFile(join(root, 'src/data/variants.json'), 'utf8'));

await mkdir(dataDirectory, { recursive: true });
const database = new DatabaseSync(databasePath);
database.exec(await readFile(join(root, 'database/schema.sql'), 'utf8'));
database.exec('PRAGMA journal_mode = WAL;');

const saveVariant = database.prepare(`
  INSERT INTO variants (id, name, price_eur) VALUES (?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET name = excluded.name, price_eur = excluded.price_eur
`);
for (const variant of variantsData.variants) {
  saveVariant.run(variant.id, variant.name, variant.priceEur);
}
const savePiece = database.prepare(`
  INSERT INTO pieces (id, asset) VALUES (?, ?)
  ON CONFLICT(id) DO UPDATE SET asset = excluded.asset
`);
for (const piece of variantsData.pieces) savePiece.run(piece.id, piece.asset);

const listCart = database.prepare(`
  SELECT id, variant_id AS variantId, size_eu AS size, colors_json AS colorsJson, quantity
  FROM cart_items ORDER BY rowid
`);
const clearCart = database.prepare('DELETE FROM cart_items');
const saveCartItem = database.prepare(`
  INSERT INTO cart_items (id, variant_id, size_eu, colors_json, quantity)
  VALUES (?, ?, ?, ?, ?)
`);
const variantIds = new Set(variantsData.variants.map(({ id }) => id));
const partIds = new Set(variantsData.pieces.map(({ id }) => id));

function send(response, status, value, contentType = 'application/json; charset=utf-8') {
  response.writeHead(status, { 'Content-Type': contentType, 'X-Content-Type-Options': 'nosniff' });
  response.end(contentType.startsWith('application/json') ? JSON.stringify(value) : value);
}

async function readJson(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 1_000_000) throw new Error('El cuerpo de la petición es demasiado grande');
  }
  return JSON.parse(body || 'null');
}

function getCart() {
  return listCart.all().map((row) => ({
    id: row.id,
    variantId: row.variantId,
    size: row.size,
    colors: JSON.parse(row.colorsJson),
    quantity: row.quantity,
  }));
}

function validCart(items) {
  return Array.isArray(items) && items.every((item) =>
    item && typeof item.id === 'string' && item.id.length > 0 &&
    variantIds.has(item.variantId) && Number.isInteger(item.size) && item.size >= 38 && item.size <= 45 &&
    Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 999 &&
    item.colors && [...partIds].every((partId) => typeof item.colors[partId] === 'string' && /^#[\da-f]{6}$/i.test(item.colors[partId]))
  ) && new Set(items.map((item) => item.id)).size === items.length;
}

const mimeTypes = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary',
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
    if (url.pathname === '/api/health') return send(response, 200, { ok: true });
    if (url.pathname === '/api/cart' && request.method === 'GET') return send(response, 200, getCart());
    if (url.pathname === '/api/cart' && request.method === 'PUT') {
      const items = await readJson(request);
      if (!validCart(items)) return send(response, 400, { error: 'La bolsa contiene datos no válidos' });
      database.exec('BEGIN IMMEDIATE');
      try {
        clearCart.run();
        for (const item of items) {
          saveCartItem.run(item.id, item.variantId, item.size, JSON.stringify(item.colors), item.quantity);
        }
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
      return send(response, 200, getCart());
    }
    if (url.pathname.startsWith('/api/')) return send(response, 404, { error: 'Ruta no encontrada' });

    const distDirectory = join(root, 'dist');
    if (!existsSync(distDirectory)) return send(response, 404, { error: 'La aplicación no está compilada' });
    const requestedPath = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const filePath = resolve(distDirectory, `.${requestedPath}`);
    const relativePath = relative(distDirectory, filePath);
    if (relativePath === '..' || relativePath.startsWith(`..${sep}`) || isAbsolute(relativePath)) {
      return send(response, 403, { error: 'Acceso denegado' });
    }
    try {
      const content = await readFile(filePath);
      return send(response, 200, content, mimeTypes[extname(filePath)] ?? 'application/octet-stream');
    } catch {
      const content = await readFile(join(distDirectory, 'index.html'));
      return send(response, 200, content, mimeTypes['.html']);
    }
  } catch (error) {
    console.error(error);
    if (!response.headersSent) send(response, 500, { error: 'Error interno del servidor' });
    else response.end();
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`API y SQLite disponibles en http://127.0.0.1:${port}`);
});

function shutdown() {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
