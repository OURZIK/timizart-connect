-- Timizart Connect : schéma initial.
-- Principe : tout contenu publié est lisible par tous ; les droits d'écriture sont vérifiés ici, dans la base.

create type role_app as enum ('MODERATOR_VILLAGE', 'ADMIN_VILLAGE', 'ADMIN_COMMUNE', 'SUPER_ADMIN'); -- ordre croissant de droits
create type lien_territoire as enum ('RESIDENT', 'ORIGINAIRE', 'DIASPORA');
create type statut_lien as enum ('PENDING', 'VERIFIED', 'REJECTED');
create type statut_signalement as enum ('RECU', 'EN_COURS', 'RESOLU', 'NON_RETENU');

create table villages (
  id int generated always as identity primary key,
  nom text not null unique
);
create table profiles (
  id uuid primary key,
  prenom text not null check (char_length(prenom) between 1 and 40),
  suspendu boolean not null default false
);
create table memberships (
  id int generated always as identity primary key,
  user_id uuid not null references profiles on delete cascade,
  village_id int not null references villages,
  lien lien_territoire not null,
  statut statut_lien not null default 'PENDING',
  decide_par uuid references profiles on delete set null,
  decide_le timestamptz,
  cree_le timestamptz not null default now(),
  unique (user_id, village_id)
);
create table user_roles (
  user_id uuid not null references profiles on delete cascade,
  role role_app not null,
  village_id int references villages,
  unique nulls not distinct (user_id, role, village_id),
  check ((role in ('MODERATOR_VILLAGE', 'ADMIN_VILLAGE')) = (village_id is not null))
);
create table media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete cascade,
  donnees bytea not null check (octet_length(donnees) <= 1500000),
  cree_le timestamptz not null default now()
);
create table posts (
  id int generated always as identity primary key,
  author_id uuid not null references profiles on delete cascade,
  village_id int references villages, -- null : fil communal
  categorie text not null check (categorie in ('ACTUALITE', 'ANNONCE', 'EVENEMENT')),
  texte text not null check (char_length(btrim(texte)) between 1 and 1000),
  media_id uuid references media on delete set null,
  masque boolean not null default false,
  cree_le timestamptz not null default now()
);
create table comments (
  id int generated always as identity primary key,
  post_id int not null references posts on delete cascade,
  author_id uuid not null references profiles on delete cascade,
  texte text not null check (char_length(btrim(texte)) between 1 and 500),
  masque boolean not null default false,
  cree_le timestamptz not null default now()
);
create table reactions (
  post_id int not null references posts on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  primary key (post_id, user_id)
);
create table content_flags (
  post_id int not null references posts on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  traite boolean not null default false,
  primary key (post_id, user_id)
);
create table reports (
  id int generated always as identity primary key,
  author_id uuid not null references profiles on delete cascade,
  village_id int not null references villages,
  categorie text not null check (categorie in ('ROUTE', 'ECLAIRAGE', 'EAU', 'DECHETS', 'DEGRADATION', 'AUTRE')),
  lieu text not null check (char_length(btrim(lieu)) between 1 and 120),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  commentaire text not null default '' check (char_length(commentaire) <= 200),
  media_id uuid references media on delete set null,
  statut statut_signalement not null default 'RECU',
  motif text check (char_length(motif) <= 120),
  transmis_le timestamptz,
  clos_le timestamptz,
  cree_le timestamptz not null default now(),
  check (categorie <> 'AUTRE' or btrim(commentaire) <> '')
);
create table alerts (
  id int generated always as identity primary key,
  author_id uuid not null references profiles on delete cascade,
  village_id int references villages, -- null : toute la commune
  message text not null check (char_length(btrim(message)) between 1 and 160),
  fin timestamptz not null,
  levee boolean not null default false,
  cree_le timestamptz not null default now()
);
-- E-mails à la mairie. Ne contient jamais l'identité de l'auteur.
create table outbox (
  id int generated always as identity primary key,
  report_id int not null unique references reports on delete cascade,
  objet text not null,
  corps text not null,
  envoye_le timestamptz,
  cree_le timestamptz not null default now()
);
create table audit_log (
  id int generated always as identity primary key,
  acteur uuid references profiles on delete set null,
  action text not null,
  cible text not null,
  cree_le timestamptz not null default now()
);
create index on posts (village_id, cree_le desc);
create index on comments (post_id);
create index on reports (village_id, statut);

-- ---------- Droits ----------
-- SECURITY DEFINER : ces fonctions lisent les rôles sans exposer les tables.
create function est_actif() returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from profiles where id = auth.uid() and not suspendu)
$$;
-- Héritage : un rôle suffit s'il est au moins égal au minimum demandé et couvre le périmètre.
create function a_role(minimum role_app, village int) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select est_actif() and exists (
    select 1 from user_roles r where r.user_id = auth.uid() and r.role >= minimum
      and (r.village_id is null or r.village_id = village))
$$;
create function est_verifie(village int) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select est_actif() and exists (
    select 1 from memberships m where m.user_id = auth.uid() and m.village_id = village and m.statut = 'VERIFIED')
