/* =====================================================================
   ROZPOČTY ZAKÁZEK – čisté výpočty pro stránku rozpocty.html (3. 12. 2026)

   Michal: „ať se to dá proklikat a podívat, kdo je pod čím napsán, za co
   je ten rozpočet utraceno… a kde je chyba“. Stránka je jen k prohlížení.

   Tady nejsou žádné DOM ani Firebase – vstupem jsou pole zápisů, úkolů,
   budgetů, projekt a rozpočty; počítá se přes window.KBVYK (vykazy.js),
   aby „čerpáno“ a „rozpočet“ seděly na korunu s kartou Ekonomika ve
   Správě (obojí volá V.ekonomikaZakazky se stejnými vstupy).

   Pozor: rozpočty technologií (techBudgetyKc) si V.ekonomikaZakazky bere
   z window.KB.rozpocty – jinak je podstrčit nejde. Testy je proto kladou
   do okno.KB.rozpocty.

   Test: NASTROJE\web\testy\test_rozpocty_strom.js
   ===================================================================== */
(function () {
    "use strict";

    const V = () => window.KBVYK;
    const R = {};
    window.KBRozpocty = R;

    /* ------------------------------------------------------- členění ---- */

    /** Jak se strom čerpání skládá. Pořadí = pořadí v přepínači. */
    R.CLENENI = {
        tech:   { nazev: "Technologie → úkol → člověk", urovne: ["tech", "ukol", "clovek"] },
        ukol:   { nazev: "Úkol → člověk", urovne: ["ukol", "clovek"] },
        clovek: { nazev: "Člověk → úkol", urovne: ["clovek", "ukol"] },
        mesic:  { nazev: "Po měsících → člověk", urovne: ["mesic", "clovek"] },
        patro:  { nazev: "Budova a patro → technologie → člověk", urovne: ["patro", "tech", "clovek"] }
    };
    R.VYCHOZI_CLENENI = "tech";

    /** Zápisy práce zakázky – stejný výběr jako V.ekonomikaZakazky (bez absencí). */
    R.zapisyZakazky = (nazev, vykazy) => (vykazy || []).filter(z =>
        z && z.absence !== true && V().zapisZakazky(z, nazev));

    R.mapaUkolu = (ukoly) => new Map((ukoly || []).filter(u => u && u.id).map(u => [u.id, u]));

    /** Patří úkol zakázce? Podle id projektu, starší podle názvu (V.ukolyZakazky). */
    R.patriUkol = (u, nazev, projektId) => !!u &&
        ((!!projektId && u.projektId === projektId) || (!!nazev && u.projekt === nazev));

    /** Zápisy podle úkolu (bez absencí) – pro V.cerpaniUkolu bez procházení všeho. */
    R.zapisyPodleUkolu = (vykazy) => {
        const m = new Map();
        (vykazy || []).forEach(z => {
            if (!z || z.absence === true || !z.ukolId) return;
            if (!m.has(z.ukolId)) m.set(z.ukolId, []);
            m.get(z.ukolId).push(z);
        });
        return m;
    };

    /**
     * Díly zápisů: každý zápis rozpuštěný přes V.rozpadZapisu na budova ×
     * patro × technologie. `dil` je zlomek (součet dílů jednoho zápisu = 1),
     * hodiny a Kč jsou už vynásobené dílem – stejně jako v matici plnění
     * a v rozpadu technologií karty Ekonomika.
     */
    R.dily = (zapisy, ukolMapa) => {
        const out = [];
        (zapisy || []).forEach(z => {
            const u = z.ukolId ? (ukolMapa.get(z.ukolId) || null) : null;
            const kc = Number(z.castka) || 0;
            const h = Number(z.hodiny) || 0;
            V().rozpadZapisu(z, u).forEach(d => out.push({
                zapis: z, ukol: u, tech: d.tech || "", budova: d.budova || "", patro: d.patro || "",
                dil: d.dil, hodiny: h * d.dil, castka: kc * d.dil
            }));
        });
        return out;
    };

    const KLICE = {
        tech: (d) => d.tech,
        ukol: (d) => d.zapis.ukolId || "",
        clovek: (d) => d.zapis.uid || ("?" + (d.zapis.osoba || "")),
        mesic: (d) => String(d.zapis.datum || "").slice(0, 7),
        patro: (d) => (d.budova || d.patro) ? d.budova + "|" + d.patro : ""
    };

    /** Popis uzlu podle druhu a klíče (holý text – do HTML přes esc). */
    function nazevUzlu(druh, klic, dily, volby) {
        if (druh === "tech") return klic || "Bez technologie";
        if (druh === "ukol") {
            if (!klic) return "Bez úkolu";
            const u = volby.ukolMapa && volby.ukolMapa.get(klic);
            return u ? (u.nazev || "Úkol bez názvu") : "Úkol, který už neexistuje";
        }
        if (druh === "clovek") {
            const z = dily[0].zapis;
            const jmeno = typeof volby.jmeno === "function" ? volby.jmeno(z.uid) : "";
            return jmeno || z.osoba || "Neznámý člověk";
        }
        if (druh === "mesic") return V().mesicText(klic) || "Bez data";
        if (druh === "patro") {
            if (!klic) return "Bez budovy a patra";
            const [b, p] = klic.split("|");
            return [b, p].filter(Boolean).join(" · ");
        }
        return klic;
    }

    /** Díly jednoho uzlu sloučené po zápisech (zápis na dvě patra téže
        technologie je v uzlu technologie jeden řádek se součtem dílů). */
    function listy(dily) {
        const m = new Map();
        dily.forEach(d => {
            const o = m.get(d.zapis) || { zapis: d.zapis, ukol: d.ukol, dil: 0, hodiny: 0, castka: 0 };
            o.dil += d.dil; o.hodiny += d.hodiny; o.castka += d.castka;
            m.set(d.zapis, o);
        });
        return [...m.values()].map(o => Object.assign(o, { dil: Math.round(o.dil * 10000) / 10000 }))
            .sort((a, b) => String(b.zapis.datum || "").localeCompare(String(a.zapis.datum || "")) ||
                (b.castka - a.castka));
    }

    const soucet = (pole, klic) => pole.reduce((x, d) => x + (Number(d[klic]) || 0), 0);

    /**
     * Strom čerpání. `urovne` je pole druhů (tech | ukol | clovek | mesic |
     * patro) nebo název členění z R.CLENENI. Každý uzel:
     *   { druh, klic, id, nazev, hodiny, castka, podil (% z celku),
     *     zapisu (počet různých zápisů), deti[] | zapisy[],
     *     budget, cerpaniPct, uroven, … (jen technologie a úkol) }
     * Nejnižší úroveň nese `zapisy` = [{ zapis, ukol, dil, hodiny, castka }].
     * Volby: ukolMapa, budgety, techBudgety (Map tech → { budget, zdroj }),
     *        zapisyUkolu (Map ukolId → zápisy), jmeno(uid).
     */
    R.strom = (dily, urovne, volby) => {
        volby = volby || {};
        if (typeof urovne === "string") urovne = (R.CLENENI[urovne] || R.CLENENI[R.VYCHOZI_CLENENI]).urovne;
        const celkem = soucet(dily, "castka");
        const podil = (kc) => celkem ? kc / celkem * 100 : null;

        const doplnBudget = (uzel) => {
            if (uzel.druh === "tech" && uzel.klic && volby.techBudgety) {
                const t = volby.techBudgety.get(uzel.klic);
                if (t && t.budget > 0) {
                    uzel.budget = t.budget;
                    uzel.zdrojBudgetu = t.zdroj;
                    // čerpání celé technologie (ne jen větve, ve které uzel je)
                    uzel.cerpanoCelkem = t.cerpano;
                    uzel.cerpaniPct = t.cerpaniPct;
                    uzel.uroven = t.uroven;
                }
            }
            if (uzel.druh === "ukol" && uzel.klic && volby.ukolMapa) {
                const u = volby.ukolMapa.get(uzel.klic);
                if (u) {
                    const c = V().cerpaniUkolu(u, {
                        vykazy: (volby.zapisyUkolu && volby.zapisyUkolu.get(u.id)) || [],
                        budgety: volby.budgety || {}
                    });
                    uzel.budget = c.budget;
                    uzel.cerpanoCelkem = c.cerpano;
                    uzel.cerpaniPct = c.cerpaniPct;
                    uzel.hotovoPct = c.hotovoPct;
                    uzel.uroven = c.uroven;
                }
            }
        };

        const stavej = (seznam, i, cesta) => {
            if (i >= urovne.length) return { zapisy: listy(seznam) };
            const druh = urovne[i];
            const fn = KLICE[druh] || (() => "");
            const skupiny = new Map();
            seznam.forEach(d => {
                const k = fn(d);
                if (!skupiny.has(k)) skupiny.set(k, []);
                skupiny.get(k).push(d);
            });
            const uzly = [...skupiny].map(([klic, ds]) => {
                const castka = soucet(ds, "castka");
                const uzel = {
                    druh: druh, klic: klic, id: cesta + "/" + druh + ":" + klic,
                    nazev: nazevUzlu(druh, klic, ds, volby),
                    hodiny: soucet(ds, "hodiny"), castka: castka, podil: podil(castka),
                    zapisu: new Set(ds.map(d => d.zapis)).size
                };
                doplnBudget(uzel);
                return Object.assign(uzel, stavej(ds, i + 1, uzel.id));
            });
            /* Měsíce po sobě (nejnovější nahoře), ostatní od nejdražšího;
               „bez úkolu / technologie“ vždy na konec, ať se nepřehlédne
               mezi skutečnými položkami, ale ani netlačí dopředu. */
            uzly.sort((a, b) => {
                if (!a.klic !== !b.klic) return a.klic ? -1 : 1;
                if (druh === "mesic") return b.klic.localeCompare(a.klic);
                return (b.castka - a.castka) || (b.hodiny - a.hodiny) || a.nazev.localeCompare(b.nazev, "cs");
            });
            return { deti: uzly };
        };

        const koren = {
            druh: "koren", klic: "", id: "", nazev: "Celkem",
            hodiny: soucet(dily, "hodiny"), castka: celkem, podil: celkem ? 100 : null,
            zapisu: new Set(dily.map(d => d.zapis)).size
        };
        return Object.assign(koren, stavej(dily, 0, ""));
    };

    /* ------------------------------------------------------- nálezy ---- */

    R.PRAH_RUCNI_KC = 1;       // rozdíl Kč, od kterého je částka „ručně změněná“

    const na2 = (x) => Math.round(x * 100) / 100;

    /** Částka podle hodin a sazby: hodiny × sazba + oběd + doprava (jak ji
        počítá KB.spocitejCastky); null = nejde ověřit (chybí sazba). */
    R.ocekavanaCastka = (z) => {
        const sazba = Number(z && z.sazba) || 0;
        if (!(sazba > 0)) return null;
        return na2(na2((Number(z.hodiny) || 0) * sazba) + (Number(z.obedKc) || 0) + (Number(z.dopravaKc) || 0));
    };

    /** Lidé přiřazení k projektu: spolupracovníci + manažeři. */
    R.lideProjektu = (projekt) => {
        const p = projekt || {};
        const s = new Set([].concat(p.lide || [], p.manazeri || [], p.manazer ? [p.manazer] : []).filter(Boolean));
        return s;
    };

    /** Popisy druhů nálezů: nadpis + jedna věta, proč vadí. Pořadí = pořadí na stránce. */
    R.DRUHY = {
        "zakazka-nad":     { uroven: "chyba", nadpis: "Zakázka je čerpaná nad rozpočet",
            proc: "Utratilo se víc, než kolik zakázka smí stát – každá další hodina je ztráta, pokud se rozpočet nenavýší." },
        "bez-rozpoctu":    { uroven: "pozor", nadpis: "Zakázka nemá rozpočet",
            proc: "Bez rozpočtu nejde říct, jestli je čerpání v pořádku – doplň ho ve Správě projektů." },
        "predbiha":        { uroven: "pozor", nadpis: "Čerpání předbíhá hotovost",
            proc: "Peněz ubylo o víc než 20 procentních bodů rychleji, než přibylo hotové práce – na konci rozpočet nevyjde." },
        "tech-nad":        { uroven: "chyba", nadpis: "Technologie čerpaná nad svůj rozpočet",
            proc: "Na technologii se utratilo víc, než kolik na ni bylo vyčleněno." },
        "ukol-nad":        { uroven: "chyba", nadpis: "Úkol čerpaný nad svůj budget",
            proc: "Úkol stál víc, než kolik na něj bylo naplánováno." },
        "ukol-bez-budgetu": { uroven: "pozor", nadpis: "Úkol s čerpáním, ale bez budgetu",
            proc: "Na úkol se vykazuje, ale nemá budget – jeho překročení nikdo nepozná." },
        "bez-castky":      { uroven: "chyba", nadpis: "Zápis bez částky",
            proc: "Hodiny jsou zapsané, ale stojí 0 Kč nebo chybí sazba – čerpání je pak menší, než ve skutečnosti je." },
        "cizi-ukol":       { uroven: "chyba", nadpis: "Zápis na úkol jiné zakázky",
            proc: "Peníze se počítají sem, ale úkol patří jinam – jeden z rozpočtů je pak špatně." },
        "ukol-smazany":    { uroven: "pozor", nadpis: "Zápis na úkol, který už neexistuje",
            proc: "Úkol byl smazaný, takže se zápis nezapočítá do čerpání žádného úkolu." },
        "bez-ukolu":       { uroven: "pozor", nadpis: "Zápis práce bez úkolu",
            proc: "Peníze se nedají přiřadit žádnému úkolu, a tak se neprojeví v čerpání úkolů ani v plnění." },
        "bez-tech":        { uroven: "pozor", nadpis: "Zápis bez technologie",
            proc: "Zápis ani jeho úkol nemá technologii – v rozpadu po technologiích chybí." },
        "cizi-clovek":     { uroven: "pozor", nadpis: "Vykazuje člověk, který není na projektu",
            proc: "Člověk píše na zakázku, ale ve Správě projektů k ní není přiřazený – překlep v zakázce, nebo chybí přiřazení." },
        "rucni-castka":    { uroven: "info", nadpis: "Částka neodpovídá hodinám × sazbě",
            proc: "Částka byla nejspíš změněná ručně – jen pro informaci, nemusí to být chyba." }
    };
    R.PORADI_UROVNI = { chyba: 0, pozor: 1, info: 2 };

    /**
     * Nálezy ke kontrole jedné zakázky. Vstup:
     *   nazev, projekt (dokument projektu, může chybět), zapisy (R.zapisyZakazky),
     *   ukolMapa (všechny úkoly), zapisyUkolu (R.zapisyPodleUkolu ze všech výkazů),
     *   budgety, eko (V.ekonomikaZakazky), jmeno(uid)
     * Výstup: pole { druh, uroven, nadpis, proc, pocet, zapisy?, ukoly?, lide?, technologie? }
     * seřazené od chyb po informace; prázdné druhy vynechané.
     */
    R.nalezy = (vstup) => {
        const v = vstup || {};
        const nazev = v.nazev || "";
        const projektId = (v.projekt && v.projekt.id) || "";
        const ukolMapa = v.ukolMapa || new Map();
        const zapisy = v.zapisy || [];
        const budgety = v.budgety || {};
        const eko = v.eko || null;
        const out = [];
        const pridej = (druh, data) => {
            const d = R.DRUHY[druh];
            const pocet = (data.zapisy || data.ukoly || data.lide || data.technologie || [1]).length;
            if (!pocet) return;
            out.push(Object.assign({ druh: druh, uroven: d.uroven, nadpis: d.nadpis, proc: d.proc, pocet: pocet }, data));
        };

        /* ---- zakázka jako celek ---- */
        if (eko) {
            if (eko.rozpocet > 0 && eko.cerpano > eko.rozpocet) {
                pridej("zakazka-nad", { text: "Čerpáno " + V().kc(eko.cerpano) + " z " + V().kc(eko.rozpocet) +
                    " – přečerpáno o " + V().kc(eko.cerpano - eko.rozpocet) + "." });
            }
            if (!(eko.rozpocet > 0) && eko.cerpano > 0) {
                pridej("bez-rozpoctu", { text: "Čerpáno " + V().kc(eko.cerpano) + " bez rozpočtu." });
            }
            const predbihaTech = (eko.technologie || []).filter(t => t.predbiha !== null && t.predbiha > V().PRAH_PREDBIHA);
            if (eko.predbihaVarovani || predbihaTech.length) {
                const tech = [];
                if (eko.predbihaVarovani) {
                    tech.push({ tech: "", nazev: "Celá zakázka", cerpaniPct: eko.cerpaniPct, hotovoPct: eko.hotovoPct, predbiha: eko.predbiha });
                }
                predbihaTech.forEach(t => tech.push({ tech: t.tech, nazev: t.tech, cerpaniPct: t.cerpaniPct,
                    hotovoPct: t.hotovoPct, predbiha: t.predbiha, budget: t.budget, cerpano: t.cerpano }));
                pridej("predbiha", { technologie: tech });
            }
            const nad = (eko.technologie || []).filter(t => t.budget > 0 && t.cerpano > t.budget);
            if (nad.length) {
                pridej("tech-nad", { technologie: nad.map(t => ({ tech: t.tech, nazev: t.tech, budget: t.budget,
                    cerpano: t.cerpano, cerpaniPct: t.cerpaniPct, zdroj: t.zdrojBudgetu })) });
            }
        }

        /* ---- úkoly, na které se na zakázku vykazuje ---- */
        const ukolyZapisu = [];
        zapisy.forEach(z => {
            const u = z.ukolId ? ukolMapa.get(z.ukolId) : null;
            if (u && ukolyZapisu.indexOf(u) === -1 && R.patriUkol(u, nazev, projektId)) ukolyZapisu.push(u);
        });
        const cerpani = ukolyZapisu.map(u => ({ ukol: u, c: V().cerpaniUkolu(u, {
            vykazy: (v.zapisyUkolu && v.zapisyUkolu.get(u.id)) || [], budgety: budgety }) }));
        const ukolRadek = (x) => ({ ukol: x.ukol, budget: x.c.budget, cerpano: x.c.cerpano, hodiny: x.c.hodiny,
            cerpaniPct: x.c.cerpaniPct, hotovoPct: x.c.hotovoPct });
        const ukolNad = cerpani.filter(x => x.c.budget > 0 && x.c.cerpano > x.c.budget)
            .sort((a, b) => (b.c.cerpaniPct || 0) - (a.c.cerpaniPct || 0));
        if (ukolNad.length) pridej("ukol-nad", { ukoly: ukolNad.map(ukolRadek) });
        const bezBudgetu = cerpani.filter(x => !(x.c.budget > 0) && x.c.cerpano > 0)
            .sort((a, b) => b.c.cerpano - a.c.cerpano);
        if (bezBudgetu.length) pridej("ukol-bez-budgetu", { ukoly: bezBudgetu.map(ukolRadek) });

        /* ---- jednotlivé zápisy ---- */
        const seznamy = { "bez-castky": [], "cizi-ukol": [], "ukol-smazany": [], "bez-ukolu": [], "bez-tech": [], "rucni-castka": [] };
        zapisy.forEach(z => {
            const u = z.ukolId ? (ukolMapa.get(z.ukolId) || null) : null;
            const h = Number(z.hodiny) || 0;
            if (h > 0 && (!(Number(z.castka) > 0) || !(Number(z.sazba) > 0))) seznamy["bez-castky"].push(z);
            if (!z.ukolId) seznamy["bez-ukolu"].push(z);
            else if (!u) seznamy["ukol-smazany"].push(z);
            else if (!R.patriUkol(u, nazev, projektId)) seznamy["cizi-ukol"].push(z);
            if (!V().techCasti(z.technologie).length && !(u && u.technologie)) seznamy["bez-tech"].push(z);
            const ocek = R.ocekavanaCastka(z);
            if (ocek !== null && z.castka !== undefined && z.castka !== null && z.castka !== "" &&
                Math.abs((Number(z.castka) || 0) - ocek) > R.PRAH_RUCNI_KC) {
                seznamy["rucni-castka"].push(z);
            }
        });
        const poDatu = (a, b) => String(b.datum || "").localeCompare(String(a.datum || ""));
        Object.keys(seznamy).forEach(druh => {
            if (seznamy[druh].length) pridej(druh, { zapisy: seznamy[druh].sort(poDatu) });
        });

        /* ---- lidé mimo projekt ---- */
        if (v.projekt) {
            const prirazeni = R.lideProjektu(v.projekt);
            const cizi = new Map();
            zapisy.forEach(z => {
                if (!z.uid || prirazeni.has(z.uid)) return;
                const o = cizi.get(z.uid) || { uid: z.uid, jmeno: (typeof v.jmeno === "function" && v.jmeno(z.uid)) || z.osoba || "",
                    zapisu: 0, hodiny: 0, castka: 0, zapisy: [] };
                o.zapisu++; o.hodiny += Number(z.hodiny) || 0; o.castka += Number(z.castka) || 0;
                o.zapisy.push(z);
                cizi.set(z.uid, o);
            });
            if (cizi.size) {
                pridej("cizi-clovek", { lide: [...cizi.values()].sort((a, b) => b.castka - a.castka)
                    .map(o => Object.assign(o, { zapisy: o.zapisy.sort(poDatu) })) });
            }
        }

        const poradiDruhu = Object.keys(R.DRUHY);
        return out.sort((a, b) => (R.PORADI_UROVNI[a.uroven] - R.PORADI_UROVNI[b.uroven]) ||
            (poradiDruhu.indexOf(a.druh) - poradiDruhu.indexOf(b.druh)));
    };

    /** Počet nálezů do přehledu – informace (ručně změněné částky) se nepočítají. */
    R.pocetNalezu = (nalezy) => (nalezy || []).reduce((x, n) => x + (n.uroven === "info" ? 0 : n.pocet), 0);

    /* ------------------------------------------------------ stav zakázky */

    /** Stav do přehledu: pres | pozor | bez | ok (bez = nemá rozpočet). */
    R.stav = (eko) => {
        if (!eko) return "ok";
        if (!(eko.rozpocet > 0)) return "bez";
        if (eko.uroven === "pres") return "pres";
        if (eko.uroven === "pozor" || eko.predbihaVarovani) return "pozor";
        return "ok";
    };
    R.STAVY = {
        pres:  { text: "překročeno", poradi: 0 },
        pozor: { text: "pozor", poradi: 1 },
        bez:   { text: "bez rozpočtu", poradi: 2 },
        ok:    { text: "v pořádku", poradi: 3 }
    };

    /* ------------------------------------------------------- jedna zakázka */

    /**
     * Ekonomika, strom a nálezy jedné zakázky. Vstup:
     *   nazev, projekt (může chybět), vykazy (všechny), ukoly (všechny), budgety,
     *   rozpocty (KB.rozpocty), naklady (ruční externí), faktury (null = nepočítat),
     *   cleneni, jmeno(uid), dnes, ukolMapa / zapisyUkolu (předpočítané, nepovinné)
     */
    R.zakazka = (vstup) => {
        const v = vstup || {};
        const nazev = v.nazev || "";
        const projekt = v.projekt || null;
        const ukolMapa = v.ukolMapa || R.mapaUkolu(v.ukoly);
        const zapisyUkolu = v.zapisyUkolu || R.zapisyPodleUkolu(v.vykazy);
        const zapisy = v.zapisyZakazky || R.zapisyZakazky(nazev, v.vykazy);
        const rozpocet = Number(((v.rozpocty || {})[nazev] || {}).kc) || 0;
        const eko = V().ekonomikaZakazky(nazev, {
            rozpocet: rozpocet,
            projektId: projekt ? projekt.id : "",
            naklady: v.naklady || [],
            faktury: Array.isArray(v.faktury) ? v.faktury : null,
            vykazy: zapisy,
            ukoly: v.ukoly || [],
            budgety: v.budgety || {},
            zacatek: projekt ? (projekt.zacatek || "") : "",
            konec: projekt ? (projekt.konec || "") : "",
            dnes: v.dnes
        });
        const nalezy = R.nalezy({ nazev: nazev, projekt: projekt, zapisy: zapisy, ukolMapa: ukolMapa,
            zapisyUkolu: zapisyUkolu, budgety: v.budgety || {}, eko: eko, jmeno: v.jmeno });
        const out = { nazev: nazev, projekt: projekt, eko: eko, stav: R.stav(eko), zapisy: zapisy,
            nalezy: nalezy, nalezu: R.pocetNalezu(nalezy),
            od: zapisy.reduce((m, z) => (z.datum && (!m || z.datum < m)) ? z.datum : m, "") };
        if (v.cleneni) {
            const techBudgety = new Map((eko.technologie || []).map(t => [t.tech,
                { budget: t.budget, zdroj: t.zdrojBudgetu, cerpano: t.cerpano, cerpaniPct: t.cerpaniPct, uroven: t.uroven }]));
            out.dily = R.dily(zapisy, ukolMapa);
            out.strom = R.strom(out.dily, v.cleneni, { ukolMapa: ukolMapa, budgety: v.budgety || {},
                techBudgety: techBudgety, zapisyUkolu: zapisyUkolu, jmeno: v.jmeno });
        }
        return out;
    };

    /* ------------------------------------------------------- přehled ---- */

    /**
     * Řádky přehledu zakázek. Vstup:
     *   projekty (KB.projektyDocs), rozpocty, vykazy, ukoly, budgety,
     *   naklady (objekt id projektu → ruční náklady; co chybí = nenačtené),
     *   faktury (null = nepočítat), iUzavrene, jmeno, dnes
     * Zakázka je v přehledu, když má rozpočet nebo nějaké čerpání. Rozpočet
     * bez projektu ve Správě (jen název v číselníku) se ukáže také, bez id.
     * Seřazené od nejproblematičtějších: stav, počet nálezů, čerpání %.
     */
    R.prehled = (vstup) => {
        const v = vstup || {};
        const rozpocty = v.rozpocty || {};
        const ukolMapa = R.mapaUkolu(v.ukoly);
        const zapisyUkolu = R.zapisyPodleUkolu(v.vykazy);

        // zápisy po názvech jednou – zápis s jinou zakázkou a částí patří oběma
        const podleNazvu = new Map();
        (v.vykazy || []).forEach(z => {
            if (!z || z.absence === true) return;
            [z.zakazka || "", z.projekt || ""].filter((n, i, a) => n && a.indexOf(n) === i).forEach(n => {
                if (!podleNazvu.has(n)) podleNazvu.set(n, []);
                podleNazvu.get(n).push(z);
            });
        });

        const kandidati = [];
        const nazvyProjektu = new Set();
        (v.projekty || []).forEach(p => {
            if (!p) return;
            nazvyProjektu.add(p.nazev || "");
            if (p.uzavreno === true && !v.iUzavrene) return;
            kandidati.push({ projekt: p, nazev: p.nazev || "" });
        });
        Object.keys(rozpocty).forEach(n => {
            if (n && !nazvyProjektu.has(n)) kandidati.push({ projekt: null, nazev: n });
        });

        const naklady = v.naklady || {};
        const radky = [];
        kandidati.forEach(k => {
            if (!k.nazev) return;
            const nakl = k.projekt ? naklady[k.projekt.id] : undefined;
            const r = R.zakazka({
                nazev: k.nazev, projekt: k.projekt, vykazy: v.vykazy, ukoly: v.ukoly, budgety: v.budgety,
                rozpocty: rozpocty, naklady: nakl || [], faktury: v.faktury, jmeno: v.jmeno, dnes: v.dnes,
                ukolMapa: ukolMapa, zapisyUkolu: zapisyUkolu, zapisyZakazky: podleNazvu.get(k.nazev) || []
            });
            if (!(r.eko.rozpocet > 0) && !(r.eko.cerpano > 0)) return;
            r.id = k.projekt ? k.projekt.id : "";
            r.cislo = k.projekt ? (k.projekt.cislo || "") : "";
            r.uzavreno = !!(k.projekt && k.projekt.uzavreno === true);
            r.nakladyNacteny = !k.projekt || nakl !== undefined;
            delete r.zapisy;           // přehled je nepotřebuje, ať se nedrží v paměti dvakrát
            radky.push(r);
        });
        return R.seradPrehled(radky);
    };

    R.seradPrehled = (radky) => radky.sort((a, b) =>
        (R.STAVY[a.stav].poradi - R.STAVY[b.stav].poradi) ||
        (b.nalezu - a.nalezu) ||
        ((b.eko.cerpaniPct || 0) - (a.eko.cerpaniPct || 0)) ||
        (b.eko.cerpano - a.eko.cerpano) ||
        String(a.cislo || a.nazev).localeCompare(String(b.cislo || b.nazev), "cs"));

    /** Součty přehledu: rozpočet a čerpání všech zobrazených řádků. */
    R.soucty = (radky) => (radky || []).reduce((s, r) => {
        s.rozpocet += r.eko.rozpocet || 0;
        s.cerpano += r.eko.cerpano || 0;
        s.prace += r.eko.prace || 0;
        s.externi += r.eko.externi || 0;
        s.nalezu += r.nalezu || 0;
        return s;
    }, { rozpocet: 0, cerpano: 0, prace: 0, externi: 0, nalezu: 0, pocet: (radky || []).length });

    const bezDiakritiky = (text) => String(text == null ? "" : text).toLowerCase()
        .normalize("NFD").replace(/[̀-ͯ]/g, "");

    /** Hledání v přehledu: každé hledané slovo musí být začátkem některého slova
        čísla nebo názvu, bez diakritiky („projekt c“ nenajde „Testovací…“ jen kvůli
        písmenu c uprostřed slova; „t-009“ i „009“ najdou číslo T-009). */
    R.odpovidaHledani = (radek, hledani) => {
        const rozdel = (t) => bezDiakritiky(t).split(/[^a-z0-9]+/).filter(Boolean);
        const slova = rozdel(hledani);
        if (!slova.length) return true;
        const text = rozdel((radek.cislo || "") + " " + (radek.nazev || ""));
        return slova.every(s => text.some(w => w.indexOf(s) === 0));
    };
})();
