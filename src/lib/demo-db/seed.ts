import { DEMO_STORES } from './schema';
import { runAtomicBatch } from './database';
import type {
  DemoCustomer,
  DemoEmployee,
  DemoFabricStock,
  DemoVariantStock,
} from './types';

/**
 * Read-only synthetic baseline records + live catalog hydration.
 *
 * Strictly preserves Category A (database/deployment/ and database/seed/) untouched.
 * Only populates Category B operational demo stores inside `bashundhara_demo_db`.
 */

export const BASELINE_DEMO_EMPLOYEES: DemoEmployee[] = [
  {
    id: 'DEMO-EMP-001',
    name_bn: 'মাস্টার আবুল কাশেম',
    name_en: 'Master Abul Kashem',
    role: 'master_tailor',
    branch_bn: 'মাদানী নগর',
    is_active: true,
  },
  {
    id: 'DEMO-EMP-002',
    name_bn: 'মো. রফিকুল ইসলাম',
    name_en: 'Md. Rafiqul Islam',
    role: 'cutter',
    branch_bn: 'মাদানী নগর',
    is_active: true,
  },
  {
    id: 'DEMO-EMP-003',
    name_bn: 'মো. সোহেল মিয়া',
    name_en: 'Md. Sohel Mia',
    role: 'tailor',
    branch_bn: 'মাদানী নগর',
    is_active: true,
  },
  {
    id: 'DEMO-EMP-004',
    name_bn: 'কামরুল হাসান',
    name_en: 'Kamrul Hasan',
    role: 'finisher',
    branch_bn: 'মাদানী নগর',
    is_active: true,
  },
];

export function buildBaselineDemoCustomers(
  workspaceId: string,
  cycleId: string,
  nowIso: string,
): DemoCustomer[] {
  return [
    {
      id: 'DEMO-CUS-001',
      name_bn: 'তানভীর আহমেদ (ডেমো)',
      name_en: 'Tanvir Ahmed (Demo)',
      phone: '01700000101',
      email: 'tanvir.demo@example.invalid',
      tier: 'vip',
      is_synthetic: true,
      created_at: nowIso,
      updated_at: nowIso,
      workspace_id: workspaceId,
      cycle_id: cycleId,
      source: 'baseline',
    },
    {
      id: 'DEMO-CUS-002',
      name_bn: 'মাহমুদুল হাসান (ডেমো)',
      name_en: 'Mahmudul Hasan (Demo)',
      phone: '01700000102',
      email: 'mahmud.demo@example.invalid',
      tier: 'regular',
      is_synthetic: true,
      created_at: nowIso,
      updated_at: nowIso,
      workspace_id: workspaceId,
      cycle_id: cycleId,
      source: 'baseline',
    },
    {
      id: 'DEMO-CUS-003',
      name_bn: 'সাদিকুর রহমান (ডেমো)',
      name_en: 'Sadikur Rahman (Demo)',
      phone: '01700000103',
      email: 'sadik.demo@example.invalid',
      tier: 'new',
      is_synthetic: true,
      created_at: nowIso,
      updated_at: nowIso,
      workspace_id: workspaceId,
      cycle_id: cycleId,
      source: 'baseline',
    },
  ];
}

export interface CatalogSeedPayload {
  variantStock: DemoVariantStock[];
  fabricStock: DemoFabricStock[];
}

/**
 * Fetches immutable approved catalog data from read-only GET APIs to seed
 * mutable demo stock balances inside IndexedDB without mutating source JSON.
 */
