import { Message } from '@/components/message';
import { CarteSignalement, Onglets, Vide } from '@/components/ui';
import { enTantQue } from '@/lib/db';
import { session } from '@/lib/session';
import { lireSignalements } from '@/lib/signalements';

export default async function Suivi({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams, s = await session();
  const tous = p.vue === 'tous' || !s.id;
  const l = await enTantQue(s.id, (q) => lireSignalements(q, tous ? `r.statut in ('EN_COURS', 'RESOLU')` : 'mon_signalement(r.id)'));
  return (
    <>
      <Message m={p.m} /><h1 className="mb-3 text-3xl">Signalements</h1>
      <Onglets actif={tous ? 'tous' : 'mes'} liens={[...(s.id ? [['mes', 'Mes signalements', '/suivi'] as [string, string, string]] : []), ['tous', 'Tous les villages', '/suivi?vue=tous']]} />
      {l.length ? l.map((x) => <CarteSignalement key={x.id} s={x} />) : <Vide>Aucun signalement pour le moment.</Vide>}
    </>
  );
}
