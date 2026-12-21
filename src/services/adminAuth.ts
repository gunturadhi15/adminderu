import { getSupabaseClient, type AdminRow } from '../shared';
import { normalizeAdmin, requireSupabase } from './adminClient';

export async function verifyCurrentAdmin(userId: string): Promise<{
  admin: AdminRow | null;
  reason?: string;
  transientError?: boolean;
}> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('admins')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return {
      admin: null,
      reason: `Gagal memeriksa akses admin: ${error.message}`,
      transientError: true,
    };
  }
  if (!data) {
    return {
      admin: null,
      reason: 'Akun valid, tetapi tidak terdaftar di tabel admins Deru.',
    };
  }
  if (!data.aktif) {
    return {
      admin: null,
      reason: 'Akun admin Anda sedang dinonaktifkan oleh owner.',
    };
  }
  return {
    admin: normalizeAdmin(data as unknown as Record<string, unknown>),
  };
}

export async function signInVerifiedAdmin(
  email: string,
  password: string,
): Promise<AdminRow> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.user) {
    throw new Error(error?.message || 'Email atau kata sandi tidak cocok.');
  }

  const check = await verifyCurrentAdmin(data.user.id);
  if (!check.admin) {
    if (!check.transientError) {
      await supabase.auth.signOut();
    }
    throw new Error(check.reason ?? 'Akses admin ditolak.');
  }
  return check.admin;
}

export async function signOutAdmin(): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
}

/**
 * Memantau sesi Auth admin dengan deduplikasi agar refresh token tidak memuat ulang seluruh data.
 */
export function subscribeAdminSession(
  onChange: (state: {
    loading: boolean;
    admin: AdminRow | null;
    error: string;
  }) => void,
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) {
    onChange({ loading: false, admin: null, error: '' });
    return () => undefined;
  }

  let active = true;
  let lastVerifiedUserId: string | null = null;
  let inFlightUserId: string | null = null;

  async function resolveSession(userId: string | undefined, forceCheck = false) {
    if (!active) return;

    if (!userId) {
      lastVerifiedUserId = null;
      inFlightUserId = null;
      onChange({ loading: false, admin: null, error: '' });
      return;
    }

    if (
      !forceCheck &&
      (lastVerifiedUserId === userId || inFlightUserId === userId)
    ) {
      return;
    }

    inFlightUserId = userId;
    const check = await verifyCurrentAdmin(userId);
    if (!active) return;
    inFlightUserId = null;

    if (!check.admin) {
      if (!check.transientError) {
        lastVerifiedUserId = null;
        await supabase?.auth.signOut();
      }
      onChange({
        loading: false,
        admin: null,
        error: check.reason ?? 'Akses ditolak.',
      });
      return;
    }

    lastVerifiedUserId = check.admin.user_id;
    onChange({ loading: false, admin: check.admin, error: '' });
  }

  void supabase.auth.getSession().then(({ data }) => {
    void resolveSession(data.session?.user?.id, true);
  });

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => {
    const force = event === 'SIGNED_IN' || event === 'USER_UPDATED';
    const nextUserId = session?.user?.id;
    window.setTimeout(() => {
      void resolveSession(nextUserId, force);
    }, 0);
  });

  return () => {
    active = false;
    subscription.unsubscribe();
  };
}