export async function fetchBaselineCatalogBalances(
  cycleId: string,
  nowIso: string,
): Promise<CatalogSeedPayload> {
  const variantStock: DemoVariantStock[] = [];
  const fabricStock: DemoFabricStock[] = [];

  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return { variantStock, fabricStock };
  }

  try {
    const rmRes = await fetch('/api/commerce/readymade', { cache: 'no-store' });
    if (rmRes.ok) {
      const rmData = (await rmRes.json()) as {
        products?: Array<{
          id: string;
          slug: string;
          base_price_bdt: number;
        }>;
      };
      // Seed lightweight per-product variant stock from detail APIs only for top batch,
      // or use catalog summary variants when present.
      const products = rmData.products ?? [];
      for (const p of products) {
        const anyP = p as Record<string, unknown>;
        if (Array.isArray(anyP.variants)) {
          for (const v of anyP.variants as Array<Record<string, unknown>>) {
            const vid = String(v.id ?? '');
            if (!vid) continue;
            const qty = Math.max(0, Math.round(Number(v.stock_qty ?? 0)));
            variantStock.push({
              id: vid,
              variant_id: vid,
              product_id: p.id,
              sku: String(v.sku ?? vid),
              color_id: String(v.color_id ?? ''),
              size_id: String(v.size_id ?? ''),
              price_bdt: Math.max(0, Math.round(Number(v.price_bdt ?? p.base_price_bdt ?? 0))),
              stock_qty: qty,
              baseline_stock_qty: qty,
              reserved_qty: 0,
              low_stock_threshold: 3,
              is_active: v.is_active !== false,
              updated_at: nowIso,
              cycle_id: cycleId,
            });
          }
        }
      }
    }
  } catch {
    // Allow demo DB initialization even if offline or catalog API temporarily unavailable
  }

  try {
    const ctRes = await fetch('/api/commerce/custom-tailoring', { cache: 'no-store' });
    if (ctRes.ok) {
      const ctData = (await ctRes.json()) as {
        fabric_variants?: Array<Record<string, unknown>>;
        fabricVariants?: Array<Record<string, unknown>>;
      };
      const variants = ctData.fabric_variants ?? ctData.fabricVariants ?? [];
      for (const fv of variants) {
        const id = String(fv.id ?? '');
        if (!id) continue;
        const yards = Math.max(0, Number(fv.stock_yards ?? 0));
        fabricStock.push({
          id,
          fabric_variant_id: id,
          fabric_id: String(fv.fabric_id ?? ''),
          color_name_bn: String(fv.color_name_bn ?? fv.name_bn ?? ''),
          color_name_en: String(fv.color_name_en ?? fv.name_en ?? ''),
          hex: String(fv.hex ?? '#0f3d2e'),
          stock_yards: Number(yards.toFixed(2)),
          baseline_stock_yards: Number(yards.toFixed(2)),
          reserved_yards: 0,
          low_stock_threshold_yards: 5,
          is_active: fv.is_active !== false,
          updated_at: nowIso,
          cycle_id: cycleId,
        });
      }
    }
  } catch {
    // Safe fallback if offline
  }

  return { variantStock, fabricStock };
}

export async function seedBaselineIntoDemoDb(input: {
  workspaceId: string;
  cycleId: string;
  nowIso: string;
  preloadCatalog?: CatalogSeedPayload;
}): Promise<{ customers: number; employees: number; variants: number; fabricVariants: number }> {
  const customers = buildBaselineDemoCustomers(input.workspaceId, input.cycleId, input.nowIso);
  const catalog =
    input.preloadCatalog ?? (await fetchBaselineCatalogBalances(input.cycleId, input.nowIso));

  await runAtomicBatch([
    { storeName: DEMO_STORES.CUSTOMERS, records: customers },
    { storeName: DEMO_STORES.EMPLOYEES, records: BASELINE_DEMO_EMPLOYEES },
    ...(catalog.variantStock.length > 0
      ? [{ storeName: DEMO_STORES.VARIANT_STOCK, records: catalog.variantStock }]
      : []),
    ...(catalog.fabricStock.length > 0
      ? [{ storeName: DEMO_STORES.FABRIC_STOCK, records: catalog.fabricStock }]
      : []),
  ]);

  return {
    customers: customers.length,
    employees: BASELINE_DEMO_EMPLOYEES.length,
    variants: catalog.variantStock.length,
    fabricVariants: catalog.fabricStock.length,
  };
}
