# Eurojackpot Přehled

React dashboard výsledků Eurojackpotu. Výsledky pocházejí z veřejného webu [Allwynu](https://www.allwyn.cz/loterie/eurojackpot/kontrola-a-vysledky) a web běží ve dvou režimech:

- **Zveřejněný web (GitHub Pages):** čte archiv ze souboru `public/data/draws.json` a statistiky i kontrolu kombinace počítá přímo v prohlížeči. Nepotřebuje žádný server.
- **Lokální vývoj se Spring Bootem:** `npm run dev` používá backend na portu 8080, který výsledky ukládá do lokální H2 databáze.

## Zveřejněný web

Workflow [`.github/workflows/pages.yml`](./.github/workflows/pages.yml) web sestaví a zveřejní při každém pushi do větve `main`. V repozitáři musí být v **Settings → Pages → Source** zvoleno **GitHub Actions**.

Stejný workflow se spouští i podle plánu dvakrát denně (v 6:15 a 18:15 SEČ): stáhne nová losování do `public/data/draws.json` a web znovu zveřejní. Ručně jde spustit v záložce **Actions** tlačítkem **Run workflow**.

Kdyby Allwyn stahování z GitHubu blokoval, workflow skončí chybou a data se dají doplnit z vlastního počítače:

```powershell
npm run update-data
git add public/data/draws.json
git commit -m "Aktualizace výsledků losování"
git push
```

Statickou verzi lze vyzkoušet lokálně bez backendu:

```powershell
npm install
npm run build
npm run preview
```

## Další projekty

Slevy v supermarketech a letenky z Prahy se dřív zveřejňovaly z tohoto repozitáře pod adresou `/eurojackpot-prehled/…`. Teď má každý projekt vlastní repozitář a adresu:

- **Slevy v supermarketech:** https://shadowhunter96.github.io/supermarkety-slevy/ ([repozitář](https://github.com/ShadowHunter96/supermarkety-slevy))
- **Letenky z Prahy:** https://shadowhunter96.github.io/letenky/ ([repozitář](https://github.com/ShadowHunter96/letenky))

Staré adresy přesměrovávají stránky v [`public/supermarkety-slevy`](./public/supermarkety-slevy/index.html) a [`public/letenky`](./public/letenky/index.html). Navigace mezi projekty je v patičce ([`SiteNav.tsx`](./src/site/SiteNav.tsx)).

## Lokální spuštění se Spring Bootem

Požadavky: Node.js 22+, Java 21+ a Maven.

V jednom terminálu spusť backend:

```powershell
mvn spring-boot:run
```

V druhém terminálu spusť web:

```powershell
npm install
npm run dev
```

Otevři adresu vypsanou Vite (obvykle `http://localhost:5173`) a zvol **Aktualizovat**. První synchronizace uloží všechna losování, která Allwyn aktuálně poskytuje; další synchronizace přidávají nová losování a existující znovu nestahují. Výsledky zůstávají v `data/eurojackpot.mv.db`.

Zdroj dat určuje proměnná `VITE_DATA_SOURCE` v souborech `.env.development` (`api`) a `.env.production` (`static`).

## Funkce

- Nejnovější tah včetně počtu českých výherců v prvních třech pořadích.
- Archiv s postupným načítáním uložených tahů.
- Četnost hlavních a Euro čísel v posledních 10, 25, 50, 100 nebo ve všech uložených tazích.
- Kontrola, zda přesná kombinace už v uloženém archivu padla.

Statistiky popisují pouze historická data. Nejsou předpovědí a nezvyšují pravděpodobnost výhry; šance na jackpot jedné platné kombinace je 1 ku 139 838 160.

Allwynův veřejný endpoint v době vytvoření poskytoval 104 posledních losování. Archiv uchovává všechna losování, která endpoint kdy vrátil, takže s dalšími aktualizacemi postupně roste.

## Ověření

```powershell
npm test
npm run lint
npm run build
mvn test
```
