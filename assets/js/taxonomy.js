/* ==========================================================================
   Struktura firemního webu – JEDINÉ místo, kde se definují sekce a kategorie.
   Když budeš chtít přidat/přejmenovat kategorii, uprav jen tenhle soubor;
   rozcestník, horní lišta i filtry se přizpůsobí samy.

   Kategorie mají až tři úrovně:
       kategorie  ->  skupina (např. program)  ->  téma
   U návodu se do databáze ukládá `cat` (kategorie) a `subcat` (nejnižší
   zvolená úroveň).
   ========================================================================== */

window.KB_ICONS = {
    map:      '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/>',
    cpu:      '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"/>',
    scan:     '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V6a2 2 0 012-2h2M4 16v2a2 2 0 002 2h2m8-16h2a2 2 0 012 2v2m-4 12h2a2 2 0 002-2v-2M4 12h16"/>',
    building: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>',
    receipt:  '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>',
    code:     '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/>',
    tasks:    '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>',
    plus:     '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"/>',
    car:      '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 17H4a1 1 0 01-1-1v-3.5a2 2 0 01.4-1.2L5.6 8.2A2 2 0 017.2 7.4h9.6a2 2 0 011.6.8l2.2 3.1a2 2 0 01.4 1.2V16a1 1 0 01-1 1h-1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0m-6 0H9M3.5 12h17"/>',
    sparkles: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"/>',
    download: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>',
    library:  '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>',
    lock:     '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>',
    users:    '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/>',
    shield:   '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/>',
    search:   '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>',
    home:     '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>',
    palette:  '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"/>',
    board:    '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5h18v11H3zM12 16v4m-4 0h8M8 9l2.5 2.5L15 7"/>',
    flag:     '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 21V4m0 0h11l-1.5 3L14 10H3m0 0v6h10l-1.5-3L13 10"/>',
    cog:      '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>',
    clock:    '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>',
    calendar: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>',
    chart:    '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>',
    pencil:   '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>'
};

/* ------------------------------------------------------------- kategorie ---
   `main` = téma toho nejdůležitějšího návodu kategorie. Ten se na stránce
   návodů otevře rovnou v náhledu, když se kategorie jen rozklikne. */

