import { choisirCompte, demanderVillage } from '../actions';
import { Envoyer } from '@/components/client';
import { Message } from '@/components/message';
import { COMPTES_DEMO, LIENS } from '@/lib/constantes';
import { MODE_DEMO } from '@/lib/db';
import { session } from '@/lib/session';

const STATUT = { PENDING: 'en attente de validation', VERIFIED: 'validé', REJECTED: 'refusé' };
export default async function Compte({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams, s = await session();
  const libres = s.villages.filter((v) => !s.liens.some((l) => l.village_id === v.id));
  return (
    <>
      <Message m={p.m} /><h1 className="text-3xl">{s.prenom ?? 'Visiteur'}</h1>
      {s.id && <><h2 className="mt-4 mb-2 text-xl">Mes villages</h2>
        {s.liens.length ? <ul>{s.liens.map((l) => <li key={l.village_id} className="carte mb-2"><b>{l.nom}</b> : {STATUT[l.statut]}</li>)}</ul> : <p>Aucun village pour le moment.</p>}
        {libres.length > 0 && <details className="mt-1"><summary className="min-h-11 content-center font-bold underline">Rejoindre un village</summary>
          <form action={demanderVillage} className="grid gap-2"><select name="village" aria-label="Village" className="champ">{libres.map((v) => <option key={v.id} value={v.id}>{v.nom}</option>)}</select><select name="lien" aria-label="Votre lien avec le village" className="champ">{Object.entries(LIENS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select><Envoyer>Envoyer la demande</Envoyer></form></details>}</>}
      {MODE_DEMO ? <><h2 className="mt-6 mb-1 text-xl">Essayer un autre compte</h2><p className="mb-3">Comptes fictifs, sans mot de passe. La vraie inscription par e-mail viendra ensuite.</p>
        <form action={choisirCompte} className="grid gap-2">{COMPTES_DEMO.map((c) => <button key={c.id} name="id" value={c.id} aria-pressed={c.id === s.id} className={`min-h-13 rounded-xl px-4 py-2 text-left ${c.id === s.id ? 'bg-foret text-white' : 'bg-pale'}`}><b>{c.nom}</b>, {c.role}</button>)}<button name="id" value="" className="btn-2">Rester visiteur</button></form></>
        : <p className="mt-4">La connexion n’est pas encore disponible.</p>}
    </>
  );
}
