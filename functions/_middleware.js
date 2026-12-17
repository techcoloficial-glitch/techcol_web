
// functions/_middleware.js
// Protección de administración y API de Techcol mediante HTTP Basic Auth.
// Credenciales almacenadas en el secreto USERS de Cloudflare.

async function safeEqual(a, b) {
  const enc = new TextEncoder();

  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b))
  ]);

  const x = new Uint8Array(ha);
  const y = new Uint8Array(hb);

  let diff = 0;

  for (let i = 0; i < x.length; i++) {
    diff |= x[i] ^ y[i];
  }

  return diff === 0;
}

function parseUsers(raw) {
  const users = {};

  (raw || "").split(",").forEach((pair) => {
    const i = pair.indexOf(":");

    if (i > 0) {
      users[pair.slice(0, i).trim()] =
        pair.slice(i + 1).trim();
    }
  });

  return users;
}

function pedirLogin() {
  return new Response("Acceso restringido", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Techcol Admin", charset="UTF-8"',
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow"
    }
  });
}

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);

  // Proteger administración y todas las API.
  const path = url.pathname;

  const protegida =
    path.startsWith("/admin") ||
    path.startsWith("/api/");

  // Las rutas públicas continúan funcionando.
  if (!protegida) {
    return next();
  }

  // Comprobar secreto USERS.
  const users = parseUsers(env.USERS);

  if (Object.keys(users).length === 0) {
    return pedirLogin();
  }

  // Leer credenciales.
  const header = request.headers.get("Authorization") || "";

  if (!header.startsWith("Basic ")) {
    return pedirLogin();
  }

  let decoded = "";

  try {
    const bin = atob(header.slice(6));

    decoded = new TextDecoder().decode(
      Uint8Array.from(bin, (c) => c.charCodeAt(0))
    );
  } catch {
    return pedirLogin();
  }

  const i = decoded.indexOf(":");

  if (i < 0) {
    return pedirLogin();
  }

  const user = decoded.slice(0, i);
  const pass = decoded.slice(i + 1);

  const existe = Object.prototype.hasOwnProperty.call(users, user);
  const esperada = existe ? users[user] : "";

  const claveOk = await safeEqual(pass, esperada);

  if (!existe || !claveOk || esperada === "") {
    return pedirLogin();
  }

  // Credenciales válidas.
  const respuesta = await next();

  const segura = new Response(respuesta.body, respuesta);

  segura.headers.set("Cache-Control", "no-store");
  segura.headers.set("X-Robots-Tag", "noindex, nofollow");

  return segura;
}
