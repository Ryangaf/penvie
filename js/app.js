const $ = (s) => document.querySelector(s);
const db = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);
let obra = null;

const avisar = (texto) => document.querySelectorAll('.msg').forEach((m) => (m.textContent = texto));

function ir(tela) {
  avisar('');
  document.querySelectorAll('section').forEach((s) => (s.hidden = s.id !== tela));
}

function item(poster, texto, rotulo, acao) {
  const li = document.createElement('li');
  if (poster) {
    const img = document.createElement('img');
    img.src = poster;
    img.alt = '';
    li.append(img);
  }
  const span = document.createElement('span');
  span.textContent = texto;
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'link';
  botao.textContent = rotulo;
  botao.onclick = acao;
  li.append(span, botao);
  return li;
}

async function buscarTMDB(termo) {
  const { data, error } = await db.functions.invoke('tmdb', { body: { termo } });
  if (error) throw error;
  return data.results
    .filter((o) => o.media_type === 'movie' || o.media_type === 'tv')
    .map((o) => ({
      fonte: 'tmdb',
      obra_id: `${o.media_type}-${o.id}`,
      titulo: o.title || o.name,
      sinopse: o.overview || '',
      ano: (o.release_date || o.first_air_date || '').slice(0, 4),
      poster: o.poster_path ? `https://image.tmdb.org/t/p/w154${o.poster_path}` : null,
    }));
}

async function buscarAniList(termo) {
  const query = `query ($s: String) { Page(perPage: 10) {
    media(search: $s, type: ANIME, isAdult: false) {
      id title { romaji english } startDate { year } description(asHtml: false) coverImage { medium } } } }`;
  const r = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { s: termo } }),
  });
  if (!r.ok) throw new Error('AniList');
  return (await r.json()).data.Page.media.map((o) => ({
    fonte: 'anilist',
    obra_id: String(o.id),
    titulo: o.title.english || o.title.romaji,
    sinopse: new DOMParser()
      .parseFromString((o.description || '').replace(/<br\s*\/?>/gi, ' '), 'text/html')
      .body.textContent.replace(/\s+/g, ' ').trim(),
    ano: o.startDate.year || '',
    poster: o.coverImage.medium,
  }));
}

$('#busca').onsubmit = async (e) => {
  e.preventDefault();
  const d = new FormData(e.target);
  avisar('Buscando…');
  try {
    const buscar = d.get('fonte') === 'tmdb' ? buscarTMDB : buscarAniList;
    const achados = await buscar(d.get('termo').trim());
    $('#resultados').replaceChildren(...achados.map((o) =>
      item(o.poster, `${o.titulo} ${o.ano}\n${resumir(o.sinopse)}`, 'Escolher', () => escolher(o))));
    avisar(achados.length ? '' : 'Nada encontrado. Tente outro título.');
  } catch {
    avisar('A busca falhou. Confira a conexão e tente de novo.');
  }
};

const resumir = (s) =>
  !s ? 'Sinopse não disponível.' : s.length > 180 ? `${s.slice(0, 180).trim()}…` : s;

function escolher({ ano, sinopse, ...dados }) {
  obra = dados;
  $('#sinopse').textContent = sinopse || 'Sinopse não disponível.';
  $('#resultados').replaceChildren();
  $('#escolhido').textContent = obra.titulo;
  $('#novo').hidden = false;
  $('#novo').scrollIntoView();
  const hoje = new Date();
  const local = new Date(hoje - hoje.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $('[name=assistido_em]').value = local;
  $('[name=assistido_em]').max = local;
}

async function desenhar() {
  const { data, error } = await db.from('registros').select('*')
    .order('assistido_em', { ascending: false }).order('criado_em', { ascending: false });
  if (error) return avisar('Não foi possível carregar o diário. Tente de novo.');
  $('#lista').replaceChildren(...data.map((r) => {
    const quando = r.assistido_em.split('-').reverse().join('/');
    const texto = `${r.titulo}\n${quando}, nota ${r.nota}${r.reassistindo ? ', reassistindo' : ', primeira vez'}${r.resenha ? '\n' + r.resenha : ''}`;
    return item(r.poster, texto, 'Remover', async () => {
      if ((await db.from('registros').delete().eq('id', r.id)).error) return avisar('Não foi possível remover.');
      desenhar();
    });
  }));
}

$('#novo').onsubmit = async (e) => {
  e.preventDefault();
  const botao = e.target.querySelector('button');
  botao.disabled = true;
  const d = new FormData(e.target);
  const { error } = await db.from('registros').insert({
    ...obra,
    assistido_em: d.get('assistido_em'),
    nota: Number(d.get('nota')),
    resenha: d.get('resenha').trim(),
    reassistindo: Boolean(d.get('reassistindo')),
  });
  botao.disabled = false;
  if (error) return avisar('Não foi possível salvar. Tente de novo.');
  e.target.reset();
  e.target.hidden = true;
  avisar('Salvo no diário.');
  desenhar();
};

function abrirDiario(usuario) {
  const nome = usuario.user_metadata?.nome;
  $('#ola').textContent = nome ? `Diário de ${nome}` : 'Seu diário';
  ir('diario');
  desenhar();
}

document.querySelectorAll('[data-ir]').forEach((b) => (b.onclick = () => ir(b.dataset.ir)));

document.querySelectorAll('.conta').forEach((form) => {
  form.onsubmit = async (e) => {
    e.preventDefault();
    const email = form.querySelector('[type=email]').value;
    const password = form.querySelector('[type=password]').value;
    const nome = new FormData(form).get('nome');
    avisar('Aguarde…');
    const { data, error } = nome !== null
      ? await db.auth.signUp({ email, password, options: { data: { nome }, emailRedirectTo: location.origin + location.pathname } })
      : await db.auth.signInWithPassword({ email, password });
    if (error) return avisar(`Não deu certo: ${error.message}`);
    form.reset();
    if (!data.session) return avisar('Confirme o cadastro pelo link enviado ao seu e-mail.');
    abrirDiario(data.user);
  };
});

$('#sair').onclick = async () => {
  await db.auth.signOut();
  $('#lista').replaceChildren();
  $('#resultados').replaceChildren();
  $('#novo').hidden = true;
  ir('inicio');
};

db.auth.getSession().then(({ data }) => data.session && abrirDiario(data.session.user));
