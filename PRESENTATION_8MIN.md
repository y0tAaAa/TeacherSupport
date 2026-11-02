# Osnova prezentácie (8 minút)

Stav: **hypotézy zo štyroch rozhovorov, nie overený trh.** Zdroje: [`REQUIREMENTS.md`](REQUIREMENTS.md), [`BusinessModelCanvas.md`](BusinessModelCanvas.md), [`Competitive_Analysis_and_Market_Research.md`](Competitive_Analysis_and_Market_Research.md). Zámerne tu nie sú čísla o veľkosti trhu ani ceny — žiadny zo zdrojov ich neposkytuje. Ak sa niekto opýta, odpoveď znie „zatiaľ nevieme, preto robíme pilot".

Ak porota pozná len názov, začni vetou: **„Súkromný lektor strávi hodinu prípravou 45-minútovej lekcie a materiály má rozhádzané po e-maile a messengeroch."**

## 1. Problém (1:30)

- Rozhovory so štyrmi učiteľmi: traja učitelia angličtiny (škola aj súkromné lekcie), jeden učiteľ programovania.
- Najčastejšie: **materiály sa strácajú** v e-maile a messengeroch (traja zo štyroch), história žiaka je „v hlave" (I2, I4).
- Príprava nie je platená: jedna lektorka odhadla hodinu na 45-minútovú lekciu (I4).
- Online lekcia: žiak je pasívny, len počúva (I4).
- Všeobecné AI nástroje to nevyriešia: v teste LinguaOS vygenerovaný plán bol jeden blok textu, s nesprávnou úrovňou textu a fakty bez zdrojov (osem anti-požiadaviek).

## 2. Riešenie (2:00)

- **TeacherSupport**: jedno miesto na plánovanie dňa, lekcie a žiakov.
- Ukážka (živé demo, 90 sekúnd):
  1. Hlavná obrazovka: štyri akcie — vytvoriť lekciu, začať lekciu, odoslať modul, fokus-session.
  2. „Začať lekciu" → plán po etapách s minútami, podľa pevnej metodiky (nie podľa toho, čo si model vymyslí).
  3. Pred/po-lekčný checklist → stav pripravenosti (`below`/`ready`/`above`/`unknown`); keď nevie, povie `unknown`.
  4. Fokus-session: pixel scéna, Pomodoro, checklist prípravy — voliteľná, vypnutá predvolene.
- Čo AI nerobí: neodhaduje emócie z hlasu ani videa, známku dáva učiteľ.

## 3. Čo sme overili z rozhovorov (1:30)

- Požiadavky sa opakujú naprieč rozhovormi: „všetko na jednom mieste", jednoduché rozhranie, žiadne otravné upozornenia.
- Čo respondenti **odmietli** a my to **nerobíme**: predpoveď „kedy žiak skončí", počítadlo odučených hodín, vlastný kalendár (v Google Calendar to už je), Pomodoro predvolene.
- Čo je **overené len v prototype:** plánovanie, tvorba plánu, checklisty, história. Čo **nie je overené nikým:** či za to lektori zaplatia, a či fokus-session niekto chce (nevideli ju).
- Jedna respondentka nebola istá, že produkt vôbec potrebuje.

## 4. Trh a obchodný model (1:30)

- **Kto je zákazník — škola alebo lektor?** Otvorená otázka č. 1. Dnes stavíme pre súkromného lektora; škola je hypotéza (jeden rozhovor).
- **Príjmy:** zatiaľ žiadna overená cena. Kandidáti: predplatné pre lektora, licencia pre školu, bezplatná úroveň s limitom generovania. Rozhodneme po pilote.
- **Náklady (to, čo vieme):** VPS v EÚ za pár eur mesačne, Scaleway Generative APIs (1 mil. tokenov zdarma), GPU na dotrénovanie zatiaľ len bezplatné úrovne.
- **Regulácia je súčasť produktu:** GDPR (súhlas rodiča pri deťoch do 16 rokov, EÚ hosting) a AI Act — AI hodnotí iba predbežne, učiteľ rozhoduje; od 2. 12. 2027 sú hodnotiace systémy v školách vysoko rizikové.
- Firmu (s.r.o.) zatiaľ **netreba** zakladať: súťaže a bezplatné pilotné projekty sa dajú robiť bez nej.

## 5. Ďalšie kroky (1:30)

1. **Manuálny pilot** s niekoľkými lektormi a kontrola, či sa k nástroju vrátia (prototyp je pripravený).
2. **Metodik/konzultant** — v tíme ho nemáme (úroveň textov podľa CEFR, English Profile).
3. **Serverová časť:** účty, záloha dát, moduly pre žiakov (dnes ide všetko do prehliadača).
4. Súťaž **Slovak University Startup Cup** (nábor očakávaný na jar 2027) a konzultácie so Startup Centrum TUKE a CTT STU o firme a právach k produktu.
5. Dotrénovanie malého otvoreného modelu na overených dátach — až po pilote.

## Poznámky na prednášanie

| Čas | Čo povedať |
|---|---|
| 0:00 – 1:30 | „Hovorili sme so štyrmi učiteľmi. Spoločná bolesť: materiály sa strácajú a príprava trvá aj hodinu." |
| 1:30 – 3:30 | Živé demo, nie slajdy. Ak demo zlyhá, pripravené snímky obrazovky: hlavná obrazovka, plán lekcie, fokus-session. |
| 3:30 – 5:00 | „Požiadavky sú zatiaľ hypotézy. Niektoré sme dokonca vyškrtli, lebo ich učitelia odmietli." |
| 5:00 – 6:30 | Poctivo: zákazník nie je rozhodnutý, cena neexistuje. Ukázať, že rozumieme regulácii. |
| 6:30 – 8:00 | Plán na pilot, čo potrebujeme: kontakty na lektorov, metodik, rady od TUKE/STU. |

## Pravdepodobné otázky poroty

- **Aký veľký je trh?** Neodhadujeme; nemáme počet lektorov ani cenu. Pilot by dal obe čísla.
- **Prečo nie ChatGPT/NotebookLM?** Chýba im kontext žiaka, pevná metodika a „neviem" namiesto vymýšľania; pozri anti-požiadavky z testu LinguaOS.
- **Kto vlastní kód?** Zatiaľ autori; písomne dohodnúť podiely a overiť s CTT STU, či fakulta nemá nárok (ak sa používal server fakulty).
- **Ako to bude s údajmi detí?** Údaje zostávajú v prehliadači; pri serverovej verzii hosting v EÚ, zmluva o spracovaní údajov a súhlas rodiča.
