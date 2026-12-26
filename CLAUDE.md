# undr, museo virtuale: regole per chi lavora sul codice

Leggi questo file prima di toccare qualunque cosa. Il piano completo è in `PROGETTO.md`.

## Cos'è
Un museo 3D da visitare nel browser (Next.js 14, React Three Fiber, drei) per le opere artigianali di undr, più una piattaforma separata (`/studio`) dove la proprietaria allestisce la sala.

La proprietaria non è una sviluppatrice esperta. Parlale in italiano, con parole semplici, e spiega cosa fai e perché.

## Regole che non si discutono

1. **Il museo è solo visita.** Nessun controllo di modifica, nessun link allo Studio nel museo o nell'ingresso.
2. **Lo Studio è una piattaforma a parte** (`/studio`), non collegata al museo. Deve avere `noindex` nei meta e un `robots.txt`. Ma nascondere la pagina non è sicurezza: la vera protezione è il login e le regole sul database (vedi Sicurezza).
3. **Prima di ogni modifica** leggi lo stato del repository (`git pull`, `git log`) e unisci il lavoro altrui. Non sostituire mai cartelle intere: in passato è successo e sono andate perse modifiche.
4. **Il progetto deve compilare prima del commit:** `npm run typecheck` e `npm run build`.
5. **Niente segreti nel repository** (token, chiavi). Il repository è pubblico. Le chiavi stanno nelle variabili d'ambiente di Vercel e di Supabase. Non chiedere mai alla proprietaria di incollare chiavi in chat: dille dove andarle a mettere.
6. **Versioni fissate:** `postprocessing` 6.35.5 e `@react-three/postprocessing` 2.16.2 funzionano con three 0.160. Non aggiornarle senza aggiornare three.
7. **Testi per l'utente in italiano**, con tono semplice.
8. **Non fare modifiche grandi senza approvazione.** Prima proponi il piano a fasi con un criterio di test per ogni fase, poi aspetta il via.

## Sicurezza (Supabase)
- Lettura pubblica, scrittura solo per l'utente proprietario.
- Row Level Security attiva su ogni tabella e su ogni bucket di file.
- Registrazioni pubbliche disattivate: esiste un solo account, quello della proprietaria.
- La chiave `anon` può stare nel browser. La chiave `service_role` non va mai nel repository né nel browser.
- Il login non basta: le regole di scrittura vanno verificate lato database, non solo nell'interfaccia.

## Contenuti e prestazioni
- Foto ottimizzate (formato moderno, dimensioni adatte alla parete) e modelli `.glb` compressi. Indica un peso massimo per file e rispettalo.
- Su telefono riflessi, ombre e occlusione sono spenti (`src/lib/quality.ts`). Il museo deve aprirsi in tempi accettabili anche su un telefono medio: misura e riporta il peso della pagina.
- Se il database è in pausa o non risponde, il museo continua a funzionare leggendo `public/data/artworks.json` come copia di sicurezza.

## Struttura
- `src/app/`: pagine (`/` con due scelte uguali "Scopri undr" e "Scopri il museo virtuale", `/storia`, `/museum`, `/studio`).
- `src/components/museum|artwork|interface|studio/`: scena 3D, opere, interfaccia, Studio.
- `src/lib/`: tipi, disposizione (`layout.ts`), geometria dello Studio in cm (`studio.ts`: griglia, pareti, ingombri), qualità grafica.
- `src/components/studio/`: pianta (`PlanView`), vista della parete (`WallView`), anteprima 3D (`Preview3D`), annulla e rifai (`useHistory`).
- `src/services/`: lettura e conversione dei dati (`artworks.ts`), Supabase con login, salvataggio e caricamento file (`database.ts`), file e bozza locale (`storage.ts`).
- `src/lib/supabase.ts`: collegamento a Supabase e pesi massimi dei file.
- `supabase/migrations/`: tabelle, regole RLS e spazi per i file del progetto Supabase `undr`.
- `public/data/artworks.json`: i dati pubblicati che leggono i visitatori.

## Dati
I tipi sono in `src/lib/types.ts`, tutte le misure in **centimetri**. Il file dati è `{ version: 2, rooms, artworks, lab }`.
- **Sala** (`Room`): nome, larghezza, lunghezza (0 = automatica), altezza e atmosfera `mood` (`chiara` o `candela`). L'aspetto `look` (`src/lib/look.ts`, colonna `look` jsonb della tabella `rooms`) contiene pavimento (pietra, piastrelle, parquet, marmo, cemento) e il suo colore, finitura e colore delle pareti, colore del soffitto, tono, forza e tremolio delle luci, strisce sul soffitto. I campi vuoti seguono l'atmosfera. Si sceglie nello Studio, sezione "Aspetto della sala". Le pareti sono sempre `wall_01` sinistra, `wall_02` destra, `wall_03` fondo, `wall_04` ingresso (`src/lib/room.ts`).
- **Opera**: modo di esposizione `display` (`wall`, `floor`, `case`, `pedestal`), misure `size` (larghezza, altezza, profondità), sala `roomId` e posizione `position` (`wallId`, `xCm`, `zCm` dal centro della sala, `heightCm`, `rotationDeg`). Ogni campo di posizione vuoto viene deciso dalla disposizione automatica (`layout.ts`).
- I formati precedenti (`placement` con `hang/case/stand`, `wallSide`, `wallZ`/`floorX`/`floorZ` in metri, e il vecchio `t`, `k`, `img`, `cm`, `glb`, `type`) vengono convertiti da `normalizeMuseum()` in `src/services/artworks.ts`.
- **Laboratorio** (`lab`, `src/lib/lab.ts`, tabella `lab` su Supabase con una sola riga): l'ingresso come una galleria d'arte. Sulla parete di fondo il motto e il testo `statement`, accanto l'arco verso la prima sala; sulla parete di sinistra quattro riquadri (foto e una riga) con luce radente (`LabScene.tsx`). Se è acceso e non vuoto il museo parte da qui. Si compila nello Studio, sezione "Laboratorio all’ingresso". Se sale e opere non sono ancora nel database, il laboratorio si legge comunque dal database (`fetchLab`). Le foto in `public/images/esempio/` sono solo segnaposto.
- **Pagina della storia** (`/storia`): scene grandi da scorrere (Lentamente, Imperfettamente, i materiali da toccare, la candela da accendere, l'arco verso il museo). Le foto delle opere sono in `public/images/storia/` (webp, sotto i 60 KB ciascuna). I nomi e le frasi dei materiali vengono dai quattro riquadri del laboratorio, se compilati. La parte "Nuove forme" (Instagram) si vede solo se nel laboratorio c'è il campo `instagram` (colonna `instagram` della tabella `lab`). Peso: circa 169 kB di codice più circa 130 kB di foto.
- Il museo mostra le sale in ordine: una porta ad arco sul fondo porta alla sala dopo, una sulla parete d’ingresso torna a quella prima (`Door.tsx`). La sala `candela` è scura con luci calde che tremolano.

Il link a Etsy è **facoltativo**: se un'opera non è ancora in vendita, la scheda mostra "in arrivo" e non un pulsante rotto.

## Pubblicazione
GitHub `main` → Vercel (progetto `undr`, framework Next.js). Dopo ogni push controlla che il deploy sia verde.

## Da sapere
- Il piano gratuito di Vercel è per uso personale non commerciale: va rivisto se il sito porta clienti (vedi `PROGETTO.md`).
- Lo stato descritto in questi file è stato scritto da un'altra IA e **non è verificato**: fidati di ciò che vedi nel repository.
