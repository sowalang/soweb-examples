# invoice_form: faktury w PostgreSQL

Mały, cały moduł na [soweb](https://github.com/sowalang/soweb#ekran-w-przeglądarce): formularz faktury z podpowiedziami i zakładkami, numer, lista i PDF pod stałym adresem. **Ekran formularza liczą te same funkcje na serwerze i w przeglądarce.**

![Formularz faktury: po lewej szukanie nabywcy, po prawej podgląd](screenshot.png)

## Uruchomienie

Potrzebny jest PostgreSQL i Sowa nowsza niż 0.3.1, z [plikami w odpowiedzi serwera](https://github.com/sowalang/sowa/pull/151). W katalogu głównym repozytorium:

```sh
createdb invoice_form
export INVOICE_FORM_DB_LOGIN="jan:hasło"
sowa build --target js --only change,show invoice_form
cp invoice_form/.sowa/app.js invoice_form/.sowa/libs/soweb-0.3.0/impl/browser/soweb.js invoice_form/impl/public/
sowa build --native invoice_form
SOWA_MAX_REQUEST_SECONDS=10 invoice_form/.sowa/app
```

Strona jest pod http://127.0.0.1:7811. Tabele tworzy sam program. Gdy baza nie odpowiada, kończy się od razu z powodem w terminalu.

`SOWA_MAX_REQUEST_SECONDS=10` to najdłuższy czas jednej odpowiedzi. Bez tego strona czeka bez końca, gdy baza przyjmie pytanie i zamilknie.

Firmy, NIP-y i ceny są zmyślone.

## Formularz

- [`change`](src/change.sowa) mówi, jaki ekran będzie po wpisaniu litery albo kliknięciu.
- [`show`](src/screen.sowa) robi z ekranu HTML.
- `AskServer` znaczy, że przeglądarka nie ma wszystkich danych, np. szuka wśród 4800 firm. To samo pytanie idzie wtedy do serwera.

Zdarzeniem jest zwykły formularz, więc strona działa też bez JavaScriptu, a odświeżenie i „wstecz” pokazują ten sam ekran. W rogu widać, czy ostatnią zmianę policzyła przeglądarka, czy serwer, i ile to trwało.

## Wystawianie

| Adres | Co robi |
| --- | --- |
| `POST /issue` | wystawia fakturę i przechodzi na jej stronę |
| `/invoices` | lista, po 50 od najnowszej |
| `/invoices/7` | strona faktury |
| `/invoices/7/pdf` | ta sama faktura jako PDF |

- **Niepełnej faktury nie da się zapisać.** [`invoice_data`](src/invoice.sowa) robi z ekranu `InvoiceData` albo mówi, czego brakuje. Zapis w [src/store.sowa](src/store.sowa) przyjmuje tylko `InvoiceData`.
- **Numery nie mają dziur.** Numer i faktura powstają w jednym zapytaniu, więc nieudany zapis nie zużywa numeru. Każdy rok liczy się od 1.
- **Jeden formularz to jedna faktura.** Formularz ma losowy klucz. Podwójne kliknięcie albo ponowienie po zerwanym połączeniu prowadzi do tej samej faktury, a nie do drugiej.
- **Wystawiona faktura się nie zmienia.** W bazie są nazwa i adres nabywcy, ceny i sumy z chwili wystawienia, a nie odwołania do katalogu.
- **PDF powstaje na żądanie.** Układa go [`invoice_document`](src/document.sowa), a plik robi biblioteka [pdf](https://github.com/sowalang/pdf).

## Czego nie ma

- **Logowania.** Każdy, kto otworzy stronę, widzi wszystkie faktury, więc serwer słucha tylko na tym komputerze. Logowanie jest w przykładzie [clients](../clients/).
- **Korekt, usuwania i oznaczania jako zapłacone.**
- **Klientów i produktów w bazie.** Są w kodzie, w [src/data.sowa](src/data.sowa).

## Pliki dla przeglądarki

| Plik | Co robi |
| --- | --- |
| `app.js` | `change` i `show` z Sowy, robi go kompilator |
| `soweb.js` | woła je po każdym zdarzeniu i zmienia stronę; jest z biblioteki soweb |
| `meter.js` | pokazuje czas ostatniej zmiany |
| `style.css` | wygląd |

## Sprawdzenie

```sh
sowa check invoice_form
sowa test invoice_form
```

Testy działają bez PostgreSQL. Atrapa bazy jest w [tests/fakes.test.sowa](tests/fakes.test.sowa).
