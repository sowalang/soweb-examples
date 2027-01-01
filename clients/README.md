# clients: lista klientów w PostgreSQL

Aplikacja webowa z listą klientów: wyszukiwanie, dodawanie, zmiana i usuwanie. Te same akcje może zaproponować AI, a zatwierdza je zalogowana osoba z rolą `Editor`. Serwer dla AI jest z biblioteki [soweb](https://github.com/sowalang/soweb), a połączenie z bazą z [postgres](https://github.com/sowalang/postgres). Cała logika jest w Sowie, a przeglądarka dostaje zwykły HTML i działa bez JavaScriptu.

![Lista klientów z wyszukiwarką](screenshot.png)

## Uruchomienie

Potrzebny jest [kompilator Sowy](https://github.com/sowalang/sowa/blob/main/compiler/README.md) i PostgreSQL. W katalogu głównym repozytorium:

```sh
createdb clients
export CLIENTS_DB_LOGIN="jan:hasło"
sowa run clients -- user ty@firma.pl Editor
sowa run clients
```

Pierwsze `sowa run` zakłada konto i raz pokazuje wylosowane hasło. Zaloguj się nim na http://127.0.0.1:7777/. Tabele tworzy sam program. Gdy baza nie odpowiada, kończy się od razu z powodem w terminalu.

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

![Propozycja zmiany e-maila z przyciskami Zatwierdź i Odrzuć](approval.png)

Strona http://127.0.0.1:7777/approvals pokazuje 100 ostatnich zatwierdzonych zmian: kto je zaproponował, kto zatwierdził i kiedy.

Serwer mówi protokołem MCP w wersji 2026-07-28. Starsze programy, które zaczynają od `initialize`, dostaną błąd z numerem tej wersji. Strona w przeglądarce narzędzi nie użyje: dostanie 403.

## Na co patrzeć

- **Akcja to wartość.** Typ `Action` w [src/clients.sowa](src/clients.sowa) wymienia wszystko, co da się zmienić: `AddClient`, `ChangeClient` i `DeleteClient`. Dane zmienia tylko `perform` z [src/store.sowa](src/store.sowa).
- **AI nie może niczego zmienić sama.** `read_tool` w [src/ai.sowa](src/ai.sowa) nie ma dostępu do bazy i zwraca tylko `SearchClients` albo `ProposeAction`. Propozycję zapisuje `propose`, a wykonuje `approve` z [src/proposals.sowa](src/proposals.sowa).
- **Zatwierdza tylko `Approver`.** To typ z [src/people.sowa](src/people.sowa): osoba z rolą `Editor`. `approve` przyjmuje tylko jego, więc kompilator nie pozwoli pominąć sprawdzenia roli.
- **Warunki są te same dla strony i dla AI.** Dane z obu sprawdza `read_client`. Gdy NIP jest zły, Claude dostaje ten sam komunikat co człowiek i może poprawić dane.
- **Ekran to dane.** `show(screen, person) -> Html` w [src/pages.sowa](src/pages.sowa) nie ma uprawnień, więc nie sięgnie do bazy. Test sprawdza na losowych danych, że żaden tekst nie wstawi na stronę `<script`.
- **Warunki są w typach.** `ClientData` ma poprawny NIP i e-mail. `read_client` robi je z formularza i podaje wszystkie błędy naraz, a każdy komunikat stoi przy swoim polu.
- **Powtórzonego NIP-u pilnuje baza.** Dwa zapisy naraz też nie dodadzą go dwa razy, a użytkownik widzi zwykły komunikat.
- **Logowanie należy do aplikacji.** Tabele, role i limity są w [src/people.sowa](src/people.sowa) i [src/login.sowa](src/login.sowa), więc można je zmienić bez czekania na bibliotekę. Skrót hasła i losowy klucz liczy sama Sowa: `password_hash`, `password_matches` i `random.token()`.
- **W bazie nie ma haseł ani kluczy,** tylko ich skróty. Klucz sesji nie działa jako klucz dla AI i odwrotnie.
- **SQL jest w czterech modułach:** `store`, `proposals`, `people` i `login`. Wszystkie pytają bazę przez bibliotekę `postgres`.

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
