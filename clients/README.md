# clients: lista klientów w PostgreSQL

Aplikacja webowa z listą klientów: wyszukiwanie, dodawanie, zmiana i usuwanie. Te same akcje może zaproponować AI, a człowiek je zatwierdza. Serwer dla AI jest z biblioteki [soweb](https://github.com/sowalang/soweb), a połączenie z bazą z [postgres](https://github.com/sowalang/postgres). Cała logika jest w Sowie, a przeglądarka dostaje zwykły HTML i działa bez JavaScriptu.

![Lista klientów z wyszukiwarką](screenshot.png)

## Uruchomienie

Potrzebny jest [kompilator Sowy](https://github.com/sowalang/sowa/blob/main/compiler/README.md) i PostgreSQL. W katalogu głównym repozytorium:

```sh
createdb clients
export CLIENTS_DB_LOGIN="jan:hasło"
sowa run clients
```

Potem otwórz http://127.0.0.1:7777/. Tabele tworzy sam program. Gdy baza nie odpowiada, kończy się od razu z powodem w terminalu.

## Claude proponuje, człowiek zatwierdza

Gdy serwer działa, podłącz go do Claude Code:

```sh
claude mcp add --transport http clients http://127.0.0.1:7777/mcp
```

Potem napisz np. „zmień Borsukowi e-mail na biuro@borsuk.pl”. Claude od razu szuka klientów, ale każda zmiana trafia tylko na stronę http://127.0.0.1:7777/proposals. Widać tam, co jest teraz i co się zmieni:

![Propozycja zmiany e-maila z przyciskami Zatwierdź i Odrzuć](approval.png)

Serwer mówi protokołem MCP w wersji 2026-07-28. Starsze programy, które zaczynają od `initialize`, dostaną błąd z numerem tej wersji. Strona w przeglądarce narzędzi nie użyje: dostanie 403.

## Na co patrzeć

- **Akcja to wartość.** Typ `Action` w [src/clients.sowa](src/clients.sowa) wymienia wszystko, co da się zmienić: `AddClient`, `ChangeClient` i `DeleteClient`. Dane zmienia tylko `perform` z [src/store.sowa](src/store.sowa).
- **AI nie może niczego zmienić sama.** `read_tool` w [src/ai.sowa](src/ai.sowa) nie ma dostępu do bazy i zwraca tylko `SearchClients` albo `ProposeAction`. Propozycję zapisuje `propose`, a wykonuje `approve` z [src/proposals.sowa](src/proposals.sowa).
- **Warunki są te same dla strony i dla AI.** Dane z obu sprawdza `read_client`. Gdy NIP jest zły, Claude dostaje ten sam komunikat co człowiek i może poprawić dane.
- **Ekran to dane.** `show(screen: Screen) -> Html` w [src/pages.sowa](src/pages.sowa) nie ma uprawnień, więc nie sięgnie do bazy. Test sprawdza na losowych danych, że żaden tekst nie wstawi na stronę `<script`.
- **Warunki są w typach.** `ClientData` ma poprawny NIP i e-mail. `read_client` robi je z formularza i podaje wszystkie błędy naraz, a każdy komunikat stoi przy swoim polu.
- **Powtórzonego NIP-u pilnuje baza.** Dwa zapisy naraz też nie dodadzą go dwa razy, a użytkownik widzi zwykły komunikat.
- **`sowa.toml` mówi, kto rozmawia z bazą:** tylko moduły `store` i `proposals`, przez bibliotekę `postgres`. Biblioteka `soweb` nie ma żadnych uprawnień.

## Czego nie ma

Logowania. Serwer słucha więc tylko na tym komputerze i nie nadaje się do wystawienia w sieci. Formularze z obcych stron odrzuca [sam serwer Sowy](https://github.com/sowalang/sowa/blob/main/docs/design.md#żądania-z-obcej-strony).

Bez logowania serwer nie wie, kto klika „Zatwierdź”. Claude, który ma tylko narzędzia z MCP, tego nie zrobi, ale agent z dostępem do terminala mógłby wysłać to żądanie sam.

## Sprawdzenie

```sh
sowa check clients
sowa test clients
```

Testy działają bez PostgreSQL. Atrapa bazy jest w [tests/fakes.test.sowa](tests/fakes.test.sowa).
