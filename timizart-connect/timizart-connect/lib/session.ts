import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { enTantQue, MODE_DEMO } from './db';
import { COMPTES_DEMO } from './constantes';

/** Prototype : choix d'un compte fictif. À remplacer par Supabase Auth ; rien d'autre ne change dans l'application. */
export async function utilisateurId(): Promise<string | null> {
  if (!MODE_DEMO) return null;
  const v = (await cookies()).get('demo')?.value;
  return COMPTES_DEMO.some((c) => c.id === v) ? v! : null;
}

export type Lien = { village_id: number; nom: string; lien: string; statut: 'PENDING' | 'VERIFIED' | 'REJECTED' };
export const session = cache(async () => {
  const id = await utilisateurId();
  return enTantQue(id, async (q) => {
    const villages = await q<{ id: number; nom: string }>('select id, nom from villages order by nom');
    if (!id) return { id, prenom: null, liens: [] as Lien[], roles: [], villages, village: villages[0] };
    const [p] = await q<{ prenom: string }>('select prenom from profiles where id = $1', [id]);
    const liens = await q<Lien>('select m.village_id, v.nom, m.lien, m.statut from memberships m join villages v on v.id = m.village_id where m.user_id = $1 order by m.id', [id]);
    const roles = await q<{ role: string; village_id: number | null }>('select role, village_id from user_roles');
    const village = villages.find((v) => v.id === liens[0]?.village_id) ?? villages[0];
    return { id, prenom: p?.prenom ?? null, liens, roles, villages, village };
  });
});
