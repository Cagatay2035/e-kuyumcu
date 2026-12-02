import { useAuth } from './context/AuthContext'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import {
  DEMO_UPDATED_AT,
  PRODUCTS,
  PURE_GOLD_REFERENCE_PRICE,
  type Product,
  caratLabel,
  categoryLabel,
  isStale,
  paymentLabel,
  formatCurrency,
  formatNumber,
  premiumAmount,
  premiumPercentage,
  theoreticalValue,
} from './data/products'

const categories = [
  { name: 'Gram Altın', weight: '1 gr', icon: 'G' },
  { name: 'Çeyrek Altın', weight: '1,75 gr', icon: 'Ç' },
  { name: 'Yarım Altın', weight: '3,50 gr', icon: 'Y' },
  { name: 'Tam Altın', weight: '7,00 gr', icon: 'T' },
  { name: 'Düz Bilezik', weight: '22 ayar', icon: 'B' },
]

function Icon({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center justify-center ${className}`} aria-hidden="true">
      {children}
    </span>
  )
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-5" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  )
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-4" stroke="currentColor" strokeWidth="2">
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="E-Kuyumcu ana sayfa">
      <span className={`relative flex size-10 items-center justify-center rounded-xl text-accent ${inverse ? 'bg-white/10' : 'bg-primary'}`}>
        <svg viewBox="0 0 32 32" fill="none" className="size-6" aria-hidden="true">
          <path d="M8 11.5 16 7l8 4.5v9L16 25l-8-4.5v-9Z" stroke="currentColor" strokeWidth="1.8" />
          <path d="m8.5 11.7 7.5 4.1 7.5-4.1M16 15.8V25" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </span>
      <span className={`text-xl font-bold tracking-tight ${inverse ? 'text-white' : 'text-primary'}`}>E-Kuyumcu</span>
    </Link>
  )
}

export function Header() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading, logout } = useAuth()

  const links = [
    { label: 'Ana Sayfa', to: '/' },
    { label: 'Ürünler', to: '/urunler' },
    { label: 'Karşılaştırma', to: '/karsilastirma' },
  ]

  const accountLabel = user?.role === 'admin'
    ? 'Yönetici Paneli'
    : user?.role === 'seller'
      ? 'Satıcı Paneli'
      : user
        ? 'Hesabım'
        : 'Giriş Yap'

  const accountPath = user?.role === 'admin'
    ? '/yonetici'
    : user?.role === 'seller'
      ? '/satici'
      : '/giris'

  function handleLogout() {
    logout()
    setOpen(false)
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur">
      <div className="page-container flex h-20 items-center justify-between">
        <Logo />

        <nav className="hidden items-center gap-8 md:flex" aria-label="Ana menü">
          {links.map((link, index) => (
            <Link
              key={link.label}
              to={link.to}
              className={`nav-link ${(index === 0 ? location.pathname === '/' : location.pathname === '/urunler' && index === 1) ? 'active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {!loading && (
            <>
              <Link
                to={accountPath}
                className="rounded-xl border border-primary px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
              >
                {accountLabel}
              </Link>

              {user && (
                <button
                  onClick={handleLogout}
                  className="rounded-xl px-3 py-2.5 text-sm font-semibold text-muted transition-colors hover:bg-surface hover:text-primary"
                >
                  Çıkış Yap
                </button>
              )}
            </>
          )}
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="flex size-10 items-center justify-center rounded-lg border border-line text-primary md:hidden"
          aria-expanded={open}
          aria-label="Menüyü aç veya kapat"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
            {open
              ? <path d="m6 6 12 12M18 6 6 18" />
              : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <nav className="border-t border-line bg-white px-5 py-4 md:hidden" aria-label="Mobil menü">
          {links.map(link => (
            <Link
              key={link.label}
              to={link.to}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-3 font-medium text-ink hover:bg-surface"
            >
              {link.label}
            </Link>
          ))}

          {!loading && (
            <>
              <Link
                to={accountPath}
                onClick={() => setOpen(false)}
                className="mt-2 block rounded-lg bg-primary px-3 py-3 text-center font-semibold text-white"
              >
                {accountLabel}
              </Link>

              {user && (
                <button
                  onClick={handleLogout}
                  className="mt-2 block w-full rounded-lg border border-line px-3 py-3 text-center font-semibold text-primary"
                >
                  Çıkış Yap
                </button>
              )}
            </>
          )}
        </nav>
      )}
    </header>
  )
}

