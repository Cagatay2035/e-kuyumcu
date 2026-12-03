import { cleanSellerName, paymentLabel } from '../data/products'
import { useState, useEffect, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api'
import { useComparison } from '../context/ComparisonContext'
import { useAuth } from '../context/AuthContext'

const btn = 'rounded-xl bg-primary px-4 py-3 text-white font-semibold disabled:opacity-50'
const field = 'rounded-xl border border-line bg-white p-3 w-full'

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

function Frame({ title, children }: { title: string; children: ReactNode }) {
  const { user, logout, loading } = useAuth()
  const nav = useNavigate()

  return (
    <main className="min-h-screen bg-surface p-6 text-primary">
      <div className="mx-auto max-w-5xl space-y-5">
        <nav className="flex flex-wrap items-center gap-4 text-sm font-semibold">
          <Link to="/">Ana Sayfa</Link>
          <Link to="/urunler">Ürünler</Link>
          <Link to="/karsilastirma">Karşılaştırma</Link>

          {!loading && (
            user ? (
              <>
                {user.role === 'seller' && (
                  <Link to="/satici">Satıcı Paneli</Link>
                )}

                {user.role === 'admin' && (
                  <Link to="/yonetici">Yönetici Paneli</Link>
                )}

                <span className="text-muted">{user.email}</span>

                <button
                  onClick={() => {
                    logout()
                    nav('/giris')
                  }}
                >
                  Çıkış Yap
                </button>
              </>
            ) : (
              <Link to="/giris">Giriş Yap</Link>
            )
          )}
        </nav>

        <h1 className="text-3xl font-bold">{title}</h1>

        <Link to="/" className="inline-flex items-center gap-2.5" aria-label="E-Kuyumcu ana sayfa">
          <img src="/ekuyumcu-logo.svg" alt="" className="size-10 shrink-0 rounded-xl" aria-hidden="true" />
          <span className="text-xl font-bold tracking-tight text-primary">E-Kuyumcu</span>
        </Link>

        {children}
      </div>
    </main>
  )
}

export function AuthPage() {
  const [register, setRegister] = useState(false)
  const [email, E] = useState('')
  const [password, P] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [role, R] = useState('buyer')
  const [name, N] = useState('')
  const [error, S] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { login, logout, user, loading } = useAuth()
  const nav = useNavigate()

  async function submit(e: FormEvent) {
    e.preventDefault()
    S('')

    if (register && (!firstName.trim() || !lastName.trim())) {
      S('Ad ve soyad zorunludur.')
      return
    }

    if (register && role === 'seller' && !name.trim()) {
      S('Mağaza adı zorunludur.')
      return
    }

    setSubmitting(true)

    try {
      const d = await api(
        register ? '/register' : '/login',
        'POST',
        {
          email: email.trim(),
          password,
          ...(register ? {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            role,
            name: name.trim()
          } : {})
        }
      )

      const currentUser = await login(d.token)

      nav(
        currentUser.role === 'admin'
          ? '/yonetici'
          : currentUser.role === 'seller'
            ? '/satici'
            : '/urunler'
      )
    } catch (e) {
      S(errorMessage(e))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <Frame title="Hesap">
        <p>Oturum kontrol ediliyor...</p>
      </Frame>
    )
  }

  if (user) {
    return (
      <Frame title="Hesabım">
        <div className="max-w-md space-y-4 rounded-2xl bg-white p-6">

          <div>
            <p className="text-sm text-muted">Ad</p>
            <p className="font-semibold">
              {user.first_name || 'Belirtilmemiş'}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted">Soyad</p>
            <p className="font-semibold">
              {user.last_name || 'Belirtilmemiş'}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted">E-posta adresi</p>
            <p className="font-semibold">{user.email}</p>
          </div>

          <div>
            <p className="text-sm text-muted">Hesap türü</p>
            <p className="font-semibold">
              {user.role === 'admin'
                ? 'Yönetici'
                : user.role === 'seller'
                  ? 'Satıcı'
                  : 'Alıcı'}
            </p>
          </div>

          <Link
            className={`${btn} block text-center`}
            to={
              user.role === 'admin'
                ? '/yonetici'
                : user.role === 'seller'
                  ? '/satici'
                  : '/urunler'
            }
          >
            {user.role === 'buyer'
              ? 'Ürünleri İncele'
              : 'Panele Git'}
          </Link>

          <button
            className="w-full rounded-xl border border-line px-4 py-3 font-semibold"
            onClick={() => {
              logout()
              S('')
              P('')
              setRegister(false)
            }}
          >
            Çıkış Yap
          </button>
        </div>
      </Frame>
    )
  }

  return (
    <Frame title={register ? 'Kayıt Ol' : 'Giriş Yap'}>
      <form
        onSubmit={submit}
        className="max-w-md space-y-4 rounded-2xl bg-white p-6"
      >
        {register && (
          <div className="grid grid-cols-2 gap-3">
            <input
              className={field}
              type="text"
              placeholder="Ad"
              aria-label="Ad"
              autoComplete="given-name"
              maxLength={80}
              required
              value={firstName}
              onChange={e => setFirstName(e.target.value)}
            />

            <input
              className={field}
              type="text"
              placeholder="Soyad"
              aria-label="Soyad"
              autoComplete="family-name"
              maxLength={80}
              required
              value={lastName}
              onChange={e => setLastName(e.target.value)}
            />
          </div>
        )}

        <input
          className={field}
          type="email"
          placeholder="E-posta"
          aria-label="E-posta"
          autoComplete="email"
          maxLength={254}
          required
          value={email}
          onChange={e => E(e.target.value)}
        />

        <input
          className={field}
          type="password"
          minLength={8}
          maxLength={128}
          required
          placeholder="Parola"
          aria-label="Parola"
          autoComplete={register ? 'new-password' : 'current-password'}
          value={password}
          onChange={e => P(e.target.value)}
        />

        {register && (
          <>
            <select
              className={field}
              aria-label="Hesap türü"
              value={role}
              onChange={e => R(e.target.value)}
            >
              <option value="buyer">Alıcı</option>
              <option value="seller">Satıcı</option>
            </select>

            {role === 'seller' && (
              <input
                className={field}
                required
                maxLength={120}
                placeholder="Mağaza adı"
                aria-label="Mağaza adı"
                value={name}
                onChange={e => N(e.target.value)}
              />
            )}
          </>
        )}

        <button className={btn} disabled={submitting}>
          {submitting
            ? 'İşlem yapılıyor...'
            : register
              ? 'Kayıt Ol'
              : 'Giriş Yap'}
        </button>

        <button
          type="button"
          className="block underline"
          onClick={() => {
            setRegister(!register)
            S('')
          }}
        >
          {register ? 'Giriş yap' : 'Yeni hesap oluştur'}
        </button>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
      </form>
    </Frame>
  )
}

export function SellerPage() {
  const [data, D] = useState<any>(null)
  const [catalog, C] = useState<any[]>([])
  const [error, E] = useState('')
  const [name, N] = useState('')
  const [after, A] = useState('')
  const [phone, setPhone] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [address, setAddress] = useState('')
  const [url, setUrl] = useState('')
  const [product, P] = useState('')
  const [price, V] = useState('')

  async function load() {
    try {
      const d = await api('/seller')
      D(d)
      N(d.profile.name)
      A(d.profile.after_sales || '')
      setPhone(d.profile.phone || '')
      setWhatsapp(d.profile.whatsapp || '')
      setAddress(d.profile.address || '')

      const c = await api('/catalog')
      C(c)
      P(x => x || String(c[0]?.id || ''))
    } catch (e) {
      E(errorMessage(e))
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function action(path: string, body: unknown) {
    try {
      await api(path, 'PUT', body)
      await load()
      E('Kaydedildi')
    } catch (e) {
      E(errorMessage(e))
    }
  }

  return (
    <Frame title="Satıcı Paneli">
      <p role="status">{error}</p>

      {data && (
        <>
          <form
            className="bg-white rounded-2xl p-5 space-y-3"
            onSubmit={e => {
              e.preventDefault()
              action('/seller/profile', {
                name,
                after_sales: after, phone, whatsapp, address
              })
            }}
          >
            <h2 className="font-bold">
              Profil · {data.profile.verified
                ? 'Doğrulandı'
                : 'Onay bekliyor'}
            </h2>

            <input
              className={field}
              value={name}
              required
              onChange={e => N(e.target.value)}
            />

            <textarea
              className={field}
              placeholder="İade ve satış sonrası hizmet"
              value={after}
              onChange={e => A(e.target.value)}
            />

            <input className={field} placeholder="Telefon" value={phone} onChange={e=>setPhone(e.target.value)}/>
            <input className={field} placeholder="WhatsApp" value={whatsapp} onChange={e=>setWhatsapp(e.target.value)}/>
            <input className={field} placeholder="Adres" value={address} onChange={e=>setAddress(e.target.value)}/>
            <button className={btn}>Profili Kaydet</button>
          </form>

          <form
            className="bg-white rounded-2xl p-5 space-y-3"
            onSubmit={e => {
              e.preventDefault()

              action('/seller/offer', {
                product_id: Number(product),
                price: Number(price),
                active: true, source_url: url || null
              })
            }}
          >
            <h2 className="font-bold">
              Teklif ekle / fiyat güncelle
            </h2>

            <select
              className={field}
              value={product}
              onChange={e => P(e.target.value)}
            >
              {catalog.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <input
              className={field}
              type="number"
              min="0.01"
              step="0.01"
              required
              placeholder="Fiyat (TL)"
              value={price}
              onChange={e => V(e.target.value)}
            />

            <input className={field} type="url" placeholder="Ürün satış bağlantısı" value={url} onChange={e=>setUrl(e.target.value)}/>
            <button className={btn}>Kaydet</button>
          </form>

          {data.offers.map((o: any) => (
            <div
              key={o.id}
              className="bg-white rounded-xl p-4 flex flex-wrap items-center gap-4"
            >
              <span>
                {o.name} · {o.price} TL · {o.active
                  ? 'Aktif'
                  : 'Pasif'}
              </span>

              <button
                className={btn}
                onClick={() => {
                  P(String(o.product_id))
                  V(String(o.price))
                  setUrl(o.source_url || "")
                }}
              >
                Düzenle
              </button>

              <button
                className={btn}
                onClick={() =>
                  action('/seller/offer', {
                    product_id: o.product_id,
                    price: Number(o.price),
                    active: !o.active
                  })
                }
              >
                {o.active ? 'Pasifleştir' : 'Etkinleştir'}
              </button>
            </div>
          ))}
        </>
      )}
    </Frame>
  )
}

export function AdminPage() {
  const [data, D] = useState<any>(null)
  const [error, E] = useState('')

  async function load() {
    try {
      D(await api('/admin'))
    } catch (e) {
      E(errorMessage(e))
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function action(path: string) {
    try {
      await api(path, 'PUT')
      await load()
    } catch (e) {
      E(errorMessage(e))
    }
  }

  return (
    <Frame title="Yönetici Paneli">
      <p role="alert">{error}</p>

      {data && (
        <>
          <p>
            {data.sellers.length} satıcı · {data.offers.length} teklif
          </p>

          <h2 className="font-bold">Satıcı doğrulama</h2>

          {data.sellers.map((s: any) => (
            <div
              className="bg-white p-4 rounded-xl flex flex-wrap gap-4 items-center"
              key={s.id}
            >
              <span>
                {s.name} · {s.after_sales || 'Hizmet bilgisi eksik'}
              </span>

              <button
                className={btn}
                onClick={() =>
                  action(`/admin/seller/${s.id}?verified=${!s.verified}`)
                }
              >
                {s.verified ? 'Onayı kaldır' : 'Doğrula'}
              </button>
            </div>
          ))}

          <h2 className="font-bold">İlan denetimi</h2>

          {data.offers.map((o: any) => (
            <div
              className="bg-white p-4 rounded-xl flex flex-wrap gap-4 items-center"
              key={o.id}
            >
              <span>
                {o.name} · {o.seller} · {o.price} TL · {o.admin_hidden ? 'Gizli' : o.active ? 'Yayında' : 'Pasif'} ·{' '}
                {o.reviewed ? 'İncelendi' : 'İncelenmedi'}
              </span>

              <button
                className={btn}
                onClick={() =>
                  action(`/admin/offer/${o.id}?active=true`)
                }
              >
                Onayla
              </button>

              <button
                className={btn}
                onClick={() =>
                  action(`/admin/offer/${o.id}?active=false`)
                }
              >
                Gizle
              </button>
            </div>
          ))}
        </>
      )}
    </Frame>
  )
}

export function DecisionPage() {
  const { selectedProducts } = useComparison()
  const [weights, W] = useState([4, 2, 3, 1])
  const [result, R] = useState<any>(null)
  const [error, E] = useState('')

  const names = [
    'Satış fiyatı',
    'Güncellik',
    'Satıcı doğrulanabilirliği',
    'Satış sonrası hizmet'
  ]

  async function calculate() {
    try {
      E('')

      R(await api('/rank', 'POST', {
        ids: selectedProducts.map(p => p.id),
        pairwise: weights.map(a => weights.map(b => a / b))
      }))
    } catch (e) {
      R(null)
      E(errorMessage(e))
    }
  }

  return (
    <Frame title="Karar Destek Sistemi">
      <div className="rounded-2xl bg-white p-6 space-y-4">
        <p>
          Seçilen teklifler:{' '}
          {selectedProducts.map(p => p.seller).join(', ') || 'Yok'}
        </p>

        <p>
          Fiyat ve fiyat primi çift sayılmaması için yalnızca satış
          fiyatı kullanılır. Başlangıç ağırlıkları örnektir.
        </p>

        {names.map((n, i) => (
          <label className="block" key={n}>
            {n}: {weights[i]}

            <input
              className="block w-full accent-primary"
              type="range"
              min="1"
              max="9"
              value={weights[i]}
              onChange={e => {
                W(w => w.map((v, j) =>
                  j === i ? Number(e.target.value) : v
                ))

                R(null)
              }}
            />
          </label>
        ))}

        <button
          className={btn}
          disabled={selectedProducts.length < 2}
          onClick={calculate}
        >
          AHP ve TOPSIS ile sırala
        </button>

        <p role="alert">{error}</p>

        {result && (
          <>
            <div className="rounded-xl border border-line bg-surface p-4 space-y-2">
              <h2 className="text-xl font-bold">
                Karar Destek Sonuçları
              </h2>
              <p className="text-xs text-muted">TOPSIS puanı seçilen teklifler arasındaki göreli yakınlığı gösterir; güvenilirlik yüzdesi değildir.</p>
              {result.warnings?.some((warning: string) => warning.startsWith('Ürün özellikleri farklıdır.')) && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-sm font-semibold text-emerald-800">
                    Normalize edilmiş fiyat karşılaştırması
                  </p>
                  <p className="mt-1 text-xs leading-5 text-emerald-700">
                    Ayar, ağırlık ve saflık farklılıkları saf gram maliyeti üzerinden hesaba katılmıştır.
                  </p>
                </div>
              )}

              {result.warnings?.some((warning: string) => !warning.startsWith('Ürün özellikleri farklıdır.')) && (
                <div className="rounded-lg border border-line bg-white p-3 space-y-2">
                  <p className="text-sm font-semibold text-primary">
                    Değerlendirme kapsamı
                  </p>
                  {result.warnings
                    .filter((warning: string) => !warning.startsWith('Ürün özellikleri farklıdır.'))
                    .map((warning: string) => (
                      <p key={warning} className="text-xs leading-5 text-muted">
                        {warning}
                      </p>
                    ))}
                </div>
              )}

              {result.provisional && (
                <p className="text-xs leading-5 text-muted">
                  Sonuçlar mevcut bilgiler üzerinden oluşturulmuş olup ön değerlendirme niteliğindedir.
                </p>
              )}
            </div>
            <p>
              Tutarlılık oranı: {result.consistency_ratio.toFixed(4)}
            </p>

            <p>
              Ağırlıklar:{' '}
              {result.weights.map((w: number) =>
                `%${(w * 100).toFixed(1)}`
              ).join(' / ')}
            </p>

            {result.ranking.map((r: any, i: number) => (
              <div key={r.id} className="rounded-xl border border-line p-4 space-y-2">
                <div className="flex justify-between gap-4">
                  <h3 className="font-bold">{i + 1}. {cleanSellerName(r.seller)}</h3>
                  <span className="font-bold">
                    TOPSIS: {Number(r.score).toFixed(3)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
                  <div className="h-full bg-primary" style={{width: `${r.score * 100}%`}} />
                </div>
                <p>{Number(r.price).toLocaleString('tr-TR')} TL</p>
                <p className="text-xs text-muted">{paymentLabel(r.payment_type)}</p>
                <p className="text-sm text-muted">
                  {r.verified ? 'Doğrulanmış satıcı' : 'Doğrulanmamış satıcı'}
                </p>
                <div className="flex flex-wrap gap-4">
                  {r.source_url && (
                    <a className="underline font-semibold" href={r.source_url} target="_blank" rel="noopener noreferrer">
                      Ürüne Git
                    </a>
                  )}
                  {r.phone && <a href={`tel:${r.phone}`}>Telefon</a>}
                  {r.whatsapp && (
                    <a href={`https://wa.me/${r.whatsapp}`} target="_blank" rel="noopener noreferrer">
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>
            ))}

            <p>
              Uygun olmayan teklifler:{' '}
              {result.excluded.join(', ') || 'Yok'}
            </p>
          </>
        )}
      </div>
    </Frame>
  )
}
