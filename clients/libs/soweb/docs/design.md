# Kierunek soweb

Stan na 2027-01-01: jest serwer MCP i jedna aplikacja, [clients](https://github.com/sowalang/soweb-examples/tree/main/clients). Reszta tego opisu to plan.

## Cel

Framework webowy, w którym aplikację pisze głównie agent, a człowiek zatwierdza to, co widać w `src/`. Docelowo ma unieść duży system.

## Decyzja

| Co | W czym |
|---|---|
| aplikacja: ekrany, akcje, warunki | Sowa |
| to, co dostaje przeglądarka | HTML z serwera, a później także JavaScript wygenerowany z Sowy |
| stały plik frameworka, który podmienia fragmenty strony | zwykły JavaScript, bez bundlera |
| gotowe biblioteki i stare widżety | JavaScript, TypeScript albo Svelte, z typami z Sowy |

Aplikacja składa się z trzech rodzajów funkcji, a sygnatura mówi, gdzie działają:

- `show(screen) -> Html` jest czysta. Działa na serwerze, a później też w przeglądarce.
- `change(screen, event) -> Screen` jest czysta. Działa w przeglądarce.
- `perform(action, db) -> …` ma uprawnienia, więc działa tylko na serwerze.

`Action` to zwykły typ z wariantami, który wymienia wszystko, co da się zmienić. Z jednej definicji mają powstać formularz, API i narzędzia dla modeli, z tymi samymi warunkami.

## AI proponuje, człowiek zatwierdza

Akcję można zapisać i pokazać przed wykonaniem. Aplikacja zamienia prośbę od AI na wartość, która oznacza tylko szukanie albo propozycję, a robi to czysta funkcja, czyli bez dostępu do bazy. Propozycja leży w bazie jako `Action`, a po zatwierdzeniu wykonuje ją ta sama funkcja `perform`, co formularz ze strony.

Odrzucone:

- **AI wykonuje akcję od razu, a o zgodę pyta jej program:** wtedy o tym, czy człowiek coś zobaczy, decyduje ustawienie tego programu, a nie aplikacja.
- **Starsze MCP z `initialize` i sesją:** wersja 2026-07-28 nie ma sesji, więc każda prośba to zwykłe żądanie `POST` i serwer niczego nie pamięta. Claude Code 2.1.358 już jej używa.
- **Propozycja jako gotowy SQL albo opis słowami:** człowiek zatwierdzałby coś innego, niż program potem wykona.

## Odrzucone

- **Turbo, Stimulus i Svelte jako podstawa:** zachowanie strony jest wtedy w plikach, których `sowa check` i `sowa review` nie widzą. Zostają tylko dla starych widżetów.
- **Całość w WebAssembly:** HTML i JavaScript wystarczają, a program jest mniejszy. Mały ekran próbny w JavaScripcie ma po kompresji 8 KB, a najprostszy program w WASM 220 KB przed kompresją. WASM zostaje dla ciężkich obliczeń.
- **TypeScript jako język aplikacji:** jego typy znikają po kompilacji, więc dane z formularza i z bazy trzeba sprawdzać osobno. Przydaje się na styku z gotowymi bibliotekami.
- **Nazwa `sowa-web`:** w kodzie `sowa-web.show(x)` znaczyłoby „`sowa` minus `web.show(x)`”. `soweb` jest wszędzie takie samo: framework, repozytorium i przedrostek w kodzie. Samo `web` kłóciłoby się z parametrem `web: Server`.

## Następne kroki

1. Nagłówki, ciasteczka i logowanie, żeby było wiadomo, kto zatwierdza.
2. Filtrowanie listy w przeglądarce bez pytania serwera.
3. Formularz i narzędzia dla AI z jednego typu. Dziś opisuje się je osobno.

Dwa pierwsze zależą od zmian w samym języku. Ich lista jest w [rationale-2027.md](https://github.com/sowalang/sowa/blob/main/docs/rationale-2027.md) Sowy.
