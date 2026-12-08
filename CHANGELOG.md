# Izmaiņu žurnāls

Šeit ir visas būtiskās izmaiņas Konkursu App, jaunākās augšā. App rāda šo failu sadaļā
**Iestatījumi → Kas jauns** un, pēc atjaunināšanas, vienreiz uznirstošā logā.

Kā rakstīt (formāts: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versijas: [SemVer](https://semver.org/)):

- Katra izmaiņa ir viena rinda kolēģim saprotamā valodā: ko tagad var izdarīt vai kas strādā citādi. Ne faila vai funkcijas nosaukumi.
- Grupas: `### Jauns`, `### Mainīts`, `### Labots`, `### Noņemts`.
- Jaunas izmaiņas raksta zem `## [Unreleased]`. Pirms būvējuma šo virsrakstu pārdēvē par versiju ar datumu
  (piemēram `## [0.3.0] - 2027-01-15`), to pašu versiju ieraksta `package.json` un virs tā atstāj tukšu `## [Unreleased]`.

## [Unreleased]

## [0.2.0] - 2026-12-08

### Jauns
- Iestatījumos ir cilne **Kas jauns** ar visām versijām un to izmaiņām, kā arī uzstādītā būvējuma versiju, datumu un tehnisko izmaiņu sarakstu.
- Pēc atjaunināšanas app vienreiz parāda logu ar to, kas mainījies kopš pēdējās reizes.
- Ceturtais aģents **pi** blakus Claude, Codex un Grok. Tas var strādāt ar Claude API atslēgu, ChatGPT vai SuperGrok kontu; modeli izvēlas Iestatījumos.
- 5. solis „Kas ko dara”: poga „Ieteikt lomas no konkursa” piedāvā lomas ar citātu no dokumenta. Tabulā nekas netiek ierakstīts, kamēr nenospied pogu.
- 5. solī ieteikumos ir arī uzņēmums un Vārds Uzvārds, ja dokuments tos min tieši citātā.
- Papildu avoti lapās „Kura versija”, „Ko prasa”, „Aizpildīt”, „Pārbaude” un „Rezultāts”: vari pievienot failus vai mapes, ko aģents šai lapai lasa papildus konkursa dokumentiem.
- 6. solī „Aizpildīt” ir dokumenta skats: veidne no augšas uz leju, laukus var labot uz vietas.
- Slēdzis „Aģents” katrā lapā, ar ko aģentu var izslēgt pavisam.
- Gaišā / tumšā režīma slēdzis augšējā joslā.

### Mainīts
- 3. solis „Ko prasa” vispirms rāda astoņas galvenās prasības (pieredze, speciālisti, apsekošana, nodrošinājums, izpildes termiņš, finanšu un tehniskais piedāvājums, apliecinājumi) kopsavilkuma tabulā. Pārējie dati ir zemāk kā fons.
- Ārvalstīs reģistrētu pretendentu un ESPD informācija vairs netiek meklēta un rādīta.
- 5. solis lasa arī projekta speciālistu un apakšuzņēmēju sarakstus.
- Aģenta panelis rāda sarunu soli pa solim, kā pilnu stenogrammu. Soļu saraksti ritinās atsevišķi.

### Labots
- Tukšās BIP sadaļas tiek aizpildītas precīzāk: aģents katrai sadaļai saņem tieši tai atbilstošo PIP tekstu, un, ja sadaļa paliek tukša, paskaidro kāpēc.

## [0.1.0] - 2026-10-30

### Jauns
- Pirmā darba versija: konkursu saraksts, jauna konkursa izveide un desmit soļi no dokumentiem līdz gatavam pieteikumam.
- „Kura versija spēkā” un „Ko konkurss prasa”: app atrod spēkā esošo nolikuma versiju un izraksta prasības ar atsauci uz avotu.
- Dokumentu aizpildīšana, pārbaude, paraksti un rezultāts.
- Aģents aizpilda laukus tikai ar citātiem, kas pārbaudīti pret dokumentu.
- Trīs aģenti dokumentu lasīšanai: Claude, Codex un Grok.
- Sānu panelis „Ko dara aģents”.
- Windows instalētājs. Dokumentu rīki ir iebūvēti, Python nav jāinstalē, un atsevišķs ekrāns parāda, vai viss nepieciešamais ir uzstādīts.
