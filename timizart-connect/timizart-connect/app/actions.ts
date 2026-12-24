'use server';
import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { enTantQue, MODE_DEMO, type Requete } from '@/lib/db';
import { utilisateurId } from '@/lib/session';
import { COMPTES_DEMO, DUREES } from '@/lib/constantes';

const texte = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const entier = (f: FormData, k: string) => { const n = Number(f.get(k)); return Number.isInteger(n) && n > 0 && n < 2 ** 31 ? n : null; };
const coord = (f: FormData, k: string) => (texte(f, k) && Number.isFinite(Number(f.get(k))) ? Number(f.get(k)) : null);

/** Exécute une écriture puis redirige. Les droits sont vérifiés par la base ; ici on traduit seulement ses refus. */
async function executer(chemin: string, succes: string, fn: (q: Requete, id: string) => Promise<unknown>) {
  const id = await utilisateurId();
  if (!id) redirect('/compte');
  let m = succes;
  try {
    await enTantQue(id, (q) => fn(q, id));
  } catch (e) {
    const { code = '', message = '' } = e as { code?: string; message?: string };
    m = message === 'photo' ? 'photo' : code === '42501' ? 'interdit' : /^2[23]|^P0001/.test(code) ? 'invalide' : 'erreur';
    if (m === 'erreur') console.error(e);
  }
  revalidatePath('/', 'layout');
  redirect(`${chemin}${chemin.includes('?') ? '&' : '?'}m=${m}`);
}

async function enregistrerPhoto(q: Requete, id: string, f: FormData) {
  const p = f.get('photo');
  if (!(p instanceof File) || p.size === 0) return null;
  const o = new Uint8Array(await p.arrayBuffer());
  if (o.length > 1_500_000 || o[0] !== 0xff || o[1] !== 0xd8 || o[2] !== 0xff) throw new Error('photo');
  const m = randomUUID();
  await q('insert into media (id, owner_id, donnees) values ($1, $2, $3)', [m, id, MODE_DEMO ? o : Buffer.from(o)]);
  return m;
}

export async function choisirCompte(f: FormData) {
  if (!MODE_DEMO) return;
  const c = await cookies(), id = texte(f, 'id');
  if (COMPTES_DEMO.some((x) => x.id === id)) c.set('demo', id, { httpOnly: true, sameSite: 'lax', path: '/' });
  else c.delete('demo');
  revalidatePath('/', 'layout');
  redirect('/');
}

export const publier = async (f: FormData) => {
  const v = entier(f, 'village');
  return executer(v ? `/?village=${v}` : '/?fil=commune', 'publie', async (q, id) =>
    q('insert into posts (author_id, village_id, categorie, texte, media_id) values ($1, $2, $3, $4, $5)', [id, v, texte(f, 'categorie'), texte(f, 'texte'), await enregistrerPhoto(q, id, f)]));
};
const retourFil = (f: FormData) => (entier(f, 'village') ? `/?village=${entier(f, 'village')}` : '/?fil=commune');
export const commenter = async (f: FormData) => executer(retourFil(f), 'publie', (q, id) =>
  q('insert into comments (post_id, author_id, texte) values ($1, $2, $3)', [entier(f, 'post'), id, texte(f, 'texte')]));
export const reagir = async (f: FormData) => {
  const id = await utilisateurId();
  if (!id) redirect('/compte');
  await enTantQue(id, async (q) => {
    const r = await q('delete from reactions where post_id = $1 and user_id = $2 returning post_id', [entier(f, 'post'), id]);
    if (!r.length) await q('insert into reactions (post_id, user_id) values ($1, $2)', [entier(f, 'post'), id]);
  });
  revalidatePath('/');
};
export const signalerContenu = async (f: FormData) => executer(retourFil(f), 'abus', (q, id) =>
  q('insert into content_flags (post_id, user_id) values ($1, $2) on conflict do nothing', [entier(f, 'post'), id]));

export const signaler = async (f: FormData) => executer('/suivi', 'signale', async (q, id) =>
  q('insert into reports (author_id, village_id, categorie, lieu, latitude, longitude, commentaire, media_id) values ($1, $2, $3, $4, $5, $6, $7, $8)',
    [id, entier(f, 'village'), texte(f, 'categorie'), texte(f, 'lieu'), coord(f, 'latitude'), coord(f, 'longitude'), texte(f, 'commentaire'), await enregistrerPhoto(q, id, f)]));
export const demanderVillage = async (f: FormData) => executer('/compte', 'demande', (q, id) =>
  q('insert into memberships (user_id, village_id, lien) values ($1, $2, $3)', [id, entier(f, 'village'), texte(f, 'lien')]));

export const validerSignalement = async (f: FormData) => executer('/gerer', 'transmis', (q) => q('select valider_signalement($1)', [entier(f, 'id')]));
export const resoudreSignalement = async (f: FormData) => executer('/gerer', 'resolu', (q) => q('select clore_signalement($1, true)', [entier(f, 'id')]));
export const refuserSignalement = async (f: FormData) => executer('/gerer', 'refuse', (q) => q('select clore_signalement($1, false, $2)', [entier(f, 'id'), texte(f, 'motif')]));
export const publierAlerte = async (f: FormData) => executer('/gerer?onglet=alertes', 'alerte', (q, id) => {
  const h = texte(f, 'duree');
  if (!(h in DUREES)) throw Object.assign(new Error(), { code: '22023' });
  return q('insert into alerts (author_id, village_id, message, fin) values ($1, $2, $3, now() + make_interval(hours => $4))', [id, entier(f, 'village'), texte(f, 'message'), Number(h)]);
});
export const leverAlerte = async (f: FormData) => executer('/gerer?onglet=alertes', 'levee', (q) => q('select lever_alerte($1)', [entier(f, 'id')]));
export const deciderHabitant = async (f: FormData) => executer('/gerer?onglet=habitants', 'habitant', (q) => q('select decider_habitant($1, $2)', [entier(f, 'id'), f.get('accepte') === 'oui']));
export const moderer = async (f: FormData) => executer('/gerer?onglet=contenus', 'modere', (q) => q('select moderer_publication($1, $2)', [entier(f, 'id'), f.get('retirer') === 'oui']));
