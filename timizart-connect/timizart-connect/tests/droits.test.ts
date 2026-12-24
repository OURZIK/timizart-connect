import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it } from 'vitest';

const sql = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const DYHIA = id(1), LOUNIS = id(2), KARIM = id(3), NADIA = id(4), SAMIR = id(5), YANIS = id(6);
let db: PGlite;

const as = <T = Record<string, unknown>>(user: string | null, q: string, p: unknown[] = []) =>
  db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [user ? JSON.stringify({ sub: user }) : '']);
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    return (await tx.query<T>(q, p)).rows;
  });
const refuse = (p: Promise<unknown>) => expect(p).rejects.toThrow(/row-level security|permission denied|interdit/);
const publier = (u: string, v: number | null) => as(u, `insert into posts (author_id, village_id, categorie, texte) values ($1, $2, 'ACTUALITE', 'Bonjour')`, [u, v]);
const signaler = (u: string) => as(u, `insert into reports (author_id, village_id, categorie, lieu) values ($1, 1, 'EAU', 'Place')`, [u]);

beforeEach(async () => {
  db = new PGlite();
  for (const f of ['db/local-bootstrap.sql', 'supabase/migrations/0001_init.sql', 'db/seed-demo.sql']) await db.exec(sql(f));
});

describe('publications', () => {
  it('un habitant et la diaspora validés publient dans leur village', async () => { await publier(DYHIA, 1); await publier(KARIM, 1); });
  it('un habitant du village A ne publie pas dans le village B', async () => { await refuse(publier(DYHIA, 2)); await refuse(publier(YANIS, 1)); });
  it('une personne non validée publie seulement dans le fil communal', async () => { await refuse(publier(NADIA, 1)); await publier(NADIA, null); });
  it('un visiteur lit tout mais n’écrit rien', async () => {
    expect(await as(null, 'select id from posts')).toHaveLength(4);
    await refuse(as(null, `insert into posts (author_id, categorie, texte) values ($1, 'ACTUALITE', 'x')`, [DYHIA]));
  });
  it('on ne publie pas au nom d’un autre', () => refuse(as(DYHIA, `insert into posts (author_id, categorie, texte) values ($1, 'ACTUALITE', 'x')`, [KARIM])));
  it('un compte suspendu ne publie plus', async () => { await db.query('update profiles set suspendu = true where id = $1', [DYHIA]); await refuse(publier(DYHIA, 1)); });
  it('une publication retirée disparaît, avec ses commentaires', async () => {
    await as(LOUNIS, 'select moderer_publication(2, true)');
    expect(await as(null, 'select id from posts where id = 2')).toHaveLength(0);
    expect(await as(null, 'select id from comments where post_id = 2')).toHaveLength(0);
  });
});

describe('signalements', () => {
  it('ne révèle jamais l’auteur, même à un administrateur', async () => {
    for (const u of [null, DYHIA, LOUNIS, SAMIR]) await refuse(as(u, 'select author_id from reports'));
    await refuse(as(LOUNIS, 'select * from reports'));
  });
  it('reste invisible au public avant vérification', async () => {
    expect(await as(null, `select id from reports where statut = 'RECU'`)).toHaveLength(0);
    expect(await as(YANIS, `select id from reports where statut = 'RECU'`)).toHaveLength(0);
    expect(await as(DYHIA, `select id from reports where statut = 'RECU'`)).toHaveLength(1);
    expect(await as(LOUNIS, `select id from reports where statut = 'RECU'`)).toHaveLength(1);
  });
  it('part une seule fois à la mairie, sans le nom de l’auteur', async () => {
    await as(LOUNIS, 'select valider_signalement(3)');
    await expect(as(LOUNIS, 'select valider_signalement(3)')).rejects.toThrow('deja_traite');
    const m = await as<{ corps: string }>(LOUNIS, 'select corps from outbox');
    expect(m).toHaveLength(1); expect(m[0].corps).not.toContain('Dyhia');
    expect(await as(DYHIA, 'select id from outbox')).toHaveLength(0);
  });
  it('un signalement non retenu n’est pas envoyé et exige un motif', async () => {
    await expect(as(LOUNIS, `select clore_signalement(3, false, ' ')`)).rejects.toThrow('motif_obligatoire');
    await as(LOUNIS, `select clore_signalement(3, false, 'Déjà signalé')`);
    expect(await as(LOUNIS, 'select id from outbox')).toHaveLength(0);
  });
  it('un membre ne valide pas et ne change pas le statut', async () => {
    await refuse(as(DYHIA, 'select valider_signalement(3)'));
    await refuse(as(DYHIA, `update reports set statut = 'RESOLU'`));
    await signaler(NADIA);
  });
  it('« Autre » exige un commentaire', () => expect(as(DYHIA, `insert into reports (author_id, village_id, categorie, lieu) values ($1, 1, 'AUTRE', 'Place')`, [DYHIA])).rejects.toThrow(/check/));
});

