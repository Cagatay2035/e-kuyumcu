import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Footer, Header, ReferenceBar } from '../App'
import {
  CATEGORIES,
  PRODUCTS,
  type Product,
  caratLabel,
  formatCurrency,
  formatNumber,
  isAnomalous,
  premiumAmount,
  premiumPercentage,
  purityLabel,
  theoreticalValue,
} from '../data/products'

const sellers = [...new Set(PRODUCTS.map((product) => product.seller))]

function FilterField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold text-primary">{label}</span>
      {children}
    </label>
  )
}

function WarningIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 9v4m0 4h.01M10.3 3.8 2.6 17.1A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.9L13.7 3.8a2 2 0 0 0-3.4 0Z" />
    </svg>
  )
}

function ProductOfferCard({
  product,
  selected,
  comparisonDisabled,
  onCompare,
  expanded,
  onExpand,
}: {
  product: Product
  selected: boolean
  comparisonDisabled: boolean
  onCompare: () => void
  expanded: boolean
  onExpand: () => void
}) {
  const theoretical = theoreticalValue(product)
  const premium = premiumAmount(product)
  const premiumRate = premiumPercentage(product)
  const anomaly = isAnomalous(product)

  return (
    <article className={`rounded-2xl border bg-white p-5 shadow-card transition-colors sm:p-6 ${selected ? 'border-accent ring-1 ring-accent/30' : 'border-line'}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-xs font-bold text-accent">{caratLabel(product.purity)}</span>
          <div className="min-w-0">
            <h2 className="font-bold text-primary">{product.name}</h2>
            <p className="mt-1 truncate text-sm text-muted">{product.seller}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted">Satış fiyatı</p>
          <p className="mt-1 whitespace-nowrap text-xl font-bold text-primary">{formatCurrency(product.sellingPrice)}</p>
        </div>
      </div>

      {anomaly && (
        <div className="mt-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
          <WarningIcon />
          <p><strong>Fiyat uyarısı:</strong> Bu teklif, demo veri aralığının dışında görünüyor. Bu durum tek başına hata veya usulsüzlük kanıtı değildir.</p>
        </div>
      )}

      <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 border-y border-line py-5 text-sm">
        <div><dt className="text-xs text-muted">Ağırlık</dt><dd className="mt-1 font-semibold text-ink">{formatNumber(product.weight)} gr</dd></div>
        <div><dt className="text-xs text-muted">Saflık</dt><dd className="mt-1 font-semibold text-ink">{purityLabel(product.purity)} (%{formatNumber(product.purity * 100, 1)})</dd></div>
        <div><dt className="text-xs text-muted">Teorik değer</dt><dd className="mt-1 font-semibold text-ink">{formatCurrency(theoretical)}</dd></div>
        <div><dt className="text-xs text-muted">Fiyat primi</dt><dd className="mt-1 font-semibold text-gold-dark">{premium >= 0 ? '+' : ''}{formatCurrency(premium)} <span className="text-xs">(%{formatNumber(premiumRate, 1)})</span></dd></div>
      </dl>

      {expanded && (
        <div className="mt-4 rounded-xl bg-surface p-4 text-xs leading-5 text-muted">
          <p className="font-semibold text-primary">Hesaplama detayı</p>
          <p className="mt-1">{formatNumber(product.weight)} gr × %{formatNumber(product.purity * 100, 1)} saflık × saf altın referans fiyatı = {formatCurrency(theoretical)}</p>
          <p className="mt-1">Satış fiyatı − teorik değer = {formatCurrency(premium)} fiyat primi</p>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-[11px] text-muted">Güncelleme: {product.updatedAt}</p>
        <div className="flex flex-wrap justify-end gap-2">
          <button onClick={onExpand} className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-primary hover:border-accent">{expanded ? 'Hesabı Kapat' : 'Hesaplama'}</button>
          <Link to={`/urunler/${product.id}`} className="rounded-lg border border-primary px-3 py-2 text-xs font-semibold text-primary hover:bg-surface">Detayları Gör</Link>
          <button
            onClick={onCompare}
            disabled={comparisonDisabled}
            title={comparisonDisabled ? 'Yalnızca aynı ürün özelliklerine sahip teklifler karşılaştırılabilir.' : undefined}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${selected ? 'bg-accent text-primary' : 'bg-primary text-white hover:bg-primary-soft'} disabled:cursor-not-allowed disabled:bg-line disabled:text-muted`}
          >
            {selected ? 'Karşılaştırmadan Çıkar' : 'Karşılaştırmaya Ekle'}
          </button>
        </div>
      </div>
    </article>
  )
}

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [compareIds, setCompareIds] = useState<number[]>([])
  const [showComparison, setShowComparison] = useState(false)
  const [expandedId, setExpandedId] = useState<number | null>(() => {
    const id = Number(searchParams.get('urun'))
    return Number.isFinite(id) && id > 0 ? id : null
  })

  const search = searchParams.get('arama') ?? ''
  const category = searchParams.get('kategori') ?? ''
  const purity = searchParams.get('saflik') ?? ''
  const seller = searchParams.get('satici') ?? ''
  const minWeight = searchParams.get('minAgirlik') ?? ''
  const maxWeight = searchParams.get('maxAgirlik') ?? ''
  const minPrice = searchParams.get('minFiyat') ?? ''
  const maxPrice = searchParams.get('maxFiyat') ?? ''
  const sort = searchParams.get('sirala') ?? 'fiyat-artan'

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('urun')
    setSearchParams(next)
  }

  const clearFilters = () => {
    setSearchParams({})
    setCompareIds([])
  }

  const results = useMemo(() => {
    const normalizedSearch = search.toLocaleLowerCase('tr')
    const filtered = PRODUCTS.filter((product) => {
      const searchable = `${product.name} ${product.seller}`.toLocaleLowerCase('tr')
      return (!search || searchable.includes(normalizedSearch))
        && (!category || product.category === category)
        && (!purity || product.purity === Number(purity))
        && (!seller || product.seller === seller)
        && (!minWeight || product.weight >= Number(minWeight))
        && (!maxWeight || product.weight <= Number(maxWeight))
        && (!minPrice || product.sellingPrice >= Number(minPrice))
        && (!maxPrice || product.sellingPrice <= Number(maxPrice))
    })

    return filtered.sort((a, b) => {
      if (sort === 'prim-artan') return premiumPercentage(a) - premiumPercentage(b)
      if (sort === 'prim-azalan') return premiumPercentage(b) - premiumPercentage(a)
      if (sort === 'guncel') return b.updatedOrder - a.updatedOrder
      if (sort === 'fiyat-azalan') return b.sellingPrice - a.sellingPrice
      return a.sellingPrice - b.sellingPrice
    })
  }, [category, maxPrice, maxWeight, minPrice, minWeight, purity, search, seller, sort])

  const comparableBase = compareIds.length ? PRODUCTS.find((product) => product.id === compareIds[0]) : null
  const isComparable = (product: Product) => !comparableBase
    || (product.category === comparableBase.category && product.weight === comparableBase.weight && product.purity === comparableBase.purity)

  const toggleCompare = (product: Product) => {
    setCompareIds((current) => {
      if (current.includes(product.id)) return current.filter((id) => id !== product.id)
      if (current.length >= 4 || !isComparable(product)) return current
      return [...current, product.id]
    })
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Header />
      <main>
        <ReferenceBar />
        <section className="border-b border-line bg-white">
          <div className="page-container py-10 sm:py-12">
            <nav className="mb-4 flex items-center gap-2 text-xs text-muted" aria-label="Sayfa yolu">
              <Link to="/" className="hover:text-primary">Ana Sayfa</Link><span>/</span><span className="text-primary">Ürünler</span>
            </nav>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-gold-dark">Ürün Karşılaştırma</p>
                <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">Altın tekliflerini inceleyin</h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Satıcı tekliflerini ağırlık, saflık, teorik değer ve fiyat primi üzerinden karşılaştırın.</p>
              </div>
              <span className="w-fit rounded-md bg-accent-pale px-3 py-2 text-xs font-semibold text-gold-dark">Tüm fiyatlar gösterim verisidir</span>
            </div>
          </div>
        </section>

        <section className="page-container py-8 sm:py-10">
          <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
            <aside className="h-fit rounded-2xl border border-line bg-white p-5 shadow-card lg:sticky lg:top-24">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-bold text-primary">Filtreler</h2>
                <button onClick={clearFilters} className="text-xs font-semibold text-gold-dark hover:text-primary">Filtreleri Temizle</button>
              </div>
              <div className="space-y-5">
                <FilterField label="Ürün veya satıcı ara">
                  <input value={search} onChange={(event) => updateFilter('arama', event.target.value)} placeholder="Arama yapın..." className="filter-control" />
                </FilterField>
                <FilterField label="Kategori">
                  <select value={category} onChange={(event) => updateFilter('kategori', event.target.value)} className="filter-control">
                    <option value="">Tüm kategoriler</option>
                    {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </FilterField>
                <FilterField label="Altın saflığı">
                  <select value={purity} onChange={(event) => updateFilter('saflik', event.target.value)} className="filter-control">
                    <option value="">Tüm saflıklar</option>
                    <option value="0.995">24 Ayar (%99,5)</option>
                    <option value="0.916">22 Ayar (%91,6)</option>
                  </select>
                </FilterField>
                <FilterField label="Satıcı">
                  <select value={seller} onChange={(event) => updateFilter('satici', event.target.value)} className="filter-control">
                    <option value="">Tüm satıcılar</option>
                    {sellers.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </FilterField>
                <fieldset>
                  <legend className="mb-2 text-xs font-semibold text-primary">Ağırlık aralığı (gr)</legend>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" min="0" step="0.25" value={minWeight} onChange={(event) => updateFilter('minAgirlik', event.target.value)} placeholder="En az" className="filter-control" aria-label="En az ağırlık" />
                    <input type="number" min="0" step="0.25" value={maxWeight} onChange={(event) => updateFilter('maxAgirlik', event.target.value)} placeholder="En çok" className="filter-control" aria-label="En çok ağırlık" />
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="mb-2 text-xs font-semibold text-primary">Fiyat aralığı (₺)</legend>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" min="0" value={minPrice} onChange={(event) => updateFilter('minFiyat', event.target.value)} placeholder="En az" className="filter-control" aria-label="En düşük fiyat" />
                    <input type="number" min="0" value={maxPrice} onChange={(event) => updateFilter('maxFiyat', event.target.value)} placeholder="En çok" className="filter-control" aria-label="En yüksek fiyat" />
                  </div>
                </fieldset>
              </div>
            </aside>

            <div>
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <p className="text-sm text-muted"><strong className="text-primary">{results.length}</strong> demo teklif bulundu</p>
                <label className="flex items-center gap-2 text-xs font-semibold text-primary">
                  Sıralama
                  <select value={sort} onChange={(event) => updateFilter('sirala', event.target.value)} className="rounded-lg border border-line bg-white px-3 py-2.5 text-xs font-medium outline-none focus:border-accent">
                    <option value="fiyat-artan">Fiyat: Artan</option>
                    <option value="fiyat-azalan">Fiyat: Azalan</option>
                    <option value="prim-artan">Prim oranı: Artan</option>
                    <option value="prim-azalan">Prim oranı: Azalan</option>
                    <option value="guncel">En son güncellenen</option>
                  </select>
                </label>
              </div>

              {results.length ? (
                <div className="grid gap-4 xl:grid-cols-2">
                  {results.map((product) => (
                    <ProductOfferCard
                      key={product.id}
                      product={product}
                      selected={compareIds.includes(product.id)}
                      comparisonDisabled={!compareIds.includes(product.id) && (compareIds.length >= 4 || !isComparable(product))}
                      onCompare={() => toggleCompare(product)}
                      expanded={expandedId === product.id}
                      onExpand={() => setExpandedId(expandedId === product.id ? null : product.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center">
                  <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent-pale text-xl text-gold-dark" aria-hidden="true">?</span>
                  <h2 className="mt-4 font-bold text-primary">Eşleşen teklif bulunamadı</h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">Arama ifadenizi değiştirin veya filtrelerden bazılarını temizleyerek tekrar deneyin.</p>
                  <button onClick={clearFilters} className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white">Filtreleri Temizle</button>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {compareIds.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-accent/30 bg-primary text-white shadow-search">
          <div className="page-container flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold">{compareIds.length}/4 teklif karşılaştırmaya eklendi</p>
              <p className="mt-1 text-xs text-white/55">Yalnızca aynı ağırlık ve saflıktaki ürünler birlikte seçilebilir.</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setCompareIds([])} className="rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold hover:bg-white/10">Seçimi Temizle</button>
              <button onClick={() => setShowComparison(true)} disabled={compareIds.length < 2} className="rounded-lg bg-accent px-4 py-2 text-xs font-bold text-primary disabled:cursor-not-allowed disabled:opacity-50">Seçilenleri Karşılaştır</button>
            </div>
          </div>
        </div>
      )}
      {showComparison && (
        <div className="fixed inset-0 z-[60] flex items-end bg-primary/60 p-0 backdrop-blur-sm sm:items-center sm:justify-center sm:p-6" role="dialog" aria-modal="true" aria-label="Teklif karşılaştırması">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-auto rounded-t-2xl bg-white p-5 shadow-search sm:rounded-2xl sm:p-7">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div><p className="text-xs font-bold uppercase tracking-widest text-gold-dark">Karşılaştırma</p><h2 className="mt-1 text-2xl font-bold text-primary">Seçili teklifler</h2></div>
              <button onClick={() => setShowComparison(false)} className="flex size-9 items-center justify-center rounded-lg border border-line text-lg text-muted hover:text-primary" aria-label="Karşılaştırmayı kapat">×</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {compareIds.map((id) => {
                const product = PRODUCTS.find((item) => item.id === id)!
                return (
                  <article key={id} className="rounded-xl border border-line p-4">
                    <p className="text-sm font-bold text-primary">{product.seller}</p>
                    <p className="mt-1 text-xs text-muted">{product.name}</p>
                    <p className="mt-4 text-xl font-bold text-primary">{formatCurrency(product.sellingPrice)}</p>
                    <dl className="mt-4 space-y-2 border-t border-line pt-4 text-xs">
                      <div className="flex justify-between gap-2"><dt className="text-muted">Teorik değer</dt><dd className="font-semibold">{formatCurrency(theoreticalValue(product))}</dd></div>
                      <div className="flex justify-between gap-2"><dt className="text-muted">Prim oranı</dt><dd className="font-semibold text-gold-dark">%{formatNumber(premiumPercentage(product), 1)}</dd></div>
                      <div className="flex justify-between gap-2"><dt className="text-muted">Güncelleme</dt><dd className="font-semibold">{product.updatedAt.split(', ')[1]}</dd></div>
                    </dl>
                  </article>
                )
              })}
            </div>
            <p className="mt-5 rounded-lg bg-accent-pale p-3 text-xs text-gold-dark">Bu karşılaştırma yalnızca gösterim verileri içerir ve yatırım tavsiyesi değildir.</p>
          </div>
        </div>
      )}
      <Footer />
    </div>
  )
}
