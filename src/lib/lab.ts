/**
 * Il laboratorio all'ingresso del museo: la storia di undr raccontata in quattro tappe,
 * ognuna con una foto e una riga. Si mostra ai visitatori solo quando la proprietaria lo accende.
 */
export interface LabStep {
  title: string;
  /** Una riga breve sotto la foto. */
  text: string;
  /** Indirizzo della foto (caricata dallo Studio) oppure vuoto. */
  image: string;
}

export interface Lab {
  visible: boolean;
  title: string;
  subtitle: string;
  /** Il testo sulla parete di sinistra, come in una galleria: che cosa cerca il lavoro di undr. */
  statement: string;
  /** Link al profilo Instagram, mostrato nella pagina della storia. Vuoto: la sezione non si vede. */
  instagram: string;
  steps: LabStep[];
}

export const LAB_STEPS = 4;
/** Lunghezza massima della riga sotto ogni foto, così sta sulla targhetta. */
export const LAB_TEXT_MAX = 140;
/** Lunghezza massima del testo sulla parete. */
export const LAB_STATEMENT_MAX = 420;

export const DEFAULT_LAB: Lab = {
  visible: false,
  title: 'Il laboratorio',
  subtitle: 'Come nasce un pezzo di undr',
  statement: '',
  instagram: '',
  steps: [
    { title: 'Il materiale', text: '', image: '' },
    { title: 'Il gesto', text: '', image: '' },
    { title: 'L’attesa', text: '', image: '' },
    { title: 'Il pezzo finito', text: '', image: '' },
  ],
};

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');

/** Converte qualunque dato salvato in un laboratorio valido con sempre quattro tappe. */
export function normalizeLab(raw: unknown): Lab {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const steps = Array.isArray(r.steps) ? r.steps : [];
  return {
    visible: r.visible === true,
    title: str(r.title) || DEFAULT_LAB.title,
    subtitle: typeof r.subtitle === 'string' ? str(r.subtitle) : DEFAULT_LAB.subtitle,
    statement: str(r.statement, LAB_STATEMENT_MAX),
    instagram: instagramUrl(r.instagram),
    steps: DEFAULT_LAB.steps.map((d, i) => {
      const s = steps[i] && typeof steps[i] === 'object' ? (steps[i] as Record<string, unknown>) : {};
      return {
        title: typeof s.title === 'string' ? str(s.title, 60) : d.title,
        text: str(s.text, LAB_TEXT_MAX),
        image: typeof s.image === 'string' ? s.image : '',
      };
    }),
  };
}

/** Il laboratorio si vede nel museo solo se è acceso e ha il testo sulla parete o almeno una foto o una riga. */
export function labIsShown(lab: Lab | undefined): boolean {
  return !!lab && lab.visible && (!!lab.statement || lab.steps.some((s) => s.image || s.text));
}

/** Accetta un link https a instagram.com oppure un nome profilo (@nome) e restituisce il link. */
export function instagramUrl(v: unknown): string {
  if (typeof v !== 'string') return '';
  const t = v.trim();
  if (!t) return '';
  const name = t.match(/^@?([A-Za-z0-9._]{1,30})$/);
  if (name) return `https://www.instagram.com/${name[1]}/`;
  try {
    const u = new URL(t);
    return u.protocol === 'https:' && /(^|\.)instagram\.com$/.test(u.hostname) ? u.toString().slice(0, 200) : '';
  } catch {
    return '';
  }
}
