import {
  CommerceOrder,
  CommerceOrderItem,
  CommerceOrderStatusEntry,
  CommerceStockMovement,
  CtConsumptionRule,
  CtDesignCompatRule,
  CtDesignOption,
  CtDesignValue,
  CtFabric,
  CtFabricCountry,
  CtFabricGarmentCompat,
  CtFabricVariant,
  CtGarmentType,
  CtMeasurementProfile,
  CtMeasurementTemplate,
  CtSettings,
  CtTailoringCharge,
  RmCategory,
  RmColor,
  RmImage,
  RmProduct,
  RmProductCardDto,
  RmProductDetailDto,
  RmSize,
  RmVariant,
} from '../domain/commerce';
import {
  getDeploymentCtConsumptionRules,
  getDeploymentCtCountries,
  getDeploymentCtDesignCompatRules,
  getDeploymentCtDesignOptions,
  getDeploymentCtDesignValues,
  getDeploymentCtFabricGarmentCompat,
  getDeploymentCtFabrics,
  getDeploymentCtFabricVariants,
  getDeploymentCtGarmentTypes,
  getDeploymentCtMeasurementTemplates,
  getDeploymentCtSettings,
  getDeploymentCtTailoringCharges,
  getDeploymentRmCategories,
  getDeploymentRmColors,
  getDeploymentRmImages,
  getDeploymentRmProducts,
  getDeploymentRmSizes,
  getDeploymentRmVariants,
} from './deploymentCatalog';
import { readJsonTable, writeJsonTable } from './jsonDb';

/* ======================== READYMADE TABLES ======================== */
export const readRmCategories = () =>
  readJsonTable<RmCategory[]>('rm_categories.json', getDeploymentRmCategories);
export const writeRmCategories = (d: RmCategory[]) => writeJsonTable('rm_categories.json', d);

export const readRmColors = () =>
  readJsonTable<RmColor[]>('rm_colors.json', getDeploymentRmColors);

export const readRmSizes = () =>
  readJsonTable<RmSize[]>('rm_sizes.json', getDeploymentRmSizes);

export const readRmProducts = () =>
  readJsonTable<RmProduct[]>('rm_products.json', getDeploymentRmProducts);
export const writeRmProducts = (d: RmProduct[]) => writeJsonTable('rm_products.json', d);

export const readRmImages = () =>
  readJsonTable<RmImage[]>('rm_images.json', getDeploymentRmImages);
export const writeRmImages = (d: RmImage[]) => writeJsonTable('rm_images.json', d);

export const readRmVariants = () =>
  readJsonTable<RmVariant[]>('rm_variants.json', getDeploymentRmVariants);
export const writeRmVariants = (d: RmVariant[]) => writeJsonTable('rm_variants.json', d);

/* ==================== CUSTOM TAILORING TABLES ===================== */
export const readCtCountries = () =>
  readJsonTable<CtFabricCountry[]>('ct_fabric_countries.json', getDeploymentCtCountries);
export const writeCtCountries = (d: CtFabricCountry[]) =>
  writeJsonTable('ct_fabric_countries.json', d);

export const readCtFabrics = () =>
  readJsonTable<CtFabric[]>('ct_fabrics.json', getDeploymentCtFabrics);
export const writeCtFabrics = (d: CtFabric[]) => writeJsonTable('ct_fabrics.json', d);

export const readCtFabricVariants = () =>
  readJsonTable<CtFabricVariant[]>('ct_fabric_variants.json', getDeploymentCtFabricVariants);
export const writeCtFabricVariants = (d: CtFabricVariant[]) =>
  writeJsonTable('ct_fabric_variants.json', d);

export const readCtGarmentTypes = () =>
  readJsonTable<CtGarmentType[]>('ct_garment_types.json', getDeploymentCtGarmentTypes);
export const writeCtGarmentTypes = (d: CtGarmentType[]) =>
  writeJsonTable('ct_garment_types.json', d);

export const readCtFabricGarmentCompat = () =>
  readJsonTable<CtFabricGarmentCompat[]>('ct_fabric_garment_compat.json', getDeploymentCtFabricGarmentCompat);
export const writeCtFabricGarmentCompat = (d: CtFabricGarmentCompat[]) =>
  writeJsonTable('ct_fabric_garment_compat.json', d);

export const readCtDesignOptions = () =>
  readJsonTable<CtDesignOption[]>('ct_design_options.json', getDeploymentCtDesignOptions);
