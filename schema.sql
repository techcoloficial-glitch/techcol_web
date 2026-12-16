-- Cloudflare D1 schema for techcol_web
-- Ejecutar en la consola de Cloudflare (D1 > tu_base > Console) o con: wrangler d1 execute techcol-db --file=schema.sql

-- Productos
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  cost INTEGER NOT NULL,
  icon TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Ventas / Pedidos
CREATE TABLE IF NOT EXISTS sales (
  id TEXT PRIMARY KEY NOT NULL,
  date_key TEXT NOT NULL,              -- YYYY-MM-DD para filtros rápidos
  date_formatted TEXT NOT NULL,        -- "15 dic 2026"
  time_formatted TEXT NOT NULL,        -- "14:30"
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_address TEXT NOT NULL,
  items TEXT NOT NULL,                 -- JSON array de items
  client_total INTEGER NOT NULL,       -- lo que paga el cliente
  total_cost INTEGER NOT NULL,         -- costo productos + envío
  shipping_cost INTEGER NOT NULL DEFAULT 0,
  shipping_mode TEXT NOT NULL DEFAULT 'store', -- 'store' | 'client'
  net_profit INTEGER NOT NULL,         -- client_total - total_cost
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Índices para consultas frecuentes
CREATE INDEX IF NOT EXISTS idx_sales_date_key ON sales(date_key);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);

-- Vista opcional para resumen diario
CREATE VIEW IF NOT EXISTS daily_summary AS
SELECT
  date_key,
  COUNT(*) as sales_count,
  SUM(client_total) as total_income,
  SUM(total_cost) as total_costs,
  SUM(shipping_cost) as total_shipping,
  SUM(net_profit) as total_profit
FROM sales
GROUP BY date_key
ORDER BY date_key DESC;