export function ReferenceBar() {
  return (
    <section className="bg-primary text-white" aria-label="Altın referans fiyatı">
      <div className="page-container flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/70">
            <span className="size-2 rounded-full bg-accent" />
            Referans Altın Fiyatı
          </span>
          <span className="text-lg font-bold">{formatCurrency(PURE_GOLD_REFERENCE_PRICE)} <span className="text-sm font-medium text-white/60">/ gram saf altın</span></span>
          <span className="rounded-md bg-accent/15 px-2 py-1 text-xs font-semibold text-accent">Kaynak gözlemi</span>
        </div>
        <p className="text-xs text-white/60">Son güncelleme: {DEMO_UPDATED_AT}</p>
      </div>
    </section>
  )
}

function Hero({ query, setQuery }: { query: string; setQuery: (value: string) => void }) {
  const navigate = useNavigate()
  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    navigate(`/urunler${query.trim() ? `?arama=${encodeURIComponent(query.trim())}` : ''}`)
  }
  return (
    <section id="ana-sayfa" className="relative overflow-hidden bg-hero">
      <div className="page-container relative z-10 py-12 text-center sm:py-16">
        <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/8 px-3 py-1.5 text-xs font-semibold text-gold-dark">
          <Icon className="size-4">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 2.5 12 7l4.8.5-3.6 3.2 1 4.8-4.2-2.4-4.2 2.4 1-4.8-3.6-3.2L8 7l2-4.5Z" /></svg>
          </Icon>
          Şeffaf karşılaştırma, daha bilinçli karar
        </div>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight text-primary sm:text-6xl">
          Altın Alırken <span className="text-gold-dark">Bilinçli Karar Verin</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg">
          Farklı kuyumcuların fiyatlarını karşılaştırın, teorik altın değerini görün ve ihtiyacınıza en uygun seçeneği güvenle değerlendirin.
        </p>
        <form onSubmit={submitSearch} className="mx-auto mt-7 flex max-w-2xl items-center rounded-2xl border border-line bg-white p-2 shadow-search focus-within:border-accent">
          <Icon className="ml-3 text-muted"><SearchIcon /></Icon>
          <input value={query} onChange={(event) => setQuery(event.target.value)} className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-ink outline-none placeholder:text-muted" placeholder="Ürün veya kuyumcu ara..." aria-label="Ürün veya kuyumcu ara" />
          <button type="submit" className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-soft">Ara</button>
        </form>
        <p className="mt-3 text-xs text-muted">Örnek: Gram Altın, Çeyrek Altın, kuyumcu adı</p>
      </div>
    </section>
  )
}

function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-gold-dark">{eyebrow}</p>
        <h2 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">{title}</h2>
      </div>
      <p className="max-w-lg text-sm leading-6 text-muted">{description}</p>
    </div>
  )
}

