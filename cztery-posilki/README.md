# Cztery posiłki

Osobista aplikacja (PWA) do pilnowania diety: 4 posiłki dziennie, trzy jadłospisy po 7 dni w rotacji.

- `data.js` – jadłospisy, przepisy, kategorie zakupów, zamienniki
- `store.js` – zapis (localStorage, a w artefakcie Claude także baza na koncie)
- `app.js`, `styles.css`, `index.html` – ekrany
- `sw.js`, `manifest.webmanifest` – instalacja i praca offline (działa po wystawieniu np. na GitHub Pages)

Dania bez składników i przepisu są usunięte. Ich miejsca w Diecie 3 mają w `DIETS` wartość `null` i cel kcal w `t`; wypełnia je wybór użytkownika (`ustawienia.fill`).

Bez kroku budowania. Po zmianie zdjęć lub krojów podnieś numer `CACHE` w `sw.js`.