$$;
create function mon_media(m uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select m is null or exists (select 1 from media where id = m and owner_id = auth.uid())
$$;
create function media_visible(m uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from posts p where p.media_id = m and not p.masque)
      or exists (select 1 from reports r where r.media_id = m
                 and (r.statut in ('EN_COURS', 'RESOLU') or r.author_id = auth.uid() or a_role('MODERATOR_VILLAGE', r.village_id)))
$$;
create function post_visible(p int) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from posts where id = p and not masque)
$$;
create function mon_signalement(r int) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from reports where id = r and author_id = auth.uid())
$$;
-- Nom affiché : prénom, puis village validé s'il existe.
create function nom_public(u uuid) returns text language sql stable security definer set search_path = public, pg_temp as $$
  select p.prenom || coalesce(', ' || (
    select v.nom || case when m.lien = 'DIASPORA' then ' (diaspora)' else '' end
    from memberships m join villages v on v.id = m.village_id
    where m.user_id = p.id and m.statut = 'VERIFIED' order by m.id limit 1), '')
  from profiles p where p.id = u
$$;

alter table villages enable row level security;
alter table profiles enable row level security;
alter table memberships enable row level security;
alter table user_roles enable row level security;
alter table media enable row level security;
alter table posts enable row level security;
alter table comments enable row level security;
alter table reactions enable row level security;
alter table content_flags enable row level security;
alter table reports enable row level security;
alter table alerts enable row level security;
alter table outbox enable row level security;
alter table audit_log enable row level security;

create policy lire on villages for select using (true);
create policy lire on profiles for select using (id = auth.uid());
create policy lire on memberships for select using (user_id = auth.uid() or a_role('ADMIN_VILLAGE', village_id));
create policy demander on memberships for insert with check (est_actif() and user_id = auth.uid() and statut = 'PENDING' and decide_par is null);
create policy lire on user_roles for select using (user_id = auth.uid());
create policy lire on media for select using (owner_id = auth.uid() or media_visible(id));
create policy ajouter on media for insert with check (est_actif() and owner_id = auth.uid());
create policy lire on posts for select using (not masque or a_role('MODERATOR_VILLAGE', village_id));
create policy publier on posts for insert with check (
  est_actif() and author_id = auth.uid() and not masque and mon_media(media_id)
  and (village_id is null or est_verifie(village_id)));
create policy lire on comments for select using (not masque and post_visible(post_id));
create policy commenter on comments for insert with check (est_actif() and author_id = auth.uid() and not masque and post_visible(post_id));
create policy lire on reactions for select using (true);
create policy reagir on reactions for insert with check (est_actif() and user_id = auth.uid() and post_visible(post_id));
create policy retirer on reactions for delete using (user_id = auth.uid());
create policy lire on content_flags for select using (user_id = auth.uid() or a_role('MODERATOR_VILLAGE', (select village_id from posts where id = post_id)));
create policy signaler on content_flags for insert with check (est_actif() and user_id = auth.uid() and not traite and post_visible(post_id));
create policy lire on reports for select using (statut in ('EN_COURS', 'RESOLU') or author_id = auth.uid() or a_role('MODERATOR_VILLAGE', village_id));
create policy signaler on reports for insert with check (
  est_actif() and author_id = auth.uid() and statut = 'RECU' and mon_media(media_id));
create policy lire on alerts for select using ((not levee and fin > now()) or a_role('ADMIN_VILLAGE', village_id));
create policy publier on alerts for insert with check (author_id = auth.uid() and not levee and fin > now() and a_role('ADMIN_VILLAGE', village_id));
create policy lire on outbox for select using (a_role('MODERATOR_VILLAGE', (select village_id from reports where id = report_id)));
create policy lire on audit_log for select using (a_role('SUPER_ADMIN', null));

-- ---------- Actions sensibles : une seule porte d'entrée par action ----------
create function valider_signalement(r int) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare s reports; v text;
begin
  select * into s from reports where id = r for update;
  if s.id is null or not a_role('MODERATOR_VILLAGE', s.village_id) then raise exception 'interdit' using errcode = '42501'; end if;
  if s.statut <> 'RECU' then raise exception 'deja_traite'; end if;
  select nom into v from villages where id = s.village_id;
  -- Prototype : l'envoi est simulé. En production, le statut changera après l'envoi réussi.
  insert into outbox (report_id, objet, corps, envoye_le) values (r,
    format('Signalement TC-%s, %s', lpad(r::text, 4, '0'), v),
    format(E'Bonjour,\n\nUn habitant nous signale un problème.\n\nCatégorie : %s\nVillage : %s\nLieu : %s\n%sPhoto : %s\n\nMerci de répondre à ce message pour nous informer de la suite.\n\nTimizart Connect, initiative citoyenne indépendante',
      case s.categorie when 'ECLAIRAGE' then 'Éclairage' when 'DECHETS' then 'Déchets' when 'DEGRADATION' then 'Dégradation' else initcap(s.categorie) end, v, s.lieu, case when s.commentaire <> '' then 'Commentaire : ' || s.commentaire || E'\n' else '' end,
      case when s.media_id is null then 'non fournie' else 'jointe' end), now());
  update reports set statut = 'EN_COURS', transmis_le = now() where id = r;
  insert into audit_log (acteur, action, cible) values (auth.uid(), 'valider_signalement', r::text);
