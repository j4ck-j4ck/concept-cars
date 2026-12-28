# Concept Cars

Showroom 3D e simulatore di guida di un'auto inventata, nel browser. Fatto con [Three.js](https://threejs.org), senza passaggi di build.

- **Garage**: sei modelli originali, configurabili (vernice, cerchi, alettone, livrea, interni), con i paesaggi delle piste come sfondo.
- **Guida**: sei circuiti, guida libera o gara di 3 giri contro cinque avversari, giorno e notte, pioggia e nevicata.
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
| R | rimetti in strada |
| P | riquadro dei pedali |
| M | audio |
| Esc | pausa |

## Struttura

- `index.html`: pagina, stile, interfaccia
- `js/app.js`: scena, garage, guida
- `js/models.js`, `js/body.js`: modelli e carrozzeria
- `js/world.js`, `js/town.js`, `js/nodes.js`, `js/track.js`: circuiti e paesaggi
- `js/pbr.js`, `js/post.js`, `js/weather.js`: materiali, effetti, meteo
- `js/physics.js`, `js/race.js`, `js/sound.js`: dinamica, avversari, audio

## Crediti

Suono del motore: V8 «v8f» di CryHam, da [Stunt Rally 3](https://github.com/stuntrally/stuntrally3), licenza [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), ritagliato e adattato in loop.

Auto, nomi, prezzi e prestazioni sono di fantasia.
