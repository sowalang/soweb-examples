// Miernik do pokazu: skąd przyszła ostatnia zmiana i ile trwała.
const meter = document.getElementById("meter");
document.querySelector("[data-screen]").addEventListener("soweb", ({ detail: { server, ms } }) => {
  meter.dataset.from = server ? "server" : "browser";
  meter.textContent = `${server ? "Serwer" : "Przeglądarka"}: ${ms.toLocaleString("pl", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} ms`;
});
