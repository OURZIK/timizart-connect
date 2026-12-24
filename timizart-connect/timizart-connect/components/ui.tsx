import Link from 'next/link';
import type { ReactNode } from 'react';
import { CATEGORIES, quand, reference } from '@/lib/constantes';

const TRACES: Record<string, string> = {
  accueil: 'M3 11l9-8 9 8v10H3zM10 21v-6h4v6', plus: 'M12 5v14M5 12h14', liste: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', bouclier: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  compte: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4 4-6 8-6s8 2 8 6', coeur: 'M12 20S3 14.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 14.500 12 20 12 20z', bulle: 'M4 4h16v12H9l-5 4z', drapeau: 'M5 21V4h13l-3 4 3 4H5',
  photo: 'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8', lieu: 'M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5', cloche: 'M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  ROUTE: 'M8 3L4 21M16 3l4 18M12 4v3M12 11v3M12 18v3', ECLAIRAGE: 'M9 18h6M10 21h4M9 18c0-3-4-4.500-4-9a7 7 0 0 1 14 0c0 4.500-4 6-4 9', EAU: 'M12 3s7 7.500 7 12a7 7 0 0 1-14 0c0-4.500 7-12 7-12z',
  DECHETS: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6', DEGRADATION: 'M3 4h18v16H3zM12 4l-3 5 5 3-4 8', AUTRE: 'M5 12h.01M12 12h.01M19 12h.01',
};
export const Icone = ({ nom, plein }: { nom: string; plein?: boolean }) => (
  <svg viewBox="0 0 24 24" className="size-6 flex-none" fill={plein ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={TRACES[nom]} /></svg>
);
export const Onglets = ({ liens, actif }: { liens: [string, string, string][]; actif: string }) => (
  <nav className="mb-3 flex gap-1.5 overflow-x-auto">
    {liens.map(([cle, titre, href]) => (
      <Link key={cle} href={href} aria-current={cle === actif ? 'page' : undefined} className={`flex min-h-11 flex-auto items-center justify-center rounded-xl px-2 text-base font-bold whitespace-nowrap ${cle === actif ? 'bg-foret text-white' : 'bg-pale text-foret'}`}>{titre}</Link>
    ))}
  </nav>
);
export const Vide = ({ children }: { children: ReactNode }) => <p className="rounded-2xl bg-pale px-4 py-6 text-center">{children}</p>;
// eslint-disable-next-line @next/next/no-img-element
export const Photo = ({ id, alt }: { id: string; alt: string }) => <img src={`/media/${id}`} alt={alt} loading="lazy" className="my-2 max-h-96 w-full rounded-xl object-cover" />;

export type Signalement = { id: number; village: string; categorie: keyof typeof CATEGORIES; lieu: string; commentaire: string; media_id: string | null; statut: 'RECU' | 'EN_COURS' | 'RESOLU' | 'NON_RETENU'; motif: string | null; transmis_le: Date | null; cree_le: Date };
export function CarteSignalement({ s, children }: { s: Signalement; children?: ReactNode }) {
  const rang = ['RECU', 'EN_COURS', 'RESOLU'].indexOf(s.statut);
  return (
    <article className="carte mb-3">
      <h3 className="text-lg leading-tight font-bold break-words">{CATEGORIES[s.categorie]} · {s.lieu}</h3>
      <p className="text-[15px] text-gris">{reference(s.id)}, {s.village}, {quand(s.cree_le)}</p>
      {s.media_id && <Photo id={s.media_id} alt={`Photo du signalement : ${CATEGORIES[s.categorie]}`} />}
      {s.commentaire && <p className="mt-1 break-words">{s.commentaire}</p>}
      {s.statut === 'NON_RETENU' ? <p className="mt-2 font-bold text-brique">Non retenu : {s.motif}</p> : (
        <ol className="mt-3 grid grid-cols-3 gap-1 text-[15px] font-bold">
          {['Reçu', 'En cours', 'Résolu'].map((t, i) => <li key={t} aria-current={i === rang ? 'step' : undefined} className={`border-t-[6px] pt-1 ${i <= rang ? 'border-foret-2 text-foret' : 'border-ligne text-gris'}`}>{t}</li>)}
        </ol>
      )}
      {s.transmis_le && <p className="mt-1 text-[15px] text-gris">Transmis à la mairie le {quand(s.transmis_le)}</p>}
      {children}
    </article>
  );
}