export const writeCtDesignOptions = (d: CtDesignOption[]) =>
  writeJsonTable('ct_design_options.json', d);

export const readCtDesignValues = () =>
  readJsonTable<CtDesignValue[]>('ct_design_values.json', getDeploymentCtDesignValues);
export const writeCtDesignValues = (d: CtDesignValue[]) =>
  writeJsonTable('ct_design_values.json', d);

export const readCtMeasurementTemplates = () =>
  readJsonTable<CtMeasurementTemplate[]>('ct_measurement_templates.json', getDeploymentCtMeasurementTemplates);
export const writeCtMeasurementTemplates = (d: CtMeasurementTemplate[]) =>
  writeJsonTable('ct_measurement_templates.json', d);

export const readCtMeasurementProfiles = () =>
  readJsonTable<CtMeasurementProfile[]>('ct_measurement_profiles.json', () => []);
export const writeCtMeasurementProfiles = (d: CtMeasurementProfile[]) =>
  writeJsonTable('ct_measurement_profiles.json', d);

export const readCtConsumptionRules = () =>
  readJsonTable<CtConsumptionRule[]>('ct_consumption_rules.json', getDeploymentCtConsumptionRules);
export const writeCtConsumptionRules = (d: CtConsumptionRule[]) =>
  writeJsonTable('ct_consumption_rules.json', d);

export const readCtTailoringCharges = () =>
  readJsonTable<CtTailoringCharge[]>('ct_tailoring_charges.json', getDeploymentCtTailoringCharges);
export const writeCtTailoringCharges = (d: CtTailoringCharge[]) =>
  writeJsonTable('ct_tailoring_charges.json', d);

export const readCtDesignCompatRules = () =>
  readJsonTable<CtDesignCompatRule[]>('ct_design_compat_rules.json', getDeploymentCtDesignCompatRules);
export const writeCtDesignCompatRules = (d: CtDesignCompatRule[]) =>
  writeJsonTable('ct_design_compat_rules.json', d);

export const readCtSettings = () =>
  readJsonTable<CtSettings>('ct_settings.json', getDeploymentCtSettings);
export const writeCtSettings = (d: CtSettings) =>
  writeJsonTable('ct_settings.json', d);

/* ==================== UNIFIED COMMERCE ORDERS ===================== */
export const readCommerceOrders = () =>
  readJsonTable<CommerceOrder[]>('commerce_orders.json', () => []);
export const writeCommerceOrders = (d: CommerceOrder[]) =>
  writeJsonTable('commerce_orders.json', d);

export const readCommerceOrderItems = () =>
  readJsonTable<CommerceOrderItem[]>('commerce_order_items.json', () => []);
export const writeCommerceOrderItems = (d: CommerceOrderItem[]) =>
  writeJsonTable('commerce_order_items.json', d);

export const readCommerceOrderHistory = () =>
  readJsonTable<CommerceOrderStatusEntry[]>('commerce_order_status_history.json', () => []);
export const writeCommerceOrderHistory = (d: CommerceOrderStatusEntry[]) =>
  writeJsonTable('commerce_order_status_history.json', d);

export const readCommerceStockMovements = () =>
  readJsonTable<CommerceStockMovement[]>('commerce_stock_movements.json', () => []);
export const writeCommerceStockMovements = (d: CommerceStockMovement[]) =>
  writeJsonTable('commerce_stock_movements.json', d);

/* ==================== COMPOSITE READ HELPERS ====================== */