window.KB_CATEGORIES = [
    {
        id: 'firemni',
        barva: '#9f1526',
        title: 'FIREMNÍ',
        icon: 'building',
        /* Interní firemní dokumenty – směrnice, šablony, provozní věci.
           Podsekce zatím žádné; návody se zakládají rovnou do sekce. */
        children: []
    },
    {
        id: 'skripty',
        barva: '#2d5f3e',
        title: 'SKRIPTY',
        sub: 'Naše nástroje v ArcGIS Pro a tvorba nových',
        icon: 'code',
        main: 'skript-ai',
        children: [
            {
                id: 'skripty-obecne', title: 'OBECNÉ', children: [
                    { id: 'skript-instalace',  title: 'Instalace a spouštění' },
                    { id: 'skript-body',       title: 'Body v polygonu' },
                    { id: 'skript-cistic',     title: 'Čistič polygonů' },
                    { id: 'skript-ftp',        title: 'FeatureToPolygon Upgrade' },
                    { id: 'skript-kopie',      title: 'Kopie polygonů' },
                    { id: 'skript-symbolika',  title: 'Hromadná symbolika' },
                    { id: 'skript-body-revize',   title: 'Body v polygonu – revize' },
                    { id: 'skript-polohovy-kod',  title: 'Kopie polohového kódu z místností' },
                    { id: 'skript-export-dwg',    title: 'Export do DWG' },
                    { id: 'skript-scena3d',       title: '3D scéna' },
                    { id: 'skript-ai',         title: 'Jak si nechat skript napsat od AI' }
                ]
            },
            {
                id: 'skripty-stavba', title: 'STAVBA', children: [
                    { id: 'skript-mistnosti', title: 'Generování místností' },
                    { id: 'skript-dvere',     title: 'Dveře – automatizace' },
                    { id: 'skript-okna',      title: 'Okna – polohové kódy' },
                    { id: 'skript-plocha',    title: 'Zápis plochy a obvodu' },
                    { id: 'skript-podhledy',  title: 'Report podhledů' }
                ]
            },
            {
                id: 'skripty-technologie', title: 'TECHNOLOGIE', children: [
                    { id: 'skript-kontrola', title: 'Kontrola polohových kódů' },
                    { id: 'skript-atributy', title: 'Hromadný zápis atributů' }
                ]
            }
        ]
    },
    {
        id: 'pasportizace',
        barva: '#a8432a',
        title: 'PASPORTIZAČNÍ POSTUPY',
        sub: 'Pracovní postupy u jednotlivých profesí',
        icon: 'map',
        children: [
            { id: 'sln',      title: 'SLN' },
            { id: 'steny',    title: 'STĚNY' },
            { id: 'chlazeni', title: 'CHLAZENÍ' },
            { id: 'profese',  title: 'OSTATNÍ PROFESE' }
        ]
    },
    {
        id: 'programy',
        barva: '#43494f',
        title: 'PROGRAMY',
        sub: 'Ovládání softwaru, který denně používáme',
        icon: 'cpu',
        children: [
            {
                id: 'arcgis', title: 'ArcGIS', children: [
                    { id: 'arcgis-nastaveni', title: 'Základní nastavení' },
                    { id: 'arcgis-funkce',    title: 'Základní funkcionalita' },
                    { id: 'arcgis-data',      title: 'Práce s daty' },
                    { id: 'arcgis-vykresy',   title: 'Výkresy a tisk' }
                ]
            },
            {
                id: 'revit', title: 'Revit', children: [
                    { id: 'revit-export', title: 'Export do ArcGIS' },
                    { id: 'revit-zaklady', title: 'Základy ovládání' },
                    { id: 'revit-mracno',  title: 'Mračno bodů ze skenu' }
                ]
            },
            { id: 'archicad', title: 'ArchiCAD' },
            { id: 'archline',  title: 'ArchLine' }
        ]
    },
    /* AutoCAD má vlastní sekci, ne položku v PROGRAMECH: kreslí se v něm denně
       a návodů k němu bude přibývat (nastavení stanice, zkratky, LISPy,
       příprava dat). Hlavní návod sekce je balíček nastavení – ten se otevře
       rovnou, když se sekce jen rozklikne. */
    {
        id: 'autocad',
        barva: '#1d556d',
        title: 'AUTOCAD',
        sub: 'Nastavení stanice, zkratky a práce s výkresem',
        icon: 'pencil',
        main: 'autocad-balicek',
        children: [
            {
                id: 'autocad-start', title: 'NASTAVENÍ STANICE', children: [
                    { id: 'autocad-instalace', title: 'Instalace a licence' },
                    { id: 'autocad-balicek',   title: 'Balíček nastavení' },
                    { id: 'autocad-prostor',   title: 'Pracovní prostor a palety' },
                    { id: 'autocad-mys',       title: 'Myš a pravé tlačítko' },
                    { id: 'autocad-zwcad',     title: 'ZWCAD místo AutoCADu' }
                ]
            },
            {
                id: 'autocad-ovladani', title: 'OVLÁDÁNÍ', children: [
                    { id: 'autocad-zkratky', title: 'Klávesové zkratky' },
                    { id: 'autocad-lispy',   title: 'LISPy a doplňky' },
                    { id: 'autocad-kresleni', title: 'Kreslení pasportu (J, JK, JT…)' }
                ]
            },
            {
                id: 'autocad-vykres', title: 'PRÁCE S VÝKRESEM', children: [
                    { id: 'autocad-pasport-vlastnosti', title: 'Vlastnosti a tabulka pasportu' },
                    { id: 'autocad-xref',     title: 'Externí reference' },
                    { id: 'autocad-priprava', title: 'Příprava dat pro ArcGIS' }
                ]
            }
        ]
    },
    {
        id: 'skenovani',
        barva: '#7b2440',
        title: 'SKENOVÁNÍ',
        sub: 'Sběr dat v terénu a mračna bodů',
        icon: 'scan',
        children: [
            { id: 'skener-obsluha', title: 'OBSLUHA SKENERU' },
            { id: 'skener-data',    title: 'ZPRACOVÁNÍ DAT' }
        ]
    },
    {
        id: 'pasporty',
        barva: '#23486e',
        title: 'PASPORTIZACE DOMŮ',
        sub: 'Výstupy, zprávy a výkresy',
        icon: 'building',
        children: [
            { id: 'zpravy',  title: 'TVORBA ZPRÁV' },
            { id: 'vykresy', title: 'TVORBA VÝKRESŮ' },
            { id: 'vizual',  title: 'VIZUÁL VÝKRESŮ' }
        ]
    },
    /* Práce s Claudem (13. 11. 2026, Michal): zavádění u kolegů – firemní
       Team, balíček FIREMNI_CLAUDE na P:, Iris. Hlavní návod = jak zadávat. */
    {
        id: 'claude',
        barva: '#5b3f8c',
        title: 'CLAUDE (AI)',
        sub: 'Jak s Claudem pracovat, skilly a firemní nástroje',
        icon: 'sparkles',
        main: 'claude-zadavani',
        children: [
            { id: 'claude-start',     title: 'Začínáme' },
            { id: 'claude-zadavani',  title: 'Jak s Claudem mluvit' },
            { id: 'claude-skilly',    title: 'Skilly a firemní nástroje' },
            { id: 'claude-iris',      title: 'Iris – otázky a výběr návrhů' },
            { id: 'claude-limity',    title: 'Limity a šetření' }
        ]
    }
];

