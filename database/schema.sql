PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS variants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price_eur INTEGER NOT NULL CHECK (price_eur >= 0)
);

CREATE TABLE IF NOT EXISTS pieces (
  id TEXT PRIMARY KEY,
  asset TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cart_items (
  id TEXT PRIMARY KEY,
  variant_id TEXT NOT NULL REFERENCES variants(id),
  size_eu INTEGER NOT NULL CHECK (size_eu BETWEEN 38 AND 45),
  colors_json TEXT NOT NULL CHECK (json_valid(colors_json)),
  quantity INTEGER NOT NULL CHECK (quantity >= 1),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
