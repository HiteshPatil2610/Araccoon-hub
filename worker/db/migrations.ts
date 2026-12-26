import type { Db } from './db';

// Versioned schema. Each migration runs once in its own transaction and is
// recorded in schema_migrations; a session advisory lock serializes concurrent
// runs. Run with `npm run db:migrate` (deploy step) — never at request time.
// Never edit an applied migration: append a new one.

export interface Migration { version: number; name: string; sql: string }

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'baseline',
    sql: `
CREATE TABLE owners (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email           text NOT NULL UNIQUE CHECK (email = lower(email) AND char_length(email) <= 254),
  display_name    text NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 80),
  role            text NOT NULL DEFAULT 'owner' CHECK (role IN ('owner')),
  disabled_at     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- WebAuthn credentials. public_key is the COSE key from registration.
CREATE TABLE passkeys (
  id              text PRIMARY KEY,
  owner_id        uuid NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
  public_key      bytea NOT NULL,
  counter         bigint NOT NULL DEFAULT 0,
  transports      text[] NOT NULL DEFAULT '{}',
  device_type     text,
  backed_up       boolean NOT NULL DEFAULT false,
  name            text NOT NULL DEFAULT 'Passkey' CHECK (char_length(name) <= 60),
  created_at      timestamptz NOT NULL DEFAULT now(),
  last_used_at    timestamptz
);
CREATE INDEX passkeys_owner_idx ON passkeys(owner_id);

-- One-time recovery codes, stored as keyed HMACs (pepper lives outside the DB).
CREATE TABLE recovery_codes (
  id              bigserial PRIMARY KEY,
  owner_id        uuid NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
  code_hash       text NOT NULL UNIQUE,
  used_at         timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- Server-side sessions: the HttpOnly cookie holds a random token; only its
-- SHA-256 is stored, so a database read cannot be replayed as a cookie.
CREATE TABLE sessions (
  id_hash         text PRIMARY KEY,
  owner_id        uuid NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
  created_at      timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz NOT NULL,
  last_seen_at    timestamptz NOT NULL DEFAULT now(),
  revoked_at      timestamptz,
  user_agent      text,
  needs_passkey   boolean NOT NULL DEFAULT false
);
CREATE INDEX sessions_owner_idx ON sessions(owner_id);

CREATE TABLE auth_challenges (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge       text NOT NULL,
  purpose         text NOT NULL CHECK (purpose IN ('register', 'authenticate')),
  owner_id        uuid REFERENCES owners(id) ON DELETE CASCADE,
  expires_at      timestamptz NOT NULL,
  used_at         timestamptz
);

CREATE TABLE owner_invites (
  token_hash      text PRIMARY KEY,
  email           text NOT NULL CHECK (email = lower(email)),
  created_by      uuid REFERENCES owners(id) ON DELETE SET NULL,
  expires_at      timestamptz NOT NULL,
  used_at         timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title           text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  description     text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  category        text NOT NULL CHECK (char_length(category) BETWEEN 1 AND 60),
  rating          numeric(2,1) NOT NULL DEFAULT 5 CHECK (rating BETWEEN 0 AND 5),
  review_count    integer NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  image_url       text NOT NULL CHECK (image_url LIKE 'https://%' AND char_length(image_url) <= 2048),
  image_public_id text,
  affiliate_url   text NOT NULL CHECK (affiliate_url LIKE 'https://%' AND char_length(affiliate_url) <= 2048),
  affiliate_tag   text CHECK (affiliate_tag ~ '^[A-Za-z0-9._-]{1,64}$'),
  sub_id          text CHECK (sub_id ~ '^[A-Za-z0-9._-]{1,64}$'),
  badge           text CHECK (char_length(badge) <= 40),
  featured        boolean NOT NULL DEFAULT false,
  status          text NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  sort_order      integer NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_status_idx ON products(status, featured DESC, sort_order, created_at DESC);

-- Click history keeps a product snapshot so reports survive product deletion.
CREATE TABLE clicks (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id      uuid REFERENCES products(id) ON DELETE SET NULL,
  product_title   text NOT NULL,
  category        text NOT NULL,
  occurred_at     timestamptz NOT NULL DEFAULT now(),
  referrer        text NOT NULL DEFAULT 'direct',
  device          text NOT NULL CHECK (device IN ('Mobile', 'Desktop', 'Tablet')),
  country         text CHECK (country ~ '^[A-Z]{2}$'),
  utm_source      text,
  utm_medium      text,
  utm_campaign    text,
  destination_url text NOT NULL,
  visitor_hash    text,
  client_event_id uuid UNIQUE,
  is_owner        boolean NOT NULL DEFAULT false
);
CREATE INDEX clicks_time_idx ON clicks(occurred_at);
CREATE INDEX clicks_product_time_idx ON clicks(product_id, occurred_at);

CREATE TABLE conversions (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id        uuid REFERENCES products(id) ON DELETE SET NULL,
  product_title     text NOT NULL,
  click_id          uuid REFERENCES clicks(id) ON DELETE SET NULL,
  occurred_at       timestamptz NOT NULL DEFAULT now(),
  source            text NOT NULL CHECK (source IN ('manual', 'webhook')),
  external_event_id text,
  amount_cents      integer CHECK (amount_cents >= 0),
  note              text CHECK (char_length(note) <= 200),
  UNIQUE (source, external_event_id)
);
CREATE INDEX conversions_time_idx ON conversions(occurred_at);

-- Append-only owner/system action history (no credentials, no emails).
CREATE TABLE audit_events (
  id              bigserial PRIMARY KEY,
  occurred_at     timestamptz NOT NULL DEFAULT now(),
  actor_id        uuid REFERENCES owners(id) ON DELETE SET NULL,
  action          text NOT NULL,
  target          text,
  result          text NOT NULL CHECK (result IN ('success', 'failure')),
  correlation_id  text
);
CREATE INDEX audit_events_time_idx ON audit_events(occurred_at DESC);
`,
  },
  {
    version: 2,
    name: 'bind_registration_authority',
    sql: `ALTER TABLE auth_challenges ADD COLUMN registration_context text;
-- Existing registration attempts cannot be safely assigned an authority.
UPDATE auth_challenges SET used_at = now() WHERE purpose = 'register' AND used_at IS NULL;`,
  },
  {
    version: 3,
    name: 'owner_content_sources',
    sql: `CREATE TABLE product_content_sources (
      product_id uuid PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
      marketplace text NOT NULL CHECK (marketplace IN ('amazon.in', 'amazon.com')),
      asin text NOT NULL CHECK (asin ~ '^[A-Z0-9]{10}$'),
      provider text NOT NULL CHECK (provider = 'owner-content'),
      source_url text CHECK (source_url LIKE 'https://%' AND char_length(source_url) <= 2048),
      asserted_by uuid REFERENCES owners(id) ON DELETE SET NULL,
      content_authorized boolean NOT NULL CHECK (content_authorized),
      created_at timestamptz NOT NULL DEFAULT now()
    );`,
  },
  {
    version: 4,
    name: 'product_page_sources',
    sql: `ALTER TABLE product_content_sources DROP CONSTRAINT product_content_sources_provider_check;
ALTER TABLE product_content_sources ADD CONSTRAINT product_content_sources_provider_check
  CHECK (provider IN ('owner-content', 'amazon-page'));`,
  },
  {
    version: 5,
    name: 'site_text',
    // Owner-edited storefront copy. A missing row means "use the built-in default".
    sql: `CREATE TABLE site_text (
      key        text PRIMARY KEY CHECK (key ~ '^[a-zA-Z]{1,40}$'),
      value      text NOT NULL CHECK (char_length(value) BETWEEN 1 AND 300),
      updated_by uuid REFERENCES owners(id) ON DELETE SET NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    );`,
  },
  {
    version: 6,
    name: 'owner_passwords',
    // Optional email + password sign-in next to passkeys. Only the PBKDF2 hash is stored.
    sql: `ALTER TABLE owners
      ADD COLUMN password_hash text CHECK (password_hash IS NULL OR char_length(password_hash) <= 200),
      ADD COLUMN password_updated_at timestamptz;`,
  },
  {
    version: 7,
    name: 'product_pick_note',
    // The owner's own short reason for choosing a find; shown to visitors in the quick view.
    sql: `ALTER TABLE products
      ADD COLUMN pick_note text CHECK (pick_note IS NULL OR char_length(pick_note) BETWEEN 1 AND 280);`,
  },
  {
    version: 8,
    name: 'collections',
    // Owner-made themed lists of finds. The slug is the public address and never changes after creation.
    sql: `CREATE TABLE collections (
      id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      slug        text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 70),
      title       text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
      description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
      status      text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
      sort_order  integer NOT NULL DEFAULT 0,
      created_at  timestamptz NOT NULL DEFAULT now(),
      updated_at  timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE collection_products (
      collection_id uuid NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
      product_id    uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      position      integer NOT NULL,
      PRIMARY KEY (collection_id, product_id)
    );
    CREATE INDEX collection_products_product_idx ON collection_products (product_id);`,
  },
  {
    version: 9,
    name: 'product_listing_check',
    // Result of the periodic "does the Amazon listing still exist" check; NULL means not checked since the link last changed.
    sql: `ALTER TABLE products
      ADD COLUMN link_status text CHECK (link_status IN ('ok', 'gone', 'unknown')),
      ADD COLUMN link_checked_at timestamptz;`,
  },
  {
    version: 10,
    name: 'product_facts',
    // Structured facts for filtering and comparing finds. The tier is the owner's judgement, not a price.
    sql: `ALTER TABLE products
      ADD COLUMN brand text CHECK (brand IS NULL OR char_length(brand) BETWEEN 1 AND 60),
      ADD COLUMN product_type text CHECK (product_type IS NULL OR char_length(product_type) BETWEEN 1 AND 40),
      ADD COLUMN tier text CHECK (tier IN ('budget', 'value', 'premium')),
      ADD COLUMN specs jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(specs) = 'array');`,
  },
  {
    version: 11,
    name: 'retain_deleted_product_identity',
    // Capture the old key when ON DELETE SET NULL fires, including for existing events.
    sql: `ALTER TABLE clicks ADD COLUMN deleted_product_id uuid;
      ALTER TABLE conversions ADD COLUMN deleted_product_id uuid;
      CREATE FUNCTION retain_product_identity() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        NEW.deleted_product_id := OLD.product_id;
        RETURN NEW;
      END;
      $$;
      CREATE TRIGGER retain_click_product BEFORE UPDATE OF product_id ON clicks
        FOR EACH ROW WHEN (OLD.product_id IS NOT NULL AND NEW.product_id IS NULL)
        EXECUTE FUNCTION retain_product_identity();
      CREATE TRIGGER retain_conversion_product BEFORE UPDATE OF product_id ON conversions
        FOR EACH ROW WHEN (OLD.product_id IS NOT NULL AND NEW.product_id IS NULL)
        EXECUTE FUNCTION retain_product_identity();`,
  },
  {
    version: 12,
    name: 'product_price',
    // Owner-only Amazon price in whole rupees and when it was last seen; visitors get only its band.
    sql: `ALTER TABLE products
      ADD COLUMN price_inr integer CHECK (price_inr IS NULL OR price_inr BETWEEN 1 AND 10000000),
      ADD COLUMN price_checked_at timestamptz;`,
  },
  {
    version: 13,
    name: 'setups',
    // Owner-made rooms: a photo, words and the finds in it. Points are percentages of the photo; none means "listed only".
    // image_fit: a cut-out product photo is shown whole; a photo of a scene fills its frame (stock samples are scenes).
    sql: `CREATE TABLE setups (
      id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      slug            text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 70),
      title           text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
      line            text NOT NULL DEFAULT '' CHECK (char_length(line) <= 160),
      story           text NOT NULL DEFAULT '' CHECK (char_length(story) <= 600),
      room            text NOT NULL CHECK (room IN ('desk', 'living', 'bedroom', 'kitchen', 'hall')),
      photo_url       text CHECK (photo_url IS NULL OR (photo_url LIKE 'https://%' AND char_length(photo_url) <= 2048)),
      photo_public_id text CHECK (photo_public_id IS NULL OR char_length(photo_public_id) <= 255),
      photo_alt       text NOT NULL DEFAULT '' CHECK (char_length(photo_alt) <= 200),
      status          text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
      sort_order      integer NOT NULL DEFAULT 0,
      created_at      timestamptz NOT NULL DEFAULT now(),
      updated_at      timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE setup_items (
      setup_id   uuid NOT NULL REFERENCES setups(id) ON DELETE CASCADE,
      product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      position   integer NOT NULL,
      x          real CHECK (x BETWEEN 0 AND 100),
      y          real CHECK (y BETWEEN 0 AND 100),
      note       text NOT NULL DEFAULT '' CHECK (char_length(note) <= 160),
      PRIMARY KEY (setup_id, product_id),
      CHECK ((x IS NULL) = (y IS NULL))
    );
    CREATE INDEX setup_items_product_idx ON setup_items (product_id);
    ALTER TABLE products ADD COLUMN image_fit text NOT NULL DEFAULT 'contain' CHECK (image_fit IN ('contain', 'cover'));
    UPDATE products SET image_fit = 'cover' WHERE image_url LIKE 'https://images.unsplash.com/%';`,
  },
  {
    version: 14,
    name: 'staff_roles',
    sql: `ALTER TABLE owners DROP CONSTRAINT owners_role_check;
      ALTER TABLE owners ALTER COLUMN role SET DEFAULT 'editor';
      UPDATE owners SET role = 'editor';
      UPDATE owners SET role = 'admin' WHERE id = (
        SELECT o.id FROM owners o WHERE disabled_at IS NULL AND
          (password_hash IS NOT NULL OR EXISTS (SELECT 1 FROM passkeys p WHERE p.owner_id = o.id))
        ORDER BY created_at, id LIMIT 1
      );
      ALTER TABLE owners ADD CONSTRAINT owners_role_check CHECK (role IN ('admin', 'editor', 'viewer'));
      ALTER TABLE owner_invites ADD COLUMN role text NOT NULL DEFAULT 'editor' CHECK (role IN ('editor', 'viewer'));`,
  },
  {
    version: 15,
    name: 'write_receipts',
    sql: `CREATE TABLE write_receipts (
      owner_id uuid NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
      action text NOT NULL,
      request_key text NOT NULL,
      fingerprint text NOT NULL,
      result_id uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (owner_id, action, request_key)
    );
    CREATE INDEX write_receipts_created_idx ON write_receipts(created_at);`,
  },
];

const LOCK_KEY = 4_204_201_337;

// Each migration takes a transaction-scoped advisory lock and re-checks the
// ledger inside the same transaction, so concurrent runners (two deploys)
// apply every migration exactly once even through a connection pool.
export async function migrate(db: Db, log: (msg: string) => void = () => {}): Promise<number[]> {
  await db.tx(async (t) => {
    await t.query('SELECT pg_advisory_xact_lock($1)', [LOCK_KEY]);
    await t.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version integer PRIMARY KEY, name text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
  });
  const applied: number[] = [];
  for (const m of MIGRATIONS) {
    const ran = await db.tx(async (t) => {
      await t.query('SELECT pg_advisory_xact_lock($1)', [LOCK_KEY]);
      const { rowCount } = await t.query('SELECT 1 FROM schema_migrations WHERE version = $1', [m.version]);
      if (rowCount > 0) return false;
      await t.query(m.sql);
      await t.query('INSERT INTO schema_migrations (version, name) VALUES ($1, $2)', [m.version, m.name]);
      return true;
    });
    if (ran) {
      applied.push(m.version);
      log(`applied migration ${m.version} (${m.name})`);
    }
  }
  return applied;
}
