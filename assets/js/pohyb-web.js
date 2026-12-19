/* Pohyb na webu 2.0 – doplněk ke společnému pohyb.js (window.POHYB, kopie
   ze NASTROJE\_spolecne\ui – tu neupravovat). Tady je jen to, co potřebuje
   web: přechod mezi stránkami, překreslení výpisu po innerHTML (řádky dojedou,
   nové se rozbalí, splněné odjedou), listování kalendáře a odkrytí čísel po
   načtení. Michal 19. 12. 2026 – povaha B, bez cizí knihovny.

   Zásady: jen transform / opacity (u malých prvků i barva), nic nečeká
   (klik během animace hned funguje – duchové mají pointer-events: none),
   prefers-reduced-motion = beze změny proti dřívějšku. Bez POHYB nebo bez
   Web Animations se všechno chová jako dřív. */
(function () {
    "use strict";
    const P = window.POHYB;
    const W = {};
    const klid = () => !P || P.klid() || !document.documentElement.animate;
    const vyskaOkna = () => window.innerHeight || document.documentElement.clientHeight;
    const vDohledu = (r, rezerva) => r.bottom > -(rezerva || 0) && r.top < vyskaOkna() + (rezerva || 0);

    /* ------------------------------------------- 1. přechod mezi stránkami
       Pravidlo @view-transition { navigation: auto } je v app.css. Jména
       dostávají prvky až těsně před snímkem (pageswap na staré, pagereveal
       na nové stránce) a jen první viditelný – dvě stejná jména by přechod
       zrušila. Stránka bez svislého pásu (mini okno, tisk faktury, úvod)
       přechod vynechá – načte se jako dřív. Když nová stránka pás teprve
       staví (#appHeader ještě čeká na skripty), drží se starý pás a lišta
       z obrázku (app.css, :only-child), než se nový postaví pod nimi. */
    const JMENA = [
        [".siderail", "kb-pas"],
        [".appbar", "kb-lista"],
        [".spodnilista", "kb-spodek"],
        [".appbar__nav .navbtn--active", "kb-akt-lista"],
        [".appbar__sub .subbar__cat:not(a)", "kb-akt-podlista"],
        [".siderail .passkup__polozka.je-aktivni", "kb-akt-pas"],
        [".spodnilista__btn[aria-current=\"page\"]", "kb-akt-spodek"]
    ];
    const prvniVidet = (sel) => Array.from(document.querySelectorAll(sel))
        .find(el => el.getClientRects().length > 0) || null;
    function pojmenuj() {
        JMENA.forEach(([sel, jmeno]) => {
            const el = prvniVidet(sel);
            if (el) el.style.viewTransitionName = jmeno;
        });
    }
    function odjmenuj() {
        JMENA.forEach(([sel]) => document.querySelectorAll(sel).forEach(el => {
            if (el.style.viewTransitionName) el.style.viewTransitionName = "";
        }));
    }
    const maPas = () => !!document.querySelector(".siderail");
    window.addEventListener("pageswap", (e) => {
        if (!e.viewTransition) return;
        if (!maPas()) { e.viewTransition.skipTransition(); return; }
        pojmenuj();
    });
    window.addEventListener("pagereveal", (e) => {
        if (!e.viewTransition) return;
        // stránka bez pásu – bez přechodu, jako dřív; pás ve stavbě (#appHeader) – přechod běží
        if (!maPas() && !document.getElementById("appHeader")) { e.viewTransition.skipTransition(); return; }
        pojmenuj();
        /* Během přechodu prohlížeč posílá kliky na <html>, ne na tlačítka.
           Kdo sáhne na stránku, tomu se přechod hned ukončí a jeho klik se
           předá prvku, který pod prstem / myší skutečně je. */
        const vt = e.viewTransition;
        let predat = 0;
        const sahnul = (ev) => {
            if (ev.type === "pointerdown") predat = Date.now();
            try { vt.skipTransition(); } catch (err) { /* už skončil */ }
        };
        const klik = (ev) => {
            if (!predat || Date.now() - predat > 1500) return;
            predat = 0;
            window.removeEventListener("click", klik, true);
            if (ev.target !== document.documentElement) return;      // klik došel sám
            const cil = document.elementFromPoint(ev.clientX, ev.clientY);
            if (!cil || cil === document.documentElement) return;
            ev.stopPropagation();
            if (cil.matches("input, textarea, select, [contenteditable]")) cil.focus();
            cil.click();
        };
        window.addEventListener("pointerdown", sahnul, true);
        window.addEventListener("keydown", sahnul, true);
        window.addEventListener("click", klik, true);
        const konec = () => {
            window.removeEventListener("pointerdown", sahnul, true);
            window.removeEventListener("keydown", sahnul, true);
            setTimeout(() => window.removeEventListener("click", klik, true), 1500);
            odjmenuj();
        };
        vt.finished.then(konec, konec);
    });
    // návrat tlačítkem Zpět z mezipaměti – jména z odchodu nesmí zůstat viset
    window.addEventListener("pageshow", (e) => { if (e.persisted) odjmenuj(); });

    /* ------------------------------------------------- 2. výpis po innerHTML
       W.seznam(koren, zmena, { klic, text, dalsi })
         koren  rodič výpisu, zmena() = dosavadní překreslení (innerHTML)
         klic   atribut se stálým klíčem řádku (data-ukol, data-quick-radek…)
         text   výběr textu v řádku, který se při odchodu přeškrtne
         dalsi  výběry doprovodných prvků bez klíče, které se mají posunout s řádky
       Mezinadpisy skupin nesou data-ph-provaz (vlastní klíč): posunou se s řádky,
       nové se prolnou, zaniklé vyblednou.
       Řádky se stejným klíčem dojedou z místa na místo, nový se rozbalí
       a chvíli zůstane podbarvený, zmizelý (splněný, smazaný) se přeškrtne,
       odjede doprava a ostatní se teprve pak dosunou. Při přepnutí filtru
       (víc než 3 nové nebo zmizelé řádky) a při prvním vykreslení nic.
       Uvnitř řádků navíc W.hodnoty: změněná čísla (data-ph-klic + data-ph-cislo). */
    const MAX_ZMEN = 3;

    function duch(el, r, rodic, o) {
        const d = el.cloneNode(true);
        d.removeAttribute("id");
        d.querySelectorAll("[id]").forEach(x => x.removeAttribute("id"));
        // duch nesmí vypadat jako řádek pro další překreslení ani pro obsluhu kliků
        [o.klic, "data-ph-klic"].forEach(a => {
            d.removeAttribute(a);
            d.querySelectorAll("[" + a + "]").forEach(x => x.removeAttribute(a));
        });
        d.setAttribute("aria-hidden", "true");
        d.inert = true;
        d.classList.add("ph-duch");
        d.style.cssText += ";position:absolute;left:0;top:0;margin:0;box-sizing:border-box;" +
            "width:" + r.width + "px;height:" + r.height + "px;pointer-events:none;z-index:5";
        rodic.appendChild(d);
        const g = d.getBoundingClientRect();
        d.style.left = (r.left - g.left) + "px";
        d.style.top = (r.top - g.top) + "px";
        // přeškrtnutí přes text řádku
        const t = o.text && d.querySelector(o.text);
        if (t) {
            // jen přes první řádek textu, ne přes celou šířku prvku
            let tr = t.getBoundingClientRect();
            const pruchod = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
            for (let n = pruchod.nextNode(); n; n = pruchod.nextNode()) {
                if (!n.nodeValue.trim()) continue;
                const rozsah = document.createRange();
                rozsah.selectNodeContents(n);
                const prvni = rozsah.getClientRects()[0];
                if (prvni) tr = prvni;
                break;
            }
            const dr = d.getBoundingClientRect();
            const cara = document.createElement("i");
            cara.className = "ph-cara";
            cara.style.cssText = "left:" + (tr.left - dr.left) + "px;top:" + (tr.top - dr.top + tr.height / 2) +
                "px;width:" + Math.min(tr.width, dr.width) + "px";
            d.appendChild(cara);
            cara.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
                { duration: P.stredni, easing: P.ven, fill: "both" });
        }
        // odjede doprava a cestou zmizí (kratší dráha – nepřelézá okraj karty)
        const a = d.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(40%)", opacity: 0 }],
            { duration: Math.round(P.stredni * P.odchod), delay: t ? 260 : 0, easing: P.dovnitr, fill: "both" });
        a.onfinish = a.oncancel = () => d.remove();
        return t ? 260 + Math.round(P.stredni * P.odchod) - 60 : 100;
    }

    function novy(el) {
        el.animate([{ opacity: 0, transform: "translateY(-6px) scaleY(.94)" }, { opacity: 1, transform: "none" }],
            { duration: P.velky, easing: P.ven, fill: "backwards" });
        // podbarvení ~1,2 s, pak vyhasne (barva pozadí jen u jednoho řádku)
        const cs = getComputedStyle(el);
        const tint = getComputedStyle(document.documentElement).getPropertyValue("--accent-tint").trim() || "#e8f2f6";
        el.animate([
            { backgroundColor: tint, boxShadow: "0 0 0 2px " + tint },
            { backgroundColor: tint, boxShadow: "0 0 0 2px " + tint, offset: 0.75 },
            { backgroundColor: cs.backgroundColor, boxShadow: "0 0 0 2px transparent" }
        ], { duration: P.velky + 1200, easing: "linear" });
    }

    /* Data často přijdou dvakrát hned po sobě (zápis, pak další odběr) a výpis se
       překreslí znovu uprostřed pohybu. Běžící animace se proto přenesou na nové
       prvky se stejným klíčem a stejnou cestou uvnitř – pohyb doběhne bez skoku. */
    function zapamatujAnimace(koren, attr) {
        const sel = "[" + attr + "],[data-ph-klic]";
        const vysledek = [];
        if (!koren.getAnimations) return vysledek;
        koren.getAnimations({ subtree: true }).forEach(a => {
            const t = a.effect && a.effect.target;
            if (!t || a.playState === "finished" || !a.effect.getKeyframes) return;
            const kotva = t.closest(sel);
            if (!kotva || !koren.contains(kotva)) return;
            const typ = kotva.hasAttribute("data-ph-klic") ? "data-ph-klic" : attr;
            const cesta = [];
            for (let x = t; x !== kotva; x = x.parentElement) cesta.unshift(Array.prototype.indexOf.call(x.parentElement.children, x));
            vysledek.push({ typ: typ, klic: kotva.getAttribute(typ), cesta: cesta,
                snimky: a.effect.getKeyframes(), cas: a.effect.getTiming(), t: a.currentTime });
        });
        return vysledek;
    }
    function obnovAnimace(koren, bezici) {
        bezici.forEach(b => {
            let el = Array.from(koren.querySelectorAll("[" + b.typ + "]")).find(x => x.getAttribute(b.typ) === b.klic);
            for (let i = 0; el && i < b.cesta.length; i++) el = el.children[b.cesta[i]];
            if (!el) return;
            try { el.animate(b.snimky, b.cas).currentTime = b.t; } catch (err) { /* jiný tvar prvku – bez pohybu */ }
        });
    }

    W.seznam = function (koren, zmena, o) {
        o = o || {};
        const attr = o.klic || "data-klic";
        if (klid() || !koren) { zmena(); return; }
        const pred = new Map();
        koren.querySelectorAll("[" + attr + "]").forEach(el =>
            pred.set(el.getAttribute(attr), { el: el, r: el.getBoundingClientRect() }));
        // doprovodné prvky bez klíče (odkaz „Splněné…“, prázdný výpis) – klíčem je výběr
        const dalsi = (o.dalsi || []).map(sel => ({ sel: sel, el: koren.querySelector(sel) }))
            .map(x => Object.assign(x, { r: x.el ? x.el.getBoundingClientRect() : null }));
        const provaz = new Map();
        koren.querySelectorAll("[data-ph-provaz]").forEach(el =>
            provaz.set(el.getAttribute("data-ph-provaz"), { el: el, r: el.getBoundingClientRect() }));
        const hodnoty = W.hodnotyPred(koren);
        const bezici = zapamatujAnimace(koren, attr);
        zmena();
        obnovAnimace(koren, bezici);
        W.hodnotyPo(koren, hodnoty);
        if (!pred.size) return;                                   // první vykreslení
        const po = new Map();
        koren.querySelectorAll("[" + attr + "]").forEach(el => po.set(el.getAttribute(attr), el));
        const nove = Array.from(po.keys()).filter(k => !pred.has(k));
        const pryc = Array.from(pred.keys()).filter(k => !po.has(k));
        if (nove.length > MAX_ZMEN || pryc.length > MAX_ZMEN) return;   // filtr, přepnutí pohledu
        let pockej = 0;
        pryc.forEach(k => {
            const p = pred.get(k);
            if (!vDohledu(p.r)) return;
            // duch stojí vedle výpisu (ne v něm) – další překreslení ho nesmaže
            pockej = Math.max(pockej, duch(p.el, p.r, koren.parentElement || koren, o));
        });
        po.forEach((el, k) => {
            const b = el.getBoundingClientRect();
            const a = pred.get(k);
            if (!a) { if (vDohledu(b)) novy(el); return; }
            const dx = a.r.left - b.left, dy = a.r.top - b.top;
            if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
            if (!vDohledu(a.r, 200) && !vDohledu(b)) return;
            el.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }],
                { duration: P.stredni, delay: pockej, easing: P.tamZpet, fill: "backwards" });
        });
        const provazPo = new Set();
        koren.querySelectorAll("[data-ph-provaz]").forEach(el => {
            const k = el.getAttribute("data-ph-provaz");
            provazPo.add(k);
            dalsi.push({ el: el, r: provaz.has(k) ? provaz.get(k).r : null });
        });
        provaz.forEach((p, k) => {              // zaniklý mezinadpis jen vybledne na starém místě
            if (provazPo.has(k) || !vDohledu(p.r)) return;
            const d = p.el.cloneNode(true);
            d.removeAttribute("data-ph-provaz");
            d.setAttribute("aria-hidden", "true");
            d.style.cssText += ";position:absolute;left:0;top:0;margin:0;box-sizing:border-box;width:" + p.r.width +
                "px;pointer-events:none";
            (koren.parentElement || koren).appendChild(d);
            const g = d.getBoundingClientRect();
            d.style.left = (p.r.left - g.left) + "px";
            d.style.top = (p.r.top - g.top) + "px";
            const a = d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Math.round(P.maly * P.odchod), easing: P.dovnitr, fill: "both" });
            a.onfinish = a.oncancel = () => d.remove();
        });
        dalsi.forEach(x => {
            const el = x.sel ? koren.querySelector(x.sel) : x.el;
            if (!el) return;
            const b = el.getBoundingClientRect();
            if (!x.r) {               // nově se objevil – až po odjezdu řádku, jen se prolne
                el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: P.stredni, delay: pockej, easing: P.ven, fill: "backwards" });
                return;
            }
            const dy = x.r.top - b.top, dx = x.r.left - b.left;
            if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
            el.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }],
                { duration: P.stredni, delay: pockej, easing: P.tamZpet, fill: "backwards" });
        });
    };

    /* Čísla uvnitř řádků (TO-DO): prvek s data-ph-klic nese data-ph-cislo.
       Po změně: pozadí řádku přejde ze staré barvy (160 ms), [data-ph-roluj]
       se odroluje, [data-ph-pruh] (šířka v %) doroste, [data-ph-fajfka]
       se stiskne, pružinou vrátí a fajfka se nakreslí tahem. */
    W.hodnotyPred = function (koren) {
        const m = new Map();
        if (klid() || !koren) return m;
        koren.querySelectorAll("[data-ph-klic]").forEach(el => {
            const cislo = Number(el.getAttribute("data-ph-cislo")) || 0;
            // styly čte jen u řádků v dohledu – výpis mívá stovky TO-DO
            if (!vDohledu(el.getBoundingClientRect())) {
                m.set(el.getAttribute("data-ph-klic"), { cislo: cislo, mimo: true });
                return;
            }
            const f = el.querySelector("[data-ph-fajfka]");
            const pruh = el.querySelector("[data-ph-pruh]");
            m.set(el.getAttribute("data-ph-klic"), {
                cislo: cislo,
                pozadi: getComputedStyle(el).backgroundColor,
                fajfka: f ? { bg: getComputedStyle(f).backgroundColor, okraj: getComputedStyle(f).borderColor } : null,
                pruh: pruh ? pruh.getBoundingClientRect().width : 0
            });
        });
        return m;
    };
    W.hodnotyPo = function (koren, pred) {
        if (!pred || !pred.size || klid()) return;
        koren.querySelectorAll("[data-ph-klic]").forEach(el => {
            const a = pred.get(el.getAttribute("data-ph-klic"));
            if (!a || a.mimo) return;
            const cislo = Number(el.getAttribute("data-ph-cislo")) || 0;
            if (cislo === a.cislo) return;
            const r = el.getBoundingClientRect();
            if (!vDohledu(r)) return;
            const nahoru = cislo > a.cislo;
            const bg = getComputedStyle(el).backgroundColor;
            if (bg !== a.pozadi) el.animate({ backgroundColor: [a.pozadi, bg] }, { duration: P.maly, delay: 40, easing: P.ven, fill: "backwards" });
            const f = el.querySelector("[data-ph-fajfka]");
            if (f && a.fajfka) {
                const cs = getComputedStyle(f);
                f.animate({ backgroundColor: [a.fajfka.bg, cs.backgroundColor], borderColor: [a.fajfka.okraj, cs.borderColor] },
                    { duration: P.maly, easing: P.ven, fill: "backwards" });
                f.animate([{ transform: "scale(.86)" }, { transform: "none" }],
                    { duration: P.pruzinaJemna.duration, easing: P.pruzinaJemna.easing });
                const cesta = cislo === 100 && f.querySelector("path");
                if (cesta && cesta.getTotalLength) {
                    const L = Math.ceil(cesta.getTotalLength()) + 1;
                    cesta.animate([{ strokeDasharray: L + "px", strokeDashoffset: L + "px" },
                                   { strokeDasharray: L + "px", strokeDashoffset: "0px" }],
                        { duration: P.stredni, delay: 80, easing: P.ven, fill: "backwards" });
                }
            }
            el.querySelectorAll("[data-ph-roluj]").forEach(t =>
                t.animate([{ opacity: 0, transform: "translateY(" + (nahoru ? 0.45 : -0.45) + "em)" }, { opacity: 1, transform: "none" }],
                    { duration: P.stredni, delay: 80, easing: P.ven, fill: "backwards" }));
            const pruh = el.querySelector("[data-ph-pruh]");
            if (pruh) {
                const w = pruh.getBoundingClientRect().width;
                if (w > 0.5 && Math.abs(w - a.pruh) > 0.5) {
                    pruh.style.transformOrigin = "left center";
                    pruh.animate([{ transform: "scaleX(" + (a.pruh / w).toFixed(4) + ")" }, { transform: "none" }],
                        { duration: P.stredni, delay: 120, easing: P.ven, fill: "backwards" });
                }
            }
        });
    };

    /* ----------------------------------------------- 3. listování (kalendář)
       W.listuj(mrizka, smer, zmena, nadpis): stará mřížka odjede o 24 px proti
       směru a zeslábne (168 ms), nová přijede z druhé strany (240 ms);
       nadpis období se vymění svisle (vpřed starý nahoru, zpět dolů).
       Nadpis i mřížka mají v DOMu hned nový stav – staré jsou jen klony bez id.
       Stará mřížka je jen obrázek (klon bez id) – klik jde rovnou do nové. */
    W.listuj = function (mrizka, smer, zmena, nadpis) {
        if (klid() || !mrizka || !smer) { zmena(); return; }
        const r = mrizka.getBoundingClientRect();
        const staryNadpis = nadpis ? nadpis.textContent : "";
        const rn = nadpis ? nadpis.getBoundingClientRect() : null;
        const dn = nadpis ? nadpis.cloneNode(true) : null;
        let d = null;
        if (r.height > 0 && vDohledu(r)) {
            d = mrizka.cloneNode(true);
            d.removeAttribute("id");
            d.querySelectorAll("[id]").forEach(x => x.removeAttribute("id"));
            d.setAttribute("aria-hidden", "true");
            d.inert = true;
        }
        zmena();
        // období zůstalo stejné (Dnes v tomtéž týdnu) – není kam listovat
        if (nadpis && staryNadpis === nadpis.textContent) return;
        if (d) {
            d.style.cssText = "position:absolute;left:0;top:0;margin:0;width:" + r.width + "px;height:" + r.height +
                "px;pointer-events:none;overflow:hidden;z-index:4";
            mrizka.parentElement.appendChild(d);
            const g = d.getBoundingClientRect();
            d.style.left = (r.left - g.left) + "px";
            d.style.top = (r.top - g.top) + "px";
            // nová mřížka pod duchem zatím neprosvítá
            const a = d.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(" + (-24 * smer) + "px)", opacity: 0 }],
                { duration: Math.round(P.stredni * P.odchod), easing: P.dovnitr, fill: "both" });
            a.onfinish = a.oncancel = () => d.remove();
            mrizka.animate([{ transform: "translateX(" + (24 * smer) + "px)", opacity: 0 }, { transform: "none", opacity: 1 }],
                { duration: P.stredni, delay: 120, easing: P.ven, fill: "backwards" });
        }
        /* Nadpis období: v DOMu je hned nový text (rychlé klikání nesmí nechat starý),
           starý odjede jako obrázek – vpřed nahoru, zpět dolů – a nový přijede z druhé strany. */
        if (dn && rn.height > 0) {
            dn.removeAttribute("id");
            dn.setAttribute("aria-hidden", "true");
            dn.style.cssText += ";position:absolute;left:0;top:0;margin:0;white-space:nowrap;pointer-events:none";
            nadpis.parentElement.appendChild(dn);
            const g = dn.getBoundingClientRect();
            dn.style.left = (rn.left - g.left) + "px";
            dn.style.top = (rn.top - g.top) + "px";
            const a = dn.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(" + (-0.6 * smer) + "em)", opacity: 0 }],
                { duration: Math.round(P.stredni * P.odchod), easing: P.dovnitr, fill: "both" });
            a.onfinish = a.oncancel = () => dn.remove();
            nadpis.animate([{ transform: "translateY(" + (0.6 * smer) + "em)", opacity: 0 }, { transform: "none", opacity: 1 }],
                { duration: P.stredni, delay: 60, easing: P.ven, fill: "backwards" });
        }
    };

    /* ---------------------------------------- 4. načítání, čísla a pruhy
       W.kostry(el, pocet, trida) – šedé bloky s leskem ve tvaru budoucích dlaždic.
       W.odkryj(koreny, od) – po příchodu dat: karty postupně (120 + i × 70 ms),
       čísla v .vyktile__value dorolují (900 ms), pruhy .vykbar__fill vyrostou
       (360 ms, po 40 ms). `od` = performance.now() prvního odkrytí; když stránka
       mezitím překreslí (další data), pohyb pokračuje, kde byl, a po 1,6 s už nic. */
    // kostry jen s pohybem – při vypnutých animacích stránka čeká jako dřív
    W.zapnuto = () => !klid();
    W.kostry = function (el, pocet, trida) {
        if (!el) return;
        let html = "";
        for (let i = 0; i < pocet; i++) html += '<div class="card ' + (trida || "vyktile") + ' kb-kostra ph-kostra" aria-hidden="true"></div>';
        el.innerHTML = html;
        el.setAttribute("aria-busy", "true");
    };

    const CISLO = /\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:,\d+)?|\d+(?:,\d+)?/;
    function dorolujCislo(el, uplynulo, trvani) {
        const pruchod = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let n = null;
        for (let x = pruchod.nextNode(); x; x = pruchod.nextNode()) { if (CISLO.test(x.nodeValue)) { n = x; break; } }
        if (!n) return;
        const puvodni = n.nodeValue;
        const text = puvodni.match(CISLO)[0];
        const des = (text.split(",")[1] || "").length;
        const cil = Number(text.replace(/[ \u00a0\u202f]/g, "").replace(",", "."));
        if (!isFinite(cil) || cil === 0) return;
        const format = (v) => v.toLocaleString("cs-CZ", { minimumFractionDigits: des, maximumFractionDigits: des });
        const start = performance.now() - uplynulo;
        const krok = (t) => {
            if (!n.isConnected) return;
            const x = Math.min(1, Math.max(0, (t - start) / trvani));
            const e = 1 - Math.pow(1 - x, 3);
            n.nodeValue = x >= 1 ? puvodni : puvodni.replace(text, format(cil * e));
            if (x < 1) requestAnimationFrame(krok);
        };
        krok(performance.now());
    }

    W.odkryj = function (koreny, od) {
        if (klid()) return;
        const uplynulo = performance.now() - (od || performance.now());
        if (uplynulo > 1600) return;
        const ZAKLAD = 120, KROK = 70;
        let i = 0;
        koreny.filter(Boolean).forEach(koren => {
            koren.removeAttribute("aria-busy");
            Array.from(koren.children).forEach(k => {
                const r = k.getBoundingClientRect();
                if (!r.height || !vDohledu(r)) return;
                const zpozdeni = ZAKLAD + Math.min(i, 6) * KROK;
                k.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
                    { duration: P.stredni, delay: zpozdeni - uplynulo, easing: P.ven, fill: "backwards" });
                k.querySelectorAll(".vyktile__value").forEach(v => dorolujCislo(v, Math.max(0, uplynulo - zpozdeni), 900));
                Array.from(k.querySelectorAll(".vykbar__fill")).slice(0, 12).forEach((f, j) => {
                    f.style.transformOrigin = "left center";
                    f.animate([{ transform: "scaleX(0)" }, { transform: "none" }],
                        { duration: P.velky, delay: zpozdeni + 80 + j * 40 - uplynulo, easing: P.ven, fill: "backwards" });
                });
                i++;
            });
        });
    };

    window.KBPOHYB = W;
})();