/* ---------------------------------------------------------------- sekce */

window.KB_SECTIONS = [
    {
        id: 'navody',
        title: 'Všechny návody',
        href: 'navody.html',
        icon: 'library',
        desc: 'Klikni na dlaždici a dostaneš se na výpis návodů dané oblasti.',
        tiles: window.KB_CATEGORIES.map(category => ({
            title: category.title,
            sub: category.sub,
            icon: category.icon,
            href: 'navody.html?kat=' + category.id,
            cat: category.id,
            children: category.children
        }))
    }
];

/* ------------------------------------------------------ horní navigace ---
   V liště jsou jen dvě položky a jsou vycentrované. Roletka u NÁVODŮ je
   svislý seznam kategorií – rozbalí se až najetím myší na řádek. */

/* DOMŮ v liště není – domů vede logo ve svislém pásu (a v úzkém okně logo
   v červeném pruhu). Postup práce se přejmenoval: rozpad úkolu jsou TO-DO
   položky a stránka úkolů se jmenuje prostě ÚKOLY.
   Pořadí položek určil Michal: výkazy jsou první, protože se používají denně. */
/* Barva sekce návodů – oddělují se jí dlaždice i podlišta. Šedá je pro
   návody bez kategorie. */
window.KB_katBarva = (katId) => {
    const c = (window.KB_CATEGORIES || []).find(x => x.id === katId);
    return (c && c.barva) || "#6b7480";
};

/* Barevné skupiny lišty (podbarvení, přání Michala 28. 8. 2026):
   hořčicová = každodenní práce (výkazy, úkoly, quick), cihlová = podklady
   a zápisky (poznámky, plány, tabule), zelená `--ok` = manažerské
   (projekty, report – stejná zelená jako manažerská nástěnka). */
