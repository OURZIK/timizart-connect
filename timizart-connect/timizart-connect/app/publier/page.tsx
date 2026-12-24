import Link from 'next/link';
import { publier } from '../actions';
import { ChampPhoto, Envoyer } from '@/components/client';
import { Vide } from '@/components/ui';
import { CATEGORIES_POST } from '@/lib/constantes';
import { session } from '@/lib/session';

export default async function Publier({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams, s = await session();
  if (!s.id) return <Vide><Link className="font-bold underline" href="/compte">Choisissez un compte</Link> pour publier.</Vide>;
  const valides = s.liens.filter((l) => l.statut === 'VERIFIED');
  return (
    <form action={publier}>
      <h1 className="text-3xl">Publier</h1>
      <label className="etiquette" htmlFor="village">Où ?</label>
      <select id="village" name="village" className="champ" defaultValue={p.fil === 'commune' ? '' : valides.some((l) => String(l.village_id) === p.village) ? p.village : ''}>
        {valides.map((l) => <option key={l.village_id} value={l.village_id}>{l.nom}</option>)}<option value="">Fil de la commune</option>
      </select>
      {!valides.length && <p className="mt-2 text-[15px] text-gris">Pour publier dans le fil d’un village, il faut être validé par son admin. <Link className="underline" href="/compte">Faire une demande</Link></p>}
      <label className="etiquette" htmlFor="categorie">Type</label>
      <select id="categorie" name="categorie" className="champ">{Object.entries(CATEGORIES_POST).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
      <label className="etiquette" htmlFor="texte">Votre message</label>
      <textarea id="texte" name="texte" required maxLength={1000} rows={5} className="champ" />
      <span className="etiquette">Photo (facultatif)</span><ChampPhoto />
      <p className="my-4 rounded-xl bg-pale p-3">Votre message sera visible par tous, même hors de la commune. Demandez l’accord des personnes avant de publier leur photo.</p>
      <Envoyer className="btn w-full text-lg">Publier</Envoyer>
    </form>
  );
}
