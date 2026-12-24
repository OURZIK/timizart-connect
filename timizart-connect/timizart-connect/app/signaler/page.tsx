import Link from 'next/link';
import { signaler } from '../actions';
import { ChampLieu, ChampPhoto, Envoyer } from '@/components/client';
import { Icone, Vide } from '@/components/ui';
import { CATEGORIES } from '@/lib/constantes';
import { session } from '@/lib/session';

export default async function Signaler() {
  const s = await session();
  if (!s.id) return <Vide><Link className="font-bold underline" href="/compte">Choisissez un compte</Link> pour signaler un problème.</Vide>;
  return (
    <form action={signaler} className="group">
      <h1 className="text-3xl">Signaler un problème</h1>
      <fieldset><legend className="etiquette">1. Quoi ?</legend>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(CATEGORIES).map(([k, t]) => (
            <label key={k} className="relative grid min-h-21 cursor-pointer place-content-center justify-items-center gap-1 rounded-xl bg-pale text-base font-bold text-foret has-checked:bg-foret has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-or">
              <input type="radio" name="categorie" value={k} required className="absolute inset-0 opacity-0" /><Icone nom={k} />{t}</label>
          ))}
        </div></fieldset>
      <label className="etiquette" htmlFor="lieu">2. Où ?</label><ChampLieu />
      <label className="etiquette" htmlFor="village">Village</label>
      <select id="village" name="village" className="champ" defaultValue={s.village.id}>{s.villages.map((v) => <option key={v.id} value={v.id}>{v.nom}</option>)}</select>
      <span className="etiquette">3. Photo (conseillée)</span><ChampPhoto />
      <label className="etiquette" htmlFor="commentaire">Commentaire (obligatoire pour « Autre »)</label>
      <input id="commentaire" name="commentaire" maxLength={200} className="champ" />
      <p className="my-4 rounded-xl bg-pale p-3">Après vérification, votre signalement est envoyé à la mairie sans votre nom. Évitez les visages et les plaques sur la photo. <b>En cas de danger, appelez d’abord les secours.</b></p>
      <Envoyer className="btn w-full text-lg">Envoyer</Envoyer>
    </form>
  );
}
