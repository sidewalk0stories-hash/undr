# undr, museo virtuale

Un museo 3D da visitare nel browser (Next.js, React Three Fiber) con uno Studio per cambiare opere, foto, storie e link Etsy.

## Avvio

```bash
npm install
npm run dev
```

Apri http://localhost:3000.

- `/` ingresso
- `/museum` il museo da visitare
- `/studio` dove modifichi le opere

## Come funziona la modifica

Nello Studio ogni opera ha una categoria, e la categoria decide dove va:

| Categoria | Cosa vedi nel museo |
| --- | --- |
| Appesi alla parete | La foto così com'è sul muro, senza cornice. Con la larghezza in cm resta in proporzione. |
| In vetrina | Una teca di vetro su un piedistallo. Con un file `.glb` l'oggetto è davvero 3D e gira. Con una foto si gira verso di te. |
| Su piedistallo | Un piedistallo aperto, senza vetro. Stesse regole della vetrina. |
| A terra | L'oggetto appoggiato direttamente sul pavimento. |

Le misure (larghezza, altezza, profondità) e le posizioni si scrivono in centimetri. Le posizioni sono facoltative: se le lasci vuote, il museo dispone le opere da solo.

La sala si allunga da sola quando aggiungi opere. Toccando un'opera o il pavimento il visitatore ci cammina da solo.

### Foto

Per le opere appese conviene una foto ritagliata (PNG con sfondo trasparente). Il pulsante "Togli sfondo" cancella uno sfondo uniforme: con ombre o sfondi disordinati può mangiare pezzi dell'opera.

### Modelli 3D

Metti i file `.glb` in `public/models/` e scrivi il percorso nello Studio, per esempio `/models/posacenere.glb`. Tienili sotto i 5 MB. Si ottengono con app di scansione 3D o con strumenti che creano un modello da una foto; gli oggetti lucidi e neri vengono peggio.

## Cosa vedono i visitatori

Lo Studio salva nel browser di chi lo usa. Per pubblicare le modifiche:

1. In Studio tocca **Scarica il file dati**.
2. Metti il file in `public/data/artworks.json`.
3. Metti le foto in `public/images/` e scrivi i percorsi (`/images/arco.png`) invece di caricarle dal dispositivo: i file diventano molto più leggeri.
4. Fai commit e push: Vercel ripubblica da solo.

Il vecchio `museo-dati.json` si può caricare nello Studio con **Carica un file dati**: viene convertito.

## Struttura

```
public/
  images/      foto delle opere
  models/      modelli 3D (.glb)
  textures/    texture extra
  data/        artworks.json pubblicato
src/
  app/         pagine: ingresso, museo, studio
  components/
    museum/    sala, luci, camera, scena
    artwork/   opere appese, vetrine, modelli
    interface/ targhette, pulsanti, schermata iniziale, modulo dello Studio
  services/    artworks.ts (leggere e normalizzare), storage.ts (bozza e file)
  lib/         tipi, disposizione delle opere, controlli, immagini
```

## Pubblicare su Vercel

Importa il repository su GitHub in Vercel: riconosce Next.js da solo. Non servono impostazioni.

## Ancora da fare

- Il codice è compilato e controllato nei tipi, ma l’aspetto a schermo (luci, colori, tocco sulle opere) va provato.
- Se in futuro vuoi che le modifiche si pubblichino senza passare dal file, `src/services/storage.ts` è l'unico punto da sostituire con un database (per esempio Supabase).
