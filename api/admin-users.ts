import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@supabase/supabase-js';

type RequestWithBody = IncomingMessage & { body?: unknown };

async function readJsonBody(req: RequestWithBody): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export default async function handler(
  req: RequestWithBody,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Gunakan metode POST.' });
    return;
  }

  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    sendJson(res, 500, {
      error:
        'SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diatur di server Vercel.',
    });
    return;
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : '';
  if (!token) {
    sendJson(res, 401, { error: 'Token otorisasi tidak ditemukan.' });
    return;
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error: authError,
  } = await supabaseAdmin.auth.getUser(token);

  if (authError || !user) {
    sendJson(res, 401, { error: 'Sesi admin tidak valid.' });
    return;
  }

  const { data: callerAdmin, error: callerError } = await supabaseAdmin
    .from('admins')
    .select('user_id, peran, aktif')
    .eq('user_id', user.id)
    .maybeSingle();

  if (
    callerError ||
    !callerAdmin ||
    !callerAdmin.aktif ||
    callerAdmin.peran !== 'owner'
  ) {
    sendJson(res, 403, {
      error: 'Akses ditolak. Hanya owner aktif yang dapat mengelola akun admin.',
    });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const action = String(body.action || '');

    if (action === 'create') {
      const nama = String(body.nama || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const peran = body.peran === 'owner' ? 'owner' : 'staff';

      if (!nama || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
        sendJson(res, 400, {
          error: 'Nama, email valid, dan kata sandi min. 6 karakter wajib diisi.',
        });
        return;
      }

      const { data: created, error: createErr } =
        await supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { nama, peran },
        });

      if (createErr || !created.user) {
        sendJson(res, 400, {
          error: createErr?.message || 'Gagal membuat user di Supabase Auth.',
        });
        return;
      }

      const { error: insertErr } = await supabaseAdmin.from('admins').insert({
        user_id: created.user.id,
        nama,
        email,
        peran,
        aktif: true,
      });

      if (insertErr) {
        await supabaseAdmin.auth.admin.deleteUser(created.user.id);
        sendJson(res, 400, { error: insertErr.message });
        return;
      }

      sendJson(res, 200, {
        ok: true,
        user_id: created.user.id,
        email,
        peran,
      });
      return;
    }

    if (action === 'toggle_active') {
      const targetUserId = String(body.targetUserId || '').trim();
      const aktif = Boolean(body.aktif);

      if (!targetUserId || targetUserId === user.id) {
        sendJson(res, 400, {
          error: 'Tidak dapat menonaktifkan akun owner yang sedang aktif.',
        });
        return;
      }

      const { error: updateErr } = await supabaseAdmin
        .from('admins')
        .update({ aktif })
        .eq('user_id', targetUserId);

      if (updateErr) {
        sendJson(res, 400, { error: updateErr.message });
        return;
      }

      const { error: authUpdateErr } =
        await supabaseAdmin.auth.admin.updateUserById(targetUserId, {
          ban_duration: aktif ? 'none' : '876000h',
        });

      if (authUpdateErr) {
        await supabaseAdmin
          .from('admins')
          .update({ aktif: !aktif })
          .eq('user_id', targetUserId);
        sendJson(res, 500, {
          error: `Gagal menyinkronkan status Auth: ${authUpdateErr.message}`,
        });
        return;
      }

      sendJson(res, 200, { ok: true });
      return;
    }

    if (action === 'change_role') {
      const targetUserId = String(body.targetUserId || '').trim();
      const peran = body.peran === 'owner' ? 'owner' : 'staff';

      if (!targetUserId || targetUserId === user.id) {
        sendJson(res, 400, {
          error: 'Tidak dapat mengubah peran akun sendiri.',
        });
        return;
      }

      const { error: roleErr } = await supabaseAdmin
        .from('admins')
        .update({ peran })
        .eq('user_id', targetUserId);

      if (roleErr) {
        sendJson(res, 400, { error: roleErr.message });
        return;
      }

      sendJson(res, 200, { ok: true });
      return;
    }

    if (action === 'reset_password') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) {
        sendJson(res, 400, { error: 'Email wajib diisi.' });
        return;
      }

      const { error: resetErr } =
        await supabaseAdmin.auth.resetPasswordForEmail(email);
      if (resetErr) {
        sendJson(res, 400, { error: resetErr.message });
        return;
      }

      sendJson(res, 200, { ok: true });
      return;
    }

    sendJson(res, 400, { error: 'Aksi tidak dikenali.' });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Kesalahan server.',
    });
  }
}
