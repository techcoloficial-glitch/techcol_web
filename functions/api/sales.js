// functions/api/sales.js
// API para gestión de ventas/pedidos (protegida por middleware /admin)

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const dateKey = url.searchParams.get('dateKey'); // opcional: filtrar por día (YYYY-MM-DD)
  const limit = parseInt(url.searchParams.get('limit') || '200', 10);
  const offset = parseInt(url.searchParams.get('offset') || '0', 10);

  let query = "SELECT * FROM sales";
  const params = [];

  if (dateKey) {
    query += " WHERE date_key = ?";
    params.push(dateKey);
  }

  query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
  params.push(limit, offset);

  const { results } = await env.TECHCOL_DB.prepare(query).bind(...params).all();

  // Parsear items JSON
  const sales = results.map(row => ({
    ...row,
    items: JSON.parse(row.items || '[]')
  }));

  return Response.json({ sales });
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();

    // Validación básica
    const required = ['id', 'dateKey', 'dateFormatted', 'timeFormatted', 'customerName', 'customerPhone', 'customerAddress', 'items', 'clientTotal', 'totalCost', 'shippingCost', 'shippingMode', 'netProfit'];
    for (const field of required) {
      if (body[field] === undefined || body[field] === null) {
        return Response.json({ error: `Falta campo requerido: ${field}` }, { status: 400 });
      }
    }

    if (!Array.isArray(body.items)) {
      return Response.json({ error: "items debe ser un array" }, { status: 400 });
    }

    await env.TECHCOL_DB.prepare(`
      INSERT INTO sales (
        id, date_key, date_formatted, time_formatted,
        customer_name, customer_phone, customer_address,
        items, client_total, total_cost, shipping_cost, shipping_mode, net_profit
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      body.id,
      body.dateKey,
      body.dateFormatted,
      body.timeFormatted,
      body.customerName,
      body.customerPhone,
      body.customerAddress,
      JSON.stringify(body.items),
      body.clientTotal,
      body.totalCost,
      body.shippingCost,
      body.shippingMode,
      body.netProfit
    ).run();

    return Response.json({ success: true });
  } catch (err) {
    console.error("Error guardando venta:", err);
    return Response.json({ error: "No se pudo guardar la venta." }, { status: 500 });
  }
}

export async function onRequestDelete({ request, env }) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');

    if (!id) {
      return Response.json({ error: "Falta id de la venta" }, { status: 400 });
    }

    await env.TECHCOL_DB.prepare("DELETE FROM sales WHERE id = ?").bind(id).run();
    return Response.json({ success: true });
  } catch (err) {
    console.error("Error eliminando venta:", err);
    return Response.json({ error: "No se pudo eliminar la venta." }, { status: 500 });
  }
}

// Endpoint adicional: resumen diario
export async function onRequestPatch({ request, env }) {
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get('action');

    if (action === 'clearAll') {
      await env.TECHCOL_DB.prepare("DELETE FROM sales").run();
      return Response.json({ success: true, message: "Todas las ventas eliminadas" });
    }

    if (action === 'clearDate') {
      const dateKey = url.searchParams.get('dateKey');
      if (!dateKey) return Response.json({ error: "Falta dateKey" }, { status: 400 });
      await env.TECHCOL_DB.prepare("DELETE FROM sales WHERE date_key = ?").bind(dateKey).run();
      return Response.json({ success: true });
    }

    return Response.json({ error: "Acción no reconocida" }, { status: 400 });
  } catch (err) {
    console.error("Error en acción masiva:", err);
    return Response.json({ error: "No se pudo completar la acción." }, { status: 500 });
  }
}
