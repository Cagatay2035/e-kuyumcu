export let PURE_GOLD_REFERENCE_PRICE = NaN
export let DEMO_UPDATED_AT = 'Referans bulunamadı'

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
  anomalyStatus?: string
  isolationStatus?: string
  anomalyMethod?: string
  sourceUrl?: string
  phone?: string
  whatsapp?: string
  address?: string
  paymentType?: string
  variant?: string
}

const offers: Product[] = []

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
  if (!Number.isFinite(value)) return "—"
  return `${value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`
}

export function formatNumber(value: number, digits = 2) {
  if (!Number.isFinite(value)) return "—"
  return value.toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function isAnomalous(product: Product) {
  return product.anomaly === true
}

export async function loadMarket() {
  const [market, reference] = await Promise.all([fetch('/api/market'), fetch('/api/reference')])
  if (!market.ok) throw new Error('API erişilemiyor')
  const rows = await market.json(), ref = reference.ok ? await reference.json() : null
  PURE_GOLD_REFERENCE_PRICE = ref ? Number(ref.price) : NaN
  DEMO_UPDATED_AT = ref ? new Date(ref.observed_at).toLocaleString('tr-TR') : 'Referans bulunamadı'
  PRODUCTS.splice(0, PRODUCTS.length, ...rows.map((r:any) => ({id:r.id,name:r.name,category:r.category,seller:cleanSellerName(r.seller),weight:Number(r.weight),purity:Number(r.purity ?? Number(r.carat)/24),carat:Number(r.carat),synthetic:r.synthetic,sellingPrice:Number(r.price),updatedAt:new Date(r.observed_at).toLocaleString('tr-TR'),updatedOrder:new Date(r.observed_at).getTime(),anomaly:r.anomaly,anomalyStatus:r.anomaly_status,isolationStatus:r.isolation_status,anomalyMethod:r.anomaly_method,sourceUrl:r.source_url,phone:r.phone,whatsapp:r.whatsapp,address:r.address,paymentType:r.payment_type,variant:r.variant})))
}


export function cleanSellerName(name: string) {
  return name.replace(/\s*\((tugrul_kuyumcu|tugrul_altin|sanal_kuyumculuk|ajda_altin|ahlatci|n11|trendyol|turnagold|usal_gold|gulenler_altin)\)$/, '')
}

export function categoryLabel(category: string) {
  return category === 'Düz Bilezik' ? 'Yatırımlık Bilezik' : category
}

export function isStale(product: Product) {
  return !Number.isFinite(product.updatedOrder) ||
    Date.now() - product.updatedOrder > 86400000
}

export function paymentLabel(type?: string) {
  switch (type) {
    case 'bank_transfer': return 'Havale / EFT'
    case 'regular': return 'Normal satış fiyatı'
    case 'credit_card': return 'Kredi kartı'
    case 'cash': return 'Nakit'
    default: return 'Ödeme koşulu belirtilmemiş'
  }
}

export function anomalyEvaluated(product: Product) {
  return product.anomalyStatus === 'evaluated' &&
    (product.anomalyMethod === 'reference_deviation' ||
      product.isolationStatus === 'evaluated')
}

export function anomalyLabel(product: Product) {
  if (!anomalyEvaluated(product)) return 'Analiz bekleniyor'
  return product.anomaly ? 'Şüpheli fiyat' : 'Anomali bulunamadı'
}

export function variantLabel(variant?: string) {
  switch (variant) {
    case 'new_date': return 'Yeni tarihli'
    case 'old_date': return 'Eski tarihli'
    case 'unspecified_date': return 'Basım tarihi belirtilmemiş'
    case 'investment_no_workmanship': return 'İşçiliksiz yatırımlık'
    case 'plain': return 'Düz bilezik'
    default: return ''
  }
}
