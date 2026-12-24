import { deciderHabitant, leverAlerte, moderer, publierAlerte, refuserSignalement, resoudreSignalement, validerSignalement } from '../actions';
import { Envoyer } from '@/components/client';
import { Message } from '@/components/message';
import { CarteSignalement, Onglets, Vide } from '@/components/ui';
import { DUREES, LIENS, MOTIFS, quand } from '@/lib/constantes';
import { enTantQue, type Requete } from '@/lib/db';
import { session } from '@/lib/session';
import { lireSignalements } from '@/lib/signalements';

const Cache = ({ id }: { id: number }) => <input type="hidden" name="id" value={id} />;

async function Signalements({ q }: { q: Requete }) {
  const l = await lireSignalements(q, `r.statut in ('RECU', 'EN_COURS') and a_role('MODERATOR_VILLAGE', r.village_id)`);
  const mails = await q<{ report_id: number; objet: string; corps: string }>('select report_id, objet, corps from outbox');
  const a = l.filter((x) => x.statut === 'RECU'), b = l.filter((x) => x.statut === 'EN_COURS');
  return (
    <>
      <h2 className="mt-4 mb-2 text-xl">À vérifier ({a.length})</h2>
      {a.length ? a.map((x) => (
        <CarteSignalement key={x.id} s={x}>
          <form action={validerSignalement} className="mt-3"><Cache id={x.id} /><Envoyer className="btn w-full">Valider et transmettre à la mairie</Envoyer></form>
          <details className="mt-1"><summary className="min-h-11 content-center font-bold underline">Ne pas retenir</summary>
            <form action={refuserSignalement} className="flex gap-2"><Cache id={x.id} /><select name="motif" aria-label="Motif" className="champ">{MOTIFS.map((m) => <option key={m}>{m}</option>)}</select><Envoyer className="btn-2">Confirmer</Envoyer></form></details>
        </CarteSignalement>
      )) : <Vide>Tout est vérifié.</Vide>}
      <h2 className="mt-5 mb-2 text-xl">En cours ({b.length})</h2>
      {b.length ? b.map((x) => {
        const m = mails.find((y) => y.report_id === x.id);
        return (
          <CarteSignalement key={x.id} s={x}>
            {m && <details><summary className="min-h-11 content-center font-bold underline">Voir l’e-mail à la mairie</summary><div className="rounded-xl bg-pale p-3 text-base"><b>{m.objet}</b><p className="mt-2 break-words whitespace-pre-line">{m.corps}</p></div></details>}
            <form action={resoudreSignalement} className="mt-3"><Cache id={x.id} /><Envoyer className="btn w-full">Marquer comme résolu</Envoyer></form>
          </CarteSignalement>
        );
      }) : <Vide>Aucun signalement en cours.</Vide>}
    </>
  );
}

