import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

function localDoctorsApiPlugin(): Plugin {
  const dataDir = path.resolve(__dirname, 'data');
  const overridesFile = path.join(dataDir, 'doctors-overrides.json');

  const ensureStore = () => {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    if (!fs.existsSync(overridesFile)) {
      fs.writeFileSync(overridesFile, JSON.stringify({}, null, 2), 'utf-8');
    }
  };

  return {
    name: 'local-doctors-api',
    configureServer(server) {
      server.middlewares.use('/api/overrides', (req, res, next) => {
        ensureStore();
        res.setHeader('Content-Type', 'application/json');

        if (req.method === 'GET') {
          try {
            const raw = fs.readFileSync(overridesFile, 'utf-8');
            res.statusCode = 200;
            res.end(raw);
          } catch {
            res.statusCode = 200;
            res.end('{}');
          }
          return;
        }

        if (req.method === 'POST' || req.method === 'PUT') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', () => {
            try {
              const incoming = JSON.parse(body || '{}');
              const existing = JSON.parse(fs.readFileSync(overridesFile, 'utf-8') || '{}');

              if (incoming.replaceAll && typeof incoming.overrides === 'object') {
                fs.writeFileSync(overridesFile, JSON.stringify(incoming.overrides, null, 2), 'utf-8');
                res.statusCode = 200;
                res.end(JSON.stringify({ ok: true, overrides: incoming.overrides }));
                return;
              }

              if (incoming.id && incoming.patch) {
                const updated = {
                  ...existing,
                  [incoming.id]: {
                    ...(existing[incoming.id] || {}),
                    ...incoming.patch,
                    updatedAt: new Date().toISOString(),
                  },
                };
                fs.writeFileSync(overridesFile, JSON.stringify(updated, null, 2), 'utf-8');
                res.statusCode = 200;
                res.end(JSON.stringify({ ok: true, overrides: updated }));
                return;
              }

              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Invalid payload' }));
            } catch (err) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: String(err) }));
            }
          });
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localDoctorsApiPlugin()],
  server: {
    port: 5174,
  },
});