export async function getReadymadeProductCards(filters?: {
  category?: string;
  q?: string;
  includeInactive?: boolean;
}): Promise<{ categories: RmCategory[]; products: RmProductCardDto[] }> {
  const [categories, products, colors, sizes, images, variants] = await Promise.all([
    readRmCategories(),
    readRmProducts(),
    readRmColors(),
    readRmSizes(),
    readRmImages(),
    readRmVariants(),
  ]);

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const colorMap = new Map(colors.map((c) => [c.id, c]));
  const sizeMap = new Map(sizes.map((s) => [s.id, s]));

  const qLower = filters?.q?.trim().toLowerCase() ?? '';
  const catFilter = filters?.category?.trim().toLowerCase() ?? '';

  const cards: RmProductCardDto[] = [];
  for (const p of products) {
    if (!filters?.includeInactive && !p.is_active) continue;
    if (catFilter && catFilter !== 'all' && p.category_slug !== catFilter) continue;
    if (qLower) {
      const hay = `${p.name_bn} ${p.name_en} ${p.short_desc_bn} ${p.short_desc_en} ${p.category_slug}`.toLowerCase();
      if (!hay.includes(qLower)) continue;
    }

    const cat = catMap.get(p.category_id);
    const pVariants = variants.filter((v) => v.product_id === p.id && (filters?.includeInactive || v.is_active));
    const pImages = images.filter((i) => i.product_id === p.id).sort((a, b) => a.sort_order - b.sort_order);

    const prices = pVariants.map((v) => v.price_bdt);
    const min_price_bdt = prices.length ? Math.min(...prices) : p.base_price_bdt;
    const max_price_bdt = prices.length ? Math.max(...prices) : p.base_price_bdt;
    const total_stock = pVariants.reduce((sum, v) => sum + Math.max(0, v.stock_qty), 0);

    const colorIds = Array.from(new Set(pVariants.map((v) => v.color_id)));
    const pColors = colorIds
      .map((id) => colorMap.get(id))
      .filter((c): c is RmColor => Boolean(c))
      .map((c) => ({ id: c.id, code: c.code, name_bn: c.name_bn, name_en: c.name_en, hex: c.hex }));

    const sizeObjs = Array.from(new Set(pVariants.map((v) => v.size_id)))
      .map((id) => sizeMap.get(id))
      .filter((s): s is RmSize => Boolean(s))
      .sort((a, b) => a.sort_order - b.sort_order);

    cards.push({
      id: p.id,
      slug: p.slug,
      category_id: p.category_id,
      category_slug: p.category_slug,
      category_name_bn: cat?.name_bn ?? p.category_slug,
      category_name_en: cat?.name_en ?? p.category_slug,
      name_bn: p.name_bn,
      name_en: p.name_en,
      short_desc_bn: p.short_desc_bn,
      short_desc_en: p.short_desc_en,
      badge_bn: p.badge_bn,
      badge_en: p.badge_en,
      min_price_bdt,
      max_price_bdt,
      total_stock,
      in_stock: total_stock > 0,
      primary_image: pImages[0]?.url ?? '/assets/commerce/rm_panjabi_ivory.webp',
      secondary_image: pImages.find((img) => img.url !== pImages[0]?.url)?.url,
      colors: pColors,
      sizes: sizeObjs.map((s) => s.code),
      featured: p.featured,
    });
  }

  return {
    categories: categories.filter((c) => c.is_active).sort((a, b) => a.sort_order - b.sort_order),
    products: cards,
  };
}

export async function getReadymadeProductDetailBySlug(slug: string): Promise<RmProductDetailDto | null> {
  const [categories, products, colors, sizes, images, variants] = await Promise.all([
    readRmCategories(),
    readRmProducts(),
    readRmColors(),
    readRmSizes(),
    readRmImages(),
    readRmVariants(),
  ]);

  const product = products.find((p) => p.slug === slug && p.is_active);
  if (!product) return null;

  const category = categories.find((c) => c.id === product.category_id);
  if (!category) return null;

  const pVariants = variants.filter((v) => v.product_id === product.id && v.is_active);
  const colorIds = new Set(pVariants.map((v) => v.color_id));
  const sizeIds = new Set(pVariants.map((v) => v.size_id));

  return {
    ...product,
    category,
    colors: colors.filter((c) => colorIds.has(c.id)),
    sizes: sizes.filter((s) => sizeIds.has(s.id)).sort((a, b) => a.sort_order - b.sort_order),
    images: images.filter((i) => i.product_id === product.id).sort((a, b) => a.sort_order - b.sort_order),
    variants: pVariants,
  };
}

export async function loadCustomTailoringContext() {
  const [
    countries,
    fabrics,
    fabricVariants,
    garments,
    compat,
    options,
    values,
    templates,
    rules,
    charges,
    compatRules,
    settings,
  ] = await Promise.all([
    readCtCountries(),
    readCtFabrics(),
    readCtFabricVariants(),
    readCtGarmentTypes(),
    readCtFabricGarmentCompat(),
    readCtDesignOptions(),
    readCtDesignValues(),
    readCtMeasurementTemplates(),
    readCtConsumptionRules(),
    readCtTailoringCharges(),
    readCtDesignCompatRules(),
    readCtSettings(),
  ]);

  return {
    countries,
    fabrics,
    fabricVariants,
    garments,
    compat,
    options,
    values,
    templates,
    rules,
    charges,
    compatRules,
    settings,
  };
}
