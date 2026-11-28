import { icon } from './icons.mjs';

const CH = [['top', 'Decollo'], ['perche', 'Perché NetJets'], ['cabina', 'Cabina'], ['flotta', 'Flotta'], ['autonomia', 'Autonomia'], ['programmi', 'Programmi'], ['volo', 'Pianifica'], ['sicurezza', 'Sicurezza']];

export default {
  title: 'NetJets · Proprietà frazionata, Jet Card e leasing di jet privati (demo)',
  desc: 'Demo di restyling non ufficiale per NetJets, realizzata da CarlHost: un volo in 3D dall’alba alla notte, la cabina, la flotta, l’autonomia, i programmi e la pianificazione del volo.',
  themeColor: '#16233b',
  hintScroll: 'Usa la rotella del mouse per volare|Scorri con il dito verso l’alto per volare|Dall’alba all’atterraggio, una sezione alla volta',
  body: `
<div class="demo" role="note"><p>Demo di restyling non ufficiale per NetJets, realizzata da <a href="https://carlhost.com" target="_blank" rel="noopener">CarlHost</a>. Marchi dei rispettivi titolari; contenuti, cifre e contatti sono di esempio.</p></div>
<canvas id="gl" aria-hidden="true"></canvas>
<header class="at-head" id="head">
  <a class="at-logo" href="#top" aria-label="NetJets, torna su">NetJets</a>
  <nav class="at-nav" aria-label="Principale"><a href="#flotta">Flotta</a><a href="#autonomia">Dove arrivi</a><a href="#programmi">Programmi</a><a href="#sicurezza">Sicurezza</a></nav>
  <a class="at-tel" href="#contatti">${icon('phone')}<span>Parla con un consulente</span></a>
  <a class="at-cta" href="#volo">Pianifica un volo</a>
</header>

<nav class="alti" aria-label="Capitoli">
  <ol>${CH.map(([id, n], i) => `<li><a href="#${id}" data-ch="${i}"><i></i><span>${n}</span></a></li>`).join('')}</ol>
</nav>

<main id="contenuto">
<span id="top"></span>
<section class="sc hero" data-shot="0" aria-labelledby="h0">
  <div class="hero-in">
    <p class="bases">Proprietà frazionata · Jet Card · Leasing</p>
    <h1 id="h0">Parti quando<br>decidi tu.</h1>
    <p class="sub">Una quota di un jet privato o una Card a ore: l’aereo è pronto quando serve a te, con due piloti e il servizio che hai chiesto. Del resto ci occupiamo noi.</p>
    <div class="acts"><a class="btn" href="#programmi">Trova il programma giusto</a><a class="btn ghost" href="#contatti">Parla con un consulente</a></div>
  </div>
  <aside class="live" aria-label="Voli di esempio">
    <p class="live-h"><i></i>Voli di esempio in corso</p>
    <ul id="live" role="list"></ul>
  </aside>
</section>

<section class="sc" id="perche" data-shot="1" data-side="r" aria-labelledby="h1">
  <div class="sheet">
    <h2 id="h1">Un aereo pronto, senza doverne mantenere uno.</h2>
    <p>Con una quota o una Card voli su una flotta che segue gli stessi standard ovunque. L’aereo, l’equipaggio, gli hangar e la manutenzione non sono più un tuo problema.</p>
    <dl class="facts">
      <div><dt>Garanzia</dt><dd>di disponibilità scritta nel contratto, anche nei giorni di punta.</dd></div>
      <div><dt>2 piloti</dt><dd>a ogni volo, con addestramento al simulatore più volte l’anno.</dd></div>
      <div><dt>1 referente</dt><dd>che conosce i tuoi orari, il tuo caffè e il nome del tuo cane.</dd></div>
    </dl>
  </div>
</section>

<section class="sc" id="cabina" data-shot="2" data-side="l" aria-labelledby="h2">
  <div class="sheet">
    <h2 id="h2">La cabina, vista senza il tetto.</h2>
    <p>Poltrone in pelle che diventano letto, un tavolo dove lavorare davvero e una cucina di bordo. Tocca un punto per vederlo da vicino.</p>
    <div class="spots" role="group" aria-label="Parti della cabina">
      <button type="button" data-spot="0" aria-pressed="false"><b>Poltrone club</b><span>Quattro poltrone una di fronte all’altra, girevoli e reclinabili fino a letto.</span></button>
      <button type="button" data-spot="1" aria-pressed="false"><b>Divano</b><span>Tre posti lungo la parete: di notte diventa un letto.</span></button>
      <button type="button" data-spot="2" aria-pressed="false"><b>Cucina di bordo</b><span>Forno, caffè e frigorifero. Il menù lo scegli prima di partire.</span></button>
      <button type="button" data-spot="3" aria-pressed="false"><b>Bagagliaio</b><span>Accessibile in volo: sci, sacche da golf e il trasportino del cane.</span></button>
    </div>
  </div>
</section>

<section class="sc" id="flotta" data-shot="3" data-side="r" aria-labelledby="h3">
  <div class="sheet">
    <h2 id="h3">Quattro misure di jet.</h2>
    <div class="cls" role="radiogroup" aria-label="Categoria dell’aereo" id="cls"></div>
    <div class="spec" aria-live="polite">
      <p class="sp-name"><b id="spName"></b><span id="spCls"></span></p>
      <dl id="spList"></dl>
      <p class="sp-ideal" id="spIdeal"></p>
    </div>
  </div>
</section>

<section class="sc" id="autonomia" data-shot="4" data-side="l" aria-labelledby="h4">
  <div class="sheet wide">
    <h2 id="h4">Dove arrivi senza scalo.</h2>
    <div class="rg-top">
      <label class="fld"><span>Parti da</span><select id="rgFrom"></select></label>
      <p class="rg-jet">Con il <b id="rgJet"></b>: fino a <b id="rgKm"></b></p>
    </div>
    <div class="rg">
      <canvas id="radar" role="img" aria-label="Mappa delle destinazioni per distanza e direzione"></canvas>
      <ol class="rg-list" id="rgList" role="list"></ol>
    </div>
    <p class="note">Distanze in linea d’aria dall’aeroporto di partenza; tempi stimati con vento medio. Gli eventuali scali tecnici li organizza il centro operativo.</p>
  </div>
</section>

<section class="sc" id="programmi" data-shot="5" data-side="r" aria-labelledby="h5">
  <div class="sheet wide">
    <h2 id="h5">Tre modi di volare.</h2>
    <div class="progs">
      <article><h3>Quota</h3><p>Compri una parte di un jet, da un sedicesimo (50 ore l’anno) in su. Costo orario più basso e un valore che resta tuo.</p></article>
      <article><h3>Jet Card</h3><p>25 ore prepagate a tariffa fissa, senza acquistare un aereo. Per chi vola meno di cinquanta ore l’anno.</p></article>
      <article><h3>Leasing</h3><p>Le ore di una quota con un canone mensile, senza immobilizzare capitale nell’acquisto.</p></article>
    </div>
    <div class="finder">
      <label class="fld" for="hrs"><span>Quante ore voli in un anno?</span><output id="hrsOut">60 ore</output></label>
      <input type="range" id="hrs" min="10" max="400" step="5" value="60">
      <p class="fi-jet">Con un <b id="fiJet"></b>. Cambia aereo nella sezione Flotta.</p>
      <div class="bars" id="bars"></div>
      <p class="fi-say" id="fiSay"></p>
    </div>
    <p class="note">Cifre di esempio create per questa demo: non sono prezzi NetJets. Il costo della quota tiene conto del valore di rivendita dopo cinque anni.</p>
  </div>
</section>

<section class="sc dk" id="volo" data-shot="6" data-side="l" aria-labelledby="h6">
  <div class="sheet wide">
    <h2 id="h6">Pianifica il tuo volo.</h2>
    <form class="qf" id="qf" novalidate>
      <label class="fld"><span>Da</span><select id="qFrom"></select></label>
      <button type="button" class="swap" id="qSwap" aria-label="Inverti partenza e arrivo">${icon('swap')}</button>
      <label class="fld"><span>A</span><select id="qTo"></select></label>
      <label class="fld"><span>Data</span><input type="date" id="qDate" required></label>
      <div class="fld"><span id="paxL">Passeggeri</span><div class="step" role="group" aria-labelledby="paxL"><button type="button" data-pax="-1" aria-label="Un passeggero in meno">${icon('minus')}</button><output id="qPax">4</output><button type="button" data-pax="1" aria-label="Un passeggero in più">${icon('plus')}</button></div></div>
      <div class="fld trip" role="radiogroup" aria-label="Tipo di viaggio"><button type="button" data-trip="1" aria-checked="true" role="radio">Solo andata</button><button type="button" data-trip="2" aria-checked="false" role="radio">Andata e ritorno</button></div>
    </form>
    <div class="strip" id="strip" aria-live="polite">
      <div class="st-route"><b id="sFromC"></b><span class="st-line"><i id="sPlane">${icon('plane')}</i></span><b id="sToC"></b></div>
      <dl>
        <div><dt>Aereo</dt><dd id="sJet"></dd></div>
        <div><dt>Durata</dt><dd id="sTime"></dd></div>
        <div><dt>Scali</dt><dd id="sStop"></dd></div>
        <div><dt>Con Jet Card, esempio</dt><dd id="sPrice"></dd></div>
      </dl>
    </div>
    <form class="ask" id="ask" novalidate>
      <label class="fld"><span>Nome</span><input id="aName" autocomplete="name" required placeholder="Come ti chiami"></label>
      <label class="fld"><span>Telefono</span><input id="aTel" type="tel" autocomplete="tel" inputmode="tel" required placeholder="+39 …"></label>
      <button type="submit" class="btn">Richiedi una consulenza</button>
    </form>
    <p class="done" id="done" hidden></p>
  </div>
</section>

<section class="sc dk" id="sicurezza" data-shot="7" data-side="r" aria-labelledby="h7">
  <div class="sheet">
    <h2 id="h7">Prima la sicurezza, poi l’orario.</h2>
    <p>Se il meteo o un controllo tecnico non convincono, il volo parte più tardi o su un altro aereo. Lo decide il comandante, e nessuno può fargli cambiare idea.</p>
    <dl class="facts">
      <div><dt>2 piloti</dt><dd>in cabina di pilotaggio a ogni volo, anche sulle tratte più brevi.</dd></div>
      <div><dt>24 ore</dt><dd>su 24 un centro operativo segue ogni volo, dal decollo all’auto che ti aspetta.</dd></div>
      <div><dt>Audit</dt><dd>di sicurezza indipendenti ogni anno, su aerei, equipaggi e procedure.</dd></div>
    </dl>
  </div>
</section>

<section class="sc dk contact" id="contatti" data-shot="8" aria-labelledby="h8">
  <div class="sheet wide">
    <h2 id="h8">Parliamo del tuo prossimo volo.</h2>
    <div class="ct">
      <div><p class="ct-k">Telefono (numero di esempio)</p><a class="ct-big" href="#contatti">02 0000 0000</a><p class="ct-k">Email (indirizzo di esempio)</p><a href="#contatti">consulenza@example.com</a></div>
      <div><p class="ct-k">Partenze frequenti dall’Italia</p><ul role="list"><li><b>Milano Linate</b> Terminal per l’aviazione privata</li><li><b>Roma Ciampino</b> Aviazione generale</li><li><b>Olbia Costa Smeralda</b> soprattutto da maggio a ottobre</li></ul></div>
    </div>
  </div>
  <footer class="at-foot"><span>Demo di restyling non ufficiale. Il marchio NetJets appartiene ai rispettivi titolari.</span><span>Design e sviluppo © ${new Date().getFullYear()} <a href="https://carlhost.com" target="_blank" rel="noopener">CarlHost</a></span></footer>
</section>
</main>
`,
};
