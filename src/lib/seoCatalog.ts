/**
 * Server-side read-only SEO catalog lookup from verified deployment JSON files.
 * Powers unique dynamic metadata, JSON-LD, and XML sitemap generation without client waterfalls.
 */

import fs from 'node:fs';
import path from 'node:path';

export interface SeoReadymadeRecord {
  id: string;
  slug: string;
  name_bn: string;
  name_en: string;
  short_desc_bn?: string;
  short_desc_en?: string;
  category_id?: string;
  active?: boolean;
  is_active?: boolean;
  image_url?: string;
}

export interface SeoFabricRecord {
  id: string;
  code?: string;
  slug: string;
  name_bn: string;
  name_en: string;
  description_bn?: string;
  description_en?: string;
  origin_country?: string;
  composition?: string;
  image_url?: string;
  active?: boolean;
  is_active?: boolean;
}

function readJsonSafe<T>(relPath: string): T[] {
  try {
    const abs = path.join(process.cwd(), relPath);
    if (!fs.existsSync(abs)) return [];
    const parsed = JSON.parse(fs.readFileSync(abs, 'utf8'));
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function slugifyFabricFallback(id: string): string {
  return id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function getPublicReadymadeForSeo(): SeoReadymadeRecord[] {
  const products = readJsonSafe<Record<string, unknown>>('database/deployment/rm_products.json');
  const images = readJsonSafe<Record<string, unknown>>('database/deployment/rm_images.json');
  const firstImgByProduct = new Map<string, string>();
  for (const img of images) {
    const pid = String(img.product_id || '');
    const url = String(img.url || '');
    if (pid && url && !firstImgByProduct.has(pid)) {
      firstImgByProduct.set(pid, url);
    }
  }

  return products
    .filter((p) => p.active !== false && p.is_active !== false && typeof p.slug === 'string' && p.slug.length > 0)
    .map((p) => {
      const id = String(p.id || '');
      return {
        id,
        slug: String(p.slug),
        name_bn: String(p.name_bn || p.name_en || p.slug),
        name_en: String(p.name_en || p.name_bn || p.slug),
        short_desc_bn: typeof p.short_desc_bn === 'string' ? p.short_desc_bn : undefined,
        short_desc_en: typeof p.short_desc_en === 'string' ? p.short_desc_en : undefined,
        category_id: typeof p.category_id === 'string' ? p.category_id : undefined,
        image_url: firstImgByProduct.get(id),
      };
    });
}

export function getPublicFabricsForSeo(): SeoFabricRecord[] {
  const fabrics = readJsonSafe<Record<string, unknown>>('database/deployment/ct_fabrics.json');
  return fabrics
    .filter((f) => f.active !== false && f.is_active !== false && (typeof f.slug === 'string' || typeof f.id === 'string'))
    .map((f) => {
      const id = String(f.id || '');
      const code = typeof f.code === 'string' ? f.code.trim() : undefined;
      const slug =
        typeof f.slug === 'string' && f.slug.trim().length > 0
          ? f.slug.trim()
          : slugifyFabricFallback(id);
      return {
        id,
        code,
        slug,
        name_bn: String(f.name_bn || f.name_en || slug),
        name_en: String(f.name_en || f.name_bn || slug),
        description_bn: typeof f.description_bn === 'string' ? f.description_bn : undefined,
        description_en: typeof f.description_en === 'string' ? f.description_en : undefined,
        origin_country: typeof f.origin_country === 'string' ? f.origin_country : undefined,
        composition: typeof f.composition === 'string' ? f.composition : undefined,
        image_url: typeof f.image_url === 'string' ? f.image_url : undefined,
      };
    });
}

export function findReadymadeBySlugForSeo(slug: string): SeoReadymadeRecord | null {
  const target = decodeURIComponent(slug).trim().toLowerCase();
  return getPublicReadymadeForSeo().find((p) => p.slug.toLowerCase() === target) ?? null;
}

export function findFabricBySlugForSeo(slug: string): SeoFabricRecord | null {
  const target = decodeURIComponent(slug).trim().toLowerCase();
  if (!target) return null;
  return (
    getPublicFabricsForSeo().find(
      (f) =>
        f.slug.toLowerCase() === target ||
        f.id.toLowerCase() === target ||
        (f.code ? f.code.toLowerCase() === target : false) ||
        slugifyFabricFallback(f.name_en) === target,
    ) ?? null
  );
}
