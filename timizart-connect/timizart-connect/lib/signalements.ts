import 'server-only';
import type { Requete } from './db';
import type { Signalement } from '@/components/ui';
export const lireSignalements = (q: Requete, condition: string, params: unknown[] = []) =>
  q<Signalement>(`select r.id, v.nom as village, r.categorie, r.lieu, r.commentaire, r.media_id, r.statut, r.motif, r.transmis_le, r.cree_le
    from reports r join villages v on v.id = r.village_id where ${condition} order by r.cree_le desc, r.id desc limit 100`, params);