window.KB_NAV = [
    /* Výkazy se vykreslí jen tomu, kdo na ně má právo; studentům zmizí. */
    { title: 'VÝKAZY', href: 'vykazy.html', need: 'vykaz.otevrit', barva: '#8f6b00' },
    // roletka se naplní projekty, ke kterým existují úkoly (viz taskMenu v ui.js)
    { title: 'ÚKOLY & TO-DO', href: 'ukoly.html', tasks: true, barva: '#8f6b00' },
    { title: 'QUICK TO-DO', href: 'quicktodo.html', barva: '#8f6b00' },
    { title: 'KALENDÁŘ', href: 'kalendar.html', icon: 'calendar' },
    // roletka ukáže rovnou nejbližší termíny (viz milnikMenu v ui.js)
    { title: 'MILNÍKY', href: 'milniky.html', icon: 'flag', milniky: true },
    {
        title: 'NÁVODY', href: 'navody.html',
        menu: [{ title: 'VŠECHNY NÁVODY', href: 'navody.html' }].concat(
            window.KB_CATEGORIES.map(category => ({
                title: category.title,
                href: 'navody.html?kat=' + category.id,
                children: [{ title: 'Vše v sekci', href: 'navody.html?kat=' + category.id }].concat(
                    (category.children || []).map(child => ({
                        title: child.title,
                        href: 'navody.html?kat=' + category.id + '&sub=' + child.id
                    })))
            })))
    },
    /* osobní poznámky se screenshoty – každý má svoje, sdílí, komu chce */
    { title: 'CHAT', href: 'poznamky.html', barva: '#a8432a' },
    // firemní poznatky ze školení a z praxe – číst i psát může každý (Michal 3. 12. 2026)
    { title: 'NÁSTĚNKA', href: 'nastenka.html', barva: '#a8432a' },
    // podklady pater se společnými značkami – parta si značí naráz
    { title: 'PLÁNY', href: 'plany.html', icon: 'map', barva: '#a8432a' },
    // kolik fotek je v BPH u které místnosti a technologie – podklad pro plánování focení
    { title: 'FOTKY BPH', href: 'fotky-bph.html', barva: '#a8432a' },
    { title: 'TABULE', href: 'tabule.html', icon: 'board', barva: '#a8432a' },
    /* Roletka se naplní otevřenými projekty z databáze (viz projektyMenu
       v ui.js). Jen manažeři: zaměstnanec ani student nemá ve správě
       projektů co dělat – rozpočty, sazby a fáze zakázky nejsou pro ně
       (přání Michala 24. 8. 2026). Jejich práce je v ÚKOLECH a VÝKAZECH. */
    { title: 'PROJEKTY', href: 'sprava.html', projekty: true, need: 'vykaz.view', barva: 'var(--ok)' },
    // přehledy hodin a peněz – jen manažeři
    { title: 'REPORT', href: 'reporty.html', need: 'vykaz.view', barva: 'var(--ok)' }
];

/* ------------------------------------------------- nástroje (ikony) -----
   Vpravo nad lištou. Vidět je jen ikona, po najetí myší se rozbalí popis. */

window.KB_TOOLS = [
    { title: 'Nový návod',     icon: 'plus',     href: 'editor.html' },
    { title: 'Pokyn pro AI – návod',  icon: 'sparkles', action: 'ai-prompt' },
    { title: 'Pokyn pro AI – skript', icon: 'code',     action: 'script-prompt' },
    { title: 'Import od AI',   icon: 'download', href: 'editor.html#import' },
    /* Historie úprav sem nepatří – je to tlačítko na stránce úkolů,
       kam obsahem náleží. Výkazy už mají vlastní položku v liště (KB_NAV),
       tak z ikon zmizely – dvakrát tu být nemusí. */
    /* Nastavení, Uživatelé a Barvy webu už mezi ikonami nejsou – bydlí ve
       svislém pásu dole (Nastavení) a uvnitř Nastavení (Uživatelé, Barvy).
       Nahoře zůstávají jen nástroje k návodům. */
];

/* --------------------------------------------------------------- pomocné */

window.KB_findCategory = (id) => window.KB_CATEGORIES.find(c => c.id === id) || null;

/** Najde uzel kdekoliv ve stromu kategorie a vrátí i cestu k němu. */
window.KB_findNode = (catId, nodeId) => {
    const category = window.KB_findCategory(catId);
    if (!category || !nodeId) return null;

    const walk = (nodes, path) => {
        for (const node of nodes || []) {
            const next = path.concat([node]);
            if (node.id === nodeId) return { node: node, path: next };
            const found = walk(node.children, next);
            if (found) return found;
        }
        return null;
    };
    return walk(category.children, []);
};

/** Zpětně kompatibilní hledání podkategorie (jen název uzlu). */
window.KB_findSub = (catId, subId) => {
    const hit = window.KB_findNode(catId, subId);
    return hit ? hit.node : null;
};

/** Vrátí všechna id uzlu i jeho potomků – pro filtrování skupin (programů). */
window.KB_descendantIds = (catId, nodeId) => {
    const hit = window.KB_findNode(catId, nodeId);
    if (!hit) return [];
    const ids = [];
    const walk = (node) => {
        ids.push(node.id);
        (node.children || []).forEach(walk);
    };
    walk(hit.node);
    return ids;
};

/** Popisek kategorie pro zobrazení – funguje i pro staré návody s volným textem. */
window.KB_categoryLabel = (guide) => {
    const category = window.KB_findCategory(guide.cat);
    if (!category) return guide.category || 'Nezařazeno';
    const hit = window.KB_findNode(guide.cat, guide.subcat);
    if (!hit) return category.title;
    return category.title + ' · ' + hit.path.map(n => n.title).join(' · ');
};
