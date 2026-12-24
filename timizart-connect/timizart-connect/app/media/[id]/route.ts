import { enTantQue } from '@/lib/db';
import { utilisateurId } from '@/lib/session';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const [m] = await enTantQue(await utilisateurId(), (q) => q<{ donnees: Uint8Array<ArrayBuffer> }>('select donnees from media where id = $1::uuid', [id]));
  if (!m) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(m.donnees), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store' } });
}
