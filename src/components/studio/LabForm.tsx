'use client';
import { useState } from 'react';
import type { Lab, LabStep } from '@/lib/lab';
import { LAB_STATEMENT_MAX, LAB_TEXT_MAX, labIsShown } from '@/lib/lab';
import { dataUrlToBlob, shrinkFile } from '@/lib/image';
import { uploadFile } from '@/services/database';

interface Props {
  lab: Lab;
  /** true = collegato a Supabase: le foto vengono caricate online. */
  online: boolean;
  onChange: (next: Lab) => void;
}

/**
 * Il laboratorio all'ingresso del museo: quattro tappe con titolo, una riga e una foto.
 * I visitatori lo vedono solo se è acceso e c'è almeno una foto o una riga.
 */
export default function LabForm({ lab, online, onChange }: Props) {
  const [busy, setBusy] = useState(-1);
  const [error, setError] = useState('');
  const setStep = (i: number, patch: Partial<LabStep>) => onChange({ ...lab, steps: lab.steps.map((s, k) => (k === i ? { ...s, ...patch } : s)) });

  async function photo(i: number, file: File) {
    setBusy(i);
    setError('');
    try {
      // foto rimpicciolita per la parete; con Supabase si carica e si tiene solo il suo indirizzo
      let url = await shrinkFile(file, 1000);
      if (online) url = await uploadFile('images', await dataUrlToBlob(url), `laboratorio-${i + 1}.jpg`);
      setStep(i, { image: url });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Foto non caricata');
    } finally {
      setBusy(-1);
    }
  }

  return (
    <div className="card lab-form">
      <label className="check">
        <input type="checkbox" checked={lab.visible} onChange={(e) => onChange({ ...lab, visible: e.target.checked })} />
        Mostra il laboratorio all’ingresso del museo
      </label>
      <p className="hint">
        {labIsShown(lab)
          ? 'I visitatori entrano prima nel laboratorio, poi passano dall’arco alla prima sala.'
          : lab.visible
            ? 'Acceso, ma ancora vuoto: aggiungi almeno una foto o una riga perché compaia.'
            : 'Spento: i visitatori entrano direttamente nella prima sala.'}
      </p>
      <label className="field">
        <span>Titolo</span>
        <input value={lab.title} maxLength={60} onChange={(e) => onChange({ ...lab, title: e.target.value })} />
      </label>
      <label className="field">
        <span>Sottotitolo</span>
        <input value={lab.subtitle} maxLength={80} onChange={(e) => onChange({ ...lab, subtitle: e.target.value })} />
      </label>
      <label className="field">
        <span>Testo sulla parete ({(lab.statement ?? '').length}/{LAB_STATEMENT_MAX})</span>
        <textarea
          rows={5}
          value={lab.statement ?? ''}
          maxLength={LAB_STATEMENT_MAX}
          placeholder="Che cosa cerca il tuo lavoro: si legge sulla parete di sinistra, sotto il motto."
          onChange={(e) => onChange({ ...lab, statement: e.target.value })}
        />
      </label>
      <label className="field">
        <span>Instagram (link al profilo o @nome)</span>
        <input
          value={lab.instagram ?? ''}
          maxLength={200}
          placeholder="https://www.instagram.com/…"
          onChange={(e) => onChange({ ...lab, instagram: e.target.value })}
        />
      </label>
      <p className="hint">Si vede nella pagina della storia, nella parte “Nuove forme”. Se lo lasci vuoto, quella parte resta nascosta.</p>
      {lab.steps.map((s, i) => (
        <fieldset key={i} className="lab-step">
          <legend>Riquadro {i + 1}</legend>
          <label className="field">
            <span>Titolo</span>
            <input value={s.title} maxLength={60} onChange={(e) => setStep(i, { title: e.target.value })} />
          </label>
          <label className="field">
            <span>Una riga ({s.text.length}/{LAB_TEXT_MAX})</span>
            <textarea rows={2} maxLength={LAB_TEXT_MAX} value={s.text} onChange={(e) => setStep(i, { text: e.target.value })} />
          </label>
          <label className="field">
            <span>{busy === i ? 'Carico la foto…' : 'Foto'}</span>
            <input
              type="file"
              accept="image/*"
              disabled={busy >= 0}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) photo(i, file);
                e.target.value = '';
              }}
            />
          </label>
          {s.image && (
            <div className="lab-thumb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt="" />
              <button className="btn-ghost" onClick={() => setStep(i, { image: '' })}>Togli la foto</button>
            </div>
          )}
        </fieldset>
      ))}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
