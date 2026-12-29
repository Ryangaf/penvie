// Proxy do TMDB: a chave fica nos Secrets do Supabase e só usuários logados buscam.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
};
const responder = (corpo: unknown, status = 200) =>
  Response.json(corpo, { status, headers: cors });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const usuario = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: {
      apikey: req.headers.get('apikey') ?? '',
      Authorization: req.headers.get('Authorization') ?? '',
    },
  });
  if (!usuario.ok) return responder({ erro: 'Faça login.' }, 401);

  const { termo } = await req.json().catch(() => ({}));
  if (typeof termo !== 'string' || !termo.trim() || termo.length > 100) {
    return responder({ erro: 'Busca inválida.' }, 400);
  }
  const q = new URLSearchParams({
    api_key: Deno.env.get('TMDB_KEY') ?? '',
    query: termo,
    language: 'pt-BR',
  });
  const r = await fetch(`https://api.themoviedb.org/3/search/multi?${q}`);
  return r.ok ? responder(await r.json()) : responder({ erro: 'TMDB indisponível.' }, 502);
});
