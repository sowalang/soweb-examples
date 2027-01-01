// Część soweb działająca w przeglądarce. Nie wie nic o fakturach: woła `change` i `show` z programu w Sowie
// (app.js robi `sowa build --target js`), a gdy `change` odpowie AskServer, zadaje to samo pytanie serwerowi.
// Bez tego pliku formularz też działa, tylko każda zmiana wczytuje stronę od nowa.
import { change, show } from "/app.js";

const root = document.getElementById("screen");
// Ostatni ekran z serwera. Własnego stanu przeglądarka nie ma: reszta jest w polach formularza.
let screen = JSON.parse(root.dataset.screen);
let asking;
let saving;
root.dataset.live = "";

async function go(query, { typing, push } = {}) {
  asking?.abort();
  const start = performance.now();
  const url = query ? `?${query}` : location.pathname;
  const next = change(screen, query);
  let html;
  if (next === "AskServer") {
    asking = new AbortController();
    const { signal } = asking;
    const busy = setTimeout(() => root.setAttribute("aria-busy", "true"), 150);
    signal.addEventListener("abort", () => clearTimeout(busy));
    try {
      const answer = await fetch(url, { signal });
      if (!answer.ok) throw new Error(answer.statusText);
      const page = new DOMParser().parseFromString(await answer.text(), "text/html").getElementById("screen");
      screen = JSON.parse(page.dataset.screen);
      html = page.innerHTML;
    } catch (e) {
      // Nowsze pytanie przerwało to. Przy prawdziwym błędzie pokaże go zwykłe wczytanie strony.
      if (!signal.aborted) location.assign(url);
      return;
    }
    // Następna litera mogła przyjść, gdy odpowiedź już była, ale jeszcze się czytała.
    if (signal.aborted) return;
    clearTimeout(busy);
    root.removeAttribute("aria-busy");
  } else {
    root.removeAttribute("aria-busy");
    html = show(next);
  }
  patch(html, typing);
  clearTimeout(saving);
  if (push) history.pushState(null, "", url);
  else if (push === false) saving = setTimeout(() => history.replaceState(null, "", url), 300);
  root.dispatchEvent(new CustomEvent("soweb", { detail: { server: next === "AskServer", ms: performance.now() - start } }));
}

const fields = (form, button) => new URLSearchParams(new FormData(form, button)).toString();

document.addEventListener("input", (e) => {
  if (!e.target.form || e.isComposing) return;
  active = e.target.value && isCombo(e.target) ? 0 : -1;
  open(e.target, true);
  go(fields(e.target.form), { typing: e.target, push: false });
});
document.addEventListener("submit", (e) => {
  if (e.submitter?.formMethod === "post") return;
  e.preventDefault();
  active = -1;
  open(document.activeElement, false);
  go(fields(e.target, e.submitter), { push: true });
});
addEventListener("popstate", () => go(location.search.slice(1)));
// Ktoś zdążył coś wpisać, zanim wczytał się ten plik.
const early = [...root.querySelectorAll("input")].find((x) => x.form && x.type !== "radio" && x.value !== x.defaultValue);
if (early) queueMicrotask(() => early.dispatchEvent(new InputEvent("input", { bubbles: true })));

// ---------- nowa treść strony ----------

// Zmienia tylko to, co jest inne, więc fokus, kursor i przewinięcie zostają.
function patch(html, typing) {
  const template = document.createElement("template");
  template.innerHTML = html;
  const focused = document.activeElement;
  const added = [];
  children(root, template.content, { typing, added });
  const lost = focused !== document.body && !focused.isConnected;
  const auto = (parent) => [...parent.querySelectorAll("[autofocus]")].find((x) => x.checkVisibility() && !x.disabled);
  const target = added.map(auto).find(Boolean) ?? (lost || !focused.checkVisibility() ? auto(root) : null);
  target?.focus();
  if (target?.value) target.select?.();
  mark();
}

