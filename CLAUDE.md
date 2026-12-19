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
- `src/app/`: pagine (`/`, `/museum`, `/studio`).
- `src/components/museum|artwork|interface|studio/`: scena 3D, opere, interfaccia, Studio.
- `src/lib/`: tipi, disposizione (`layout.ts`), controlli geometrici (`studio.ts`), qualità grafica.
- `src/services/`: lettura e salvataggio delle opere (`artworks.ts`, `storage.ts`).
- `public/data/artworks.json`: i dati pubblicati che leggono i visitatori.

## Dati
Ogni opera ha una categoria (`hang`, `case`, `stand`) e può avere coordinate manuali (`wallSide`, `wallZ`, `heightCm`, `floorX`, `floorZ`). Senza coordinate la disposizione è automatica. Il vecchio formato (`t`, `k`, `img`, `cm`, `glb`, `type`) viene convertito da `normalize()`.

Il link a Etsy è **facoltativo**: se un'opera non è ancora in vendita, la scheda mostra "in arrivo" e non un pulsante rotto.

## Pubblicazione
GitHub `main` → Vercel (progetto `undr`, framework Next.js). Dopo ogni push controlla che il deploy sia verde.

## Da sapere
- Il piano gratuito di Vercel è per uso personale non commerciale: va rivisto se il sito porta clienti (vedi `PROGETTO.md`).
- Lo stato descritto in questi file è stato scritto da un'altra IA e **non è verificato**: fidati di ciò che vedi nel repository.
