# Eurojackpot Přehled

React dashboard výsledků Eurojackpotu. Výsledky pocházejí z veřejného webu [Allwynu](https://www.allwyn.cz/loterie/eurojackpot/kontrola-a-vysledky) a web běží ve dvou režimech:

- **Zveřejněný web (GitHub Pages):** čte archiv ze souboru `public/data/draws.json` a statistiky i kontrolu kombinace počítá přímo v prohlížeči. Nepotřebuje žádný server.
- **Lokální vývoj se Spring Bootem:** `npm run dev` používá backend na portu 8080, který výsledky ukládá do lokální H2 databáze.

## Zveřejněný web

Workflow [`.github/workflows/pages.yml`](./.github/workflows/pages.yml) web sestaví a zveřejní při každém pushi do větve `main`. V repozitáři musí být v **Settings → Pages → Source** zvoleno **GitHub Actions**.

Stejný workflow se spouští i podle plánu po úterním a pátečním losování: stáhne nová losování, uloží je do `public/data/draws.json` a web znovu zveřejní. Ve středu a v sobotu ráno navíc obnoví slevy v supermarketech. Ručně jde spustit v záložce **Actions** tlačítkem **Run workflow**.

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

## Slevy v supermarketech

Stránka [`/supermarkety-slevy`](./supermarkety-slevy/index.html) porovnává akční ceny kuřete, hovězího, vepřového a krůtího masa (jen syrové kusy, bez uzenin a hotových jídel), vnitřností (játra, srdce, žaludky, ledvinky, dršťky, jazyk), lososa a tuňáka, kalamárů a chobotnice, mléka a pizzy v Lidlu, Kauflandu, Albertu, Penny a Makru. Ceny přepočítává na stejnou jednotku (kg, 100 g, litr) a zvýrazňuje nejnižší cenu i výši slevy. Má světlý a tmavý režim: výchozí se řídí nastavením zařízení a volba přepínačem se pamatuje v prohlížeči. Čte soubor `public/data/deals.json`, který vytváří `npm run update-deals`:

- **Lidl:** stránky kategorií potravin s aktuální a nadcházející nabídkou. Vyhledávání Lidl robotům v `robots.txt` zakazuje, proto se nepoužívá.
- **Kaufland:** stránka s nabídkou aktuálního týdne.
- **Albert:** nemá e-shop ani strojově čitelné nabídky, takže se ceny čtou z PDF letáku pro hypermarkety podle rozložení textu na stránce ([`albertLayout.mjs`](./scripts/deals/albertLayout.mjs)). Cena se k produktu přiřadí podle vytištěné jednotkové ceny, a kde ji leták neuvádí, podle polohy. Takové položky jsou na webu označené a odkazují na stranu letáku, kde se dají ověřit.
- **Penny:** veřejná stránkovaná kategorie online akcí a k ní tištěný leták (FlippingBook na `files.rewe.co.at`, odkaz ze stránky [penny.cz/letaky](https://www.penny.cz/letaky)), protože online akce často neobsahují maso a ryby z letáku. Leták se čte z PDF podle rozložení textu ([`pennyLeaflet.mjs`](./scripts/deals/pennyLeaflet.mjs)): cenovka se k produktu přiřadí podle vytištěné jednotkové ceny, jinak podle polohy, ale jen když produkt i cenovka jsou si navzájem nejblíž a cenovka leží vůči textu stejně jako ověřené cenovky na téže stránce. Nejistý pár se raději vynechá. Položky z letáku jsou na webu označené k ověření a odkazují na stranu letáku. Položku, kterou mají online akce za stejnou cenu, bere z online akcí. Když se leták nepodaří přečíst, zůstanou online akce. Cenu s PENNY kartou zobrazuje zvlášť.
- **Makro:** pouze veřejný leták Nonstop nízké ceny, nikoli všechny letáky. Ceny s DPH se z PDF přiřazují podle polohy a je nutné je ověřit v letáku. Nákup vyžaduje registraci; některé produkty se prodávají jen ve větších baleních.

Slevy se obnovují automaticky ve středu a v sobotu ráno (stejný workflow jako losování) a při ručním spuštění workflow. Obchod, který se nepodaří načíst, si na webu ponechá poslední uložené nabídky a běh workflow skončí chybou, aby o tom přišlo upozornění.

Které produkty se sledují a jak se třídí, určují pravidla v [`classify.mjs`](./scripts/deals/classify.mjs).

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
