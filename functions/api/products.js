// functions/api/products.js
// API para gestión de productos (protegida por middleware /admin)

export async function onRequestGet({ env }) {
  const { results } = await env.TECHCOL_DB.prepare(
    "SELECT id, name, price, cost, icon, created_at, updated_at FROM products ORDER BY name"
  ).all();

  return Response.json({ products: results });
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();

    if (!body.products || !Array.isArray(body.products)) {
      return Response.json({ error: "Se espera { products: [...] }" }, { status: 400 });
    }

    const stmt = env.TECHCOL_DB.prepare(`
      INSERT INTO products (id, name, price, cost, icon, updated_at)
      VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        price = excluded.price,
        cost = excluded.cost,
        icon = excluded.icon,
        updated_at = CURRENT_TIMESTAMP
    `);

    for (const p of body.products) {
      if (!p.id || !p.name || typeof p.price !== 'number' || typeof p.cost !== 'number') {
        return Response.json({ error: "Producto inválido: requiere id, name, price (number), cost (number)" }, { status: 400 });
      }
      await stmt.bind(p.id, p.name, p.price, p.cost, p.icon || 'package').run();
    }

    return Response.json({ success: true, count: body.products.length });
  } catch (err) {
    console.error("Error guardando productos:", err);
    return Response.json({ error: "No se pudieron guardar los productos." }, { status: 500 });
  }
}

export async function onRequestDelete({ request, env }) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');

    if (!id) {
      return Response.json({ error: "Falta id del producto" }, { status: 400 });
    }

    await env.TECHCOL_DB.prepare("DELETE FROM products WHERE id = ?").bind(id).run();
    return Response.json({ success: true });
  } catch (err) {
    console.error("Error eliminando producto:", err);
    return Response.json({ error: "No se pudo eliminar el producto." }, { status: 500 });
  }
}
