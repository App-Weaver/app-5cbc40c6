// App-owned schema migrations. Never touch the managed neon_auth schema here.
export const migrations = [
  {
    id: "001_recipients_and_gifts",
    statements: [
      `CREATE TABLE IF NOT EXISTS recipients (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
        budget_cents integer CHECK (budget_cents IS NULL OR budget_cents >= 0),
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS recipients_user_id_idx ON recipients (user_id)`,
      `CREATE TABLE IF NOT EXISTS gifts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        recipient_id uuid NOT NULL REFERENCES recipients (id) ON DELETE CASCADE,
        title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
        price_cents integer NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
        status text NOT NULL DEFAULT 'idea' CHECK (status IN ('idea', 'bought', 'wrapped', 'given')),
        notes text,
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS gifts_user_id_idx ON gifts (user_id)`,
      `CREATE INDEX IF NOT EXISTS gifts_recipient_id_idx ON gifts (recipient_id)`,
    ],
  },
  {
    id: "002_recipient_groups",
    statements: [
      `CREATE TABLE IF NOT EXISTS recipient_groups (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS recipient_groups_user_id_idx ON recipient_groups (user_id)`,
      `ALTER TABLE recipients ADD COLUMN IF NOT EXISTS group_id uuid REFERENCES recipient_groups (id) ON DELETE SET NULL`,
      `CREATE INDEX IF NOT EXISTS recipients_group_id_idx ON recipients (group_id)`,
    ],
  },
  {
    id: "003_exchange_dates_and_todos",
    statements: [
      `ALTER TABLE recipients ADD COLUMN IF NOT EXISTS gift_exchange_date date`,
      `CREATE TABLE IF NOT EXISTS todos (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
        completed boolean NOT NULL DEFAULT false,
        deadline date,
        recipient_id uuid REFERENCES recipients (id) ON DELETE SET NULL,
        gift_id uuid REFERENCES gifts (id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS todos_user_id_idx ON todos (user_id)`,
      `CREATE INDEX IF NOT EXISTS todos_recipient_id_idx ON todos (recipient_id)`,
      `CREATE INDEX IF NOT EXISTS todos_gift_id_idx ON todos (gift_id)`,
    ],
  },
];

export async function runMigrations(sql) {
  await sql.query(`CREATE TABLE IF NOT EXISTS app_migrations (
    id text PRIMARY KEY,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);
  const rows = await sql.query(`SELECT id FROM app_migrations`);
  const applied = new Set(rows.map((r) => r.id));
  const ran = [];
  for (const m of migrations) {
    if (applied.has(m.id)) continue;
    await sql.transaction([
      ...m.statements.map((s) => sql.query(s)),
      sql.query(`INSERT INTO app_migrations (id) VALUES ($1) ON CONFLICT DO NOTHING`, [m.id]),
    ]);
    ran.push(m.id);
  }
  return ran;
}
