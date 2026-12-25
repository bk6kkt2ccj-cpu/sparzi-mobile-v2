import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSparziServer } from './app.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || '127.0.0.1';
const dbPath = process.env.SPARZI_DB_PATH || path.join(__dirname, 'data', 'sparzi.db');
const staticDir = process.env.SPARZI_STATIC_DIR || path.join(rootDir, 'dist');

const { server } = createSparziServer({ dbPath, staticDir });
server.listen(port, host, () => {
  console.log(`Sparzi 2.0 server listening on http://${host}:${port} (SQLite: ${dbPath})`);
});
