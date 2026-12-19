# undr, museo virtuale: progetto

## Il brand in breve
undr è un brand artigianale che lavora materiali grezzi (argilla, gesso, carta, juta) in toni neutri e particolari: quadri materici, oggetti in argilla, portacandele, sculture. Vuole farsi conoscere anche fuori da Italia ed Europa. Vende su Etsy e si racconta su Instagram e Pinterest.

- **UNDR** è il museo: le opere finite.
- **UNDR Lab** è la parte che racconta la storia e il processo di lavoro. Per ora vive su Instagram (video e foto del processo). Una pagina `/lab` sul sito è un'idea futura, **non va costruita adesso**.

## Obiettivo del museo
Esporre le opere in un museo 3D da visitare, con un link a ogni inserzione Etsy. Il museo serve a far conoscere il brand: le vendite restano su Etsy.

## Aree del sito
- `/museum`: pubblico, si cammina, ci si avvicina, si legge la scheda, si va su Etsy.
- `/studio`: privato, solo della proprietaria. Pianta dall'alto, vista delle pareti, misure in cm, avvisi di sovrapposizione, anteprima 3D.
- `/lab`: futuro, pubblico. Non ancora.

## Decisioni già prese
- Museo e Studio separati; nessuna modifica dal museo.
- Si parte da una sola sala, ampliabile.
- Ogni opera ha una categoria: appesa, in vetrina, da appoggio.
- Gli appesi si vedono com'è la foto, senza cornice, con le misure reali.
- Aspetto: toni caldi, intonaco, pavimento lucido, luci puntuali.
- Strumenti gratuiti finché possibile.
- Il link a Etsy è facoltativo: senza link la scheda mostra "in arrivo".
- Per ora le opere si mostrano con foto. I modelli 3D solo per pochi pezzi protagonisti, se rendono bene. Quelli opachi e chiari si scansionano meglio, quelli neri e lucidi sono difficili.
- Un solo utente per lo Studio, con registrazioni pubbliche disattivate.

## Opere di partenza (circa 10, tutte vendibili, prezzi ancora da fissare)
- Quadri appesi: blu con figura verde, corda di juta su beige e bianco, archi beige e bianco, rosa nera su tela.
- Oggetti da appoggio: portacandele in argilla (rosa, rosso, nero a spirale), posacenere con conchiglia, busto su manichino.
- Per ogni opera serve una scheda: nome, categoria, misure in cm, materiali, prezzo, link Etsy se esiste.
- Per la parete servono foto frontali e dritte, ritagliate sul bordo. Per gli oggetti serve un ritaglio con sfondo trasparente (PNG).

## Stato attuale (dichiarato da un'altra IA, da verificare)
Fatto: museo 3D, Studio con pianta, pareti, controlli e anteprima, deploy su Vercel, aspetto grafico migliorato.
Da fare: foto e modelli veri, salvataggio permanente, login dello Studio, rotazione e ridimensionamento trascinando.

## Fase 0: verifica, senza modificare nulla
Prima di qualunque lavoro:
1. `git pull`, `git log`, `npm install`, `npm run typecheck`, `npm run build`.
2. Confronta questi file con il codice reale e elenca le differenze.
3. Cerca segreti nel repository.
4. Controlla su Vercel che il progetto `undr` sia collegato e l'ultimo deploy sia verde.
5. Controlla il progetto Supabase esistente (in pausa): cosa contiene, se serve o se conviene crearne uno nuovo.
6. Misura il peso di `/museum` e come si comporta su telefono.
7. Scrivi un report breve in italiano: cosa funziona, cosa è rotto o manca, rischi di sicurezza, piano proposto a fasi con criterio di test per ognuna. Poi fermati e aspetta il via.

## Piano per fasi (dopo la fase 0)
1. Studio con trascinamento e controlli (fatto, da provare a schermo).
2. Foto vere delle opere (e modelli `.glb` solo dove serve).
3. Salvataggio permanente su Supabase con login: solo la proprietaria scrive, tutti leggono.
4. Più sale, se servono.
5. Collegamento con le API di Etsy, solo dopo aver verificato permessi e requisiti. Fino ad allora, link manuali.

Ogni fase ha un criterio di test scritto prima di cominciare.

## Decisioni aperte
- Supabase: riattivare il progetto in pausa o crearne uno nuovo? Se è vuoto o di prova, meglio nuovo e pulito.
- Hosting: il piano gratuito di Vercel è per uso non commerciale. Se il sito porta clienti, passare a Pro o a un'alternativa (verificare i termini attuali di Cloudflare Pages e Netlify).
- Dominio proprio (circa 10-15 euro l'anno), utile per il link in bio.
- Nome su Instagram: "undr" con rubrica "lab", oppure profilo "undr lab" con bio che rimanda al museo.

## Collegamenti
- GitHub: codice. Nessun connettore in Claude; i push li fa Claude Code.
- Vercel: pubblicazione, collegato a Claude.
- Supabase: dati, accessi e file; collegato a Claude, non ancora usato.
- Instagram e Pinterest: promozione. Prima programmazione manuale con gli strumenti gratuiti, automazioni via API solo dopo.

## Priorità fuori dal codice
Il negozio ha ancora pochi articoli e poche visite. Portare Etsy a 8-10 articoli con titoli scritti bene vale più di qualunque funzione del museo. Le stesse foto servono a Etsy, museo e social: una sessione fotografica fatta con metodo alimenta tutto.
