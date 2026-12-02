CREATE TABLE IF NOT EXISTS users (
 id BIGSERIAL PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
 first_name TEXT, last_name TEXT,
 role TEXT NOT NULL CHECK (role IN ('buyer','seller','admin')), created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sellers (
 id BIGSERIAL PRIMARY KEY, user_id BIGINT UNIQUE REFERENCES users(id), name TEXT NOT NULL,
 channel TEXT NOT NULL DEFAULT 'online', verified BOOLEAN NOT NULL DEFAULT false,
 after_sales TEXT, source_url TEXT
);
CREATE TABLE IF NOT EXISTS products (
 id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL CHECK (category IN ('Gram Altın','Çeyrek Altın','Yarım Altın','Tam Altın','Düz Bilezik')),
 carat NUMERIC NOT NULL CHECK (carat > 0 AND carat <= 24), weight NUMERIC NOT NULL CHECK (weight > 0),
 purity NUMERIC CHECK (purity > 0 AND purity <= 1),
 brand TEXT NOT NULL DEFAULT '', workmanship TEXT NOT NULL DEFAULT '', UNIQUE(category,carat,weight,brand,workmanship)
);
CREATE TABLE IF NOT EXISTS reference_prices (
 id BIGSERIAL PRIMARY KEY, price NUMERIC NOT NULL CHECK(price > 0), currency TEXT NOT NULL DEFAULT 'TRY',
 observed_at TIMESTAMPTZ NOT NULL, source TEXT NOT NULL, source_url TEXT, synthetic BOOLEAN NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS offers (
 id BIGSERIAL PRIMARY KEY, product_id BIGINT NOT NULL REFERENCES products(id), seller_id BIGINT NOT NULL REFERENCES sellers(id),
 price NUMERIC NOT NULL CHECK(price > 0), observed_at TIMESTAMPTZ NOT NULL, source_url TEXT,
 synthetic BOOLEAN NOT NULL DEFAULT false, active BOOLEAN NOT NULL DEFAULT true, reviewed BOOLEAN NOT NULL DEFAULT false,
 UNIQUE(product_id,seller_id)
);
CREATE TABLE IF NOT EXISTS price_history (
 id BIGSERIAL PRIMARY KEY, offer_id BIGINT NOT NULL REFERENCES offers(id), price NUMERIC NOT NULL CHECK(price > 0),
 observed_at TIMESTAMPTZ NOT NULL, source_url TEXT, synthetic BOOLEAN NOT NULL
);
CREATE INDEX IF NOT EXISTS history_offer_time ON price_history(offer_id, observed_at);
ALTER TABLE users ADD COLUMN IF NOT EXISTS first_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_name TEXT;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS whatsapp TEXT;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS admin_hidden BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS payment_type TEXT NOT NULL DEFAULT 'unknown';
ALTER TABLE offers ADD COLUMN IF NOT EXISTS source_key TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS offers_source_key ON offers(source_key);
CREATE TABLE IF NOT EXISTS collection_runs (id BIGSERIAL PRIMARY KEY, observed_at TIMESTAMPTZ DEFAULT now(), source TEXT NOT NULL, status TEXT NOT NULL, detail TEXT);
ALTER TABLE offers ADD COLUMN IF NOT EXISTS variant TEXT NOT NULL DEFAULT '';
