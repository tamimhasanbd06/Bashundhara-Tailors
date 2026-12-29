import { NextResponse } from 'next/server';
import { getSeedErpState } from '../../../services/erpStore';
import {
  getAppMode,
  getPaymentMode,
  getStorageMode,
} from '../../../server/jsonDb';
import {
  readCtCountries,
  readCtDesignOptions,
  readCtDesignValues,
  readCtFabrics,
  readCtGarmentTypes,
  readRmCategories,
  readRmImages,
  readRmProducts,
  readRmVariants,
} from '../../../server/commerceDb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const seed = getSeedErpState();
  const storageMode = getStorageMode();
  const appMode = getAppMode();
  const paymentMode = getPaymentMode();

  const [
    rmCategories,
    rmProducts,
    rmImages,
    rmVariants,
    ctCountries,
    ctFabrics,
    ctGarments,
    ctOptions,
    ctValues,
  ] = await Promise.all([
    readRmCategories(),
    readRmProducts(),
    readRmImages(),
    readRmVariants(),
    readCtCountries(),
    readCtFabrics(),
    readCtGarmentTypes(),
    readCtDesignOptions(),
    readCtDesignValues(),
  ]);

  return NextResponse.json(
    {
      ok: true,
      service: 'bashundhara-tailors-web',
      timestamp: new Date().toISOString(),
      app_mode: appMode,
      payment_mode: paymentMode,
      storage_mode: storageMode,
      durable_storage: storageMode === 'local_json_fs',
      counts: {
        garments: seed.garments.length,
        fabric_categories: seed.fabricCategories.length,
        fabric_colors: seed.fabricColors.length,
        customers: seed.customers.length,
        employees: seed.employees.length,
        suppliers: seed.suppliers.length,
        bank_accounts: seed.bankAccounts.length,
        orders: seed.orders.length,
        rm_categories: rmCategories.length,
        rm_products: rmProducts.length,
        rm_images: rmImages.length,
        rm_variants: rmVariants.length,
        ct_countries: ctCountries.length,
        ct_fabrics: ctFabrics.length,
        ct_garments: ctGarments.length,
        ct_design_options: ctOptions.length,
        ct_design_values: ctValues.length,
      },
    },
    {
      headers: {
        'Cache-Control': 'no-store',
        'X-BT-Storage-Mode': storageMode,
      },
    },
  );
}
