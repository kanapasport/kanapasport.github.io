// Společný pohyb programů a webu (Iris, Onyx, Prizma, PassBook, web 2.0) – časy, křivky, pružina a pár pomůcek.
// Povaha B „s jemnou pružinou“ (Michal vybral 19. 12. 2026): malé věci lehce doskočí, velké přesuny klidně.
// ZDROJ je NASTROJE\_spolecne\ui\pohyb.js – v programech a na webu leží kopie (ui\pohyb.js), tam neupravovat.
// Popis a recepty: NASTROJE\_spolecne\ui\POHYB.md. Stejné hodnoty jako CSS proměnné: pohyb.css.
(function (g) {
  'use strict';
  const P = {
    // časy v ms
    stisk: 110,     // stisk tlačítka, zaškrtnutí
    maly: 160,      // barva, průhlednost, malý prvek (odznak, bublina, nabídka)
    stredni: 240,   // karta, dialog, oznámení, přesun řádku
    velky: 360,     // přes velkou část okna: galerie z dlaždice, panel, přelet mapy
    kamera: 700,    // přelet kamery ve 3D
    odchod: 0.7,    // odchod = příchod × 0,7 (mizí rychleji, než přichází)
    rozestup: 50,   // zpoždění mezi položkami při postupném příchodu (celkem nejvýš ~300 ms)
    // křivky
    ven: 'cubic-bezier(.22,1,.36,1)',       // příchod a většina pohybů: rychlý start, měkké dojetí
    dovnitr: 'cubic-bezier(.4,0,1,1)',      // odchod: rozjede se a zmizí
    tamZpet: 'cubic-bezier(.65,0,.35,1)',   // přesun z místa na místo, kamera
    // výchozí stavy (povaha B)
    meritkoStisk: 0.95,   // tlačítko při stisku
    meritkoOkno: 0.96,    // dialog přichází z tohoto zmenšení (nikdy od 0)
    posunOkno: 10,        // … a z posunu dolů v px
    posunOznameni: 18,    // oznámení vyjede zdola o tolik px
    poskokOdznak: 1.22,   // odznak při změně počtu krátce naroste
  };

  // Pružina jako křivka linear() pro CSS i Web Animations.
  // odraz 0 = bez překmitu, 0.2 = jemný, 0.5 = hravý; trvani = „vnímaná“ délka v ms.
  // Vrací {easing, duration} – duration je doba do úplného uklidnění.
  P.pruzina = function (odraz, trvani) {
    odraz = odraz == null ? 0.2 : odraz; trvani = trvani || 300;
    const w = 2 * Math.PI / (trvani / 1000), z = Math.max(0.05, 1 - odraz);
    const T = Math.log(1000) / (z * w);
    const wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
    const body = [];
    for (let i = 0; i <= 40; i++) {
      const t = T * i / 40;
      const x = z < 1 ? 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t))
                      : 1 - Math.exp(-w * t) * (1 + w * t);
      body.push(i === 40 ? 1 : +x.toFixed(4));
    }
    return { easing: 'linear(' + body.join(',') + ')', duration: Math.round(T * 1000) };
  };
  P.pruzinaJemna = P.pruzina(0.2, 300);    // tlačítko po stisku, odznak, zaškrtnutí
  P.pruzinaVelka = P.pruzina(0.12, 420);   // dialog, karta, oznámení

  // Uživatel má ve Windows vypnuté animace → nic nehýbat, jen přepnout stav.
  const mq = g.matchMedia ? g.matchMedia('(prefers-reduced-motion: reduce)') : null;
  P.klid = function () { return !!(mq && mq.matches); };

  // Animace prvku přes Web Animations; při „klidu“ nic. Vrací Animation nebo null.
  P.animuj = function (el, snimky, volby) {
    if (!el || !el.animate || P.klid()) return null;
    if (typeof volby === 'number') volby = { duration: volby };
    volby = Object.assign({ duration: P.stredni, easing: P.ven }, volby || {});
    return el.animate(snimky, volby);
  };

  // Překreslení s plynulým přeskládáním (View Transition). zmena() = funkce, která přepíše DOM.
  // Prvky, které se mají „přestěhovat“, musí mít před i po stejné view-transition-name (stálé a jedinečné).
  // Kde okno View Transitions neumí nebo je „klid“, změna proběhne hned. Ne nad 3D plátnem (snímá celé okno).
  P.prechod = function (zmena) {
    if (P.klid() || !document.startViewTransition) { zmena(); return null; }
    return document.startViewTransition(zmena);
  };

  // FLIP: prvky se stálým klíčem (data-klic) dojedou ze starého místa na nové, nové se objeví.
  // koren = společný rodič, zmena() = překreslení. Jen prvky v dohledu (velké tabulky).
  P.flip = function (koren, zmena, o) {
    o = o || {};
    if (P.klid() || !koren) { zmena(); return; }
    const sel = o.vyber || '[data-klic]', vy = g.innerHeight, pred = new Map();
    koren.querySelectorAll(sel).forEach(function (el) {
      const r = el.getBoundingClientRect();
      if (r.bottom > -200 && r.top < vy + 200) pred.set(el.dataset.klic, r);
    });
    zmena();
    koren.querySelectorAll(sel).forEach(function (el) {
      const a = pred.get(el.dataset.klic), b = el.getBoundingClientRect();
      if (!a) {
        if (o.nove !== false && b.bottom > 0 && b.top < vy)
          el.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
                     { duration: P.stredni, easing: P.ven });
        return;
      }
      const dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }],
                 { duration: o.trvani || P.stredni, easing: o.krivka || P.tamZpet });
    });
  };

  // Tichá změna čísla nebo krátkého textu: staré odjede, nové přijede (nahoru při růstu, dolů při poklesu).
  P.zmenText = function (el, text, nahoru) {
    if (!el || el.textContent === String(text)) return;
    if (P.klid() || !el.animate) { el.textContent = text; return; }
    const s = nahoru === false ? 1 : -1, pul = P.maly / 2;
    const a = el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(' + (s * 0.3) + 'em)' }],
                         { duration: pul, easing: P.dovnitr });
    a.onfinish = function () {
      el.textContent = text;
      el.animate([{ opacity: 0, transform: 'translateY(' + (-s * 0.3) + 'em)' }, { opacity: 1, transform: 'none' }],
                 { duration: P.maly, easing: P.ven });
    };
  };

  // Krátký poskok (odznak s počtem, potvrzení): naroste a pružinou se vrátí.
  P.poskok = function (el, k) {
    return P.animuj(el, [{ transform: 'scale(' + (k || P.poskokOdznak) + ')' }, { transform: 'none' }],
                    { duration: P.pruzinaJemna.duration, easing: P.pruzinaJemna.easing });
  };

  g.POHYB = P;
  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
