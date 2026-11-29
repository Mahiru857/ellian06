// Tiny authenticated settings store for the Ellian06 profile.
// GET  /settings  -> public JSON used by every visitor
// PUT  /settings  -> requires Authorization: Bearer <SETTINGS_TOKEN>

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS });
    }

    const url = new URL(request.url);
    if (url.pathname !== '/settings') {
      return new Response('Not found', { status: 404, headers: CORS });
    }

    if (request.method === 'GET') {
      const value = await env.SETTINGS.get('profile');
      return new Response(value || '{}', {
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    if (request.method === 'PUT') {
      const auth = request.headers.get('Authorization') || '';
      if (!env.SETTINGS_TOKEN || auth !== `Bearer ${env.SETTINGS_TOKEN}`) {
        return new Response('Unauthorized', { status: 401, headers: CORS });
      }

      let payload;
      try {
        payload = JSON.parse(await request.text());
      } catch (error) {
        return new Response('Invalid JSON', { status: 400, headers: CORS });
      }

      await env.SETTINGS.put('profile', JSON.stringify(payload));
      return new Response('OK', { headers: CORS });
    }

    return new Response('Method not allowed', { status: 405, headers: CORS });
  },
};