describe('alertes et administration', () => {
  const alerte = (u: string, v: number | null) => as(u, `insert into alerts (author_id, village_id, message, fin) values ($1, $2, 'Route bloquée', now() + interval '1 day')`, [u, v]);
  it('seul un administrateur publie une alerte, dans son périmètre', async () => {
    await refuse(alerte(DYHIA, 1)); await alerte(LOUNIS, 1); await refuse(alerte(LOUNIS, 2)); await refuse(alerte(LOUNIS, null));
    await alerte(SAMIR, 1); await alerte(SAMIR, null);
  });
  it('une alerte levée ou expirée n’est plus visible', async () => {
    await as(LOUNIS, 'select lever_alerte(1)'); expect(await as(null, 'select id from alerts')).toHaveLength(0);
    await alerte(LOUNIS, 1); await db.query(`update alerts set fin = now() - interval '1 minute'`);
    expect(await as(null, 'select id from alerts')).toHaveLength(0);
  });
  it('l’administrateur valide un habitant, qui peut alors publier', async () => {
    await refuse(as(NADIA, 'select decider_habitant(4, true)'));
    await as(LOUNIS, 'select decider_habitant(4, true)'); await publier(NADIA, 1);
  });
  it('personne ne se valide ni ne se promeut soi-même', async () => {
    await refuse(as(YANIS, `insert into memberships (user_id, village_id, lien, statut) values ($1, 1, 'RESIDENT', 'VERIFIED')`, [YANIS]));
    await refuse(as(LOUNIS, `select changer_role($1, 'MODERATOR_VILLAGE', 1, true)`, [LOUNIS]));
    await refuse(as(DYHIA, `insert into user_roles values ($1, 'SUPER_ADMIN', null)`, [DYHIA]));
  });
  it('un rôle ne se donne que vers le bas et dans son périmètre', async () => {
    await as(LOUNIS, `select changer_role($1, 'MODERATOR_VILLAGE', 1, true)`, [DYHIA]);
    await refuse(as(LOUNIS, `select changer_role($1, 'ADMIN_VILLAGE', 1, true)`, [DYHIA]));
    await refuse(as(LOUNIS, `select changer_role($1, 'MODERATOR_VILLAGE', 2, true)`, [YANIS]));
    await refuse(as(DYHIA, `select changer_role($1, 'MODERATOR_VILLAGE', 1, true)`, [KARIM]));
    await as(SAMIR, `select changer_role($1, 'ADMIN_VILLAGE', 2, true)`, [YANIS]);
  });
  it('la liste des membres n’est pas publique', async () => {
    await refuse(as(null, 'select * from profiles'));
    expect(await as(DYHIA, 'select * from profiles')).toHaveLength(1);
    expect(await as(DYHIA, 'select * from memberships')).toHaveLength(1);
  });
});
