# Demo restyling NetJets · CarlHost

Demo di restyling non ufficiale, realizzata da [CarlHost](https://carlhost.com). Il marchio NetJets appartiene ai rispettivi titolari; contenuti, cifre e contatti nella pagina sono di esempio.

Online: https://carl-opensource.github.io/demo-netjets/

## Cosa contiene

Una pagina sola con un jet in 3D (three.js) che accompagna lo scorrimento dall'alba alla notte:

- la cabina vista dall'alto con il tetto tagliato, con quattro punti da guardare da vicino;
- la flotta in quattro categorie, con i jet che si danno il cambio in volo;
- dove si arriva senza scalo da sei aeroporti, su una mappa per distanza e direzione;
- il confronto tra Jet Card, quota e leasing in base alle ore di volo l'anno;
- la pianificazione di un volo, che sceglie l'aereo adatto e ne stima la durata.

## Modificare

I sorgenti sono in `src/` (`meta.mjs` per il testo, `style.css`, `app.js`). Dopo una modifica:

```
node build.mjs
```

rigenera `index.html`, `app.js` e `style.css` nella cartella principale.
