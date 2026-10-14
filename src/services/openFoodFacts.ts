import type { Food } from '../types';

const SEARCH_URL = 'https://world.openfoodfacts.org/cgi/search.pl';
const PRODUCT_URL = 'https://world.openfoodfacts.org/api/v2/product';
const FIELDS = 'code,product_name,brands,serving_size,serving_quantity,nutriments';

interface OffNutriments {
  'energy-kcal_100g'?: number | string;
  proteins_100g?: number | string;
  carbohydrates_100g?: number | string;
  fat_100g?: number | string;
}

interface OffProduct {
  code?: string;
  product_name?: string;
  brands?: string;
  serving_size?: string;
  serving_quantity?: number | string;
  nutriments?: OffNutriments;
}

const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Convert an Open Food Facts product (nutrients per 100g) into a Food per serving. */
export const parseProduct = (p: OffProduct): Food | null => {
  const n = p.nutriments;
  if (!p.product_name || !n || n['energy-kcal_100g'] === undefined) return null;
  const grams = num(p.serving_quantity) > 0 ? num(p.serving_quantity) : 100;
  const k = grams / 100;
  return {
    id: `off_${p.code ?? p.product_name}`,
    name: p.brands ? `${p.product_name} (${p.brands.split(',')[0].trim()})` : p.product_name,
    category: 'Packaged (Open Food Facts)',
    servingSize: p.serving_size || `${grams}g`,
    servingWeightGrams: grams,
    calories: Math.round(num(n['energy-kcal_100g']) * k),
    protein: r1(num(n.proteins_100g) * k),
    carbs: r1(num(n.carbohydrates_100g) * k),
    fat: r1(num(n.fat_100g) * k),
    source: 'openfoodfacts',
  };
};

export const searchOpenFoodFacts = async (query: string, signal?: AbortSignal): Promise<Food[]> => {
  const params = new URLSearchParams({
    search_terms: query,
    search_simple: '1',
    action: 'process',
    json: '1',
    page_size: '24',
    fields: FIELDS,
  });
  const res = await fetch(`${SEARCH_URL}?${params}`, { signal });
  if (!res.ok) throw new Error(`Open Food Facts error (${res.status})`);
  const data = (await res.json()) as { products?: OffProduct[] };
  return (data.products ?? []).map(parseProduct).filter((f): f is Food => f !== null);
};

export const lookupBarcode = async (barcode: string, signal?: AbortSignal): Promise<Food | null> => {
  const res = await fetch(`${PRODUCT_URL}/${encodeURIComponent(barcode)}.json?fields=${FIELDS}`, { signal });
  if (!res.ok) throw new Error(`Open Food Facts error (${res.status})`);
  const data = (await res.json()) as { status?: number; product?: OffProduct };
  return data.status === 1 && data.product ? parseProduct({ ...data.product, code: barcode }) : null;
};

