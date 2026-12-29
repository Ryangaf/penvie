# Penvie

Diário de filmes, séries e animes: registre quando assistiu, dê uma nota e escreva sua resenha.

## Funcionalidades
- Cadastro e login com Supabase Auth
- Busca de filmes e séries (TMDB) e animes (AniList)
- Data, nota com meia estrela, resenha e marcação de reassistência

## Tecnologias
HTML, CSS, JavaScript, Supabase (Postgres, Auth e Edge Functions).

## Segurança
- Row Level Security: cada pessoa acessa apenas os próprios registros
- A chave do TMDB fica em um Secret do Supabase, fora do código
- `js/config.js` contém somente valores públicos

## Créditos
This product uses the TMDB API but is not endorsed or certified by TMDB.
