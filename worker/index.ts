interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = unknown>(): Promise<{ results: T[] }>;
  first<T = unknown>(): Promise<T | null>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}

interface Fetcher {
  fetch(request: Request): Promise<Response>;
}

interface Env {
  GSC_DB: D1Database;
  ASSETS: Fetcher;
}

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

async function readAllOverrides(db: D1Database): Promise<Record<string, Record<string, unknown>>> {
  const { results } = await db
    .prepare('SELECT id, patch_json, updated_at FROM doctor_overrides')
    .all<{ id: string; patch_json: string; updated_at: string }>();

  const out: Record<string, Record<string, unknown>> = {};
  for (const row of results || []) {
    try {
      out[row.id] = {
        ...(JSON.parse(row.patch_json) as Record<string, unknown>),
        updatedAt: row.updated_at,
      };
    } catch {
      // ignore malformed row
    }
  }
  return out;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/overrides') {
      if (request.method === 'GET') {
        const overrides = await readAllOverrides(env.GSC_DB);
        return new Response(JSON.stringify(overrides), { status: 200, headers: JSON_HEADERS });
      }

      if (request.method === 'POST' || request.method === 'PUT') {
        try {
          const incoming = (await request.json()) as {
            replaceAll?: boolean;
            overrides?: Record<string, Record<string, unknown>>;
            id?: string;
            patch?: Record<string, unknown>;
          };

          if (incoming.replaceAll && incoming.overrides && typeof incoming.overrides === 'object') {
            const stmts: D1PreparedStatement[] = [
              env.GSC_DB.prepare('DELETE FROM doctor_overrides'),
            ];
            const now = new Date().toISOString();
            for (const [docId, docPatch] of Object.entries(incoming.overrides)) {
              if (docId && docPatch && typeof docPatch === 'object') {
                stmts.push(
                  env.GSC_DB.prepare(
                    'INSERT INTO doctor_overrides (id, patch_json, updated_at) VALUES (?, ?, ?)'
                  ).bind(docId, JSON.stringify(docPatch), String(docPatch.updatedAt || now))
                );
              }
            }
            await env.GSC_DB.batch(stmts);
            const all = await readAllOverrides(env.GSC_DB);
            return new Response(JSON.stringify({ ok: true, overrides: all }), {
              status: 200,
              headers: JSON_HEADERS,
            });
          }

          if (incoming.id && incoming.patch && typeof incoming.patch === 'object') {
            const existingRow = await env.GSC_DB.prepare(
              'SELECT patch_json FROM doctor_overrides WHERE id = ?'
            )
              .bind(incoming.id)
              .first<{ patch_json: string }>();

            const existingPatch = existingRow
              ? (JSON.parse(existingRow.patch_json) as Record<string, unknown>)
              : {};
            const now = new Date().toISOString();
            const merged = {
              ...existingPatch,
              ...incoming.patch,
              updatedAt: now,
            };

            await env.GSC_DB.prepare(
              'INSERT INTO doctor_overrides (id, patch_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET patch_json = excluded.patch_json, updated_at = excluded.updated_at'
            )
              .bind(incoming.id, JSON.stringify(merged), now)
              .run();

            const all = await readAllOverrides(env.GSC_DB);
            return new Response(JSON.stringify({ ok: true, overrides: all }), {
              status: 200,
              headers: JSON_HEADERS,
            });
          }

          return new Response(JSON.stringify({ ok: false, error: 'Invalid payload' }), {
            status: 400,
            headers: JSON_HEADERS,
          });
        } catch (err) {
          return new Response(JSON.stringify({ ok: false, error: String(err) }), {
            status: 400,
            headers: JSON_HEADERS,
          });
        }
      }

      return new Response('Method Not Allowed', { status: 405 });
    }

    return env.ASSETS.fetch(request);
  },
};
