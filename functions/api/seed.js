
// functions/api/seed.js
// Endpoint temporal para poblar la base de datos Techcol.
// Usar una sola vez y después eliminar o deshabilitar este archivo.

const DEFAULT_PRODUCTS = [
  { id: 'store-airpods-pro-2-black', name: 'AirPods Pro 2 negros', price: 85000, cost: 36000, icon: 'headphones' },
  { id: 'store-airpods-pro-2-white', name: 'AirPods Pro 2 blancos', price: 85000, cost: 36000, icon: 'headphones' },
  { id: 'store-airpods-pro-3', name: 'AirPods Pro 3', price: 95000, cost: 43000, icon: 'headphones' },
  { id: 'store-airpods-series-4', name: 'AirPods Series 4', price: 80000, cost: 34000, icon: 'headphones' },
  { id: 'store-airpods-max', name: 'AirPods Max', price: 130000, cost: 70000, icon: 'headphones' },
  { id: 'store-airpods-wired-original', name: 'AirPods con cable originales', price: 35000, cost: 13000, icon: 'headphones' },
  { id: 'store-airpods-wired-usbc', name: 'AirPods con cable tipo C', price: 30000, cost: 12000, icon: 'headphones' },
  { id: 'store-iphone-usbc-cable', name: 'Cable iPhone tipo C', price: 20000, cost: 5000, icon: 'battery-charging' },
  { id: 'store-iphone-lightning-cable-2m', name: 'Cable Lightning de 2 metros', price: 22000, cost: 6000, icon: 'battery-charging' },
  { id: 'store-iphone-lightning-cable', name: 'Cable Lightning', price: 20000, cost: 3500, icon: 'battery-charging' },
  { id: 'store-magnetic-charger-3in1', name: 'Cargador magnético 3 en 1', price: 110000, cost: 51000, icon: 'battery-charging' },
  { id: 'store-apple-watch-charger', name: 'Cargador smartwatch', price: 35000, cost: 15000, icon: 'watch' },
  { id: 'store-magsafe-charger', name: 'Cargador MagSafe', price: 50000, cost: 18000, icon: 'battery-charging' },
  { id: 'store-iphone-charger-40w', name: 'Cargador iPhone 40W', price: 50000, cost: 20000, icon: 'battery-charging' },
  { id: 'store-iphone-charger-35w', name: 'Cargador iPhone 35W', price: 45000, cost: 16000, icon: 'battery-charging' },
  { id: 'store-iphone-charger-25w', name: 'Cargador iPhone 25W', price: 30000, cost: 12000, icon: 'battery-charging' },
  { id: 'store-iphone-charger-5w', name: 'Cargador iPhone 5W', price: 20000, cost: 7800, icon: 'battery-charging' },
  { id: 'store-iphone-powerbank', name: 'Power bank iPhone', price: 69900, cost: 38000, icon: 'battery-charging' },
  { id: 'store-microphone-k9', name: 'Micrófono solapa K9', price: 55000, cost: 22000, icon: 'mic' },
  { id: 'store-microphone-2403', name: 'Micrófono solapa 2403', price: 100000, cost: 43000, icon: 'mic' },
  { id: 'store-microphone-sx-30', name: 'Micrófono solapa SX-30', price: 130000, cost: 62000, icon: 'mic' },
  { id: 'store-microphone-qyy-66', name: 'Micrófono solapa QYY-66', price: 90000, cost: 38000, icon: 'mic' },
  { id: 'store-intercom-w10', name: 'Intercomunicador W10', price: 115000, cost: 60000, icon: 'speaker' },
  { id: 'store-intercom-y12-pro-dual', name: 'Intercomunicador doble Y12 Pro', price: 185000, cost: 100000, icon: 'speaker' },
  { id: 'store-headphones-jbl-pure-bass', name: 'Diadema JBL Pure Bass', price: 80000, cost: 33000, icon: 'headphones' },
  { id: 'store-headphones-osea', name: 'Diadema Osea', price: 105000, cost: 47000, icon: 'headphones' },
  { id: 'store-headphones-osea-economica', name: 'Diadema Osea económica', price: 60000, cost: 24000, icon: 'headphones' },
  { id: 'store-smartwatch-hk10-ultra-3-max', name: 'Smart Watch HK10 Ultra 3 Max', price: 220000, cost: 120000, icon: 'watch' },
  { id: 'store-smartwatch-hk10-pro-max', name: 'Smart Watch HK10 Pro Max', price: 220000, cost: 120000, icon: 'watch' },
  { id: 'store-ring-light-26cm', name: 'Aro de luz 26 cm', price: 75000, cost: 33000, icon: 'lightbulb' },
  { id: 'store-ring-light-33cm', name: 'Aro de luz 33 cm', price: 90000, cost: 42000, icon: 'lightbulb' },
  { id: 'store-ring-light-56cm', name: 'Aro de luz 56 cm', price: 225000, cost: 132000, icon: 'lightbulb' },
  { id: 'store-stanley-40oz', name: 'Termo Stanley 40 onzas', price: 95000, cost: 52000, icon: 'package' },
  { id: 'store-stanley-40oz-spillproof', name: 'Termo Stanley 40 onzas antiderrame', price: 105000, cost: 58000, icon: 'package' },
  { id: 'store-stanley-30oz-spillproof', name: 'Termo Stanley 30 onzas antiderrame', price: 90000, cost: 48000, icon: 'package' }
];

export async function onRequestPost({ env }) {
  try {
    // Comprobar que la base de datos esté disponible.
    const result = await env.TECHCOL_DB.prepare(
      "SELECT COUNT(*) AS count FROM products"
    ).first();

    if (!result) {
      throw new Error("No se pudo consultar la tabla products.");
    }

    // Evitar insertar productos duplicados.
    if (result.count > 0) {
      return Response.json({
        success: true,
        message: "La base ya tiene productos. No se realizaron cambios.",
        count: result.count
      });
    }

    // Preparar inserción.
    const statements = DEFAULT_PRODUCTS.map((p) =>
      env.TECHCOL_DB.prepare(`
        INSERT INTO products (id, name, price, cost, icon)
        VALUES (?, ?, ?, ?, ?)
      `).bind(p.id, p.name, p.price, p.cost, p.icon)
    );

    // Ejecutar inserciones en lote.
    await env.TECHCOL_DB.batch(statements);

    return Response.json({
      success: true,
      message: "Productos iniciales insertados correctamente.",
      inserted: DEFAULT_PRODUCTS.length
    });

  } catch (err) {
    console.error("Error en seed:", err);

    return Response.json({
      success: false,
      error: "No se pudo poblar la base de datos."
    }, { status: 500 });
  }
}
