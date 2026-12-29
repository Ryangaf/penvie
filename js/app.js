const $ = (s) => document.querySelector(s);
const db = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);
let obra = null;

const avisar = (texto) => document.querySelectorAll('.msg').forEach((m) => (m.textContent = texto));

function ir(tela) {
  avisar('');
  document.querySelectorAll('section').forEach((s) => (s.hidden = s.id !== tela));
}

function aba(nome) {
  avisar('');
  document.querySelectorAll('.aba').forEach((d) => (d.hidden = d.id !== nome));
  document.querySelectorAll('[data-aba]').forEach((b) =>
    b.setAttribute('aria-current', b.dataset.aba === (nome === 'detalhe' ? 'buscar' : nome)));
  scrollTo(0, 0);
}

function el(tag, texto, classe) {
  const e = document.createElement(tag);
  if (texto) e.textContent = texto;
  if (classe) e.className = classe;
  return e;
}

function cartao(poster, titulo, info, texto, rotulo, acao) {
  const li = el('li');
  const img = el(poster ? 'img' : 'div', '', 'capa');
  if (poster) { img.src = poster; img.alt = ''; img.loading = 'lazy'; }
  const corpo = el('div', '', 'corpo');
  const botao = el('button', rotulo);
  botao.type = 'button';
  botao.onclick = () => acao(botao);
  corpo.append(el('h3', titulo), el('p', info, 'ano'), el('p', texto, 'texto'), botao);
  li.append(img, corpo);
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
      poster: o.poster_path ? `https://image.tmdb.org/t/p/w342${o.poster_path}` : null,
    }));
}

async function buscarAniList(termo) {
  const query = `query ($s: String) { Page(perPage: 10) {
    media(search: $s, type: ANIME, isAdult: false) {
      id title { romaji english } startDate { year } description(asHtml: false) coverImage { large } } } }`;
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
    poster: o.coverImage.large,
  }));
}

let posicao = 0;

$('#busca').onsubmit = async (e) => {
  e.preventDefault();
  const d = new FormData(e.target);
  avisar('Buscando…');
  try {
    const buscar = d.get('fonte') === 'tmdb' ? buscarTMDB : buscarAniList;
    const achados = await buscar(d.get('termo').trim());
    $('#resultados').replaceChildren(...achados.map((o) =>
      cartao(o.poster, o.titulo, o.ano, o.sinopse || 'Sinopse não disponível.', 'Escolher', () => escolher(o))));
    avisar(achados.length ? '' : 'Nada encontrado. Tente outro título.');
  } catch {
    avisar('A busca falhou. Confira a conexão e tente de novo.');
  }
};

function escolher({ ano, sinopse, ...dados }) {
  obra = dados;
  posicao = scrollY;
  $('#novo').reset();
  $('#capa').hidden = !obra.poster;
  $('#capa').src = obra.poster || '';
  $('#escolhido').textContent = obra.titulo;
  $('#ano').textContent = ano;
  $('#sinopse').textContent = sinopse || 'Sinopse não disponível.';
  const hoje = new Date();
  const local = new Date(hoje - hoje.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $('[name=assistido_em]').value = local;
  $('[name=assistido_em]').max = local;
  aba('detalhe');
}

$('#voltar').onclick = () => { aba('buscar'); scrollTo(0, posicao); };

async function desenhar() {
  const { data, error } = await db.from('registros').select('*')
    .order('assistido_em', { ascending: false }).order('criado_em', { ascending: false });
  if (error) return avisar('Não foi possível carregar o diário. Tente de novo.');
  const itens = data.map((r) => {
    const quando = r.assistido_em.split('-').reverse().join('/');
    const info = `★ ${String(r.nota).replace('.', ',')}/10 · ${quando} · ${r.reassistindo ? 'Reassistindo' : 'Primeira vez'}`;
    return cartao(r.poster, r.titulo, info, r.resenha || 'Sem resenha.', 'Remover', async (botao) => {
      if (botao.textContent === 'Remover') return (botao.textContent = 'Confirmar remoção');
      if ((await db.from('registros').delete().eq('id', r.id)).error) return avisar('Não foi possível remover.');
      desenhar();
    });
  });
  itens.forEach((li) => li.classList.add('completo'));
  $('#lista').replaceChildren(...(itens.length ? itens : [el('li', 'Nada por aqui ainda. Busque um título para começar.')]));
}

document.querySelectorAll('[data-aba]').forEach((b) => (b.onclick = () => {
  aba(b.dataset.aba);
  if (b.dataset.aba === 'meus') desenhar();
}));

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
  aba('meus');
  avisar('Salvo no diário.');
  desenhar();
};

function abrirDiario(usuario) {
  // Tira o token de confirmação da barra de endereço
  if (location.hash.includes('access_token')) history.replaceState(null, '', location.pathname);
  const nome = usuario.user_metadata?.nome;
  $('#ola').textContent = nome ? `Olá, ${nome}. O que você assistiu?` : 'O que você assistiu?';
  ir('diario');
  aba('buscar');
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
  $('#busca').reset();
  ir('inicio');
};

db.auth.getSession().then(({ data }) => data.session && abrirDiario(data.session.user));
