-- Reproduit en local ce que Supabase fournit déjà. Ne jamais exécuter sur Supabase.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$
  select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
$$ ;
grant usage on schema auth to anon, authenticated;
