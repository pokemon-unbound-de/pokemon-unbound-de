// Szenen wechseln
const szene = document.getElementById("szene"), szenentext = document.getElementById("szenentext");
const knoepfe = [...document.querySelectorAll(".liste button")];
knoepfe.forEach((k, i) => {
  k.addEventListener("click", () => {
    knoepfe.forEach(b => b.setAttribute("aria-pressed", String(b === k)));
    szene.src = "bilder/" + k.dataset.bild + ".png";
    szene.alt = k.dataset.alt;
    szenentext.textContent = k.dataset.text;
  });
  k.addEventListener("keydown", e => {
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const n = knoepfe[(i + d + knoepfe.length) % knoepfe.length];
    n.focus(); n.click();
  });
});

// Satz in Spielpixeln messen: 1 Gevierteinheit der Schrift = 16 Pixel im Spiel
const BREITE = 208, satz = document.getElementById("satz"), urteil = document.getElementById("urteil");
const zeilen = [document.getElementById("z1"), document.getElementById("z2")];
const stift = document.createElement("canvas").getContext("2d");
const messen = t => { stift.font = "160px Borrius"; return Math.round(stift.measureText(t).width / 10); };
function pruefen() {
  const t = satz.value.split("\n");
  let meldung = "";
  zeilen.forEach((z, i) => {
    const b = messen(t[i] || "");
    z.textContent = t[i] || "";
    z.classList.toggle("zu", b > BREITE);
    if (b > BREITE) meldung += `Zeile ${i + 1} ist ${b - BREITE} Pixel zu lang. `;
  });
  if (t.length > 2) meldung += "Mehr als zwei Zeilen passen nicht auf einmal ins Fenster.";
  urteil.textContent = meldung || `Passt! ${zeilen.map(z => messen(z.textContent)).filter(Boolean).join(" und ")} von ${BREITE} Pixeln.`;
}
satz.addEventListener("input", pruefen);
document.fonts.load("160px Borrius").then(pruefen);
