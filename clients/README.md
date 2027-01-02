# clients: lista klientów w PostgreSQL

Aplikacja webowa z listą klientów: wyszukiwanie, dodawanie, zmiana i usuwanie. Te same akcje może zaproponować AI, a zatwierdza je zalogowana osoba z rolą `Editor`. Serwer dla AI jest z biblioteki [soweb](https://github.com/sowalang/soweb), a połączenie z bazą z [postgres](https://github.com/sowalang/postgres). Cała logika jest w Sowie, a przeglądarka dostaje zwykły HTML i działa bez JavaScriptu.

![Lista klientów z wyszukiwarką](assets/screenshot.png)

## Uruchomienie

Potrzebny jest PostgreSQL i Sowa nowsza niż 0.3.2, z [nazwą pliku w nazwie](https://github.com/sowalang/sowa/pull/178). W katalogu głównym repozytorium:

```sh
createdb clients
export CLIENTS_DB_LOGIN="jan:hasło"
sowa run clients -- user ty@webid.pl Editor
sowa run clients
```

Pierwsze `sowa run` zakłada konto i raz pokazuje wylosowane hasło. Zaloguj się nim na http://127.0.0.1:7777/. Tabele tworzy sam program. Gdy baza nie odpowiada, kończy się od razu z powodem w terminalu.

## Gdzie co leży

Układ jest taki jak w [każdej aplikacji na soweb](https://github.com/sowalang/soweb#gdzie-co-leży): katalog to dział, a nazwa pliku mówi, czego dotyczy i co robi.

| W `src/` | Co w nim jest |
|---|---|
| [routes](src/routes.sowa) | adresy; sama ich lista jest w [impl/routes.impl.sowa](impl/routes.impl.sowa) |
| [crm/](src/crm/) | klienci, propozycje od AI i narzędzia dla AI |
| [accounts/](src/accounts/) | konta, logowanie i klucze dla AI |
| `web`, `store`, `layout_view`, `email` | wspólne dla obu działów |
| `main`, `command` | start programu i polecenia z terminala |

W dziale każda rzecz ma do czterech plików:

| Plik | Co robi |
|---|---|
| [crm/client](src/crm/client.sowa) | typy, warunki i sprawdzanie formularza |
| [crm/client_store](src/crm/client_store.sowa) | zapytania do bazy |
| [crm/client_controller](src/crm/client_controller.sowa) | z żądania robi odpowiedź |
| [crm/client_view](src/crm/client_view.sowa) | strony HTML |

Nazwa w kodzie to ścieżka do pliku: `crm.client_store.find` to funkcja `find` z `src/crm/client_store.sowa`. Typ, który nazywa się jak plik, go nie powtarza: `crm.Client`, `accounts.Person`.

Kod jest pod tą samą nazwą w `impl/`, a testy w `tests/`.

## Konta i role

| Polecenie | Co robi |
|---|---|
| `sowa run clients -- user ADRES Viewer` | konto, które tylko ogląda |
| `sowa run clients -- user ADRES Editor` | konto, które zmienia dane i zatwierdza propozycje |
| `sowa run clients -- delete-user ADRES` | usuwa konto, a osoba od razu traci dostęp |

`user` dla istniejącego adresu ustawia nową rolę i nowe hasło. Serwer może wtedy działać.

## Claude proponuje, człowiek zatwierdza

Zaloguj się, wejdź na http://127.0.0.1:7777/ai-key i zrób klucz. Strona pokaże gotowe polecenie dla Claude Code:

```sh
claude mcp add --transport http clients http://127.0.0.1:7777/mcp --header "Authorization: Bearer KLUCZ"
```

Claude działa z nim w Twoim imieniu, ale niczego nie zatwierdzi, nawet gdy masz rolę `Editor`.

Potem napisz np. „zmień Borsukowi e-mail na biuro@borsuk.pl”. Claude od razu szuka klientów, ale każda zmiana trafia tylko na stronę http://127.0.0.1:7777/proposals. Widać tam, czyje AI to proponuje, co jest teraz i co się zmieni:

![Propozycja zmiany e-maila z przyciskami Zatwierdź i Odrzuć](assets/approval.png)

Strona http://127.0.0.1:7777/approvals pokazuje 100 ostatnich zatwierdzonych zmian: kto je zaproponował, kto zatwierdził i kiedy.

Serwer mówi protokołem MCP w wersji 2026-07-28. Starsze programy, które zaczynają od `initialize`, dostaną błąd z numerem tej wersji. Strona w przeglądarce narzędzi nie użyje: dostanie 403.

## Na co patrzeć

- **Akcja to wartość.** Typ `Action` w [src/crm/client.sowa](src/crm/client.sowa) wymienia wszystko, co da się zmienić: `AddClient`, `ChangeClient` i `DeleteClient`. Dane zmienia tylko `perform` z [src/crm/client_store.sowa](src/crm/client_store.sowa).
- **AI nie może niczego zmienić sama.** `read_tool` w [src/crm/mcp.sowa](src/crm/mcp.sowa) nie ma dostępu do bazy i zwraca tylko `SearchClients` albo `ProposeAction`. Propozycję zapisuje `save`, a wykonuje `approve` z [src/crm/proposal_store.sowa](src/crm/proposal_store.sowa).
- **Zatwierdza tylko `Approver`.** To typ z [src/accounts/person.sowa](src/accounts/person.sowa): osoba z rolą `Editor`. `approve` przyjmuje tylko jego, więc kompilator nie pozwoli pominąć sprawdzenia roli.
- **Warunki są te same dla strony i dla AI.** Dane z obu sprawdza `crm.client.read`. Gdy NIP jest zły, Claude dostaje ten sam komunikat co człowiek i może poprawić dane.
- **Strona to funkcja z danych.** Funkcje z plików `_view` zwracają `Html` i nie mają uprawnień, więc nie sięgną do bazy. Testy sprawdzają na losowych danych, że żaden tekst nie wstawi na stronę `<script`.
- **Warunki są w typach.** `ClientData` ma poprawny NIP i e-mail. `crm.client.read` robi je z formularza i podaje wszystkie błędy naraz, a każdy komunikat stoi przy swoim polu.
- **Powtórzonego NIP-u pilnuje baza.** Dwa zapisy naraz też nie dodadzą go dwa razy, a użytkownik widzi zwykły komunikat.
- **Logowanie należy do aplikacji.** Tabele są w [impl/store.impl.sowa](impl/store.impl.sowa), a role i limity w [accounts/](src/accounts/), więc można je zmienić bez czekania na bibliotekę. Skrót hasła i losowy klucz liczy sama Sowa: `password_hash`, `password_matches` i `random.token()`.
- **W bazie nie ma haseł ani kluczy,** tylko ich skróty. Klucz sesji nie działa jako klucz dla AI i odwrotnie.
- **SQL jest w plikach `_store`,** a tworzenie tabel w `store`. Wszystkie pytają bazę przez bibliotekę `postgres`.

## Czego nie ma

- **HTTPS i publicznego adresu.** Serwer słucha tylko na tym komputerze.
- **Zmiany hasła na stronie.** Nowe hasło robi polecenie `user`.
- **Ochrony przed agentem, który steruje Twoją przeglądarką albo terminalem.** Klucz dla AI nie pozwala zatwierdzać, ale zalogowana przeglądarka już tak, a w terminalu da się założyć konto.
- **Limitu prób dla komputera.** Po 10 próbach w ciągu 15 minut logowanie na dany adres e-mail jest zablokowane, także z dobrym hasłem. Kto zna czyjś adres, może więc zablokować mu logowanie. Osób już zalogowanych to nie dotyczy.
- **Zmian zrobionych ręcznie w historii.** `/approvals` pokazuje tylko propozycje od AI.

Formularze z obcych stron odrzuca [sam serwer Sowy](https://github.com/sowalang/sowa/blob/main/docs/design.md#żądania-z-obcej-strony).

## Sprawdzenie

```sh
sowa check clients
sowa test clients
```

Testy działają bez PostgreSQL. Atrapa bazy jest w [tests/fakes.test.sowa](tests/fakes.test.sowa).
