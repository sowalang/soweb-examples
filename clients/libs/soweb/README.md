# soweb

Framework webowy w języku [Sowa](https://github.com/sowalang/sowa). Aplikację pisze w nim głównie agent, a człowiek zatwierdza krótką specyfikację z `src/`.

**Wersje 0.x są próbne.** Na razie jest tylko pierwsza część: serwer MCP, przez który AI szuka danych i proponuje zmiany, a zatwierdza je człowiek. Używa jej jeden program, a funkcje i typy mogą się zmienić w każdej wersji. Co ma być dalej i dlaczego tak, mówi [docs/design.md](docs/design.md).

```sh
sowa add https://github.com/sowalang/soweb
```

Cała działająca aplikacja jest w [soweb-examples/clients](https://github.com/sowalang/soweb-examples/tree/main/clients).

## Serwer MCP

Aplikacja opisuje swoje narzędzia zwykłymi danymi:

```
fn ai_server() -> soweb.McpServer
  search = soweb.TextField(name: "search", description: "Część nazwy")
  id = soweb.IntField(name: "id", description: "Numer z find_clients", min: 1)
  return soweb.McpServer(name: "clients", version: "1.0.0", instructions: "Zmiany zatwierdza człowiek.", tools: [
    soweb.Tool(name: "find_clients", description: "Szuka klientów.", fields: [search], effect: soweb.OnlyReads),
    soweb.Tool(name: "delete_client", description: "Proponuje usunięcie klienta.", fields: [id], effect: soweb.OnlyProposes),
  ])
```

a treść żądania `POST /mcp` oddaje bibliotece:

```
match soweb.read_mcp(req.body, ai_server())
  soweb.McpReply r  => return Ok(body: r)
  soweb.McpError e  => return BadRequest(body: e)
  soweb.ToolCall c  => return use_tool(c, db)
```

- `McpReply`: biblioteka odpowiedziała sama, bo AI pytało o serwer albo o listę narzędzi.
- `McpError`: prośba była spoza protokołu. Gdy `unknown_method(e)` to prawda, MCP wymaga kodu 404 zamiast 400.
- `ToolCall`: AI chce użyć narzędzia. Biblioteka sprawdziła tylko jego nazwę, a pola z `arguments` czyta i sprawdza aplikacja. Odpowiada przez `tool_result`, `tool_refusal` albo `tool_failure`.

Wszystko, co biblioteka udostępnia, stoi w [src/soweb.sowa](src/soweb.sowa). Kod jest w [impl/](impl/), a testy w [tests/](tests/). Biblioteka ma same czyste funkcje: nie czyta plików, nie łączy się z siecią ani z bazą.

## Ograniczenia

- **Biblioteka nie pilnuje, czy aplikacja dotrzymuje słowa.** `OnlyProposes` to informacja dla AI. Czy narzędzie naprawdę tylko proponuje, widać w kodzie aplikacji.
- **Tylko MCP 2026-07-28.** Starsze programy, które zaczynają od `initialize`, dostaną błąd z numerem tej wersji. Z samego protokołu są tylko narzędzia, bez zasobów, promptów i powiadomień.
- **Serwer tylko na własnym komputerze.** MCP wymaga sprawdzania nagłówka `Origin` i kodu 405 na `GET /mcp`, a program w Sowie nie widzi jeszcze nagłówków i nie ma takiej odpowiedzi. Z tego samego powodu nie ma logowania.
- **Wszystkie pola narzędzia są wymagane**, a typy pól to tekst i liczba całkowita.

## Zmiany w bibliotece

```sh
sowa check
sowa test
sowa review --base main
```

Wynik tych poleceń wklej do opisu PR. Resztę opisu, czyli co ma przejrzeć człowiek, tłumaczy [Opis PR w Sowie](https://github.com/sowalang/sowa/blob/main/docs/pull-requests.md).

Wersja to tag `vX.Y.Z`. Wydanego tagu się nie przesuwa: programy mają w `sowa.toml` hash plików i odrzucą inną treść. Poprawka to zawsze nowa wersja.

## Licencja

[MIT](LICENSE)
