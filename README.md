# soweb-examples

Programy w języku [Sowa](https://github.com/sowalang/sowa), które używają frameworka webowego [soweb](https://github.com/sowalang/soweb). Każdy katalog to osobny program z własnym README.

- [clients/](clients/): lista klientów w PostgreSQL. Te same akcje może zaproponować AI przez MCP, a człowiek zatwierdza je na stronie.
- [invoice_form/](invoice_form/): faktury w PostgreSQL: formularz z podpowiedziami i zakładkami, numery, lista i PDF. Każdy widzi tylko faktury swojej firmy. Ekran liczą te same funkcje na serwerze i w przeglądarce.

## Uruchomienie

Potrzebny jest [kompilator Sowy](https://github.com/sowalang/sowa/blob/main/compiler/README.md). Polecenia uruchamia się w głównym katalogu repozytorium, a nazwa programu stoi na końcu:

```sh
sowa check clients
sowa test clients
```

Co jeszcze jest potrzebne, np. baza danych, mówi README programu.

## Nowy przykład

Zrób katalog z projektem w Sowie, dodaj framework i dopisz program do listy wyżej:

```sh
sowa add https://github.com/sowalang/soweb nowy_przyklad
```

Pliki nazwij tak, jak mówi [Gdzie co leży](https://github.com/sowalang/soweb#gdzie-co-leży) w soweb. Wzorem jest [invoice_form/](invoice_form/).

Jak opisać PR, mówi [Opis PR w Sowie](https://github.com/sowalang/sowa/blob/main/docs/pull-requests.md).

## Licencja

[MIT](LICENSE)
