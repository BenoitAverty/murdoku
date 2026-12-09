// Worker Cloudflare qui protège l'appli statique (dossier `dist`) par un mot de passe.
// Authentification HTTP « Basic » : le navigateur affiche sa propre boîte de connexion, l'identifiant est libre,
// seul le mot de passe compte. Il vient du secret APP_PASSWORD du Worker (posé par le workflow de déploiement).

const REALM = 'Murdoku';

export default {
  async fetch(request, env) {
    if (!env.APP_PASSWORD) {
      // Sans mot de passe configuré, on refuse tout plutôt que d'exposer les puzzles.
      return new Response('Mot de passe non configuré.', { status: 503 });
    }
    if (!(await authorized(request, env.APP_PASSWORD))) {
      return new Response('Mot de passe requis.', {
        status: 401,
        headers: {
          'WWW-Authenticate': `Basic realm="${REALM}", charset="UTF-8"`,
          'Cache-Control': 'no-store',
        },
      });
    }
    const response = await env.ASSETS.fetch(request);
    // Contenu protégé : les caches partagés (proxys, CDN) ne doivent pas le garder.
    const headers = new Headers(response.headers);
    headers.set('Cache-Control', 'private, no-cache');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
};

async function authorized(request, password) {
  const header = request.headers.get('Authorization') ?? '';
  const [scheme, encoded] = header.split(' ');
  if (scheme !== 'Basic' || !encoded) return false;
  let decoded;
  try {
    decoded = new TextDecoder().decode(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)));
  } catch {
    return false;
  }
  const given = decoded.slice(decoded.indexOf(':') + 1);
  return sameText(given, password);
}

// Comparaison en temps constant, via les empreintes SHA-256 (même longueur quel que soit le texte).
async function sameText(a, b) {
  const encoder = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(ha, hb);
}
