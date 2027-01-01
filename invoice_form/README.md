# invoice_form

Formularz faktury z podpowiedziami i zakładkami, na [soweb](https://github.com/sowalang/soweb#ekran-w-przeglądarce): **ekran liczą te same funkcje na serwerze i w przeglądarce**.

- [`change`](src/change.sowa) mówi, jaki ekran będzie po wpisaniu litery albo kliknięciu.
- [`show`](src/screen.sowa) robi z ekranu HTML.
- `AskServer` znaczy, że przeglądarka nie ma wszystkich danych, np. szuka wśród 4800 firm. To samo pytanie idzie wtedy do serwera.

Zdarzeniem jest zwykły formularz, więc strona działa też bez JavaScriptu, a odświeżenie i „wstecz” pokazują ten sam ekran.

Gotową fakturę można otworzyć jako PDF. Układa ją [`invoice_document`](src/document.sowa), a plik robi biblioteka [pdf](https://github.com/sowalang/pdf), na serwerze.

![Formularz faktury: po lewej szukanie nabywcy, po prawej podgląd](screenshot.png)

## Uruchomienie

Potrzebna jest Sowa nowsza niż 0.3.0, z [`--target js`](https://github.com/sowalang/sowa/blob/main/docs/browser.md#same-funkcje-jako-javascript) i [plikami w odpowiedzi serwera](https://github.com/sowalang/sowa/pull/151).

```sh
sowa build --target js --only change,show invoice_form
cp invoice_form/.sowa/app.js invoice_form/.sowa/libs/soweb-0.3.0/impl/browser/soweb.js invoice_form/impl/public/
sowa build --native invoice_form
invoice_form/.sowa/app
```

Strona jest pod http://127.0.0.1:7811. W rogu widać, czy ostatnią zmianę policzyła przeglądarka, czy serwer, i ile to trwało.

Firmy, NIP-y i ceny są zmyślone. Faktura nigdzie się nie zapisuje.

## Pliki dla przeglądarki

| Plik | Co robi |
| --- | --- |
| `app.js` | `change` i `show` z Sowy, robi go kompilator |
| `soweb.js` | woła je po każdym zdarzeniu i zmienia stronę; jest z biblioteki soweb |
| `meter.js` | pokazuje czas ostatniej zmiany |
| `style.css` | wygląd |