async function Alertes({ q, commune, villages }: { q: Requete; commune: boolean; villages: { id: number; nom: string }[] }) {
  const l = await q<{ id: number; message: string; fin: Date; village: string | null }>(`select a.id, a.message, a.fin, v.nom as village from alerts a left join villages v on v.id = a.village_id where not a.levee and a.fin > now() and a_role('ADMIN_VILLAGE', a.village_id) order by a.id desc`);
  return (
    <>
      <form action={publierAlerte}>
        <label className="etiquette" htmlFor="message">Message</label><textarea id="message" name="message" required maxLength={160} rows={2} placeholder="Exemple : route bloquée à l’entrée du village" className="champ" />
        <label className="etiquette" htmlFor="village">Pour qui ?</label><select id="village" name="village" className="champ">{villages.map((v) => <option key={v.id} value={v.id}>{v.nom}</option>)}{commune && <option value="">Toute la commune</option>}</select>
        <label className="etiquette" htmlFor="duree">Afficher pendant</label><select id="duree" name="duree" defaultValue="24" className="champ">{Object.entries(DUREES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
        <div className="mt-4"><Envoyer className="btn w-full">Publier l’alerte</Envoyer></div>
      </form>
      <h2 className="mt-5 mb-2 text-xl">Alertes affichées</h2>
      {l.length ? l.map((a) => <article key={a.id} className="carte mb-3"><h3 className="text-lg font-bold break-words">{a.message}</h3><p className="text-gris">{a.village ?? 'Toute la commune'}, jusqu’au {quand(a.fin)}</p><form action={leverAlerte} className="mt-2"><Cache id={a.id} /><Envoyer className="btn-2">Lever l’alerte</Envoyer></form></article>) : <Vide>Aucune alerte affichée.</Vide>}
    </>
  );
}

async function Habitants({ q }: { q: Requete }) {
  const l = await q<{ id: number; nom: string; village: string; lien: keyof typeof LIENS }>(`select m.id, nom_public(m.user_id) as nom, v.nom as village, m.lien from memberships m join villages v on v.id = m.village_id where m.statut = 'PENDING' and a_role('ADMIN_VILLAGE', m.village_id) and m.user_id <> auth.uid() order by m.id`);
  return (
    <>
      <p className="mb-3">Validez uniquement les personnes que vous connaissez. Aucun document n’est demandé.</p>
      {l.length ? l.map((d) => <article key={d.id} className="carte mb-3"><h3 className="text-lg font-bold">{d.nom}</h3><p>{d.village} : « {LIENS[d.lien]} »</p><form action={deciderHabitant} className="mt-2 flex gap-2"><Cache id={d.id} /><button name="accepte" value="oui" className="btn flex-1">Valider</button><button name="accepte" value="non" className="btn-2 flex-1">Refuser</button></form></article>) : <Vide>Aucune demande en attente.</Vide>}
    </>
  );
}

async function Contenus({ q }: { q: Requete }) {
  const l = await q<{ id: number; auteur: string; texte: string; n: number }>(`select p.id, nom_public(p.author_id) as auteur, p.texte, count(*)::int as n from content_flags f join posts p on p.id = f.post_id where not f.traite and a_role('MODERATOR_VILLAGE', p.village_id) group by p.id, p.author_id, p.texte order by n desc`);
  return l.length ? l.map((d) => <article key={d.id} className="carte mb-3"><p className="text-[15px] text-gris">{d.auteur}, signalé {d.n} fois</p><p className="my-1 break-words">{d.texte}</p><form action={moderer} className="flex gap-2"><Cache id={d.id} /><button name="retirer" value="oui" className="btn flex-1">Retirer</button><button name="retirer" value="non" className="btn-2 flex-1">Garder</button></form></article>) : <Vide>Aucun contenu à examiner.</Vide>;
}

export default async function Gerer({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams, s = await session();
  if (!s.roles.length) return <Vide>Cet espace est réservé aux admins et modérateurs.</Vide>;
  const commune = s.roles.some((r) => r.village_id === null), admin = s.roles.some((r) => r.role !== 'MODERATOR_VILLAGE');
  const onglet = p.onglet ?? 'signalements';
  const villages = commune ? s.villages : s.villages.filter((v) => s.roles.some((r) => r.village_id === v.id && r.role !== 'MODERATOR_VILLAGE'));
  const vue = await enTantQue(s.id, async (q) => onglet === 'alertes' ? Alertes({ q, commune, villages }) : onglet === 'habitants' ? Habitants({ q }) : onglet === 'contenus' ? Contenus({ q }) : Signalements({ q }));
  return (
    <>
      <Message m={p.m} /><h1 className="mb-3 text-3xl">{commune ? 'Gérer la commune' : 'Gérer le village'}</h1>
      <Onglets actif={onglet} liens={[['signalements', 'Signalements', '/gerer'], ...(admin ? [['alertes', 'Alertes', '/gerer?onglet=alertes'], ['habitants', 'Habitants', '/gerer?onglet=habitants']] as [string, string, string][] : []), ['contenus', 'Contenus', '/gerer?onglet=contenus']]} />
      {vue}
    </>
  );
}
