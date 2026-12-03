import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Footer, Header, ReferenceBar } from '../App'
import { api } from '../api'
import { useComparison } from '../context/ComparisonContext'
import {
  PRODUCTS,
  PURE_GOLD_REFERENCE_PRICE,
  type Product,
  caratLabel,
  formatCurrency,
  formatNumber,
  isAnomalous,
  isStale,
  paymentLabel,
  categoryLabel,
  anomalyEvaluated,
  variantLabel,
  premiumAmount,
  premiumPercentage,
  purityLabel,
  theoreticalValue,
} from '../data/products'

type Period = 7 | 30 | 90
type HistoryPoint = { label: string; value: number }

function PriceChart({ product }: { product: Product }) {
  const [period, setPeriod] = useState<Period>(30)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [rows, setRows] = useState<{
    price: number
    observed_at: string
    synthetic: boolean
  }[]>([])
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let cancelled = false
    setRows([])
    setActiveIndex(null)
    setStatus('loading')

    api(`/offers/${product.id}/history`)
      .then(data => {
        if (!cancelled) {
          setRows(data)
          setStatus('ready')
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [product.id])

  const history: HistoryPoint[] = useMemo(
    () =>
      rows
        .filter(row => {
          const time = new Date(row.observed_at).getTime()
          return (
            row.synthetic === product.synthetic &&
            time >= Date.now() - period * 86400000 &&
            Number.isFinite(Number(row.price))
          )
        })
        .map(row => ({
          label: new Date(row.observed_at).toLocaleString('tr-TR'),
          value: Number(row.price),
        })),
    [rows, period, product.synthetic]
  )

  const minimum = Math.min(...history.map(point => point.value))
  const maximum = Math.max(...history.map(point => point.value))
  const average =
    history.reduce((total, point) => total + point.value, 0) /
    history.length

  const range = Math.max(maximum - minimum, 1)

  const points = history.map((point, index) => {
    const x =
      history.length === 1
        ? 50
        : (index / (history.length - 1)) * 100

    const y = 88 - ((point.value - minimum) / range) * 68

    return { ...point, x, y }
  })

  const active = points[activeIndex ?? -1] ?? points.at(-1)

  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-gold-dark">
            Fiyat Geçmişi
          </p>

          <h2 className="mt-2 text-xl font-bold text-primary">
            Kaydedilen fiyat hareketi
          </h2>

          <p className="mt-1 text-xs text-muted">
            Fiyat geçmişi veritabanından alınır.{' '}
            {rows.some(row => row.synthetic)
              ? 'Sentetik gösterim kayıtları içerir.'
              : ''}
          </p>
        </div>

        <div
          className="flex w-fit rounded-lg bg-surface p-1"
          aria-label="Tarih aralığı"
        >
          {([7, 30, 90] as Period[]).map(value => (
            <button
              key={value}
              onClick={() => {
                setPeriod(value)
                setActiveIndex(null)
              }}
              className={`rounded-md px-3 py-2 text-xs font-semibold ${
                period === value
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted hover:text-primary'
              }`}
            >
              {value} Gün
            </button>
          ))}
        </div>
      </div>

      {active ? (
        <>
          <div className="mt-6 rounded-xl border border-line bg-surface p-3 sm:p-5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-muted">{active.label}</span>
              <strong className="text-primary">
                {formatCurrency(active.value)}
              </strong>
            </div>

            <svg
              viewBox="0 0 100 100"
              className="h-52 w-full overflow-visible"
              preserveAspectRatio="none"
              role="img"
              aria-label={`${period} günlük kayıtlı fiyat grafiği`}
            >
              {[20, 54, 88].map(y => (
                <line
                  key={y}
                  x1="0"
                  x2="100"
                  y1={y}
                  y2={y}
                  className="stroke-line"
                  strokeWidth="0.5"
                />
              ))}

              <path
                d={`M ${points
                  .map(point => `${point.x},${point.y}`)
                  .join(' L ')}`}
                fill="none"
                className="stroke-accent"
                strokeWidth="1.8"
                vectorEffect="non-scaling-stroke"
              />

              <path
                d={`M ${points
                  .map(point => `${point.x},${point.y}`)
                  .join(' L ')} L 100,94 L 0,94 Z`}
                className="fill-accent/10"
              />

              {points.map((point, index) => (
                <circle
                  key={`${point.label}-${index}`}
                  cx={point.x}
                  cy={point.y}
                  r={
                    activeIndex === index
                      ? 2.2
                      : period === 90
                        ? 0.65
                        : 1.15
                  }
                  className="cursor-pointer fill-primary stroke-white"
                  strokeWidth="0.7"
                  vectorEffect="non-scaling-stroke"
                  tabIndex={
                    index % Math.max(1, Math.floor(period / 7)) === 0 ||
                    index === period - 1
                      ? 0
                      : -1
                  }
                  onMouseEnter={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                  onClick={() => setActiveIndex(index)}
                >
                  <title>
                    {point.label}: {formatCurrency(point.value)}
                  </title>
                </circle>
              ))}
            </svg>

            <div className="flex justify-between text-[11px] text-muted">
              <span>{points[0].label}</span>
              <span>{points.at(-1)!.label}</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 divide-x divide-line rounded-xl border border-line">
            <div className="p-3 sm:p-4">
              <p className="text-[11px] text-muted">Minimum</p>
              <p className="mt-1 text-sm font-bold text-emerald-700 sm:text-base">
                {formatCurrency(minimum)}
              </p>
            </div>

            <div className="p-3 sm:p-4">
              <p className="text-[11px] text-muted">Ortalama</p>
              <p className="mt-1 text-sm font-bold text-primary sm:text-base">
                {formatCurrency(average)}
              </p>
            </div>

            <div className="p-3 sm:p-4">
              <p className="text-[11px] text-muted">Maksimum</p>
              <p className="mt-1 text-sm font-bold text-amber-700 sm:text-base">
                {formatCurrency(maximum)}
              </p>
            </div>
          </div>
        </>
      ) : (
        <p className="mt-6 text-sm text-muted">
          {status === 'loading'
            ? 'Fiyat geçmişi yükleniyor...'
            : status === 'error'
              ? 'Fiyat geçmişi alınamadı.'
              : 'Bu tarih aralığında fiyat kaydı bulunmuyor.'}
        </p>
      )}
    </section>
  )
}

function AlternativeOffer({ offer }: { offer: Product }) {
  return (
    <article className="rounded-xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-primary">{offer.seller}</p>
          <p className="mt-1 text-xs text-muted">
            Güncelleme: {offer.updatedAt}
            {isStale(offer) && <span className="block text-amber-700">Eski fiyat</span>}
            <span className="block">{paymentLabel(offer.paymentType)}</span>
          </p>
        </div>

        <p className="font-bold text-primary">
          {formatCurrency(offer.sellingPrice)}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
        <span className="text-xs text-muted">
          Prim: %{formatNumber(premiumPercentage(offer), 1)}
        </span>

        <Link
          to={`/urunler/${offer.id}`}
          className="text-xs font-bold text-gold-dark hover:text-primary"
        >
          Teklifi İncele
        </Link>
      </div>
    </article>
  )
}

export default function ProductDetailPage() {
  const { productId } = useParams()

  const product = PRODUCTS.find(
    item => item.id === Number(productId)
  )

  const { isSelected, canAdd, toggleCompare } = useComparison()

  if (!product) {
    return (
      <div className="min-h-screen bg-surface text-ink">
        <Header />

        <main className="page-container py-20 text-center">
          <h1 className="text-2xl font-bold text-primary">
            Ürün bulunamadı
          </h1>

          <p className="mt-3 text-sm text-muted">
            Aradığınız teklif kaldırılmış veya geçersiz olabilir.
          </p>

          <Link
            to="/urunler"
            className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white"
          >
            Ürünlere Dön
          </Link>
        </main>

        <Footer />
      </div>
    )
  }

  const theoretical = theoreticalValue(product)
  const premium = premiumAmount(product)
  const premiumRate = premiumPercentage(product)
  const anomalous = isAnomalous(product)
  const evaluated = anomalyEvaluated(product)
  const comparisonAdded = isSelected(product.id)

  const alternatives = PRODUCTS.filter(
    offer =>
      offer.id !== product.id &&
      offer.category === product.category &&
      offer.weight === product.weight &&
      offer.purity === product.purity &&
      offer.carat === product.carat &&
      offer.synthetic === product.synthetic &&
      offer.variant === product.variant
  )

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Header />

      <main>
        <ReferenceBar />

        <section className="border-b border-line bg-white">
          <div className="page-container py-7 sm:py-9">
            <nav
              className="flex flex-wrap items-center gap-2 text-xs text-muted"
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

              <span className="text-primary">{product.name}</span>
            </nav>
          </div>
        </section>

        <div className="page-container py-8 sm:py-10">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <Link
              to="/urunler"
              className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary hover:text-gold-dark"
            >
              <span aria-hidden="true">←</span>
              Ürünlere Dön
            </Link>

            <span className="w-fit rounded-md bg-accent-pale px-3 py-2 text-xs font-semibold text-gold-dark">
              Kaynak gözlemi
            </span>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.45fr_0.85fr]">
            <div className="space-y-6">
              <section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-8">
                <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-4">
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-accent">
                      {caratLabel(product.carat)}
                    </span>

                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-gold-dark">
                        {categoryLabel(product.category)}
                      </p>

                      <h1 className="mt-2 text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                        {product.name}
                      </h1>

                      <p className="mt-2 text-sm text-muted">
                        {product.seller}
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-xs text-muted">Satış fiyatı</p>

                    <p className="mt-1 text-3xl font-bold tracking-tight text-primary">
                      {formatCurrency(product.sellingPrice)}
                    </p>

                    <p className="mt-2 text-xs text-muted">
                      Son güncelleme: {product.updatedAt}
                      {isStale(product) && <span className="mt-1 block font-semibold text-amber-700">Fiyat 24 saatten eski</span>}
                      <span className="mt-1 block">{paymentLabel(product.paymentType)}</span>
                      {variantLabel(product.variant) && <span className="mt-1 block">{variantLabel(product.variant)}</span>}
                    </p>
                  </div>
                </div>

                <dl className="mt-7 grid grid-cols-2 gap-4 border-t border-line pt-6 sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-muted">Ağırlık</dt>
                    <dd className="mt-1 font-semibold text-primary">
                      {formatNumber(product.weight)} gr
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-muted">Ayar</dt>
                    <dd className="mt-1 font-semibold text-primary">
                      {caratLabel(product.carat)}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-muted">Saflık</dt>
                    <dd className="mt-1 font-semibold text-primary">
                      {purityLabel(product.purity)}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-muted">
                      Saf altın referansı
                    </dt>
                    <dd className="mt-1 font-semibold text-primary">
                      {formatCurrency(PURE_GOLD_REFERENCE_PRICE)} / gr
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-8">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-gold-dark">
                      Şeffaf Hesaplama
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-primary">
                      Değer ve prim analizi
                    </h2>
                  </div>

                  <p className="text-xs text-muted">
                    Tüm sonuçlar ortak altın değeri hesaplama formülünü kullanır.
                  </p>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-surface p-4">
                    <p className="text-xs text-muted">
                      Saf altın referansı
                    </p>
                    <p className="mt-2 text-lg font-bold text-primary">
                      {formatCurrency(PURE_GOLD_REFERENCE_PRICE)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-surface p-4">
                    <p className="text-xs text-muted">
                      Teorik altın değeri
                    </p>
                    <p className="mt-2 text-lg font-bold text-primary">
                      {formatCurrency(theoretical)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-accent-pale p-4">
                    <p className="text-xs text-gold-dark">Fiyat primi</p>

                    <p className="mt-2 text-lg font-bold text-gold-dark">
                      {premium >= 0 ? '+' : ''}
                      {formatCurrency(premium)}{' '}
                      <span className="text-sm">
                        (%{formatNumber(premiumRate, 1)})
                      </span>
                    </p>
                  </div>
                </div>

                <ol className="mt-7 space-y-4">
                  <li className="flex gap-4">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-accent">
                      1
                    </span>

                    <div>
                      <p className="text-sm font-semibold text-primary">
                        Saf altın miktarı
                      </p>

                      <p className="mt-1 text-xs leading-5 text-muted">
                        {formatNumber(product.weight)} gr × %
                        {formatNumber(product.purity * 100, 2)} saflık ={' '}
                        {formatNumber(product.weight * product.purity, 3)}{' '}
                        gr saf altın
                      </p>
                    </div>
                  </li>

                  <li className="flex gap-4">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-accent">
                      2
                    </span>

                    <div>
                      <p className="text-sm font-semibold text-primary">
                        Teorik altın değeri
                      </p>

                      <p className="mt-1 text-xs leading-5 text-muted">
                        {formatNumber(product.weight * product.purity, 3)}{' '}
                        gr × {formatCurrency(PURE_GOLD_REFERENCE_PRICE)} ={' '}
                        {formatCurrency(theoretical)}
                      </p>
                    </div>
                  </li>

                  <li className="flex gap-4">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-accent">
                      3
                    </span>

                    <div>
                      <p className="text-sm font-semibold text-primary">
                        Fiyat primi
                      </p>

                      <p className="mt-1 text-xs leading-5 text-muted">
                        {formatCurrency(product.sellingPrice)} −{' '}
                        {formatCurrency(theoretical)} ={' '}
                        {formatCurrency(premium)};{' '}
                        {formatCurrency(premium)} ÷{' '}
                        {formatCurrency(theoretical)} × 100 = %
                        {formatNumber(premiumRate, 1)}
                      </p>
                    </div>
                  </li>
                </ol>
              </section>

              <PriceChart product={product} />
            </div>

            <aside className="space-y-6">
              <section
                className={`rounded-2xl border p-5 shadow-card ${
                  anomalous
                    ? 'border-amber-200 bg-amber-50'
                    : evaluated
                      ? 'border-emerald-200 bg-emerald-50'
                      : 'border-line bg-white'
                }`}
              >
                <p
                  className={`text-xs font-bold uppercase tracking-widest ${
                    anomalous ? 'text-amber-800' : evaluated ? 'text-emerald-800' : 'text-muted'
                  }`}
                >
                  Fiyat Anomali Durumu
                </p>

                {evaluated && (
                  <p className="mt-2 text-xs text-muted">
                    {product.anomalyMethod === 'reference_deviation'
                      ? 'Yöntem: Referans fiyat sapma analizi'
                      : 'Yöntem: IQR, Robust Z-score ve Isolation Forest'}
                  </p>
                )}

                <h2 className="mt-2 font-bold text-primary">
                  {anomalous
                    ? 'İncelemeye değer fiyat farkı'
                    : evaluated ? 'Anomali bulunamadı' : 'Analiz bekleniyor'}
                </h2>

                <p className="mt-2 text-xs leading-5 text-muted">
                  {anomalous
                    ? 'Bu teklif anomali analizi tarafından işaretlendi. Bu işaret yalnızca ek inceleme önerir; hata, yanıltma veya usulsüzlük kanıtı değildir.'
                    : evaluated ? 'Bu teklif uygulanan fiyat kontrolünde anomali olarak işaretlenmedi. Bu durum fiyatın uygunluğunu garanti etmez.' : 'Güncel fiyat bilgileriyle analiz tamamlandığında sonuç burada gösterilecektir.'}
                </p>
              </section>

              <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
                <p className="text-xs font-bold uppercase tracking-widest text-gold-dark">
                  Satıcı Bilgisi
                </p>

                <h2 className="mt-2 text-lg font-bold text-primary">
                  {product.seller}
                </h2>

                <dl className="mt-5 space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Konum</dt>
                    <dd className="font-semibold text-primary">
                      {product.address || 'Belirtilmemiş'}
                    </dd>
                  </div>

                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Platforma katılım</dt>
                    <dd className="font-semibold text-primary">
                      Belirtilmemiş
                    </dd>
                  </div>

                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Fiyat güncelleme</dt>
                    <dd className="text-right font-semibold text-primary">
                      {product.updatedAt}
                    </dd>
                  </div>
                </dl>

                <p className="mt-5 border-t border-line pt-4 text-[11px] leading-5 text-muted">
                  Satıcı bilgileri kaynak veya mağaza beyanına dayanır.
                  {product.sourceUrl && <a className="block font-bold" href={product.sourceUrl} target="_blank" rel="noopener noreferrer">Satıcıda ürünü incele</a>}
                  {product.phone && <a className="block" href={`tel:${product.phone}`}>{product.phone}</a>}
                  {product.whatsapp && <a className="block" href={`https://wa.me/${product.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                  {product.address && <span className="block">{product.address}</span>}
                </p>
              </section>

              <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
                <h2 className="font-bold text-primary">
                  Karar listenize ekleyin
                </h2>

                <p className="mt-2 text-xs leading-5 text-muted">
                  Bu teklifi aynı özellikteki diğer teklifler ile
                  karşılaştırabilirsiniz.
                </p>

                <button
                  disabled={!canAdd(product)}
                  onClick={() => toggleCompare(product)}
                  className={`mt-4 w-full rounded-xl px-4 py-3 text-sm font-semibold ${
                    comparisonAdded
                      ? 'bg-accent text-primary'
                      : 'bg-primary text-white hover:bg-primary-soft'
                  }`}
                >
                  {comparisonAdded
                    ? 'Karşılaştırmadan Çıkar'
                    : canAdd(product)
                      ? 'Karşılaştırmaya Ekle'
                      : 'Karşılaştırma seçimine uygun değil'}
                </button>

                <Link
                  to="/karsilastirma"
                  className="mt-2 block w-full rounded-xl border border-line px-4 py-3 text-center text-sm font-semibold text-primary hover:border-accent"
                >
                  Karşılaştırmaya Git
                </Link>
              </section>
            </aside>
          </div>

          <section className="mt-8">
            <div className="mb-5">
              <p className="text-xs font-bold uppercase tracking-widest text-gold-dark">
                Alternatif Teklifler
              </p>

              <h2 className="mt-2 text-2xl font-bold text-primary">
                Aynı ürün için diğer satıcılar
              </h2>
            </div>

            {alternatives.length ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {alternatives.map(offer => (
                  <AlternativeOffer key={offer.id} offer={offer} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-line bg-white p-6 text-sm text-muted">
                Aynı özelliklere ve veri türüne sahip başka teklif bulunmuyor.
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  )
}