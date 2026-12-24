import { ERREURS, MESSAGES } from '@/lib/constantes';
export function Message({ m }: { m?: string | string[] }) {
  if (typeof m !== 'string' || !Object.hasOwn(MESSAGES, m)) return null;
  const e = ERREURS.includes(m);
  return <p role={e ? 'alert' : 'status'} className={`mb-3 rounded-xl px-3 py-2.5 font-bold text-white ${e ? 'bg-brique' : 'bg-foret-2'}`}>{MESSAGES[m]}</p>;
}
