import 'server-only';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type Ligne = Record<string, unknown>;
export type Requete = <T = Ligne>(sql: string, params?: unknown[]) => Promise<T[]>;
type Transaction = <R>(fn: (q: Requete) => Promise<R>) => Promise<R>;

export const MODE_DEMO = !process.env.DATABASE_URL;

async function ouvrirDemo(): Promise<Transaction> {
  const { PGlite } = await import('@electric-sql/pglite');
  const lire = (f: string) => readFileSync(join(/*turbopackIgnore: true*/ process.cwd(), f), 'utf8');
  if (!process.env.VERCEL) mkdirSync(/*turbopackIgnore: true*/ '.data', { recursive: true });
  const db = process.env.VERCEL ? new PGlite() : new PGlite('.data/pg');
  const { rows } = await db.query<{ ok: boolean }>(`select to_regclass('public.villages') is not null as ok`);
  if (!rows[0].ok)
    await db.transaction(async (tx) => {
      for (const f of ['db/local-bootstrap.sql', 'supabase/migrations/0001_init.sql', 'db/seed-demo.sql']) await tx.exec(lire(f));
    });
  return (fn) => db.transaction((tx) => fn(async <T,>(s: string, p: unknown[] = []) => (await tx.query<T>(s, p)).rows)) as never;
}

async function ouvrirServeur(): Promise<Transaction> {
  const { Pool } = (await import('pg')).default;
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  return async (fn) => {
    const c = await pool.connect();
    try {
      await c.query('begin');
      const r = await fn(async <T,>(s: string, p: unknown[] = []) => (await c.query(s, p)).rows as T[]);
      await c.query('commit');
      return r;
    } catch (e) {
      await c.query('rollback');
      throw e;
    } finally {
      c.release();
    }
  };
}

const g = globalThis as { __timizart?: Promise<Transaction> };

/** Seule porte d'accès à la base : chaque requête s'exécute avec l'identité de l'utilisateur, donc sous les règles RLS. */
export async function enTantQue<R>(userId: string | null, fn: (q: Requete) => Promise<R>): Promise<R> {
  g.__timizart ??= MODE_DEMO ? ouvrirDemo() : ouvrirServeur();
  const transaction = await g.__timizart;
  return transaction(async (q) => {
    await q(`select set_config('request.jwt.claims', $1, true)`, [userId ? JSON.stringify({ sub: userId }) : '']);
    await q(`set local role ${userId ? 'authenticated' : 'anon'}`);
    return fn(q);
  });
}
