const $ = (s) => document.querySelector(s);
const ler = (chave, padrao) => {
  try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; } catch { return padrao; }
};
const gravar = (chave, valor) => {
  try { localStorage.setItem(chave, JSON.stringify(valor)); } catch {}
};

let filmes = ler('penvie:filmes', []);

function ir(tela) {
  document.querySelectorAll('section').forEach((s) => (s.hidden = s.id !== tela));
}

function desenhar() {
  const itens = filmes.map((filme, i) => {
    const li = document.createElement('li');
    const texto = document.createElement('span');
    texto.textContent = `${filme.titulo} ${'★'.repeat(filme.nota)}`;
    const apagar = document.createElement('button');
    apagar.className = 'link';
    apagar.textContent = 'Remover';
    apagar.onclick = () => { filmes.splice(i, 1); salvar(); };
    li.append(texto, apagar);
    return li;
  });
  if (!itens.length) {
    const vazio = document.createElement('li');
    vazio.textContent = 'Adicione o último filme que você viu.';
    itens.push(vazio);
  }
  $('#lista').replaceChildren(...itens);
}

function salvar() {
  gravar('penvie:filmes', filmes);
  desenhar();
}

function abrirDiario(nome) {
  $('#ola').textContent = nome ? `Diário de ${nome}` : 'Seu diário';
  desenhar();
  ir('diario');
}

document.querySelectorAll('[data-ir]').forEach((b) => (b.onclick = () => ir(b.dataset.ir)));

// Demonstração: não há servidor, e a senha nunca é guardada.
document.querySelectorAll('.conta').forEach((form) => {
  form.onsubmit = (e) => {
    e.preventDefault();
    const nome = new FormData(form).get('nome');
    if (nome) gravar('penvie:nome', nome);
    form.reset();
    abrirDiario(ler('penvie:nome', ''));
  };
});

document.querySelectorAll('.social button').forEach((b) => {
  b.onclick = () => ($('#aviso').textContent = 'Login social ainda não disponível nesta demonstração.');
});

$('#novo').onsubmit = (e) => {
  e.preventDefault();
  const dados = new FormData(e.target);
  const titulo = dados.get('titulo').trim();
  if (!titulo) return;
  filmes.unshift({ titulo, nota: Number(dados.get('nota')) });
  e.target.reset();
  salvar();
};

$('#sair').onclick = () => ir('inicio');