function Categories({ selected, setSelected }: { selected: string; setSelected: (value: string) => void }) {
  const navigate = useNavigate()
  return (
    <section id="ürünler" className="page-container py-16 sm:py-20">
      <SectionHeading eyebrow="Kategoriler" title="Altın türünü seçin" description="İlgilendiğiniz ürün grubunu seçerek karşılaştırma sonuçlarını daraltın." />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {categories.map((category) => {
          const active = category.name === selected
          return (
            <button key={categoryLabel(category.name)} onClick={() => {
              setSelected(category.name)
              navigate(`/urunler?kategori=${encodeURIComponent(category.name)}`)
            }} className={`group rounded-2xl border p-5 text-left transition-all ${active ? 'border-accent bg-accent-pale shadow-sm' : 'border-line bg-white hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-card'}`}>
              <span className={`mb-5 flex size-11 items-center justify-center rounded-full border font-serif text-lg font-bold ${active ? 'border-accent bg-accent text-primary' : 'border-accent/30 bg-accent-pale text-gold-dark'}`}>{category.icon}</span>
              <span className="block font-semibold text-primary">{categoryLabel(category.name)}</span>
              <span className="mt-1 block text-xs text-muted">{category.weight}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function ProductCard({ product, best }: { product: Product; best?: boolean }) {
  const theoretical = theoreticalValue(product)
  const premium = premiumAmount(product)
  const premiumRate = premiumPercentage(product)
  return (
    <article className={`relative rounded-2xl border bg-white p-5 shadow-card sm:p-6 ${best ? 'border-accent' : 'border-line'}`}>
      {best && <span className="absolute right-5 top-0 -translate-y-1/2 rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-primary">En düşük prim</span>}
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-accent">{caratLabel(product.carat)}</span>
        <div>
          <h3 className="font-bold text-primary">{product.name}</h3>
          <p className="mt-1 text-sm text-muted">{product.seller}</p>
        </div>
      </div>
      <div className="my-5 border-y border-line py-5">
        <p className="text-xs font-medium text-muted">Satış fiyatı</p>
        <p className="mt-1 text-2xl font-bold tracking-tight text-primary">{formatCurrency(product.sellingPrice)}</p>
      </div>
      <dl className="space-y-3 text-sm">
        <div className="flex items-center justify-between"><dt className="text-muted">Ağırlık / ayar</dt><dd className="font-semibold text-ink">{formatNumber(product.weight)} gr / {caratLabel(product.carat)}</dd></div>
        <div className="flex items-center justify-between"><dt className="text-muted">Teorik altın değeri</dt><dd className="font-semibold text-ink">{formatCurrency(theoretical)}</dd></div>
        <div className="flex items-center justify-between"><dt className="text-muted">Fiyat primi</dt><dd className="font-semibold text-gold-dark">{premium >= 0 ? '+' : ''}{formatCurrency(premium)} <span className="text-xs">(%{formatNumber(premiumRate, 1)})</span></dd></div>
      </dl>
      <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
        <span className="text-xs text-muted">Güncelleme: {product.updatedAt}
          {isStale(product) && <span className="block text-amber-700">Eski fiyat</span>}
          <span className="block">{paymentLabel(product.paymentType)}</span>
        </span>
        <Link to={`/urunler/${product.id}`} className="flex items-center gap-1 text-xs font-bold text-primary hover:text-gold-dark">Detayları Gör <ArrowIcon /></Link>
      </div>
    </article>
  )
}

function Comparison() {
  const featuredProducts = PRODUCTS.filter(product => !isStale(product)).slice(0, 3)

  return (
    <section id="karşılaştırma" className="bg-white py-16 sm:py-20">
      <div className="page-container">
        <SectionHeading eyebrow="Fiyat Karşılaştırması" title="Güncel teklifler" description="Kaynaklardan alınan son fiyat gözlemleri." />
        <div className="mb-6 flex items-center justify-between rounded-xl border border-accent/25 bg-accent-pale px-4 py-3 text-xs text-gold-dark">
          <span><strong>Bilgi:</strong> Aşağıdaki fiyatlar yatırım veya satın alma tavsiyesi niteliği taşımaz.</span>
          <span className="hidden font-semibold sm:block">{featuredProducts.length} sonuç</span>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featuredProducts.map((product) => <ProductCard key={product.id} product={product} best={false} />)}
        </div>
      </div>
    </section>
  )
}

function MarketOverview() {
  const gramOffers = PRODUCTS.filter((item) => item.category === 'Gram Altın')
  const stats = [
    { label: 'Minimum fiyat', value: formatCurrency(Math.min(...gramOffers.map((item) => item.sellingPrice))), note: 'En düşük gözlem', color: 'text-emerald-700' },
    { label: 'Ortalama fiyat', value: formatCurrency(gramOffers.reduce((total, item) => total + item.sellingPrice, 0) / gramOffers.length), note: `${gramOffers.length} teklif`, color: 'text-primary' },
    { label: 'Maksimum fiyat', value: formatCurrency(Math.max(...gramOffers.map((item) => item.sellingPrice))), note: 'En yüksek gözlem', color: 'text-amber-700' },
  ]
  return (
    <section className="page-container py-16 sm:py-20">
      <SectionHeading eyebrow="Piyasa Özeti" title="Gram altın fiyat dağılımı" description="Satıcı verileri arasındaki fiyat aralığını tek bakışta değerlendirin." />
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        <div className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {stats.map((stat) => (
            <div key={stat.label} className="p-6 sm:p-8">
              <p className="text-sm font-medium text-muted">{stat.label}</p>
              <p className={`mt-2 text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="mt-2 text-xs text-muted">{stat.note}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-line bg-surface px-6 py-3 text-xs text-muted">Kaynak gözlemi • {DEMO_UPDATED_AT} itibarıyla</div>
      </div>
    </section>
  )
}

function Information() {
  const items = [
    { number: '01', title: 'Teorik altın değeri', text: 'Ürünün içerdiği saf altın miktarı; referans gram fiyatı, ağırlık ve ayar bilgisi birlikte değerlendirilerek hesaplanır.' },
    { number: '02', title: 'Fiyat primi', text: 'Satış fiyatı ile teorik altın değeri arasındaki farktır. İşçilik, marka ve satıcı maliyetleri bu farka dahil olabilir.' },
    { number: '03', title: 'Karar desteği', text: 'Fiyat, prim oranı, güncellik ve satıcı bilgisi gibi birden fazla ölçütü birlikte görerek seçenekleri daha şeffaf değerlendirebilirsiniz.' },
  ]
  return (
    <section id="bilgi" className="bg-primary py-16 text-white sm:py-20">
      <div className="page-container">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-accent">Nasıl Çalışır?</p>
            <h2 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Rakamların arkasındaki değeri anlayın.</h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-white/65">E-Kuyumcu bir satış platformu değildir. Verileri anlaşılır hale getirerek karşılaştırma ve karar sürecinize yardımcı olur.</p>
          </div>
          <div className="divide-y divide-white/10">
            {items.map((item) => (
              <div key={item.number} className="grid gap-3 py-6 first:pt-0 sm:grid-cols-[3rem_1fr_2fr] sm:gap-5">
                <span className="font-serif text-xl text-accent">{item.number}</span>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-sm leading-6 text-white/60">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="bg-primary-dark text-white">
      <div className="page-container grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo inverse />
          <p className="mt-5 max-w-sm text-sm leading-6 text-white/55">Altın fiyatlarını şeffaf biçimde karşılaştırmanıza yardımcı olan bağımsız karar destek platformu.</p>
        </div>
        <div><h3 className="text-sm font-semibold">Platform</h3><div className="mt-4 space-y-3 text-sm text-white/55"><a className="block hover:text-accent" href="#ürünler">Ürünler</a><a className="block hover:text-accent" href="#karşılaştırma">Karşılaştırma</a><a className="block hover:text-accent" href="#bilgi">Karar Destek</a></div></div>
        <div><h3 className="text-sm font-semibold">Kurumsal</h3><div className="mt-4 space-y-3 text-sm text-white/55"><a className="block hover:text-accent" href="#">Hakkımızda</a><a className="block hover:text-accent" href="#">İletişim</a><a className="block hover:text-accent" href="#">Sık Sorulanlar</a></div></div>
        <div><h3 className="text-sm font-semibold">Yasal</h3><div className="mt-4 space-y-3 text-sm text-white/55"><a className="block hover:text-accent" href="#">Kullanım Koşulları</a><a className="block hover:text-accent" href="#">Gizlilik Politikası</a><a className="block hover:text-accent" href="#">Veri Politikası</a></div></div>
      </div>
      <div className="border-t border-white/10">
        <div className="page-container flex flex-col gap-2 py-5 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 E-Kuyumcu. Tüm hakları saklıdır.</p>
          <p>Buradaki bilgiler yatırım tavsiyesi değildir.</p>
        </div>
      </div>
    </footer>
  )
}

export default function HomePage() {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Header />
      <main>
        <ReferenceBar />
        <Hero query={query} setQuery={setQuery} />
        <Categories selected={selected} setSelected={setSelected} />
        <Comparison />
        <MarketOverview />
        <Information />
      </main>
      <Footer />
    </div>
  )
}

