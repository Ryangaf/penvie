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

## Estrutura
    index.html
    assets/  css/  js/
    supabase/schema.sql
    supabase/functions/tmdb/

## Configuração
1. Rode `supabase/schema.sql` no SQL Editor do Supabase.
2. Crie a Edge Function `tmdb` com o conteúdo de `supabase/functions/tmdb/index.ts` e desative "Verify JWT" (a função confere o login).
3. Em Edge Functions > Secrets, crie `TMDB_KEY` com a API key (v3) do TMDB.
4. Preencha `js/config.js` e configure o endereço do site em Authentication > URL Configuration.

## Créditos
This product uses the TMDB API but is not endorsed or certified by TMDB.
