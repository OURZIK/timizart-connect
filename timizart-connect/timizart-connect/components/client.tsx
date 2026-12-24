'use client';
import { useRef, useState, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { Icone } from './ui';

export function Envoyer({ children, className = 'btn' }: { children: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} aria-busy={pending}>{pending ? 'Envoi…' : children}</button>;
}

/** Réduit la photo sur le téléphone. La conversion supprime aussi la position GPS cachée dans l'image. */
export function ChampPhoto() {
  const champ = useRef<HTMLInputElement>(null);
  const [apercu, setApercu] = useState('');
  const [erreur, setErreur] = useState('');
  async function choisir() {
    const i = champ.current!, f = i.files?.[0];
    setErreur(''); setApercu('');
    if (!f) return;
    try {
      const b = await createImageBitmap(f), e = Math.min(1, 1280 / Math.max(b.width, b.height));
      const c = document.createElement('canvas');
      c.width = Math.round(b.width * e); c.height = Math.round(b.height * e);
      c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height);
      const j = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.75));
      const t = new DataTransfer();
      t.items.add(new File([j!], 'photo.jpg', { type: 'image/jpeg' }));
      i.files = t.files;
      setApercu(c.toDataURL('image/jpeg', 0.5));
    } catch { i.value = ''; setErreur('Cette image ne peut pas être lue. Essayez-en une autre.'); }
  }
  return (
    <div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {apercu && <img src={apercu} alt="Aperçu de votre photo" className="mb-2 max-h-72 w-full rounded-xl object-cover" />}
      <label className="btn-2 w-full cursor-pointer focus-within:outline-3 focus-within:outline-or"><Icone nom="photo" />{apercu ? 'Changer la photo' : 'Ajouter une photo'}
        <input ref={champ} type="file" name="photo" accept="image/*" onChange={choisir} className="sr-only" /></label>
      {apercu && <button type="button" className="mt-1 min-h-11 font-bold underline" onClick={() => { champ.current!.value = ''; setApercu(''); }}>Retirer la photo</button>}
      {erreur && <p role="alert" className="mt-2 font-bold text-brique">{erreur}</p>}
    </div>
  );
}

export function ChampLieu() {
  const [lieu, setLieu] = useState('');
  const [pos, setPos] = useState<{ la: string; lo: string }>({ la: '', lo: '' });
  const [etat, setEtat] = useState('');
  function localiser() {
    if (!navigator.geolocation) return setEtat('Position indisponible. Écrivez le lieu.');
    setEtat('Recherche de la position…');
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => { const la = c.latitude.toFixed(5), lo = c.longitude.toFixed(5); setPos({ la, lo }); setLieu((l) => l || `Position ${la}, ${lo}`); setEtat('Position trouvée. Vous pouvez préciser le lieu.'); },
      () => setEtat('Position non autorisée ou introuvable. Écrivez le lieu.'), { enableHighAccuracy: true, timeout: 10000 });
  }
  return (
    <div>
      <button type="button" className="btn-2 w-full" onClick={localiser}><Icone nom="lieu" />Utiliser ma position</button>
      <input id="lieu" name="lieu" required maxLength={120} value={lieu} onChange={(e) => setLieu(e.target.value)} placeholder="Ou écrivez le lieu" className="champ mt-2" />
      <input type="hidden" name="latitude" value={pos.la} /><input type="hidden" name="longitude" value={pos.lo} />
      <p role="status" className="mt-1 text-[15px] text-gris">{etat}</p>
    </div>
  );
}