end $$;

create function clore_signalement(r int, resolu boolean, raison text default null) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare s reports;
begin
  select * into s from reports where id = r for update;
  if s.id is null or not a_role('MODERATOR_VILLAGE', s.village_id) then raise exception 'interdit' using errcode = '42501'; end if;
  if resolu is null or s.statut <> (case when resolu then 'EN_COURS' else 'RECU' end)::statut_signalement then raise exception 'deja_traite'; end if;
  if not resolu and coalesce(btrim(raison), '') = '' then raise exception 'motif_obligatoire'; end if;
  update reports set statut = (case when resolu then 'RESOLU' else 'NON_RETENU' end)::statut_signalement,
    motif = case when resolu then null else raison end, clos_le = now() where id = r;
  insert into audit_log (acteur, action, cible) values (auth.uid(), case when resolu then 'resoudre_signalement' else 'refuser_signalement' end, r::text);
end $$;

create function decider_habitant(m int, accepte boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare d memberships;
begin
  select * into d from memberships where id = m for update;
  if d.id is null or accepte is null or d.user_id = auth.uid() or not a_role('ADMIN_VILLAGE', d.village_id) then raise exception 'interdit' using errcode = '42501'; end if;
  update memberships set statut = (case when accepte then 'VERIFIED' else 'REJECTED' end)::statut_lien, decide_par = auth.uid(), decide_le = now() where id = m;
  insert into audit_log (acteur, action, cible) values (auth.uid(), case when accepte then 'valider_habitant' else 'refuser_habitant' end, m::text);
end $$;

create function moderer_publication(p int, retirer boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare x posts;
begin
  select * into x from posts where id = p for update;
  if x.id is null or retirer is null or not a_role('MODERATOR_VILLAGE', x.village_id) then raise exception 'interdit' using errcode = '42501'; end if;
  update posts set masque = retirer where id = p;
  update content_flags set traite = true where post_id = p;
  insert into audit_log (acteur, action, cible) values (auth.uid(), case when retirer then 'retirer_publication' else 'garder_publication' end, p::text);
end $$;

create function lever_alerte(a int) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare x alerts;
begin
  select * into x from alerts where id = a for update;
  if x.id is null or not a_role('ADMIN_VILLAGE', x.village_id) then raise exception 'interdit' using errcode = '42501'; end if;
  update alerts set levee = true where id = a;
  insert into audit_log (acteur, action, cible) values (auth.uid(), 'lever_alerte', a::text);
end $$;

-- Un administrateur ne donne ou ne retire qu'un rôle strictement inférieur au sien, dans son périmètre, et jamais à lui-même.
create function changer_role(u uuid, r role_app, village int, donner boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if donner is null or u = auth.uid() or not est_actif() or not exists (
    select 1 from user_roles x where x.user_id = auth.uid() and x.role > r and x.role >= 'ADMIN_VILLAGE'
      and (x.village_id is null or x.village_id = village))
  then raise exception 'interdit' using errcode = '42501'; end if;
  if donner then insert into user_roles values (u, r, village) on conflict do nothing;
  else delete from user_roles where user_id = u and role = r and village_id is not distinct from village; end if;
  insert into audit_log (acteur, action, cible) values (auth.uid(), case when donner then 'donner_' else 'retirer_' end || r, u::text);
end $$;

-- ---------- Privilèges : rien par défaut, puis le strict nécessaire ----------
revoke all on all tables in schema public from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on villages, media, posts, comments, reactions, alerts to anon, authenticated;
-- La colonne author_id des signalements n'est jamais lisible, même par un administrateur.
grant select (id, village_id, categorie, lieu, commentaire, media_id, statut, motif, transmis_le, clos_le, cree_le) on reports to anon, authenticated;
grant select on profiles, memberships, user_roles, content_flags, outbox, audit_log to authenticated;
grant insert (user_id, village_id, lien) on memberships to authenticated;
grant insert (id, owner_id, donnees) on media to authenticated;
grant insert (author_id, village_id, categorie, texte, media_id) on posts to authenticated;
grant insert (post_id, author_id, texte) on comments to authenticated;
grant insert, delete on reactions to authenticated;
grant insert (post_id, user_id) on content_flags to authenticated;
grant insert (author_id, village_id, categorie, lieu, latitude, longitude, commentaire, media_id) on reports to authenticated;
grant insert (author_id, village_id, message, fin) on alerts to authenticated;
grant execute on function est_actif(), a_role(role_app, int), est_verifie(int), mon_media(uuid), media_visible(uuid), post_visible(int), mon_signalement(int), nom_public(uuid) to anon, authenticated;
grant execute on function valider_signalement(int), clore_signalement(int, boolean, text), decider_habitant(int, boolean), moderer_publication(int, boolean), lever_alerte(int), changer_role(uuid, role_app, int, boolean) to authenticated;