function children(old, next, how) {
  const ids = new Set([...next.children].map((x) => x.id));
  for (const x of [...old.children]) if (x.id && !ids.has(x.id)) x.remove();
  let here = old.firstChild;
  for (const n of [...next.childNodes]) {
    const same = n.id ? [...old.children].find((x) => x.id === n.id) : here && !here.id && here.nodeName === n.nodeName && here;
    if (!same) {
      old.insertBefore(n, here);
      if (n.nodeType === 1) how.added.push(n);
      continue;
    }
    if (same === here) here = here.nextSibling;
    else old.insertBefore(same, here);
    if (same.nodeType !== 1) {
      if (same.data !== n.data) same.data = n.data;
    } else if (!same.isEqualNode(n) || same.localName === "input" || same.querySelector("input")) {
      element(same, n, how);
    }
  }
  while (here) {
    const after = here.nextSibling;
    here.remove();
    here = after;
  }
}

function element(old, next, how) {
  const keep = (name) => name.startsWith("aria-") && old === document.activeElement && isCombo(old);
  for (const { name } of [...old.attributes]) if (!next.hasAttribute(name) && !keep(name)) old.removeAttribute(name);
  for (const { name, value } of next.attributes) if (old.getAttribute(name) !== value && !keep(name)) old.setAttribute(name, value);
  if (old.type === "radio" || old.type === "checkbox") old.checked = next.hasAttribute("checked");
  else if (old.localName === "input" && old !== how.typing && old.value !== old.defaultValue) old.value = old.defaultValue;
  children(old, next, how);
}

// ---------- klawiatura: listy z podpowiedziami i zakładki ----------

let active = -1;
const isCombo = (x) => x?.role === "combobox";
const options = (combo) => [...document.getElementById(combo.getAttribute("aria-controls")).querySelectorAll("[role=option]")];
const isOpen = (combo) => combo.ariaExpanded === "true";

// Listę, która zasłania resztę strony, otwiera pisanie, kliknięcie albo strzałka.
function open(combo, yes) {
  if (isCombo(combo) && combo.ariaHasPopup) combo.ariaExpanded = String(yes);
}

function mark() {
  const combo = document.activeElement;
  if (!isCombo(combo)) return;
  const all = options(combo);
  active = Math.min(active, all.length - 1);
  all.forEach((x, i) => (x.ariaSelected = String(i === active)));
  if (active < 0) combo.removeAttribute("aria-activedescendant");
  else combo.setAttribute("aria-activedescendant", all[active].id);
  all[active]?.scrollIntoView({ block: "nearest" });
}

document.addEventListener("keydown", (e) => {
  const x = e.target;
  if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
  if (isCombo(x)) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      const count = options(x).length;
      active = isOpen(x) && count ? (active < 0 && step < 0 ? count - 1 : (active + step + count) % count) : 0;
      open(x, true);
      mark();
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (isOpen(x)) options(x)[active]?.click();
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (x.ariaHasPopup && isOpen(x)) open(x, false);
      else if (x.value) {
        x.value = "";
        x.dispatchEvent(new InputEvent("input", { bubbles: true }));
      }
    }
  } else if (x.role === "tab" && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
    const tabs = [...x.parentElement.querySelectorAll("[role=tab]")];
    const tab = tabs[(tabs.indexOf(x) + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
    tab.focus();
    tab.click();
  } else if (e.key === "Enter" && x.dataset.next) {
    e.preventDefault();
    document.getElementById(x.dataset.next)?.focus();
  }
});
// Kliknięcie podpowiedzi nie zabiera fokusu z pola.
document.addEventListener("pointerdown", (e) => {
  if (e.target.closest("[role=option]")) e.preventDefault();
  else open(e.target, true);
});
document.addEventListener("mousedown", (e) => {
  if (e.target.closest("[role=option]")) e.preventDefault();
});
document.addEventListener("focusout", (e) => {
  active = -1;
  open(e.target, false);
});
