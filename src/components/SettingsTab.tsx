import type { AdminRow, StoreSettingsRow } from '../shared';
import { ShieldAlert } from 'lucide-react';
import { AdminUsersSection } from './settings/AdminUsersSection';
import { StoreSettingsForm } from './settings/StoreSettingsForm';

interface SettingsTabProps {
  storeSettings: StoreSettingsRow;
  admins: AdminRow[];
  currentAdmin: AdminRow;
  onRefresh: () => Promise<void>;
}

export function SettingsTab({
  storeSettings,
  admins,
  currentAdmin,
  onRefresh,
}: SettingsTabProps) {
  const isOwner = currentAdmin.peran === 'owner';

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold text-[#24301F] sm:text-2xl">
          Pengaturan Gerai & Akun Admin
        </h1>
        <p className="text-xs text-[#5A6652] sm:text-sm">
          Pengaturan gerai (<code>store_settings</code>) dan manajemen akun
          admin (<code>/api/admin-users</code>) khusus untuk peran{' '}
          <strong>owner</strong>.
        </p>
      </div>

      {!isOwner ? (
        <div className="flex items-start gap-2.5 rounded-3xl border border-[#7A4A2B]/25 bg-[#F3E9D2] p-4 text-xs text-[#7A4A2B]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Anda masuk sebagai <strong>staff</strong>. Perubahan pengaturan gerai
            dan pengelolaan akun admin hanya dapat dilakukan oleh{' '}
            <strong>owner</strong>.
          </p>
        </div>
      ) : null}

      <StoreSettingsForm
        storeSettings={storeSettings}
        isOwner={isOwner}
        onRefresh={onRefresh}
      />

      {isOwner ? (
        <AdminUsersSection
          admins={admins}
          currentAdmin={currentAdmin}
          onRefresh={onRefresh}
        />
      ) : null}
    </div>
  );
}
