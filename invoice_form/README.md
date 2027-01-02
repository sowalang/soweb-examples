# invoice_form: faktury w PostgreSQL

Mały, cały moduł na [soweb](https://github.com/sowalang/soweb#ekran-w-przeglądarce): formularz faktury z podpowiedziami i zakładkami, numer, lista i PDF pod stałym adresem. Każdy się loguje i widzi tylko faktury swojej firmy. **Ekran formularza liczą te same funkcje na serwerze i w przeglądarce.**

![Formularz faktury: po lewej szukanie nabywcy, po prawej podgląd](screenshot.png)

## Uruchomienie

Potrzebny jest PostgreSQL i Sowa nowsza niż 0.3.2, z [nazwą pliku w nazwie](https://github.com/sowalang/sowa/pull/178). W katalogu głównym repozytorium:

```sh
createdb invoice_form
export INVOICE_FORM_DB_LOGIN="jan:hasło"
sowa build --target js --only change,show invoice_form
cp invoice_form/.sowa/app.js invoice_form/.sowa/libs/soweb-0.3.0/impl/browser/soweb.js invoice_form/impl/public/
sowa build --native invoice_form
invoice_form/.sowa/app company 000-00-00-017 "Rowerownia Pod Dębem" "Rowerowa 7, Toruń"
invoice_form/.sowa/app user ty@webid.pl 000-00-00-017
invoice_form/.sowa/app
```

`company` zapisuje firmę, która wystawia faktury, a `user` zakłada konto i raz pokazuje wylosowane hasło. Zaloguj się nim na http://127.0.0.1:7811.

Tabele tworzy sam program. Gdy baza nie odpowiada, kończy się od razu z powodem w terminalu. Baza z wersji bez logowania nie pasuje, bo jej faktury nie mają firmy: zrób nową.

Firmy, NIP-y i ceny są zmyślone.

## Gdzie co leży

Układ jest taki jak w [każdej aplikacji na soweb](https://github.com/sowalang/soweb#gdzie-co-leży): katalog to dział, a nazwa pliku mówi, czego dotyczy i co robi.

| W `src/` | Co w nim jest |
| --- | --- |
| [routes](src/routes.sowa) | adresy; sama ich lista jest w [impl/routes.impl.sowa](impl/routes.impl.sowa) |
| [billing/](src/billing/) | faktury: typy, baza, adresy, strony i PDF, a także cennik |
| [crm/](src/crm/) | nabywcy |
| [accounts/](src/accounts/) | firmy, konta i logowanie |
| [invoice_form](src/invoice_form.sowa), [invoice_form_view](src/invoice_form_view.sowa) | ekran formularza, który działa też w przeglądarce |
| `web`, `store`, `layout_view`, `search` | wspólne dla wszystkich działów |
| `main`, `command` | start programu i polecenia z terminala |

Nazwa w kodzie to ścieżka do pliku: `billing.invoice_store.find` to funkcja `find` z `src/billing/invoice_store.sowa`. Typ, który nazywa się jak plik, go nie powtarza: `billing.Invoice`, `crm.Client`. Formularz leży poza `billing/`, bo `soweb.js` szuka `change` i `show` bez nazwy działu.

Kod jest pod tą samą nazwą w `impl/`, a testy w `tests/`.

## Firmy i konta

| Polecenie | Co robi |
| --- | --- |
| `company NIP NAZWA ADRES` | zapisuje firmę; dla istniejącego NIP-u zmienia nazwę i adres |
| `user E-MAIL NIP` | zakłada konto w tej firmie; dla istniejącego adresu ustawia firmę i nowe hasło |
| `delete-user E-MAIL` | usuwa konto |

Serwer może wtedy działać. Nowe hasło i usunięcie konta od razu kończą wszystkie sesje tej osoby.

- **Cudzej faktury nie da się otworzyć.** `find` w [src/billing/invoice_store.sowa](src/billing/invoice_store.sowa) przyjmuje firmę i ma w wyniku warunek, że faktura jest od niej. Cudza faktura to dla strony to samo co brak faktury: 404.
- **Firma pochodzi z konta, a nie z formularza.** Nie ma pola, w którym dałoby się podać inną.
- **Sesja może wygasnąć w trakcie pisania.** Po zalogowaniu wraca ten sam, wypełniony formularz.
- **Hasła i sesje są w bazie tylko jako skróty.** Logowanie jest w [src/accounts/login_store.sowa](src/accounts/login_store.sowa), a konta w [src/accounts/person_store.sowa](src/accounts/person_store.sowa). To kod tej aplikacji, a nie frameworka.

## Formularz

- [`change`](src/invoice_form.sowa) mówi, jaki ekran będzie po wpisaniu litery albo kliknięciu.
- [`show`](src/invoice_form_view.sowa) robi z ekranu HTML.
- `AskServer` znaczy, że przeglądarka nie ma wszystkich danych, np. szuka wśród 4800 firm. To samo pytanie idzie wtedy do serwera.

Zdarzeniem jest zwykły formularz, więc strona działa też bez JavaScriptu, a odświeżenie i „wstecz” pokazują ten sam ekran. W rogu widać, czy ostatnią zmianę policzyła przeglądarka, czy serwer, i ile to trwało.

## Wystawianie

| Adres | Co robi |
| --- | --- |
| `POST /issue` | wystawia fakturę i przechodzi na jej stronę |
| `/invoices` | faktury Twojej firmy, po 50 od najnowszej |
| `/invoices/7` | strona faktury |
| `/invoices/7/pdf` | ta sama faktura jako PDF |

- **Niepełnej faktury nie da się zapisać.** [`invoice_data`](src/billing/invoice.sowa) robi z ekranu `InvoiceData` albo mówi, czego brakuje. Zapis w [src/billing/invoice_store.sowa](src/billing/invoice_store.sowa) przyjmuje tylko `InvoiceData`.
- **Numery nie mają dziur.** Numer i faktura powstają w jednym zapytaniu, więc nieudany zapis nie zużywa numeru. Każda firma i każdy rok liczą się od 1.
- **Jeden formularz to jedna faktura.** Formularz ma losowy klucz. Podwójne kliknięcie albo ponowienie po zerwanym połączeniu prowadzi do tej samej faktury, a nie do drugiej.
- **Wystawiona faktura się nie zmienia.** W bazie są dane sprzedawcy i nabywcy, ceny i sumy z chwili wystawienia, a nie odwołania do firmy i katalogu.
- **PDF powstaje na żądanie.** Układa go [`document`](src/billing/invoice_pdf.sowa), a plik robi biblioteka [pdf](https://github.com/sowalang/pdf).

## Czego nie ma

- **HTTPS i publicznego adresu.** Serwer słucha tylko na tym komputerze.
- **Ról i jednej osoby w kilku firmach.** Każde konto może wystawiać faktury. Role są w przykładzie [clients](../clients/).
- **Zmiany hasła na stronie.** Nowe hasło robi polecenie `user`.
- **Limitu prób dla komputera.** Po 10 próbach w ciągu 15 minut logowanie na dany adres e-mail jest zablokowane, także z dobrym hasłem. Kto zna czyjś adres, może więc zablokować mu logowanie. Osób już zalogowanych to nie dotyczy.
- **Korekt, usuwania i oznaczania jako zapłacone.**
- **Klientów i produktów w bazie.** Są w kodzie, w [impl/crm/client.impl.sowa](impl/crm/client.impl.sowa) i [impl/billing/product.impl.sowa](impl/billing/product.impl.sowa).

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
