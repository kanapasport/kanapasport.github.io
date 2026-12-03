/* =========================================================================
   NÁSTĚNKA – čisté funkce bez databáze (Michal 3. 12. 2026, výběr v Iris)
   Firemní poznatky ze školení a z praxe: číst i psát může každý člen.
   Tady je jen to, co jde spočítat bez Firebase a bez stránky: úklid polí
   poznatku, témata a jejich barvy, rozpoznání adresy videa (YouTube, Vimeo,
   Google Disk, soubor .mp4 / .webm), adresy v textu jako odkazy, hledání
   bez ohledu na diakritiku a řazení. Stránka (nastenka.html) i store.js
   (KB.ulozPoznatek) volají totéž, takže co se uloží, je vyčištěné stejně,
   ať to přišlo z okna, nebo z konzole. Bez závislostí, ať jde pustit
   v Node s podvrženým `window` (testy\test_nastenka_videa.js).
   ========================================================================= */
(function (root) {
    "use strict";

    /* Témata, dokud manažer na stránce nenastaví vlastní (public/data/meta/nastenka). */
    const TEMATA_VYCHOZI = ["Školení", "Software", "Postupy", "Normy a předpisy", "Tipy z praxe"];
    /* Barvy témat podle pořadí v seznamu – tlumené tóny webu (hořčicová,
       modrá, zelená, cihlová, fialová…). Téma, které v seznamu není, je šedé. */
    const BARVY = ["#8f6b00", "#2882a9", "#16794a", "#a8432a", "#6b4fa0", "#b0527a", "#4d7a1f", "#7a5c3a", "#1d556d", "#9a4f00"];
    const BARVA_OSTATNI = "#6b7480";
    const OSTATNI = "Ostatní";
    const MAX_TEMAT = 12;

    /* Limity polí – stejná čísla hlídá firestore.rules (blok Nástěnky). */
    const LIMITY = { nadpis: 200, text: 10000, tema: 60, skoleniNazev: 200, odkaz: 500, video: 500,
        videi: 3, komentar: 2000, obrazku: 4, jmeno: 120 };

    const text = (v) => String(v == null ? "" : v);
    /** Jeden řádek: zlomy a tabulátory na mezery, mezery na krajích pryč. */
    const radek = (v, max) => text(v).replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim().slice(0, max);

    /** Malými písmeny a bez diakritiky – pro hledání („skoleni" najde „Školení"). */
    function bezDiakritiky(v) {
        return text(v).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    }

    /* -------------------------------------------------------- témata */

    /** Seznam témat: řetězce na jeden řádek, bez prázdných a dvojic, nejvýš 12.
        Prázdný nebo nesmyslný vstup = výchozí témata. */
    function cistaTemata(seznam) {
        const ven = [];
        const videno = new Set();
        (Array.isArray(seznam) ? seznam : []).forEach((t) => {
            if (typeof t !== "string") return;
            const s = radek(t, LIMITY.tema);
            const k = bezDiakritiky(s);
            if (!s || videno.has(k) || bezDiakritiky(OSTATNI) === k || ven.length >= MAX_TEMAT) return;
            videno.add(k);
            ven.push(s);
        });
        return ven.length ? ven : TEMATA_VYCHOZI.slice();
    }

    /** Barva tématu podle pořadí v seznamu; téma mimo seznam (i „Ostatní") šedé. */
    function barvaTematu(tema, temata) {
        const i = (Array.isArray(temata) ? temata : TEMATA_VYCHOZI).indexOf(text(tema));
        return i === -1 ? BARVA_OSTATNI : BARVY[i % BARVY.length];
    }

    /** Pod jakým tématem se poznatek ukáže: jeho téma, nebo „Ostatní", když už v seznamu není. */
    function temaPoznatku(p, temata) {
        const t = text(p && p.tema);
        return (Array.isArray(temata) ? temata : TEMATA_VYCHOZI).indexOf(t) === -1 ? OSTATNI : t;
    }

    /* ------------------------------------------------------- poznatek */

    /**
     * Pole poznatku z formuláře (nebo z konzole) ve tvaru pro databázi – jen
     * obsah, bez autora, času, hlasů a počtů (ty dopisuje store.js). Nadpis
     * a školení na jeden řádek, text s odstavci, datum jen RRRR-MM-DD,
     * videa jen neprázdné řetězce (nejvýš tři).
     */
    function cisti(data) {
        const d = data && typeof data === "object" ? data : {};
        const videa = (Array.isArray(d.videa) ? d.videa : [])
            .filter((v) => typeof v === "string")
            .map((v) => radek(v, LIMITY.video))
            .filter(Boolean)
            .slice(0, LIMITY.videi);
        const datum = radek(d.skoleniDatum, 10);
        return {
            nadpis: radek(d.nadpis, LIMITY.nadpis),
            text: text(d.text).replace(/\r\n?/g, "\n").replace(/^\s+|\s+$/g, "").slice(0, LIMITY.text),
            tema: radek(d.tema, LIMITY.tema),
            skoleniNazev: radek(d.skoleniNazev, LIMITY.skoleniNazev),
            skoleniDatum: /^\d{4}-\d{2}-\d{2}$/.test(datum) ? datum : "",
            odkaz: radek(d.odkaz, LIMITY.odkaz),
            videa: videa
        };
    }

    /** Je poznatek připnutý? `pripnuto` = čas připnutí v ms, 0 = ne. */
    const jePripnuty = (p) => Number(p && p.pripnuto) > 0;

    /** Kdo dal „Užitečné" – uid s hodnotou true (podvržené hodnoty se nepočítají). */
    function uzitecneUid(p) {
        const u = p && p.uzitecne;
        if (!u || typeof u !== "object" || Array.isArray(u)) return [];
        return Object.keys(u).filter((k) => u[k] === true);
    }

    /** Počet komentářů / obrázků z dat – podvržené číslo nic nerozbije. */
    function pocet(v, max) {
        const n = Math.floor(Number(v));
        return Number.isFinite(n) && n > 0 ? Math.min(n, max || 9999) : 0;
    }

    /* --------------------------------------------------------- videa */

    const YT_ID = /^[A-Za-z0-9_-]{11}$/;
    const VIMEO_ID = /^\d{1,12}$/;
    const VIMEO_HASH = /^[0-9a-f]{6,24}$/i;
    const DISK_ID = /^[A-Za-z0-9_-]{10,100}$/;
    const NEPLATNE_ZNAKY = /[\s<>"'`\\{}|^]/;

    /** Bezpečná adresa odkazu: jen http(s) bez jména a hesla, normalizovaná přes URL; jinak "". */
    function bezpecnyOdkaz(adresa) {
        const s = text(adresa).trim();
        if (!s || s.length > 2000 || NEPLATNE_ZNAKY.test(s)) return "";
        let u;
        try { u = new URL(s); } catch (err) { return ""; }
        if ((u.protocol !== "https:" && u.protocol !== "http:") || u.username || u.password || !u.hostname) return "";
        return u.href;
    }

    /** Čas začátku z YouTube (`t=90`, `t=1m30s`, `start=90`) v sekundách; jinak 0. */
    function casYoutube(v) {
        const s = text(v).trim();
        if (/^\d{1,6}$/.test(s)) return Number(s);
        const m = s.match(/^(?:(\d{1,3})h)?(?:(\d{1,4})m)?(?:(\d{1,6})s)?$/);
        if (!m || !s) return 0;
        return (Number(m[1]) || 0) * 3600 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0);
    }

    /**
     * Co je adresa za video a jak ho přehrát ve stránce.
     *   druh     youtube | vimeo | disk | soubor | odkaz | "" (není to http(s) adresa)
     *   prehrat  adresa přehrávače: u youtube / vimeo / disk SLOŽENÁ z pevné adresy
     *            a rozpoznaného ID (nikdy surový text od uživatele), u souboru
     *            normalizovaná http(s) adresa pro <video>, jinak ""
     *   odkaz    normalizovaná http(s) adresa pro „Otevřít video" (nebo "")
     *   nazev    YouTube | Vimeo | Google Disk | Video | ""
     * Hostitel se porovnává celý (youtube.com, youtu.be…) – adresa jiného webu
     * s „youtube.com" v cestě nebo v parametru zůstane obyčejným odkazem.
     */
    function rozpoznejVideo(adresa) {
        const nic = { druh: "", id: "", prehrat: "", odkaz: "", nazev: "" };
        const odkaz = bezpecnyOdkaz(adresa);
        if (!odkaz) return nic;
        const u = new URL(odkaz);
        const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "");
        const cesta = u.pathname.split("/").filter(Boolean);
        const ven = (druh, id, prehrat, nazev) => ({ druh: druh, id: id, prehrat: prehrat, odkaz: odkaz, nazev: nazev });

        // YouTube: youtu.be/<id>, /watch?v=<id>, /shorts/<id>, /embed/<id>, /live/<id>
        let yt = "";
        if (host === "youtu.be") yt = cesta[0] || "";
        else if (host === "youtube.com" || host === "music.youtube.com" || host === "youtube-nocookie.com") {
            if (cesta[0] === "watch") yt = u.searchParams.get("v") || "";
            else if (["shorts", "embed", "live", "v"].indexOf(cesta[0]) !== -1) yt = cesta[1] || "";
        }
        if (YT_ID.test(yt)) {
            const start = casYoutube(u.searchParams.get("t") || u.searchParams.get("start"));
            return ven("youtube", yt, "https://www.youtube-nocookie.com/embed/" + yt + (start ? "?start=" + start : ""), "YouTube");
        }

        // Vimeo: vimeo.com/<id>, vimeo.com/<id>/<hash> (neveřejné), vimeo.com/channels/x/<id>, player.vimeo.com/video/<id>?h=<hash>
        if (host === "vimeo.com" || host === "player.vimeo.com") {
            let id = "", h = "";
            if (host === "player.vimeo.com") {
                if (cesta[0] === "video") { id = cesta[1] || ""; h = u.searchParams.get("h") || ""; }
            } else {
                const i = cesta.findIndex((c) => VIMEO_ID.test(c));
                if (i !== -1) { id = cesta[i]; h = cesta[i + 1] || u.searchParams.get("h") || ""; }
            }
            if (VIMEO_ID.test(id)) {
                return ven("vimeo", id, "https://player.vimeo.com/video/" + id + (VIMEO_HASH.test(h) ? "?h=" + h.toLowerCase() : ""), "Vimeo");
            }
        }

        // Google Disk: drive.google.com/file/d/<id>/view (i /preview, /edit), /open?id=<id>, /uc?id=<id>
        if (host === "drive.google.com") {
            let id = "";
            if (cesta[0] === "file" && cesta[1] === "d") id = cesta[2] || "";
            else if (cesta[0] === "open" || cesta[0] === "uc") id = u.searchParams.get("id") || "";
            if (DISK_ID.test(id)) return ven("disk", id, "https://drive.google.com/file/d/" + id + "/preview", "Google Disk");
        }

        // přímý odkaz na soubor videa – přehraje ho prohlížeč sám (<video controls>)
        if (/\.(mp4|webm|m4v|ogv)$/i.test(u.pathname)) return ven("soubor", "", odkaz, "Video");

        return ven("odkaz", "", "", "");
    }

    /* ------------------------------------------------- odkazy v textu */

    const ADRESA_V_TEXTU = /https?:\/\/[^\s<>"'`]+/gi;

    /**
     * Rozdělí text na kusy: obyčejný text a webové adresy.
     *   [{ typ: "text", s }, { typ: "url", s, href }]
     * Tečka, čárka, otazník… a nepárová závorka na konci adresy k ní nepatří.
     * Adresa, která neprojde bezpecnyOdkaz, zůstane textem.
     */
    function rozdelOdkazy(vstup) {
        const t = text(vstup);
        const ven = [];
        let od = 0;
        t.replace(ADRESA_V_TEXTU, (shoda, kde) => {
            let s = shoda.replace(/[.,;:!?…»“”’]+$/, "");
            while (s.endsWith(")") && s.split("(").length < s.split(")").length) s = s.slice(0, -1).replace(/[.,;:!?]+$/, "");
            const href = bezpecnyOdkaz(s);
            if (!href) return shoda;
            if (kde > od) ven.push({ typ: "text", s: t.slice(od, kde) });
            ven.push({ typ: "url", s: s, href: href });
            od = kde + s.length;
            return shoda;
        });
        if (od < t.length) ven.push({ typ: "text", s: t.slice(od) });
        return ven;
    }

    /* -------------------------------------------------- hledání, řazení */

    /** Odpovídá poznatek hledání? Všechna slova (bez diakritiky) v nadpisu, textu, autorovi nebo školení. */
    function hleda(p, dotaz, autor) {
        const slova = bezDiakritiky(dotaz).split(/\s+/).filter(Boolean);
        if (!slova.length) return true;
        const kde = bezDiakritiky([p && p.nadpis, p && p.text, autor || (p && p.jmeno), p && p.skoleniNazev, p && p.tema].join(" \n "));
        return slova.every((s) => kde.indexOf(s) !== -1);
    }

    /** Čas poslední úpravy (pro „Naposledy upravené"). */
    const upraveno = (p) => Number(p && (p.updatedMs || p.createdMs)) || 0;
    const vznik = (p) => Number(p && p.createdMs) || 0;

    /** Seřadí kopii seznamu: nove (výchozí) | uzitecne | upravene. Připnuté řeší stránka. */
    function serad(seznam, razeni) {
        const s = (Array.isArray(seznam) ? seznam : []).slice();
        const podleVzniku = (a, b) => vznik(b) - vznik(a) || text(a.id).localeCompare(text(b.id));
        if (razeni === "uzitecne") s.sort((a, b) => uzitecneUid(b).length - uzitecneUid(a).length || podleVzniku(a, b));
        else if (razeni === "upravene") s.sort((a, b) => upraveno(b) - upraveno(a) || podleVzniku(a, b));
        else s.sort(podleVzniku);
        return s;
    }

    /** Datum česky („3. 12. 2026") z ms nebo RRRR-MM-DD; nesmysl = "". */
    function datumCesky(v) {
        let d = null;
        if (typeof v === "number" && v > 0) d = new Date(v);
        else if (/^\d{4}-\d{2}-\d{2}$/.test(text(v))) {
            const c = text(v).split("-").map(Number);
            d = new Date(c[0], c[1] - 1, c[2]);
        }
        if (!d || isNaN(d.getTime())) return "";
        return d.getDate() + ". " + (d.getMonth() + 1) + ". " + d.getFullYear();
    }

    root.KBNastenka = {
        TEMATA_VYCHOZI: TEMATA_VYCHOZI,
        BARVY: BARVY,
        BARVA_OSTATNI: BARVA_OSTATNI,
        OSTATNI: OSTATNI,
        LIMITY: LIMITY,
        bezDiakritiky: bezDiakritiky,
        cistaTemata: cistaTemata,
        barvaTematu: barvaTematu,
        temaPoznatku: temaPoznatku,
        cisti: cisti,
        jePripnuty: jePripnuty,
        uzitecneUid: uzitecneUid,
        pocet: pocet,
        bezpecnyOdkaz: bezpecnyOdkaz,
        rozpoznejVideo: rozpoznejVideo,
        rozdelOdkazy: rozdelOdkazy,
        hleda: hleda,
        serad: serad,
        datumCesky: datumCesky
    };
})(typeof window !== "undefined" ? window : globalThis);
