import type { AdminRole, AdminRow } from '../../shared';
import { KeyRound, UserPlus, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { callAdminUsersApi } from '../../services/adminSupabase';

interface AdminUsersSectionProps {
  admins: AdminRow[];
  currentAdmin: AdminRow;
  onRefresh: () => Promise<void>;
}

/**
 * Manajemen akun staf dan owner (khusus owner) via /api/admin-users.
 */
export function AdminUsersSection({
  admins,
  currentAdmin,
  onRefresh,
}: AdminUsersSectionProps) {
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('staff');
  const [adminMsg, setAdminMsg] = useState('');
  const [adminError, setAdminError] = useState('');
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  async function handleAddAdmin(e: FormEvent) {
    e.preventDefault();
    setCreatingAdmin(true);
    setAdminError('');
    setAdminMsg('');
    try {
      const email = newEmail.trim();
      await callAdminUsersApi({
        action: 'create',
        nama: newName.trim(),
        email,
        password: newPassword,
        peran: newRole,
      });
      await onRefresh();
      setAdminMsg(`Akun ${email} berhasil dibuat dengan peran ${newRole}.`);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Gagal menambahkan akun admin.',
      );
    } finally {
      setCreatingAdmin(false);
    }
  }

  async function handleToggleActive(target: AdminRow) {
    if (target.user_id === currentAdmin.user_id) return;
    if (
      target.aktif &&
      !window.confirm(`Nonaktifkan akses admin untuk ${target.nama}?`)
    ) {
      return;
    }
    setBusyUserId(target.user_id);
    setAdminError('');
    setAdminMsg('');
    try {
      await callAdminUsersApi({
        action: 'toggle_active',
        targetUserId: target.user_id,
        aktif: !target.aktif,
      });
      await onRefresh();
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Gagal mengubah status akun.',
      );
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleChangeRole(target: AdminRow, nextRole: AdminRole) {
    if (target.user_id === currentAdmin.user_id || target.peran === nextRole) {
      return;
    }
    if (
      !window.confirm(
        `Ubah peran "${target.nama}" dari ${target.peran} menjadi ${nextRole}?`,
      )
    ) {
      return;
    }
    setBusyUserId(target.user_id);
    setAdminError('');
    setAdminMsg('');
    try {
      await callAdminUsersApi({
        action: 'change_role',
        targetUserId: target.user_id,
        peran: nextRole,
      });
      await onRefresh();
      setAdminMsg(`Peran ${target.nama} berhasil diubah menjadi ${nextRole}.`);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Gagal mengubah peran.',
      );
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleResetPassword(target: AdminRow) {
    if (!target.email) return;
    setBusyUserId(target.user_id);
    setAdminError('');
    setAdminMsg('');
    try {
      await callAdminUsersApi({
        action: 'reset_password',
        email: target.email,
      });
      setAdminMsg(`Email reset kata sandi telah dikirim ke ${target.email}.`);
    } catch (err) {
      setAdminError(
        err instanceof Error
          ? err.message
          : 'Gagal mengirim email reset password.',
      );
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleAddAdmin}
        className="editorial-card space-y-3 rounded-3xl p-5 lg:col-span-5"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-[#4C6B32]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#24301F]">
            Tambah Akun Staf / Owner
          </h2>
        </div>

        <p className="text-[11px] leading-relaxed text-[#5A6652]">
          Diproses aman lewat Vercel Serverless Function (
          <code>/api/admin-users</code>) memakai{' '}
          <code>SUPABASE_SERVICE_ROLE_KEY</code> sisi server.
        </p>

        <input
          type="text"
          required
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nama lengkap staf"
          className="w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
        />
        <input
          type="email"
          required
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          placeholder="staf@deru.id"
          className="w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
        />
        <input
          type="password"
          required
          minLength={6}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Kata sandi sementara (min. 6 karakter)"
          className="w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
        />

        <select
          value={newRole}
          onChange={(e) => setNewRole(e.target.value as AdminRole)}
          className="w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm font-semibold"
        >
          <option value="staff">Staff (produk, pesanan, penawaran)</option>
          <option value="owner">Owner (akses penuh)</option>
        </select>

        {adminError ? (
          <p className="text-xs font-semibold text-[#7A4A2B]">{adminError}</p>
        ) : null}
        {adminMsg ? (
          <p className="text-xs font-semibold text-[#4C6B32]">{adminMsg}</p>
        ) : null}

        <button
          type="submit"
          disabled={creatingAdmin}
          className="btn-press w-full rounded-full bg-[#4C6B32] px-4 py-2.5 text-xs font-semibold text-[#FFFDF7] hover:bg-[#3D5727] disabled:opacity-60"
        >
          {creatingAdmin ? 'Memproses...' : 'Tambahkan admin'}
        </button>
      </form>

      <div className="editorial-card space-y-3 rounded-3xl p-5 lg:col-span-7">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[#4C6B32]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#24301F]">
            Daftar Akun Admin ({admins.length})
          </h2>
        </div>

        <div className="divide-y divide-[#24301F]/10">
          {admins.map((adm) => {
            const isSelf = adm.user_id === currentAdmin.user_id;
            const isBusy = busyUserId === adm.user_id;
            return (
              <div
                key={adm.user_id}
                className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#24301F]">
                    {adm.nama}
                    {isSelf ? (
                      <span className="ml-1.5 text-[11px] font-semibold text-[#4C6B32]">
                        (Anda)
                      </span>
                    ) : null}
                  </p>
                  <p className="truncate text-xs text-[#5A6652]">
                    {adm.email || adm.user_id}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    disabled={isSelf || isBusy}
                    value={adm.peran}
                    onChange={(e) =>
                      void handleChangeRole(adm, e.target.value as AdminRole)
                    }
                    className="rounded-full border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-1 text-xs font-semibold disabled:opacity-60"
                  >
                    <option value="staff">staff</option>
                    <option value="owner">owner</option>
                  </select>

                  <button
                    type="button"
                    disabled={isSelf || isBusy}
                    onClick={() => void handleToggleActive(adm)}
                    className={`btn-press rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50 ${
                      adm.aktif
                        ? 'bg-[#4C6B32] text-[#FFFDF7]'
                        : 'bg-[#24301F]/15 text-[#5A6652]'
                    }`}
                  >
                    {adm.aktif ? 'Aktif' : 'Nonaktif'}
                  </button>

                  {adm.email ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleResetPassword(adm)}
                      className="btn-press inline-flex items-center gap-1 rounded-full border border-[#24301F]/15 px-3 py-1 text-xs font-semibold text-[#24301F] disabled:opacity-50"
                    >
                      <KeyRound className="h-3 w-3" aria-hidden="true" />
                      <span>Reset PW</span>
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
