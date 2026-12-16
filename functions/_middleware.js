// functions/_middleware.js
// Protege TODO lo que esté dentro de /admin con HTTP Basic Auth.
// Las credenciales NO están en este archivo. Se guardan como secreto cifrado:
//   Cloudflare > tu proyecto de Pages > Settings > Variables and Secrets
//   Nombre:  USERS   (tipo Secret)
//   Valor:   ana:ClaveLarga123,luis:OtraClave456
// Para quitar el acceso a alguien, bórralo de esa lista y vuelve a desplegar.

// Compara dos textos sin revelar, por el tiempo de respuesta, en qué letra fallan.
async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const x = new Uint8Array(ha);
  const y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

function parseUsers(raw) {
  const users = {};
  (raw || "").split(",").forEach((pair) => {
    const i = pair.indexOf(":");
    if (i > 0) users[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
  });
  return users;
}

function pedirLogin() {
  return new Response("Acceso restringido", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Zona privada", charset="UTF-8"',
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function onRequest({ request, env, next }) {
  // Solo protege rutas /admin/*
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/admin")) return next();

  const users = parseUsers(env.USERS);

  // Si el secreto no está configurado, nadie entra.
  if (Object.keys(users).length === 0) return pedirLogin();

  const header = request.headers.get("Authorization") || "";
  if (!header.startsWith("Basic ")) return pedirLogin();

  let decoded = "";
  try {
    const bin = atob(header.slice(6));
    decoded = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return pedirLogin();
  }

  const i = decoded.indexOf(":");
  if (i < 0) return pedirLogin();
  const user = decoded.slice(0, i);
  const pass = decoded.slice(i + 1);

  // Se compara siempre contra algo, exista o no el usuario.
  const esperada = Object.prototype.hasOwnProperty.call(users, user) ? users[user] : "";
  const claveOk = await safeEqual(pass, esperada);
  if (!claveOk || esperada === "") return pedirLogin();

  // Credenciales correctas: sirve la página y evita que se guarde en caché.
  const respuesta = await next();
  const segura = new Response(respuesta.body, respuesta);
  segura.headers.set("Cache-Control", "no-store");
  segura.headers.set("X-Robots-Tag", "noindex, nofollow");
  return segura;
}
