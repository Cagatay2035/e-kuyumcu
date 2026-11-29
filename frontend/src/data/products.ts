export let PURE_GOLD_REFERENCE_PRICE = 3168.4
export let DEMO_UPDATED_AT = '18 Haziran 2026, 10:42'

export const CATEGORIES = ['Gram Altın', 'Çeyrek Altın', 'Yarım Altın', 'Tam Altın', 'Düz Bilezik'] as const
export type Category = (typeof CATEGORIES)[number]

export type Product = {
  id: number
  name: string
  category: Category
  seller: string
  weight: number
  purity: number
  carat: number
  synthetic: boolean
  sellingPrice: number
  updatedAt: string
  updatedOrder: number
  anomaly?: boolean
}

const offers: Product[] = [
  { id: 1, name: '1 Gram 24 Ayar Altın', category: 'Gram Altın', seller: 'Güven Kuyumculuk', weight: 1, purity: 0.995, carat: 24, synthetic: true, sellingPrice: 3254.8, updatedAt: '18 Haz 2026, 10:42', updatedOrder: 1042 },
  { id: 2, name: '1 Gram 24 Ayar Altın', category: 'Gram Altın', seller: 'Anadolu Altın', weight: 1, purity: 0.995, carat: 24, synthetic: true, sellingPrice: 3238.5, updatedAt: '18 Haz 2026, 10:39', updatedOrder: 1039 },
  { id: 3, name: '1 Gram 24 Ayar Altın', category: 'Gram Altın', seller: 'Merkez Kuyumculuk', weight: 1, purity: 0.995, carat: 24, synthetic: true, sellingPrice: 3272.9, updatedAt: '18 Haz 2026, 10:35', updatedOrder: 1035 },
  { id: 4, name: 'Çeyrek Ziynet Altın', category: 'Çeyrek Altın', seller: 'Anadolu Altın', weight: 1.75, purity: 0.916, carat: 22, synthetic: true, sellingPrice: 5349, updatedAt: '18 Haz 2026, 10:41', updatedOrder: 1041 },
  { id: 5, name: 'Çeyrek Ziynet Altın', category: 'Çeyrek Altın', seller: 'Güven Kuyumculuk', weight: 1.75, purity: 0.916, carat: 22, synthetic: true, sellingPrice: 5428.5, updatedAt: '18 Haz 2026, 10:36', updatedOrder: 1036 },
  { id: 6, name: 'Çeyrek Ziynet Altın', category: 'Çeyrek Altın', seller: 'Boğaziçi Kuyumculuk', weight: 1.75, purity: 0.916, carat: 22, synthetic: true, sellingPrice: 5299.9, updatedAt: '18 Haz 2026, 10:31', updatedOrder: 1031 },
  { id: 7, name: 'Yarım Ziynet Altın', category: 'Yarım Altın', seller: 'Merkez Kuyumculuk', weight: 3.5, purity: 0.916, carat: 22, synthetic: true, sellingPrice: 10790, updatedAt: '18 Haz 2026, 10:39', updatedOrder: 1039 },
  { id: 8, name: 'Yarım Ziynet Altın', category: 'Yarım Altın', seller: 'Anadolu Altın', weight: 3.5, purity: 0.916, carat: 22, synthetic: true, sellingPrice: 10680.5, updatedAt: '18 Haz 2026, 10:34', updatedOrder: 1034 },
  { id: 9, name: 'Tam Ziynet Altın', category: 'Tam Altın', seller: 'Güven Kuyumculuk', weight: 7, purity: 0.916, carat: 22, synthetic: true, sellingPrice: 21495, updatedAt: '18 Haz 2026, 10:37', updatedOrder: 1037 },
  { id: 10, name: 'Tam Ziynet Altın', category: 'Tam Altın', seller: 'Boğaziçi Kuyumculuk', weight: 7, purity: 0.916, carat: 22, synthetic: true, sellingPrice: 21620, updatedAt: '18 Haz 2026, 10:28', updatedOrder: 1028 },
  { id: 11, name: '10 Gram Düz Bilezik', category: 'Düz Bilezik', seller: 'Merkez Kuyumculuk', weight: 10, purity: 0.916, carat: 22, synthetic: true, sellingPrice: 30580, updatedAt: '18 Haz 2026, 10:33', updatedOrder: 1033 },
  { id: 12, name: '10 Gram Düz Bilezik', category: 'Düz Bilezik', seller: 'Anadolu Altın', weight: 10, purity: 0.916, carat: 22, synthetic: true, sellingPrice: 32750, updatedAt: '18 Haz 2026, 10:24', updatedOrder: 1024 },
  { id: 13, name: '20 Gram Düz Bilezik', category: 'Düz Bilezik', seller: 'Güven Kuyumculuk', weight: 20, purity: 0.916, carat: 22, synthetic: true, sellingPrice: 60890, updatedAt: '18 Haz 2026, 10:21', updatedOrder: 1021 },
  { id: 14, name: '1 Gram 24 Ayar Altın', category: 'Gram Altın', seller: 'Boğaziçi Kuyumculuk', weight: 1, purity: 0.995, carat: 24, synthetic: true, sellingPrice: 3260.4, updatedAt: '18 Haz 2026, 10:29', updatedOrder: 1029 },
]

