import '@fontsource/alegreya/800.css';
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/700.css';
import '@fontsource/alegreya-sans/800.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icone } from '@/components/ui';
import { MODE_DEMO } from '@/lib/db';
import { session } from '@/lib/session';

export const metadata: Metadata = { title: 'Timizart Connect', description: 'Le fil des villages de Timizart Nath Djennad', robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: '#174c3c', width: 'device-width', initialScale: 1 };
export const dynamic = 'force-dynamic';

export default async function Layout({ children }: { children: ReactNode }) {
  const s = await session();
  const liens = [['/', 'accueil', 'Accueil'], ['/signaler', 'plus', 'Signaler'], ['/suivi', 'liste', 'Suivi'], ...(s.roles.length ? [['/gerer', 'bouclier', 'Gérer']] : []), ['/compte', 'compte', 'Compte']];
  return (
    <html lang="fr">
      <body>
        <div className="mx-auto flex min-h-dvh max-w-[520px] flex-col bg-white">
          <header className="flex items-center justify-between gap-3 bg-foret px-4 py-3 text-white">
            <Link href="/" className="font-titre text-2xl font-extrabold">Timizart Connect</Link>
            <Link href="/compte" className="text-base">{s.prenom ?? 'Visiteur'}</Link>
          </header>
          {MODE_DEMO && <p className="bg-nuit px-4 py-1.5 text-[15px] text-white">Prototype : personnes et contenus fictifs</p>}
          <main className="flex-1 px-4 pt-4 pb-6">{children}</main>
          <footer className="px-4 pb-4 text-[15px] text-gris">Initiative citoyenne indépendante de la mairie. <Link className="underline" href="/charte">Charte et confidentialité</Link></footer>
          <nav aria-label="Application" className="sticky bottom-0 flex border-t border-ligne bg-white pb-[env(safe-area-inset-bottom)]">
            {liens.map(([h, i, t]) => <Link key={h} href={h} className="flex min-h-15 flex-1 flex-col items-center justify-center gap-0.5 text-sm font-bold text-foret"><Icone nom={i} />{t}</Link>)}
          </nav>
        </div>
      </body>
    </html>
  );
}
