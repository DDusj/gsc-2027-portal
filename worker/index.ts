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

const CHUNK_SIZE = 196608; // 192 KB raw bytes per chunk

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function decodeBase64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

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

    // =========================================================================
    // 1. DOCTOR PROFILE OVERRIDES API
    // =========================================================================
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

    // =========================================================================
    // 2. PHOTO & VIDEO UPLOAD FOLDER API (Chunked D1 Storage + Range Streaming)
    // =========================================================================
    if (url.pathname === '/api/media' && request.method === 'GET') {
      const doctorId = url.searchParams.get('doctorId');
      const stmt = doctorId
        ? env.GSC_DB.prepare(
            'SELECT id, doctor_id, folder_name, file_name, content_type, size_bytes, chunk_count, uploaded_at FROM doctor_media WHERE doctor_id = ? ORDER BY uploaded_at DESC'
          ).bind(doctorId)
        : env.GSC_DB.prepare(
            'SELECT id, doctor_id, folder_name, file_name, content_type, size_bytes, chunk_count, uploaded_at FROM doctor_media ORDER BY uploaded_at DESC'
          );
      const { results } = await stmt.all<{
        id: string;
        doctor_id: string;
        folder_name: string;
        file_name: string;
        content_type: string;
        size_bytes: number;
        chunk_count: number;
        uploaded_at: string;
      }>();
      const items = (results || []).map((r) => ({
        id: r.id,
        doctorId: r.doctor_id,
        folderName: r.folder_name,
        fileName: r.file_name,
        contentType: r.content_type,
        sizeBytes: r.size_bytes,
        uploadedAt: r.uploaded_at,
        url: `/api/media/file/${r.id}`,
      }));
      return new Response(JSON.stringify({ ok: true, items }), {
        status: 200,
        headers: JSON_HEADERS,
      });
    }

    if (url.pathname === '/api/media/init' && request.method === 'POST') {
      try {
        const body = (await request.json()) as {
          doctorId: string;
          folderName?: string;
          fileName: string;
          contentType: string;
          sizeBytes: number;
          chunkCount: number;
        };
        if (!body.doctorId || !body.fileName || !body.sizeBytes || !body.chunkCount) {
          return new Response(JSON.stringify({ ok: false, error: 'Missing required fields' }), {
            status: 400,
            headers: JSON_HEADERS,
          });
        }
        const id = crypto.randomUUID();
        const uploadedAt = new Date().toISOString();
        await env.GSC_DB.prepare(
          'INSERT INTO doctor_media (id, doctor_id, folder_name, file_name, content_type, size_bytes, chunk_count, uploaded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        )
          .bind(
            id,
            body.doctorId,
            body.folderName || 'General',
            body.fileName,
            body.contentType || 'application/octet-stream',
            body.sizeBytes,
            body.chunkCount,
            uploadedAt
          )
          .run();

        return new Response(
          JSON.stringify({
            ok: true,
            item: {
              id,
              doctorId: body.doctorId,
              folderName: body.folderName || 'General',
              fileName: body.fileName,
              contentType: body.contentType || 'application/octet-stream',
              sizeBytes: body.sizeBytes,
              uploadedAt,
              url: `/api/media/file/${id}`,
            },
          }),
          { status: 200, headers: JSON_HEADERS }
        );
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: String(err) }), {
          status: 400,
          headers: JSON_HEADERS,
        });
      }
    }

    if (url.pathname === '/api/media/chunk' && request.method === 'POST') {
      try {
        const body = (await request.json()) as {
          mediaId: string;
          chunkIndex: number;
          dataB64: string;
        };
        if (!body.mediaId || typeof body.chunkIndex !== 'number' || !body.dataB64) {
          return new Response(JSON.stringify({ ok: false, error: 'Invalid chunk payload' }), {
            status: 400,
            headers: JSON_HEADERS,
          });
        }
        await env.GSC_DB.prepare(
          'INSERT OR REPLACE INTO doctor_media_chunks (media_id, chunk_index, data_b64) VALUES (?, ?, ?)'
        )
          .bind(body.mediaId, body.chunkIndex, body.dataB64)
          .run();
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers: JSON_HEADERS });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: String(err) }), {
          status: 400,
          headers: JSON_HEADERS,
        });
      }
    }

    if (url.pathname.startsWith('/api/media/file/')) {
      const mediaId = url.pathname.slice('/api/media/file/'.length);
      if (!mediaId) return new Response('Not Found', { status: 404 });

      if (request.method === 'DELETE') {
        await env.GSC_DB.batch([
          env.GSC_DB.prepare('DELETE FROM doctor_media_chunks WHERE media_id = ?').bind(mediaId),
          env.GSC_DB.prepare('DELETE FROM doctor_media WHERE id = ?').bind(mediaId),
        ]);
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers: JSON_HEADERS });
      }

      if (request.method === 'GET' || request.method === 'HEAD') {
        const meta = await env.GSC_DB.prepare(
          'SELECT id, file_name, content_type, size_bytes, chunk_count FROM doctor_media WHERE id = ?'
        )
          .bind(mediaId)
          .first<{
            id: string;
            file_name: string;
            content_type: string;
            size_bytes: number;
            chunk_count: number;
          }>();

        if (!meta) return new Response('File not found', { status: 404 });

        const total = meta.size_bytes;
        const safeName = meta.file_name.replace(/["\\]/g, '_');
        const forceDownload = url.searchParams.get('download') === '1';
        const baseHeaders: Record<string, string> = {
          'Content-Type': meta.content_type || 'application/octet-stream',
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=31536000, immutable',
          'Content-Disposition': `${forceDownload ? 'attachment' : 'inline'}; filename="${safeName}"`,
        };

        if (request.method === 'HEAD') {
          return new Response(null, {
            status: 200,
            headers: { ...baseHeaders, 'Content-Length': String(total) },
          });
        }

        const rangeHeader = request.headers.get('Range');
        let start = 0;
        let end = total - 1;
        let isPartial = false;

        if (rangeHeader) {
          const m = rangeHeader.match(/bytes=(\d*)-(\d*)/);
          if (m) {
            isPartial = true;
            start = m[1] ? parseInt(m[1], 10) : 0;
            end = m[2] ? Math.min(parseInt(m[2], 10), total - 1) : Math.min(start + CHUNK_SIZE * 8 - 1, total - 1);
            if (start >= total || start > end) {
              return new Response('Range Not Satisfiable', {
                status: 416,
                headers: { 'Content-Range': `bytes */${total}` },
              });
            }
          }
        }

        const startChunk = Math.floor(start / CHUNK_SIZE);
        const endChunk = Math.floor(end / CHUNK_SIZE);

        const { results } = await env.GSC_DB.prepare(
          'SELECT chunk_index, data_b64 FROM doctor_media_chunks WHERE media_id = ? AND chunk_index BETWEEN ? AND ? ORDER BY chunk_index ASC'
        )
          .bind(mediaId, startChunk, endChunk)
          .all<{ chunk_index: number; data_b64: string }>();

        const sliceLen = end - start + 1;
        const out = new Uint8Array(sliceLen);
        let writePos = 0;

        for (const row of results || []) {
          const bytes = decodeBase64ToBytes(row.data_b64);
          const chunkGlobalStart = row.chunk_index * CHUNK_SIZE;
          const localStart = Math.max(0, start - chunkGlobalStart);
          const localEnd = Math.min(bytes.length, end - chunkGlobalStart + 1);
          if (localEnd > localStart) {
            out.set(bytes.subarray(localStart, localEnd), writePos);
            writePos += localEnd - localStart;
          }
        }

        const respHeaders: Record<string, string> = {
          ...baseHeaders,
          'Content-Length': String(writePos),
        };
        if (isPartial) {
          respHeaders['Content-Range'] = `bytes ${start}-${start + writePos - 1}/${total}`;
        }

        return new Response(out.subarray(0, writePos), {
          status: isPartial ? 206 : 200,
          headers: respHeaders,
        });
      }
    }

    return env.ASSETS.fetch(request);
  },
};