export const PRODUCTS = offers

export const SELLER_INFO: Record<string, { location: string; memberSince: string; updateFrequency: string }> = {
  'Güven Kuyumculuk': { location: 'İstanbul', memberSince: '2023', updateFrequency: 'Ortalama 8 dakikada bir' },
  'Anadolu Altın': { location: 'Ankara', memberSince: '2024', updateFrequency: 'Ortalama 10 dakikada bir' },
  'Merkez Kuyumculuk': { location: 'İzmir', memberSince: '2023', updateFrequency: 'Ortalama 12 dakikada bir' },
  'Boğaziçi Kuyumculuk': { location: 'İstanbul', memberSince: '2025', updateFrequency: 'Ortalama 15 dakikada bir' },
}

export function theoreticalValue(product: Pick<Product, 'weight' | 'purity'>) {
  return product.weight * product.purity * PURE_GOLD_REFERENCE_PRICE
}

export function premiumAmount(product: Pick<Product, 'weight' | 'purity' | 'sellingPrice'>) {
  return product.sellingPrice - theoreticalValue(product)
}

export function premiumPercentage(product: Pick<Product, 'weight' | 'purity' | 'sellingPrice'>) {
  return (premiumAmount(product) / theoreticalValue(product)) * 100
}

export function purityLabel(purity: number) {
  return `%${formatNumber(purity * 100, 2)} saflık`
}

export function caratLabel(carat: number) {
  return `${carat}K`
}

export function formatCurrency(value: number) {
  return `${value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`
}

export function formatNumber(value: number, digits = 2) {
  return value.toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function isAnomalous(product: Product) {
  return product.anomaly === true
}

export async function loadMarket() {
  const [market, reference] = await Promise.all([fetch('/api/market'), fetch('/api/reference')])
  if (!market.ok || !reference.ok) throw new Error('API erişilemiyor')
  const rows = await market.json(), ref = await reference.json()
  PURE_GOLD_REFERENCE_PRICE = Number(ref.price)
  DEMO_UPDATED_AT = new Date(ref.observed_at).toLocaleString('tr-TR')
  PRODUCTS.splice(0, PRODUCTS.length, ...rows.map((r:any) => ({id:r.id,name:r.name,category:r.category,seller:r.seller,weight:Number(r.weight),purity:Number(r.purity ?? Number(r.carat)/24),carat:Number(r.carat),synthetic:r.synthetic,sellingPrice:Number(r.price),updatedAt:new Date(r.observed_at).toLocaleString('tr-TR'),updatedOrder:new Date(r.observed_at).getTime(),anomaly:r.anomaly})))
}
