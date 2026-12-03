import { Link } from 'react-router'
import { Footer, Header, ReferenceBar } from '../App'
import { useComparison } from '../context/ComparisonContext'
import {
  type Product,
  formatCurrency,
  formatNumber,
  theoreticalValue,
  premiumAmount,
  premiumPercentage,
  purityLabel,
  caratLabel,
  isAnomalous,
  isStale,
  paymentLabel,
  anomalyLabel,
  variantLabel,
} from '../data/products'

function ComparisonChart({
  title,
  products,
  getValue,
}: {
  title: string
  products: Product[]
  getValue: (product: Product) => number
}) {
  const values = products.map(getValue)
  const min = Math.min(0, ...values)
  const max = Math.max(0, ...values)
  const range = max - min || 1
  const lowest = Math.min(...values)
  const zeroPosition = (-min / range) * 100

  return (
    <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
      <h2 className="text-lg font-bold text-primary">{title}</h2>

      <div className="mt-6 space-y-6">
        {products.map((product) => {
          const value = getValue(product)
          const width = Math.abs(value) / range * 100
          const left = value < 0
            ? zeroPosition - width
            : zeroPosition

          return (
            <div key={product.id}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-primary">
                  {product.seller}
                </span>
                <span className="font-bold text-ink">
                  {formatCurrency(value)}
                </span>
              </div>

              <div className="relative h-5 overflow-hidden rounded-lg bg-surface">
                <div
                  className={`absolute inset-y-0 rounded-md ${
                    value === lowest ? 'bg-primary' : 'bg-accent'
                  }`}
                  style={{
                    left: `${left}%`,
                    width: `${width}%`,
                  }}
                />

                {min < 0 && max > 0 && (
                  <div
                    className="absolute inset-y-0 w-px bg-primary/40"
                    style={{ left: `${zeroPosition}%` }}
                  />
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-6 flex flex-wrap gap-4 border-t border-line pt-4 text-xs text-muted">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-primary" />
          En düşük değer
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-accent" />
          Diğer teklifler
        </span>
      </div>
    </section>
  )
}

export default function ComparisonPage() {
  const {
    selectedProducts,
    removeProduct,
    clearComparison,
  } = useComparison()

  const products = [...selectedProducts].sort(
    (a, b) => a.sellingPrice - b.sellingPrice,
  )

  const first = products[0]
  const lowestPrice = first?.sellingPrice ?? 0
  const highestPrice = products.length
    ? products[products.length - 1].sellingPrice
    : 0

  const priceDifference = highestPrice - lowestPrice

  const averagePremium = products.length
    ? products.reduce(
        (sum, product) => sum + premiumPercentage(product),
        0,
      ) / products.length
    : 0

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Header />

      <main>
        <ReferenceBar />

        <section className="border-b border-line bg-white">
          <div className="page-container py-10 sm:py-12">
            <nav
              className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted"
              aria-label="Sayfa yolu"
            >
              <Link to="/" className="hover:text-primary">
                Ana Sayfa
              </Link>
              <span>/</span>
              <Link to="/urunler" className="hover:text-primary">
                Ürünler
              </Link>
              <span>/</span>
              <span className="text-primary">Karşılaştırma</span>
            </nav>

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-gold-dark">
                  Teklif Analizi
                </p>

                <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">
                  Altın tekliflerini karşılaştırın
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
                  Aynı özelliklere sahip altın ürünlerinin satış fiyatlarını,
                  teorik değerlerini ve fiyat primlerini birlikte inceleyin.
                </p>
              </div>

              <span className="w-fit rounded-md bg-accent-pale px-3 py-2 text-xs font-semibold text-gold-dark">
                Kaynak gözlemi
              </span>
            </div>
          </div>
        </section>

        <section className="page-container py-8 sm:py-10">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-primary">
                {products.length}/4 teklif seçildi
              </p>

              {first && (
                <p className="mt-1 text-xs text-muted">
                  {first.name} · {formatNumber(first.weight)} gr ·{' '}
                  {caratLabel(first.carat)} · {purityLabel(first.purity)}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/urunler"
                className="rounded-lg border border-primary bg-white px-4 py-2.5 text-xs font-semibold text-primary hover:bg-surface"
              >
                Teklif Ekle
              </Link>

              {products.length > 0 && (
                <button
                  onClick={clearComparison}
                  className="rounded-lg border border-line bg-white px-4 py-2.5 text-xs font-semibold text-muted hover:border-accent hover:text-primary"
                >
                  Seçimi Temizle
                </button>
              )}
            </div>
          </div>

          {products.length < 2 ? (
            <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center">
              <span
                className="mx-auto flex size-14 items-center justify-center rounded-full bg-accent-pale text-2xl text-gold-dark"
                aria-hidden="true"
              >
                ⇄
              </span>

              <h2 className="mt-5 text-xl font-bold text-primary">
                {products.length === 0
                  ? 'Henüz teklif seçmediniz'
                  : 'En az iki teklif seçmelisiniz'}
              </h2>

              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
                Karşılaştırma yapabilmek için aynı kategori ve veri türündeki
                en az iki altın teklifini seçin.
              </p>

              {first && (
                <div className="mx-auto mt-5 flex max-w-md items-center justify-between gap-4 rounded-xl border border-line p-4 text-left">
                  <div>
                    <p className="text-sm font-bold text-primary">
                      {first.seller}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {first.name}
                    </p>
                    <p className="mt-2 text-sm font-semibold text-primary">
                      {formatCurrency(first.sellingPrice)}
                    </p>
                  </div>

                  <button
                    onClick={() => removeProduct(first.id)}
                    className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-muted hover:text-primary"
                  >
                    Çıkar
                  </button>
                </div>
              )}

              <Link
                to="/urunler"
                className="mt-6 inline-block rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-soft"
              >
                Ürünleri İncele
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-8 grid gap-4 sm:grid-cols-3">
                <article className="rounded-2xl border border-line bg-white p-5 shadow-card">
                  <p className="text-xs font-semibold text-muted">
                    En düşük satış fiyatı
                  </p>
                  <p className="mt-3 text-2xl font-bold text-primary">
                    {formatCurrency(lowestPrice)}
                  </p>
                  <p className="mt-2 text-xs text-muted">
                    {first.seller}
                  </p>
                </article>

                <article className="rounded-2xl border border-line bg-white p-5 shadow-card">
                  <p className="text-xs font-semibold text-muted">
                    Teklifler arasındaki fiyat farkı
                  </p>
                  <p className="mt-3 text-2xl font-bold text-primary">
                    {formatCurrency(priceDifference)}
                  </p>
                  <p className="mt-2 text-xs text-muted">
                    En yüksek ve en düşük fiyat arasındaki fark
                  </p>
                </article>

                <article className="rounded-2xl border border-line bg-white p-5 shadow-card">
                  <p className="text-xs font-semibold text-muted">
                    Ortalama fiyat primi
                  </p>
                  <p className="mt-3 text-2xl font-bold text-gold-dark">
                    %{formatNumber(averagePremium, 2)}
                  </p>
                  <p className="mt-2 text-xs text-muted">
                    Seçilen tekliflerin ortalaması
                  </p>
                </article>
              </div>

              <section className="rounded-2xl border border-line bg-white shadow-card">
                <div className="border-b border-line p-6">
                  <h2 className="text-lg font-bold text-primary">
                    Ayrıntılı karşılaştırma
                  </h2>

                  <p className="mt-2 text-xs leading-5 text-muted">
                    Teklifler satış fiyatına göre artan sırada gösterilmektedir.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="bg-surface">
                        <th
                          scope="col"
                          className="min-w-[160px] p-5 text-xs font-bold text-primary"
                        >
                          Karşılaştırma ölçütü
                        </th>

                        {products.map((product) => (
                          <th
                            key={product.id}
                            scope="col"
                            className="min-w-[180px] border-l border-line p-5 align-top"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="font-bold text-primary">
                                  {product.seller}
                                </p>

                                <p className="mt-1 text-xs font-normal text-muted">
                                  {product.name}
                                </p>
                              </div>

                              <button
                                onClick={() => removeProduct(product.id)}
                                className="flex size-7 shrink-0 items-center justify-center rounded-md border border-line bg-white text-lg text-muted hover:border-accent hover:text-primary"
                                aria-label={`${product.seller} teklifini çıkar`}
                              >
                                ×
                              </button>
                            </div>

                            {product.sellingPrice === lowestPrice && (
                              <span className="mt-3 inline-block rounded-md bg-accent-pale px-2 py-1 text-[11px] font-semibold text-gold-dark">
                                En düşük toplam fiyat
                              </span>
                            )}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {[
                        {
                          label: 'Satış fiyatı',
                          value: (product: Product) =>
                            formatCurrency(product.sellingPrice),
                        },
                        {
                          label: 'Saf altın miktarı',
                          value: (product: Product) =>
                            (product.weight * product.purity).toLocaleString('tr-TR', { maximumFractionDigits: 4 }) + ' gr',
                        },
                        {
                          label: 'Saf gram maliyeti',
                          value: (product: Product) =>
                            formatCurrency(product.sellingPrice / (product.weight * product.purity)) + '/gr',
                        },
                        {
                          label: 'Kategori',
                          value: (product: Product) =>
                            product.category,
                        },
                        {
                          label: 'Ağırlık',
                          value: (product: Product) =>
                            `${formatNumber(product.weight)} gr`,
                        },
                        {
                          label: 'Ayar',
                          value: (product: Product) =>
                            caratLabel(product.carat),
                        },
                        {
                          label: 'Saflık',
                          value: (product: Product) =>
                            purityLabel(product.purity),
                        },
                        {
                          label: 'Veri türü',
                          value: (product: Product) =>
                            product.synthetic ? 'Sentetik' : 'Gerçek',
                        },
                        {
                          label: 'Teorik değer',
                          value: (product: Product) =>
                            formatCurrency(theoreticalValue(product)),
                        },
                        {
                          label: 'Fiyat primi',
                          value: (product: Product) =>
                            `${premiumAmount(product) >= 0 ? '+' : ''}${formatCurrency(premiumAmount(product))}`,
                        },
                        {
                          label: 'Prim oranı',
                          value: (product: Product) =>
                            `%${formatNumber(premiumPercentage(product), 2)}`,
                        },
                        {
                          label: 'Ödeme koşulu',
                          value: (product: Product) => paymentLabel(product.paymentType),
                        },
                        {
                          label: 'Ürün varyantı',
                          value: (product: Product) => variantLabel(product.variant) || 'Standart',
                        },
                        {
                          label: 'Son güncelleme',
                          value: (product: Product) =>
                            product.updatedAt + (isStale(product) ? ' (Eski fiyat)' : ''),
                        },
                      ].map((row, index) => (
                        <tr
                          key={row.label}
                          className="border-t border-line"
                        >
                          <th
                            scope="row"
                            className="bg-surface/50 p-5 text-xs font-semibold text-muted"
                          >
                            {row.label}
                          </th>

                          {products.map((product) => (
                            <td
                              key={product.id}
                              className={`border-l border-line p-5 ${
                                index === 0
                                  ? 'text-base font-bold text-primary'
                                  : 'text-sm font-medium text-ink'
                              } ${
                                index === 0 &&
                                product.sellingPrice === lowestPrice
                                  ? 'bg-accent-pale/50'
                                  : ''
                              }`}
                            >
                              {row.value(product)}
                            </td>
                          ))}
                        </tr>
                      ))}

                      <tr className="border-t border-line">
                        <th
                          scope="row"
                          className="bg-surface/50 p-5 text-xs font-semibold text-muted"
                        >
                          Fiyat uyarısı
                        </th>

                        {products.map((product) => (
                          <td
                            key={product.id}
                            className="border-l border-line p-5"
                          >
                            <span
                              className={`inline-block rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                                isAnomalous(product)
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-surface text-primary'
                              }`}
                            >
                              {anomalyLabel(product)}
                            </span>
                          </td>
                        ))}
                      </tr>

                      <tr className="border-t border-line">
                        <th
                          scope="row"
                          className="bg-surface/50 p-5 text-xs font-semibold text-muted"
                        >
                          Ürün detayları
                        </th>

                        {products.map((product) => (
                          <td
                            key={product.id}
                            className="border-l border-line p-5"
                          >
                            <Link
                              to={`/urunler/${product.id}`}
                              className="inline-block rounded-lg border border-primary px-3 py-2 text-xs font-semibold text-primary hover:bg-surface"
                            >
                              Detayları Gör
                            </Link>
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <div className="mt-8 grid gap-6 lg:grid-cols-2">
                <ComparisonChart
                  title="Saf gram maliyeti karşılaştırması"
                  products={products}
                  getValue={(product) => product.sellingPrice / (product.weight * product.purity)}
                />

                <ComparisonChart
                  title="Fiyat primi karşılaştırması"
                  products={products}
                  getValue={premiumAmount}
                />
              </div>

              <section className="mt-8 rounded-2xl bg-primary p-6 text-white sm:p-8">
                <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-accent">
                      Karar Destek Sistemi
                    </p>

                    <h2 className="mt-3 text-xl font-bold sm:text-2xl">
                      Teklifleri birden fazla kritere göre değerlendirin
                    </h2>

                    <p className="mt-3 max-w-xl text-sm leading-6 text-white/65">
                      AHP ve TOPSIS yöntemleriyle kriterlerin önem
                      ağırlıklarına göre alternatif tekliflerin
                      değerlendirilmesi.
                    </p>
                  </div>

                  <Link to="/karar-destek" className="rounded-xl bg-accent px-5 py-3 text-sm font-bold text-primary">Karar Destek Sistemi</Link>
                </div>
              </section>

              <div className="mt-6 rounded-xl border border-accent/30 bg-accent-pale p-4 text-xs leading-6 text-gold-dark">
                <strong>Bilgilendirme:</strong> Bu ekrandaki fiyatlar son kaynak gözlemleridir. Fiyat uyarıları istatistiksel kontrollere
                dayanmaktadır. En düşük toplam fiyat, tek başına en uygun teklif
                anlamına gelmez. Platform yatırım tavsiyesi sunmaz.
              </div>
            </>
          )}
        </section>
      </main>

      <Footer />
    </div>
  )
}