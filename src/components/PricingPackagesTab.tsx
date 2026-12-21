import type {
  AdminRole,
  EventTypeRow,
  PackageRow,
  PricingRulesRow,
  ProductRow,
} from '../shared';
import { EventTypesSection } from './pricing/EventTypesSection';
import { PackagesSection } from './pricing/PackagesSection';
import { PricingRulesCard } from './pricing/PricingRulesCard';

interface PricingPackagesTabProps {
  pricingRules: PricingRulesRow;
  eventTypes: EventTypeRow[];
  packages: PackageRow[];
  products: ProductRow[];
  role: AdminRole;
  onRefresh: () => Promise<void>;
}

export function PricingPackagesTab({
  pricingRules,
  eventTypes,
  packages,
  products,
  role,
  onRefresh,
}: PricingPackagesTabProps) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold text-[#24301F] sm:text-2xl">
          Paket Acara & Aturan Harga
        </h1>
        <p className="text-xs text-[#5A6652] sm:text-sm">
          Perubahan aturan diskon & biaya tambahan di{' '}
          <code>pricing_rules</code> langsung dipakai web utama dan fungsi
          server <code>create_quote</code>.
        </p>
      </div>

      <PricingRulesCard pricingRules={pricingRules} onRefresh={onRefresh} />

      <EventTypesSection
        eventTypes={eventTypes}
        role={role}
        onRefresh={onRefresh}
      />

      <PackagesSection
        packages={packages}
        products={products}
        role={role}
        onRefresh={onRefresh}
      />
    </div>
  );
}
