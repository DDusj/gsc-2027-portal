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
  GOOGLE_CLIENT_ID?: string;
}

const CHUNK_SIZE = 196608; // 192 KB raw bytes per chunk
const SESSION_COOKIE = 'gsc_session';
const SESSION_TTL_DAYS = 30;
const SETUP_CODE = 'GSC2027';

// STRICTLY ONLY Lisa Dickholtz (GSC Chair) & Dr. Daiki Ishiyama (GSC Director) have Admin access
const ADMIN_EMAILS = new Set([
  'lisa@dickholtzhw.com',
  'ldickholtz@comcast.net',
  'dr.daikii@gmail.com',
  'nuccajp@gmail.com',
  'daiki.dc@gmail.com',
  'dr.daikii@nucca.jp',
]);

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

const DAIKI_EMAILS = new Set([
  'dr.daikii@gmail.com',
  'nuccajp@gmail.com',
  'daiki.dc@gmail.com',
  'dr.daikii@nucca.jp',
]);

const LISA_EMAILS = new Set([
  'lisa@dickholtzhw.com',
  'ldickholtz@comcast.net',
]);

function isAdminEmail(email: string): boolean {
  return ADMIN_EMAILS.has(email.trim().toLowerCase());
}

function resolveCanonicalIdentity(
  email: string,
  rawName: string,
  rawDoctorId: string
): { name: string; doctorId: string } {
  const em = email.trim().toLowerCase();
  if (DAIKI_EMAILS.has(em)) {
    return { name: 'Dr. Daiki Ishiyama', doctorId: 'daiki-ishiyama' };
  }
  if (LISA_EMAILS.has(em)) {
    return { name: 'Lisa Dickholtz', doctorId: 'lisa-dickholtz' };
  }
  return { name: rawName || em, doctorId: rawDoctorId || '' };
}

function parseCookies(request: Request): Record<string, string> {
  const raw = request.headers.get('Cookie') || '';
  const out: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

function buildSessionCookie(token: string, maxAgeSec: number): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

async function getGoogleClientId(env: Env): Promise<string> {
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_ID.trim()) {
    return env.GOOGLE_CLIENT_ID.trim();
  }
  try {
    const row = await env.GSC_DB.prepare(
      'SELECT value FROM portal_config WHERE key = ?'
    )
      .bind('google_client_id')
      .first<{ value: string }>();
    return row?.value?.trim() || '';
  } catch {
    return '';
  }
}

interface SessionUser {
  email: string;
  name: string;
  picture: string;
  accessLevel: string;
  doctorId: string;
  grantedBy: string;
  lastLoginAt: string;
  createdAt: string;
  updatedAt: string;
  isAdmin: boolean;
}

async function getAuthenticatedUser(request: Request, env: Env): Promise<SessionUser | null> {
  const cookies = parseCookies(request);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;

  const sess = await env.GSC_DB.prepare(
    'SELECT token, email, name, picture, expires_at FROM portal_sessions WHERE token = ?'
  )
    .bind(token)
    .first<{ token: string; email: string; name: string; picture: string; expires_at: string }>();

  if (!sess) return null;
  if (new Date(sess.expires_at).getTime() < Date.now()) {
    await env.GSC_DB.prepare('DELETE FROM portal_sessions WHERE token = ?').bind(token).run();
    return null;
  }

  const email = sess.email.trim().toLowerCase();
  const userRow = await env.GSC_DB.prepare(
    'SELECT email, name, picture, access_level, doctor_id, granted_by, last_login_at, created_at, updated_at FROM portal_users WHERE email = ?'
  )
    .bind(email)
    .first<{
      email: string;
      name: string;
      picture: string;
      access_level: string;
      doctor_id: string;
      granted_by: string;
      last_login_at: string;
      created_at: string;
      updated_at: string;
    }>();

  const admin = isAdminEmail(email);
  const effectiveLevel = admin ? 'admin' : userRow?.access_level || 'pending';
  const canon = resolveCanonicalIdentity(
    email,
    userRow?.name || sess.name || email,
    userRow?.doctor_id || ''
  );

  return {
    email,
    name: canon.name,
    picture: userRow?.picture || sess.picture || '',
    accessLevel: effectiveLevel,
    doctorId: canon.doctorId,
    grantedBy: userRow?.granted_by || (admin ? 'System (GSC Admin)' : ''),
    lastLoginAt: userRow?.last_login_at || '',
    createdAt: userRow?.created_at || '',
    updatedAt: userRow?.updated_at || '',
    isAdmin: admin,
  };
}

