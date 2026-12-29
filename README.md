# Concept Cars

Showroom 3D e simulatore di guida di un'auto inventata, nel browser. Fatto con [Three.js](https://threejs.org), senza passaggi di build.

- **Garage**: sei modelli originali, ognuno con muso, fari, scarichi e scritta propri, configurabili (vernice, nove cerchi, gomme, alettone, livrea, interni), con i paesaggi delle piste come sfondo.
- **Guida**: sei circuiti, guida libera o gara di 3 giri contro cinque avversari, giorno e notte, pioggia e nevicata.
- **Incidenti**: ammaccature, pezzi che si staccano, esplosione con fuoco e scintille; il pilota vola fuori dall'auto. Oppure modalità invincibile.
- **Gara**: gli avversari subiscono urti, testacoda e danni; chi esplode finisce nell'elenco "Fuori gara". Spingere un avversario contro il guardrail costa 5 secondi, 10 se lo elimini.
- **Traiettoria ideale**: una guida trasparente sull'asfalto, verde, gialla o rossa secondo la velocità; si può nascondere.
- **Rientro**: chi esplode in gara riparte dal via al giro successivo, con conto alla rovescia, quando gli altri hanno completato il giro.
- **Nome e numero** di gara sulla carrozzeria.
- **Con gli amici**: fino a sei piloti, con un link di invito e bot nei posti liberi.
- **Suoni**: menu con un volume separato per motore, avversari, pioggia, vento, gomme e urti.
- **Telefono**: comandi touch, sterzo a frecce o volante, gas automatico.

## Avvio in locale

Serve un piccolo server web: aprendo `index.html` con un doppio clic i moduli non si caricano.

```
python3 -m http.server 8000
```

Poi apri http://localhost:8000. Serve la connessione: Three.js e il carattere arrivano da CDN.

## Comandi

| Tasto | Azione |
| --- | --- |
| W | accelera |
| S o Shift | frena, da fermi retromarcia |
| A, D | sterza |
| Spazio con A o D | derapata |
| C | visuale |
| N | notte |
| T | pioggia o neve |
| R | rimetti in strada (in guida libera ripara anche l'auto) |
| P | riquadro dei pedali |
| M | audio |
| Esc | pausa |

## Giocare con gli amici

Dal garage: *Gioca con gli amici*, *Crea una stanza*, *Copia il link di invito*. Chi crea la stanza sceglie circuito e bot, e deve tenere la pagina aperta: il suo browser fa da arbitro.

I browser si collegano direttamente fra loro (WebRTC) tramite il servizio pubblico gratuito di [PeerJS](https://peerjs.com), senza account. Ogni ospite conferma con *Sono pronto*: solo allora la gara può partire. Chi crea la stanza decide se gli urti fra le auto sono attivi; se li disattiva, le auto si attraversano e i danni contano solo contro il guardrail.

## Struttura

- `index.html`: pagina, stile, interfaccia
- `js/app.js`: scena, garage, guida
- `js/models.js`, `js/body.js`: modelli e carrozzeria
- `js/world.js`, `js/town.js`, `js/nodes.js`, `js/track.js`: circuiti e paesaggi
- `js/pbr.js`, `js/post.js`, `js/weather.js`: materiali, effetti, meteo
- `js/physics.js`, `js/race.js`, `js/damage.js`, `js/ragdoll.js`, `js/sound.js`: dinamica, avversari, incidenti, audio
- `js/net.js`: stanze per giocare con gli amici

## Crediti

Suono del motore: V8 «v8f» di CryHam, da [Stunt Rally 3](https://github.com/stuntrally/stuntrally3), licenza [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), ritagliato e adattato in loop.

Auto, nomi, prezzi e prestazioni sono di fantasia.

Libreria PeerJS inclusa in `js/peerjs.min.js`, licenza MIT. Caratteri in `fonts/`: Michroma, Kaushan Script, Cinzel, Black Ops One, Lobster, licenza SIL Open Font License.
