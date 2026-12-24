import Link from 'next/link';
import { commenter, reagir, signalerContenu } from './actions';
import { Envoyer } from '@/components/client';
import { Message } from '@/components/message';
import { Icone, Onglets, Photo, Vide } from '@/components/ui';
import { CATEGORIES_POST, quand } from '@/lib/constantes';
import { enTantQue } from '@/lib/db';
import { session } from '@/lib/session';

type Post = { id: number; auteur: string; categorie: keyof typeof CATEGORIES_POST; texte: string; media_id: string | null; cree_le: Date; jaime: number; moi: boolean };
type Com = { id: number; post_id: number; auteur: string; texte: string };

export default async function Fil({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams, s = await session();
  const commune = p.fil === 'commune';
  const village = s.villages.find((v) => String(v.id) === p.village) ?? s.village;
  const v = commune ? null : village.id;
  const { posts, coms, alertes } = await enTantQue(s.id, async (q) => {
    const posts = await q<Post>(`select p.id, nom_public(p.author_id) as auteur, p.categorie, p.texte, p.media_id, p.cree_le,
        (select count(*)::int from reactions r where r.post_id = p.id) as jaime,
        exists (select 1 from reactions r where r.post_id = p.id and r.user_id = $2) as moi
      from posts p where not p.masque and p.village_id is not distinct from $1::int order by p.cree_le desc, p.id desc limit 50`, [v, s.id]);
    return {
      posts,
      coms: await q<Com>('select id, post_id, nom_public(author_id) as auteur, texte from comments where post_id = any($1::int[]) order by id', [posts.map((x) => x.id)]),
      alertes: await q<{ id: number; message: string; fin: Date }>('select id, message, fin from alerts where not levee and fin > now() and (village_id is null or village_id = $1::int) order by id desc', [v]),
    };
  });
  const cache = <input type="hidden" name="village" value={v ?? ''} />;
  return (
    <>
      <Message m={p.m} />
      <h1 className="sr-only">{commune ? 'Fil de la commune' : `Fil de ${village.nom}`}</h1>
      <Onglets actif={commune ? 'commune' : String(village.id)} liens={[...s.villages.map((x): [string, string, string] => [String(x.id), x.nom, `/?village=${x.id}`]), ['commune', 'Commune', '/?fil=commune']]} />
      {alertes.map((a) => (
        <div key={a.id} className="mb-3 flex gap-2.5 rounded-2xl bg-or p-3"><Icone nom="cloche" /><p><b className="block text-lg leading-tight break-words">{a.message}</b><span className="text-[15px]">Alerte valable jusqu’au {quand(a.fin)}</span></p></div>
      ))}
      <Link href={`/publier?${commune ? 'fil=commune' : `village=${village.id}`}`} className="btn-2 w-full"><Icone nom="plus" />Publier</Link>
      {!posts.length && <div className="mt-4"><Vide>Aucune publication pour le moment.</Vide></div>}
      {posts.map((x) => {
        const c = coms.filter((y) => y.post_id === x.id);
        return (
          <article key={x.id} className="border-b border-ligne py-4">
            <p className="text-[15px] text-gris"><b>{CATEGORIES_POST[x.categorie]}</b> · {x.auteur} · {quand(x.cree_le)}</p>
            <p className="mt-1 text-[19px] leading-snug font-bold break-words whitespace-pre-line">{x.texte}</p>
            {x.media_id && <Photo id={x.media_id} alt={`Photo publiée par ${x.auteur}`} />}
            <div className="flex items-center justify-between">
              <form action={reagir}><input type="hidden" name="post" value={x.id} /><button aria-pressed={x.moi} aria-label={`J’aime, ${x.jaime}`} className={`flex min-h-11 items-center gap-1.5 pr-3 font-bold ${x.moi ? 'text-brique' : 'text-foret'}`}><Icone nom="coeur" plein={x.moi} />{x.jaime}</button></form>
              {s.id && <form action={signalerContenu}>{cache}<input type="hidden" name="post" value={x.id} /><button aria-label="Signaler ce contenu" className="grid size-11 place-items-center text-gris"><Icone nom="drapeau" /></button></form>}
            </div>
            <details><summary className="flex min-h-11 items-center gap-1.5 font-bold text-foret"><Icone nom="bulle" />{c.length ? `${c.length} commentaire${c.length > 1 ? 's' : ''}` : 'Commenter'}</summary>
              {c.map((y) => <p key={y.id} className="mt-1.5 rounded-xl bg-pale px-3 py-2 break-words"><b className="block text-[15px]">{y.auteur}</b>{y.texte}</p>)}
              {s.id ? <form action={commenter} className="mt-2 flex gap-2">{cache}<input type="hidden" name="post" value={x.id} /><input name="texte" required maxLength={500} aria-label="Votre commentaire" placeholder="Votre commentaire" className="champ" /><Envoyer>Envoyer</Envoyer></form>
                : <p className="mt-2"><Link className="font-bold underline" href="/compte">Choisissez un compte</Link> pour commenter.</p>}
            </details>
          </article>
        );
      })}
    </>
  );
}