function isApprovedLevel(level: string): boolean {
  return (
    level === 'admin' ||
    level === 'instructor' ||
    level === 'team_leader' ||
    level === 'member'
  );
}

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

async function listAllPortalUsers(db: D1Database): Promise<SessionUser[]> {
  const { results } = await db
    .prepare(
      'SELECT email, name, picture, access_level, doctor_id, granted_by, last_login_at, created_at, updated_at FROM portal_users ORDER BY CASE access_level WHEN "pending" THEN 0 WHEN "admin" THEN 1 WHEN "instructor" THEN 2 WHEN "team_leader" THEN 3 WHEN "member" THEN 4 ELSE 5 END, email ASC'
    )
    .all<{
      email: string;
      name: string;
      picture: string;
      access_level: string;
      doctor_id: string;
      granted_by: string;
      last_login_at: string;
      created_at: string;
      updated_at: string;
    }>();

  return (results || []).map((r) => {
    const admin = isAdminEmail(r.email);
    const canon = resolveCanonicalIdentity(r.email, r.name, r.doctor_id);
    return {
      email: r.email,
      name: canon.name,
      picture: r.picture,
      accessLevel: admin ? 'admin' : r.access_level,
      doctorId: canon.doctorId,
      grantedBy: r.granted_by,
      lastLoginAt: r.last_login_at,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      isAdmin: admin,
    };
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // =========================================================================
    // 0. GOOGLE AUTHENTICATION & SESSION API
    // =========================================================================
    if (url.pathname === '/api/auth/me' && request.method === 'GET') {
      const googleClientId = await getGoogleClientId(env);
      const user = await getAuthenticatedUser(request, env);
      return new Response(
        JSON.stringify({
          googleClientId,
          authenticated: Boolean(user),
          user,
        }),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    if (url.pathname === '/api/auth/setup-google-client' && request.method === 'POST') {
      try {
        const body = (await request.json()) as { clientId?: string; setupCode?: string };
        const clientId = (body.clientId || '').trim();
        if (!clientId || !clientId.endsWith('.apps.googleusercontent.com')) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: 'Please enter a valid Google OAuth Web Client ID ending in .apps.googleusercontent.com',
            }),
            { status: 400, headers: JSON_HEADERS }
          );
        }

        const existingClientId = await getGoogleClientId(env);
        const user = await getAuthenticatedUser(request, env);

        if (existingClientId) {
          if (!user || !user.isAdmin) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Only Admin (Lisa Dickholtz or Dr. Daiki) can change Google Client ID' }),
              { status: 403, headers: JSON_HEADERS }
            );
          }
        } else {
          if ((body.setupCode || '').trim() !== SETUP_CODE) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Invalid Admin setup code' }),
              { status: 403, headers: JSON_HEADERS }
            );
          }
        }

        await env.GSC_DB.prepare(
          'INSERT INTO portal_config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
        )
          .bind('google_client_id', clientId)
          .run();

        return new Response(JSON.stringify({ ok: true, googleClientId: clientId }), {
          status: 200,
          headers: JSON_HEADERS,
        });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: String(err) }), {
          status: 400,
          headers: JSON_HEADERS,
        });
      }
    }

    if (url.pathname === '/api/auth/google' && request.method === 'POST') {
      try {
        const googleClientId = await getGoogleClientId(env);
        if (!googleClientId) {
          return new Response(
            JSON.stringify({ ok: false, error: 'Google Sign-In Client ID is not configured yet' }),
            { status: 503, headers: JSON_HEADERS }
          );
        }

        const body = (await request.json()) as { credential?: string };
        const credential = (body.credential || '').trim();
        if (!credential) {
          return new Response(JSON.stringify({ ok: false, error: 'Missing Google credential' }), {
            status: 400,
            headers: JSON_HEADERS,
          });
        }

        // Verify Google ID token with Google's official tokeninfo endpoint
        const verifyResp = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
        );
        if (!verifyResp.ok) {
          return new Response(JSON.stringify({ ok: false, error: 'Invalid or expired Google token' }), {
            status: 401,
            headers: JSON_HEADERS,
          });
        }

        const payload = (await verifyResp.json()) as {
          aud?: string;
          email?: string;
          email_verified?: string | boolean;
          name?: string;
          picture?: string;
          exp?: string;
        };

        if (payload.aud !== googleClientId) {
          return new Response(JSON.stringify({ ok: false, error: 'Token audience mismatch' }), {
            status: 401,
            headers: JSON_HEADERS,
          });
        }
        if (payload.email_verified !== true && payload.email_verified !== 'true') {
          return new Response(JSON.stringify({ ok: false, error: 'Google email is not verified' }), {
            status: 401,
            headers: JSON_HEADERS,
          });
        }
        if (payload.exp && Number(payload.exp) * 1000 < Date.now()) {
          return new Response(JSON.stringify({ ok: false, error: 'Google token expired' }), {
            status: 401,
            headers: JSON_HEADERS,
          });
        }

        const email = (payload.email || '').trim().toLowerCase();
        if (!email) {
          return new Response(JSON.stringify({ ok: false, error: 'Email missing in Google token' }), {
            status: 400,
            headers: JSON_HEADERS,
          });
        }

        const existing = await env.GSC_DB.prepare(
          'SELECT email, access_level, doctor_id, granted_by, created_at FROM portal_users WHERE email = ?'
        )
          .bind(email)
          .first<{
            email: string;
            access_level: string;
            doctor_id: string;
            granted_by: string;
            created_at: string;
          }>();

        const canon = resolveCanonicalIdentity(
          email,
          payload.name || email,
          existing?.doctor_id || ''
        );
        const name = canon.name;
        const doctorId = canon.doctorId;
        const picture = payload.picture || '';
        const now = new Date().toISOString();
        const admin = isAdminEmail(email);

        const accessLevel = admin ? 'admin' : existing?.access_level || 'pending';
        const grantedBy = admin
          ? 'System (GSC Admin)'
          : existing?.granted_by || '';

        if (existing) {
          await env.GSC_DB.prepare(
            'UPDATE portal_users SET name = ?, picture = ?, access_level = ?, doctor_id = ?, last_login_at = ?, updated_at = ? WHERE email = ?'
          )
            .bind(name, picture, accessLevel, doctorId, now, now, email)
            .run();
        } else {
          await env.GSC_DB.prepare(
            'INSERT INTO portal_users (email, name, picture, access_level, doctor_id, granted_by, last_login_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
          )
            .bind(email, name, picture, accessLevel, doctorId, grantedBy, now, now, now)
            .run();
        }

        const sessionToken = crypto.randomUUID() + '-' + crypto.randomUUID();
        const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400 * 1000).toISOString();
        await env.GSC_DB.prepare(
          'INSERT INTO portal_sessions (token, email, name, picture, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        )
          .bind(sessionToken, email, name, picture, expiresAt, now)
          .run();

        const user: SessionUser = {
          email,
          name,
          picture,
          accessLevel,
          doctorId,
          grantedBy,
          lastLoginAt: now,
          createdAt: existing?.created_at || now,
          updatedAt: now,
          isAdmin: admin,
        };

        return new Response(
          JSON.stringify({
            googleClientId,
            authenticated: true,
            user,
          }),
          {
            status: 200,
            headers: {
              ...JSON_HEADERS,
              'Set-Cookie': buildSessionCookie(sessionToken, SESSION_TTL_DAYS * 86400),
            },
          }
        );
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: String(err) }), {
          status: 400,
          headers: JSON_HEADERS,
        });
      }
    }

    if (url.pathname === '/api/auth/logout' && request.method === 'POST') {
      const cookies = parseCookies(request);
      const token = cookies[SESSION_COOKIE];
      if (token) {
        await env.GSC_DB.prepare('DELETE FROM portal_sessions WHERE token = ?').bind(token).run();
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          ...JSON_HEADERS,
          'Set-Cookie': buildSessionCookie('', 0),
        },
      });
    }

    // =========================================================================
    // 0B. ADMIN ACCESS CONTROL API (Lisa Dickholtz & Dr. Daiki Ishiyama ONLY)
    // =========================================================================
    if (url.pathname === '/api/admin/users') {
      const authUser = await getAuthenticatedUser(request, env);
      if (!authUser || !authUser.isAdmin) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: 'Admin access restricted strictly to Lisa Dickholtz and Dr. Daiki Ishiyama',
          }),
          { status: 403, headers: JSON_HEADERS }
        );
      }

      if (request.method === 'GET') {
        const users = await listAllPortalUsers(env.GSC_DB);
        return new Response(JSON.stringify({ ok: true, users }), {
          status: 200,
          headers: JSON_HEADERS,
        });
      }

      if (request.method === 'POST') {
        try {
          const body = (await request.json()) as {
            email?: string;
            name?: string;
            accessLevel?: string;
            doctorId?: string;
            bulk?: { email: string; name?: string; accessLevel: string; doctorId?: string }[];
          };
          const now = new Date().toISOString();

          const allowedNonAdmin = new Set(['instructor', 'team_leader', 'member', 'pending', 'denied']);

          if (Array.isArray(body.bulk)) {
            const stmts: D1PreparedStatement[] = [];
            for (const item of body.bulk) {
              const em = (item.email || '').trim().toLowerCase();
              if (!em || !em.includes('@')) continue;
              const admin = isAdminEmail(em);
              const lvl = admin
                ? 'admin'
                : allowedNonAdmin.has(item.accessLevel)
                  ? item.accessLevel
                  : 'pending';
              stmts.push(
                env.GSC_DB.prepare(
                  `INSERT INTO portal_users (email, name, picture, access_level, doctor_id, granted_by, last_login_at, created_at, updated_at)
                   VALUES (?, ?, '', ?, ?, ?, '', ?, ?)
                   ON CONFLICT(email) DO UPDATE SET
                     access_level = CASE WHEN portal_users.access_level = 'admin' THEN 'admin' ELSE excluded.access_level END,
                     doctor_id = CASE WHEN excluded.doctor_id != '' THEN excluded.doctor_id ELSE portal_users.doctor_id END,
                     granted_by = excluded.granted_by,
                     updated_at = excluded.updated_at`
                ).bind(em, item.name || '', lvl, item.doctorId || '', authUser.email, now, now)
              );
            }
            if (stmts.length > 0) {
              await env.GSC_DB.batch(stmts);
            }
            const users = await listAllPortalUsers(env.GSC_DB);
            return new Response(JSON.stringify({ ok: true, users }), {
              status: 200,
              headers: JSON_HEADERS,
            });
          }

          const em = (body.email || '').trim().toLowerCase();
          if (!em || !em.includes('@')) {
            return new Response(JSON.stringify({ ok: false, error: 'Valid Google email required' }), {
              status: 400,
              headers: JSON_HEADERS,
            });
          }

          const admin = isAdminEmail(em);
          const lvl = admin
            ? 'admin'
            : allowedNonAdmin.has(body.accessLevel || '')
              ? (body.accessLevel as string)
              : 'member';

          await env.GSC_DB.prepare(
            `INSERT INTO portal_users (email, name, picture, access_level, doctor_id, granted_by, last_login_at, created_at, updated_at)
             VALUES (?, ?, '', ?, ?, ?, '', ?, ?)
             ON CONFLICT(email) DO UPDATE SET
               name = CASE WHEN excluded.name != '' THEN excluded.name ELSE portal_users.name END,
               access_level = excluded.access_level,
               doctor_id = CASE WHEN excluded.doctor_id != '' THEN excluded.doctor_id ELSE portal_users.doctor_id END,
               granted_by = excluded.granted_by,
               updated_at = excluded.updated_at`
          )
            .bind(em, body.name || '', lvl, body.doctorId || '', authUser.email, now, now)
            .run();

          const users = await listAllPortalUsers(env.GSC_DB);
          return new Response(JSON.stringify({ ok: true, users }), {
            status: 200,
            headers: JSON_HEADERS,
          });
        } catch (err) {
          return new Response(JSON.stringify({ ok: false, error: String(err) }), {
            status: 400,
            headers: JSON_HEADERS,
          });
        }
      }

      if (request.method === 'DELETE') {
        const em = (url.searchParams.get('email') || '').trim().toLowerCase();
        if (!em || isAdminEmail(em)) {
          return new Response(
            JSON.stringify({ ok: false, error: 'Cannot remove GSC Admin accounts' }),
            { status: 400, headers: JSON_HEADERS }
          );
        }
        await env.GSC_DB.batch([
          env.GSC_DB.prepare('DELETE FROM portal_sessions WHERE email = ?').bind(em),
          env.GSC_DB.prepare('DELETE FROM portal_users WHERE email = ?').bind(em),
        ]);
        const users = await listAllPortalUsers(env.GSC_DB);
        return new Response(JSON.stringify({ ok: true, users }), {
          status: 200,
          headers: JSON_HEADERS,
        });
      }

      return new Response('Method Not Allowed', { status: 405 });
    }

    // =========================================================================
    // 1. DOCTOR PROFILE OVERRIDES API (Requires Approved Google Login)
    // =========================================================================
    if (url.pathname === '/api/overrides') {
      const authUser = await getAuthenticatedUser(request, env);
      if (!authUser) {
        return new Response(JSON.stringify({ ok: false, error: 'Google sign-in required' }), {
          status: 401,
          headers: JSON_HEADERS,
        });
      }
      if (!isApprovedLevel(authUser.accessLevel)) {
        return new Response(JSON.stringify({ ok: false, error: 'Admin approval required' }), {
          status: 403,
          headers: JSON_HEADERS,
        });
      }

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
            if (!authUser.isAdmin) {
              return new Response(JSON.stringify({ ok: false, error: 'Admin required for replaceAll' }), {
                status: 403,
                headers: JSON_HEADERS,
              });
            }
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
    // 2. PHOTO & VIDEO UPLOAD FOLDER API (Requires Approved Google Login)
    // =========================================================================
    if (url.pathname.startsWith('/api/media')) {
      const authUser = await getAuthenticatedUser(request, env);
      if (!authUser) {
        return new Response(JSON.stringify({ ok: false, error: 'Google sign-in required' }), {
          status: 401,
          headers: JSON_HEADERS,
        });
      }
      if (!isApprovedLevel(authUser.accessLevel)) {
        return new Response(JSON.stringify({ ok: false, error: 'Admin approval required' }), {
          status: 403,
          headers: JSON_HEADERS,
        });
      }
    }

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
          'Cache-Control': 'private, max-age=3600',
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
            end = m[2]
              ? Math.min(parseInt(m[2], 10), total - 1)
              : Math.min(start + CHUNK_SIZE * 8 - 1, total - 1);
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

    // =========================================================================
    // 3. X-RAY CASE UPLOAD NOTIFICATIONS API (Team Members + Instructors/Director)
    // =========================================================================
    if (url.pathname === '/api/case-notifications') {
      const authUser = await getAuthenticatedUser(request, env);
      if (!authUser) {
        return new Response(JSON.stringify({ ok: false, error: 'Google sign-in required' }), {
          status: 401,
          headers: JSON_HEADERS,
        });
      }
      if (!isApprovedLevel(authUser.accessLevel)) {
        return new Response(JSON.stringify({ ok: false, error: 'Admin approval required' }), {
          status: 403,
          headers: JSON_HEADERS,
        });
      }

      if (request.method === 'GET') {
        const { results } = await env.GSC_DB.prepare(
          'SELECT id, doctor_id, doctor_name, category, set_title, portal_url, files_json, recipient_ids_json, recipient_emails_json, read_by_json, created_at FROM case_notifications ORDER BY created_at DESC LIMIT 40'
        ).all<{
          id: string;
          doctor_id: string;
          doctor_name: string;
          category: string;
          set_title: string;
          portal_url: string;
          files_json: string;
          recipient_ids_json: string;
          recipient_emails_json: string;
          read_by_json: string;
          created_at: string;
        }>();

        const userEmail = authUser.email.trim().toLowerCase();
        const userDocId = authUser.doctorId || '';
        const isFacultyOrAdmin = authUser.isAdmin || authUser.accessLevel === 'instructor';

        const notifications = (results || [])
          .map((r) => {
            let files: { label: string; fileName: string; url: string }[] = [];
            let recipientIds: string[] = [];
            let recipientEmails: string[] = [];
            let readBy: string[] = [];
            try {
              files = JSON.parse(r.files_json);
            } catch {}
            try {
              recipientIds = JSON.parse(r.recipient_ids_json);
            } catch {}
            try {
              recipientEmails = JSON.parse(r.recipient_emails_json);
            } catch {}
            try {
              readBy = JSON.parse(r.read_by_json);
            } catch {}
            return {
              id: r.id,
              doctorId: r.doctor_id,
              doctorName: r.doctor_name,
              category: r.category,
              setTitle: r.set_title,
              portalUrl: r.portal_url,
              files,
              recipientIds,
              recipientEmails,
              isRead: readBy.includes(userEmail),
              createdAt: r.created_at,
            };
          })
          .filter((n) => {
            if (isFacultyOrAdmin) return true;
            if (userDocId && n.recipientIds.includes(userDocId)) return true;
            if (n.recipientEmails.some((e) => e.toLowerCase() === userEmail)) return true;
            return false;
          });

        return new Response(JSON.stringify({ ok: true, notifications }), {
          status: 200,
          headers: JSON_HEADERS,
        });
      }

      if (request.method === 'POST') {
        try {
          const body = (await request.json()) as {
            doctorId: string;
            doctorName: string;
            category: 'peer_review' | 'gsc_2027';
            setTitle: string;
            portalUrl: string;
            files: { label: string; fileName: string; url: string }[];
            recipientIds: string[];
            recipientEmails: string[];
          };
          if (!body.doctorId || !body.category) {
            return new Response(JSON.stringify({ ok: false, error: 'Missing required fields' }), {
              status: 400,
              headers: JSON_HEADERS,
            });
          }
          const now = new Date().toISOString();
          // Consolidate if same doctor + category + setTitle posted within last 15 minutes
          const recent = await env.GSC_DB.prepare(
            'SELECT id, created_at FROM case_notifications WHERE doctor_id = ? AND category = ? AND set_title = ? ORDER BY created_at DESC LIMIT 1'
          )
            .bind(body.doctorId, body.category, body.setTitle || '')
            .first<{ id: string; created_at: string }>();

          const within15m =
            recent && Date.now() - new Date(recent.created_at).getTime() < 15 * 60 * 1000;
          const id = within15m ? recent.id : crypto.randomUUID();

          await env.GSC_DB.prepare(
            `INSERT INTO case_notifications (id, doctor_id, doctor_name, category, set_title, portal_url, files_json, recipient_ids_json, recipient_emails_json, read_by_json, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?)
             ON CONFLICT(id) DO UPDATE SET
               files_json = excluded.files_json,
               portal_url = excluded.portal_url,
               recipient_ids_json = excluded.recipient_ids_json,
               recipient_emails_json = excluded.recipient_emails_json,
               created_at = excluded.created_at`
          )
            .bind(
              id,
              body.doctorId,
              body.doctorName || body.doctorId,
              body.category,
              body.setTitle || 'X-Ray Case',
              body.portalUrl || '',
              JSON.stringify(body.files || []),
              JSON.stringify(body.recipientIds || []),
              JSON.stringify(body.recipientEmails || []),
              now
            )
            .run();

          return new Response(JSON.stringify({ ok: true, id, createdAt: now }), {
            status: 200,
            headers: JSON_HEADERS,
          });
        } catch (err) {
          return new Response(JSON.stringify({ ok: false, error: String(err) }), {
            status: 400,
            headers: JSON_HEADERS,
          });
        }
      }

      if (request.method === 'PATCH') {
        try {
          const body = (await request.json()) as { id?: string; markAll?: boolean };
          const userEmail = authUser.email.trim().toLowerCase();
          if (body.markAll) {
            const { results } = await env.GSC_DB.prepare(
              'SELECT id, read_by_json FROM case_notifications ORDER BY created_at DESC LIMIT 40'
            ).all<{ id: string; read_by_json: string }>();
            const stmts: D1PreparedStatement[] = [];
            for (const row of results || []) {
              let readBy: string[] = [];
              try {
                readBy = JSON.parse(row.read_by_json);
              } catch {}
              if (!readBy.includes(userEmail)) {
                readBy.push(userEmail);
                stmts.push(
                  env.GSC_DB.prepare('UPDATE case_notifications SET read_by_json = ? WHERE id = ?').bind(
                    JSON.stringify(readBy),
                    row.id
                  )
                );
              }
            }
            if (stmts.length > 0) await env.GSC_DB.batch(stmts);
          } else if (body.id) {
            const row = await env.GSC_DB.prepare(
              'SELECT read_by_json FROM case_notifications WHERE id = ?'
            )
              .bind(body.id)
              .first<{ read_by_json: string }>();
            if (row) {
              let readBy: string[] = [];
              try {
                readBy = JSON.parse(row.read_by_json);
              } catch {}
              if (!readBy.includes(userEmail)) {
                readBy.push(userEmail);
                await env.GSC_DB.prepare('UPDATE case_notifications SET read_by_json = ? WHERE id = ?')
                  .bind(JSON.stringify(readBy), body.id)
                  .run();
              }
            }
          }
          return new Response(JSON.stringify({ ok: true }), { status: 200, headers: JSON_HEADERS });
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
