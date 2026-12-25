const ui = {
  version: document.getElementById('version'),
  unboundVersion: document.getElementById('unbound-version'),
  releaseLink: document.getElementById('release-link'),
  status: document.getElementById('status'),
  statusDot: document.getElementById('status-dot'),
  verifyLine: document.getElementById('verify-line'),
  fileLabel: document.getElementById('file-label'),
  fileSubtitle: document.getElementById('file-subtitle'),
  fileInput: document.getElementById('rom-patcher-input-file-rom'),
  apply: document.getElementById('rom-patcher-button-apply'),
  hilfe: document.getElementById('hilfe'),
  hilfeTitel: document.getElementById('hilfe-titel'),
  hilfeText: document.getElementById('hilfe-text'),
  hilfeMail: document.getElementById('hilfe-mail'),
  hilfeAktion: document.getElementById('hilfe-aktion'),
  hilfePruefsumme: document.getElementById('hilfe-pruefsumme'),
  ziel: document.getElementById('ziel'),
  portVersion: document.getElementById('port-version'),
  portVersionHinweis: document.getElementById('port-version-hinweis'),
  portHinweis: document.getElementById('port-hinweis'),
  feldHinweis: document.getElementById('field-hint'),
  basisHinweis: document.getElementById('footnote-basis'),
  libFehler: document.getElementById('rom-patcher-row-error-message'),
  formatWahl: document.getElementById('format-wahl'),
  ciaPanel: document.getElementById('cia-panel'),
  ciaDownload: document.getElementById('cia-download'),
  ciaTidInfo: document.getElementById('cia-tid-info'),
  ciaQrStatus: document.getElementById('cia-qr-status'),
  ciaQrCode: document.getElementById('cia-qr-code'),
  ciaQrUrl: document.getElementById('cia-qr-url'),
  ciaHelperBox: document.getElementById('cia-helper-box')
};
const QR_HELPER_BASE = 'http://127.0.0.1:18765';
const CIA_TEMPLATE_URL = 'assets/3ds/cia_template.bin?v=4';
const HILFE_ADRESSE = 'neviocore@pokemonunboundde.studio';
const GITHUB_FRIST_MS = 5000;   // Frist für den GitHub-Abgleich beim Start (28.11.)
// Gründe ohne exakte Prüfsumme: dafür nur Größenklasse und Spielcode-Familie zählen, keine Prüfsumme (25.11.: keine fremden Hashes)
const LERN_GRUENDE = ['unbekannt', 'keine_gba', 'anderes_spiel', 'firered_veraendert', 'firered_sprache', 'unbound2x', 'kopf_kaputt'];

function setStatus(message, kind = 'idle') {
  ui.status.textContent = message;
  ui.statusDot.dataset.kind = kind;
  ui.verifyLine.dataset.kind = kind;
}

const pendingEvents = [];
let fehlerGezaehlt = false;
const FEHLER_KEY = 'patch-letzter-fehler';     // Tab-Sitzung: „Erfolg nach Fehlschlag“ zählen, auch nach Neuladen

function fehlerMerken(grund) {
  try { sessionStorage.setItem(FEHLER_KEY, grund); } catch (_) { /* Zählung ist optional */ }
}

function fehlerAbholen() {
  try {
    const grund = sessionStorage.getItem(FEHLER_KEY);
    sessionStorage.removeItem(FEHLER_KEY);
    return grund;
  } catch (_) { return null; }
}

function trackEvent(name, version = '') {
  const path = version ? `${name}-${version}` : name;
  const event = { path, title: path, event: true, no_session: true, referrer: '' };
  if (window.goatcounter?.count) window.goatcounter.count(event);
  else pendingEvents.push(event);
}

window.flushGoatEvents = function () {
  if (!window.goatcounter?.count) return;
  for (const event of pendingEvents.splice(0)) window.goatcounter.count(event);
};

function hilfeZeigen(info) {
  ui.hilfeTitel.textContent = info.titel;
  ui.hilfeText.textContent = info.satz ? `${info.satz} ${info.text || ''}`.trim() : info.text;
  ui.hilfeMail.href = RomErkennung.hilfeMail(HILFE_ADRESSE, info);
  ui.hilfeAktion.hidden = true;                  // nur fehlerZeigen blendet den Knopf bei Bedarf ein
  ui.hilfePruefsumme.hidden = true;
  ui.hilfe.hidden = false;
  // Unsere Erklärung ersetzt die technische Bibliothekszeile („Prüfsumme der Input-ROM stimmt nicht überein“), 27.11.
  ui.libFehler.hidden = true;
}

function hilfeVerbergen() {
  ui.hilfe.hidden = true;
  ui.libFehler.hidden = false;                   // Bibliotheksmeldung (z. B. „Fehler beim Entpacken“) wieder zeigen
}

async function start() {
  try {
    const response = await fetch('release.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`Release-Manifest: HTTP ${response.status}`);
    const release = await response.json();
    if (!/^v\d+\.\d+(?:\.\d+){0,2}$/.test(release.version) || !/^\d+(?:\.\d+){2,3}$/.test(release.unboundVersion) || !/^[a-f0-9]{32}$/.test(release.baseMd5)) {
      throw new Error('Release-Manifest ungültig');
    }
    const kennungen = await fetch('rom_kennungen.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
    ui.version.textContent = release.version;
    ui.unboundVersion.textContent = release.unboundVersion;
    ui.releaseLink.href = release.releaseUrl;
    // Abgleich mit GitHub nur als Wache gegen einen neueren Release. Ist die API nicht erreichbar (Rate-Limit 60/h je IP,
    // Schul-/Firmennetz, Blocker), läuft der Patcher mit release.json weiter: Das Ergebnis prüft onpatch ohnehin per MD5.
    // Nur ein belegt anderer Tag sperrt (27.11., Spieler-Prüfung: vorher sperrte jeder API-Fehler die ganze Seite).
    // Frist (28.11.): Ein hängender Request oder Antwortkörper darf den Start nicht aufhalten. Der AbortController
    // bricht fetch und json() gemeinsam nach GITHUB_FRIST_MS ab; dann gilt wie bei jedem API-Fehler release.json.
    let latest = null;
    const abbruch = new AbortController();
    const frist = setTimeout(() => abbruch.abort(), GITHUB_FRIST_MS);
    try {
      const latestResponse = await fetch('https://api.github.com/repos/pokemon-unbound-de/pokemon-unbound-de/releases/latest', { cache: 'no-store', signal: abbruch.signal });
      if (latestResponse.ok) latest = await latestResponse.json();
      else console.warn(`Patch-Seite: GitHub-Release nicht prüfbar (HTTP ${latestResponse.status}), weiter mit release.json`);
    } catch (_) {
      console.warn(abbruch.signal.aborted ? `Patch-Seite: GitHub-Release nicht prüfbar (keine Antwort in ${GITHUB_FRIST_MS} ms), weiter mit release.json`
        : 'Patch-Seite: GitHub-Release nicht prüfbar (Netz), weiter mit release.json');
    } finally { clearTimeout(frist); }
    if (latest && latest.tag_name && latest.tag_name !== release.version) {
      throw new Error(`Neuer Release ${latest.tag_name} erkannt. Patch wird aktualisiert; bitte später erneut laden.`);
    }
    const outputName = `Pokemon_Unbound_${release.unboundVersion}_DE_${release.version}`;
    const patchFireRed = {
      file: `${release.patch}?sha=${release.patchSha256.slice(0, 12)}`,
      name: `Pokémon Unbound DE ${release.version} (von FireRed USA Rev 0)`,
      inputMd5: release.baseMd5,
      inputCrc32: parseInt(release.baseCrc32, 16),
      outputName
    };
    const patchUnbound = release.unboundPatch ? {
      file: `${release.unboundPatch}?sha=${release.unboundPatchSha256.slice(0, 12)}`,
      name: `Pokémon Unbound DE ${release.version} (von Unbound EN 1.0.1)`,
      inputMd5: release.unboundBaseMd5,
      inputCrc32: parseInt(release.unboundBaseCrc32, 16),
      outputName
    } : null;
    // Port (Unbound 2.1.1.1 DE): nur wenn release.port.enabled === true und der Block vollständig ist
    // Versionswahl (03.12.): port.* ist die empfohlene Version (Standard), port.weitere[] sind ältere Versionen aus ihrem
    // eigenen Release (z. B. v2.0.0 für Online auf linkcable.app). Jede Version bringt eigene Patches und eigene Ziel-MD5.
    const portHaupt = RomErkennung.portBereit(release) ? release.port : null;
    const portVarianten = portHaupt ? [Object.assign({}, portHaupt, { label: 'empfohlen' })] : [];
    for (const weitere of (portHaupt && Array.isArray(portHaupt.weitere) ? portHaupt.weitere : [])) {
      const variante = Object.assign({}, portHaupt, weitere, { enabled: true });
      // gleiche Tag-Regel wie sync_release.py (PORT_TAG ohne port-beta), sonst fiele z. B. port-v2.0.0-hotfix hier still heraus
      if (/^port-v\d+(?:\.\d+){2,3}(?:-[A-Za-z0-9._]+)*$/.test(weitere.tag || '') && typeof weitere.label === 'string'
          && RomErkennung.portBereit({ port: variante })) portVarianten.push(variante);
      else console.warn(`Patch-Seite: Version für 2.x ${weitere.tag || '?'} unvollständig, nicht angeboten`);
    }
    let port = portVarianten[0] || null;
    // Basis-Satz nennt die gewählte Version für 2.x (sonst stand bei v2.0.0 „passend: … v2.0.1“)
    const mitGewaehltemPort = () => port ? Object.assign({}, release, { port }) : release;
    function portPatchesFuer(p) {
      const portName = `Pokemon_Unbound_2.1.1.1_DE_Port-${p.version}`;
      return {
        port_firered: {
          file: `${p.fireredPatch}?sha=${p.fireredPatchSha256.slice(0, 12)}`,
          name: `Pokémon Unbound DE v${p.version} (von FireRed USA Rev 0)`,
          inputMd5: release.baseMd5,
          inputCrc32: parseInt(release.baseCrc32, 16),
          outputName: portName
        },
        port_unbound: {
          file: `${p.unboundPatch}?sha=${p.unboundPatchSha256.slice(0, 12)}`,
          name: `Pokémon Unbound DE v${p.version} (von Unbound EN 2.1.1.1)`,
          inputMd5: p.baseMd5,
          inputCrc32: parseInt(p.baseCrc32, 16),
          outputName: portName
        }
      };
    }
    // EN-Speicherfix (28.11. 12:58 P3): Unbound EN bleibt englisch, bekommt nur den Speicherfix. Feature-Flag, Standard AUS.
    const savefix = RomErkennung.enSavefixBereit(release) ? release.enSavefix : null;
    const SAVEFIX_EN = { unbound101: '1.0.1', port: '2.1.1.1' };
    const savefixPatch = w => savefix ? {
      file: `${savefix.wege[w].patch}?sha=${savefix.wege[w].patchSha256.slice(0, 12)}`,
      name: `Speicherfix ${savefix.tag} für Unbound EN ${SAVEFIX_EN[w]} (bleibt englisch)`,
      inputMd5: savefix.wege[w].baseMd5,
      inputCrc32: parseInt(savefix.wege[w].baseCrc32, 16),
      outputName: `Pokemon_Unbound_${SAVEFIX_EN[w]}_EN_${savefix.tag}`
    } : null;
    const PATCHES = Object.assign({ firered: patchFireRed, unbound: patchUnbound, port_firered: null, port_unbound: null,
      savefix_101: savefixPatch('unbound101'), savefix_port: savefixPatch('port') },
      port ? portPatchesFuer(port) : {});
    const ERKANNT = { firered: 'FireRed Rev 0 erkannt', unbound: 'Unbound EN 1.0.1 erkannt', port_firered: 'FireRed Rev 0 erkannt', port_unbound: 'Unbound EN 2.1.1.1 erkannt',
      savefix_101: 'Unbound EN 1.0.1 erkannt', savefix_port: 'Unbound EN 2.1.1.1 erkannt' };
    const BASIS_VON_MODUS = { firered: 'firered', port_firered: 'firered', unbound: 'unbound101', port_unbound: 'port',
      savefix_101: 'unbound101', savefix_port: 'port' };
    const istPort = m => m === 'port_firered' || m === 'port_unbound';
    const istSavefix = m => m === 'savefix_101' || m === 'savefix_port';
    const savefixWegVon = m => m === 'savefix_port' ? 'port' : 'unbound101';
    let lauf = null;   // Version für 2.x beim Klick auf „Erstellen“, gilt bis zum Ende des Laufs (Review #85)
    const versionVon = m => istSavefix(m) ? `Speicherfix ${savefix.tag}` : istPort(m) ? `v${lauf ? lauf.version : port.version}` : release.version;
    // Zählname = Release-Tag. statistik.py sucht „patch-erfolg-<tag_name>“.
    const portTagVon = p => p && /^port-[A-Za-z0-9._-]+$/.test(p.tag || '') ? p.tag : (p ? `port-v${p.version}` : '');
    let portTag = portTagVon(port);
    const tagVon = m => istSavefix(m) ? savefix.tag : istPort(m) ? (lauf ? lauf.tag : portTag) : release.version;
    // P161 (30.11.): Fehler, bevor eine Linie gewählt oder erkannt ist, zählen als „ohne_linie“ (nicht mehr als Stable)
    const zielTag = () => ziel === null ? 'ohne_linie' : ziel === 'ensave' && savefix ? savefix.tag : (ziel === 'port' && port ? portTag : release.version);
    // Ein Weg für alle Fehler (Basis und Ergebnis, Review 25.11.): Grund allein (kompatibel) und Grund + aktiver Release-Tag.
    // Form „fehler-<grund>-<tag>“: der Grund hat kein „-“, der Rest ist genau der tag_name (statistik.py ordnet je Release zu).
    function fehlerZaehlen(grund, tag) {
      trackEvent('patch-fehler', grund);
      trackEvent(`fehler-${grund}`, tag);
      fehlerMerken(grund);
    }
    let modus = 'firered';
    let wechsel = false;
    // Auswahl der Person, nur sichtbar wenn der Port freigegeben ist. P161: keine Linie als Standard, die Seite erkennt
    // die ROM und wählt selbst (Unbound 1.0.1 → Stable, 2.1.1.1 → Port); bei FireRed Rev 0 wählt die Person aktiv.
    let ziel = port ? null : 'v101';
    let warteAufLinie = false;   // FireRed Rev 0 erkannt, aber noch keine Linie gewählt: Knopf bleibt aus
    let zielAuto = false;        // Linie hat die Seite aus der ROM gewählt (nicht die Person): gilt nur für diese ROM
    let romGrund = null;     // erkannte Basis der zuletzt gewählten ROM
    let romGeladen = false;
    let zipKaputt = false;   // gewählte ZIP ließ sich nicht entpacken: Knopf bleibt aus, bis eine neue Datei gewählt ist
    let ausgabeFormat = 'gba';
    let ciaBlobUrl = null;
    let ciaDaten = null;
    let ciaDateiname = '';
    let ciaPollTimer = null;
    let ciaTemplateCache = null;

    function ciaPollStoppen() {
      if (ciaPollTimer) {
        clearInterval(ciaPollTimer);
        ciaPollTimer = null;
      }
    }

    function knopfBeschriften() {
      if (ausgabeFormat === 'cia' && !istSavefix(modus)) {
        ui.apply.innerHTML = 'Deutsche 3DS-CIA erstellen <span aria-hidden="true">→</span>';
      } else {
        ui.apply.innerHTML = 'Deutsche ROM erstellen <span aria-hidden="true">→</span>';
      }
    }

    function ciaPanelVerbergen() {
      ciaPollStoppen();
      ui.ciaPanel.hidden = true;
      ui.ciaQrCode.hidden = true;
      ui.ciaQrUrl.hidden = true;
      ui.ciaHelperBox.hidden = true;
    }

    async function ciaTemplateLaden() {
      if (ciaTemplateCache) return ciaTemplateCache;
      const resp = await fetch(CIA_TEMPLATE_URL, { cache: 'force-cache' });
      if (!resp.ok) throw new Error(`CIA-Vorlage nicht erreichbar (HTTP ${resp.status})`);
      ciaTemplateCache = new Uint8Array(await resp.arrayBuffer());
      return ciaTemplateCache;
    }

    async function ciaAnHelferSenden() {
      if (!ciaDaten) return false;
      const abort = new AbortController();
      const t = setTimeout(() => abort.abort(), 1500);
      let statusOk = false;
      try {
        const sr = await fetch(`${QR_HELPER_BASE}/status`, { cache: 'no-store', signal: abort.signal });
        statusOk = sr.ok;
      } catch (_) {
        statusOk = false;
      } finally {
        clearTimeout(t);
      }
      if (!statusOk) {
        ui.ciaQrStatus.textContent = 'Lokaler QR-Helfer läuft noch nicht.';
        ui.ciaQrCode.hidden = true;
        ui.ciaQrUrl.hidden = true;
        ui.ciaHelperBox.hidden = false;
        return false;
      }
      ui.ciaQrStatus.textContent = 'Übertrage CIA lokal an deinen QR-Helfer …';
      ui.ciaHelperBox.hidden = true;
      const ur = await fetch(`${QR_HELPER_BASE}/upload?name=${encodeURIComponent(ciaDateiname)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: ciaDaten
      });
      if (!ur.ok) throw new Error(`QR-Helfer hat Upload abgelehnt (HTTP ${ur.status})`);
      const info = await ur.json();
      if (!info.url) throw new Error('QR-Helfer lieferte keine WLAN-Adresse.');
      ui.ciaQrCode.innerHTML = window.QrGen.toSvg(info.url, 240);
      ui.ciaQrCode.hidden = false;
      ui.ciaQrUrl.textContent = info.url;
      ui.ciaQrUrl.hidden = false;
      ui.ciaQrStatus.textContent = 'Bereit! Auf dem 3DS öffnen: FBI → Remote Install → Scan QR Code';
      ciaPollStoppen();
      return true;
    }

    async function baueUndZeigeCia(romBytes, aktiverModus, zielName) {
      ciaPollStoppen();
      setStatus('Erstelle Nintendo-3DS-CIA lokal im Browser …');
      try {
        if (!window.CiaBuilder || !window.QrGen) {
          throw new Error('3DS-Module wurden nicht geladen. Bitte Seite neu laden.');
        }
        const tplBytes = await ciaTemplateLaden();
        const linie = istPort(aktiverModus) ? 'port' : 'v101';
        const def = window.CiaBuilder.LINE_DEFAULTS[linie];
        const ciaBytes = await window.CiaBuilder.build(
          romBytes,
          tplBytes,
          Object.assign({}, def, { version: versionVon(aktiverModus) })
        );
        ciaDaten = ciaBytes;
        ciaDateiname = `${zielName}.cia`;
        if (ciaBlobUrl) URL.revokeObjectURL(ciaBlobUrl);
        ciaBlobUrl = URL.createObjectURL(new Blob([ciaBytes], { type: 'application/octet-stream' }));
        ui.ciaDownload.href = ciaBlobUrl;
        ui.ciaDownload.download = ciaDateiname;
        ui.ciaTidInfo.textContent = `Title ID ${def.titleIdHex} (${def.productCode}): Updates behalten deinen Spielstand.`;
        ui.ciaPanel.hidden = false;
        setStatus(`Fertig! 3DS-CIA geprüft und bereit (${versionVon(aktiverModus)}, ${(ciaBytes.length / (1024 * 1024)).toFixed(1)} MB).`, 'good');
        trackEvent('patch-erfolg', tagVon(aktiverModus));
        trackEvent('cia-erfolg', tagVon(aktiverModus));
        trackEvent('erfolg-basis', `${BASIS_VON_MODUS[aktiverModus]}-${tagVon(aktiverModus)}`);
        const vorher = fehlerAbholen();
        if (vorher) trackEvent('patch-erfolg-nach-fehler', vorher);
        try {
          const ok = await ciaAnHelferSenden();
          if (!ok) {
            ciaPollTimer = setInterval(() => {
              if (ui.ciaPanel.hidden || !ciaDaten) { ciaPollStoppen(); return; }
              ciaAnHelferSenden().catch(() => {});
            }, 1500);
          }
        } catch (qrErr) {
          ui.ciaQrStatus.textContent = `QR-Helfer-Hinweis: ${qrErr.message}`;
          ui.ciaHelperBox.hidden = false;
        }
      } catch (err) {
        setStatus(`3DS-CIA konnte nicht erstellt werden: ${err.message}`, 'bad');
      }
    }

    if (ui.formatWahl) {
      for (const radio of ui.formatWahl.querySelectorAll('input[name=ausgabe]')) {
        radio.addEventListener('change', () => {
          ausgabeFormat = radio.value === 'cia' ? 'cia' : 'gba';
          if (ausgabeFormat !== 'cia') ciaPanelVerbergen();
          knopfBeschriften();
        });
      }
    }

    if (port) {
      ui.ziel.hidden = false;
      ui.portHinweis.hidden = true;
      ui.feldHinweis.textContent = '.gba · FireRed USA Rev 0, Unbound EN 1.0.1 oder 2.1.1.1';
      ui.basisHinweis.textContent = 'Du brauchst eine eigene legale Sicherung. FireRed (USA) Rev 0 passt für beide Linien. Unbound EN 1.0.1 passt für 1.x und Unbound EN 2.1.1.1 für 2.x. FireRed Rev 1, Feuerrote Edition, BlattGrün und bereits gepatchte deutsche ROMs passen nicht.';
    } else {
      ui.portHinweis.textContent = 'Der Patch für Unbound EN 2.1.1.1 ist hier noch nicht verfügbar. Die passende Basis wird bereits erkannt. Infos zum Start gibt es auf Discord.';
      ui.portHinweis.hidden = false;
    }

    // Auswahl: „Port“ nur bei freigegebenem Port, „Englisch bleiben: nur Speicherfix“ nur bei freigegebenem Speicherfix
    const zielPort = document.getElementById('ziel-port'), zielEnsave = document.getElementById('ziel-ensave');
    if (zielPort) zielPort.hidden = !port;
    if (zielEnsave) zielEnsave.hidden = !savefix;
    if (savefix) ui.ziel.hidden = false;
    // ohne Port steht die Linie fest auf 1.0.1 (ziel = 'v101'): die sichtbare Auswahl zeigt das auch an
    if (savefix && ziel) for (const radio of ui.ziel.querySelectorAll('input[name=ziel]')) radio.checked = radio.value === ziel;
    const mitWahl = !!(port || savefix);

    const directPatch = document.getElementById('bps-direct');
    directPatch.href = patchFireRed.file;
    directPatch.download = `${outputName}.bps`;
    directPatch.hidden = false;
    directPatch.addEventListener('click', () => trackEvent('bps-direkt', tagVon(modus)));

    // welcher Patch passt zu (erkannter Basis, Auswahl)? null = passt nicht
    function modusFuer(grund) {
      // 2.1.1.1 ist auch ohne freigegebenen Port („port_gesperrt“) die Basis des Speicherfixes
      if (ziel === 'ensave') return grund === 'unbound101' ? 'savefix_101' : (grund === 'port' || grund === 'port_gesperrt') ? 'savefix_port' : null;
      if (grund === 'port') return 'port_unbound';
      if (grund === 'firered') return ziel === 'port' ? 'port_firered' : 'firered';
      if (grund === 'unbound101') return ziel === 'port' || !patchUnbound ? null : 'unbound';
      return null;
    }

    // Linie verwechselt (25.11.): der Satz nennt, was die ROM ist und welche Version dazu passt
    function falscheBasis() {
      if (ziel === 'ensave' && romGrund === 'firered') {
        return { grund: 'savefix_falsche_basis', satz: RomErkennung.basisSatz({ grund: 'firered' }, release),
          titel: 'Der Speicherfix braucht eine englische Unbound-ROM', untertitel: 'FireRed Rev 0 erkannt',
          text: 'Den Speicherfix gibt es für Unbound EN 1.0.1 und Unbound EN 2.1.1.1. Mit FireRed (USA) Rev 0 wähle oben eine deutsche Version.' };
      }
      if (romGrund === 'unbound101' && ziel === 'port') {
        return { grund: 'port_falsche_basis', satz: RomErkennung.basisSatz({ grund: 'unbound101' }, release),
          titel: 'Falsche Linie: diese ROM passt zu Linie 1.x (Unbound 1.0.1), nicht zu Linie 2.x', untertitel: 'Unbound EN 1.0.1 erkannt',
          text: 'Linie 2.x läuft auf Unbound EN 2.1.1.1 oder auf FireRed (USA) Rev 0. Wähle oben „Linie 1.x (Unbound 1.0.1)“, dann passt deine ROM.' };
      }
      if (romGrund === 'port' && ziel === 'v101') {
        return { grund: 'v101_falsche_basis', satz: RomErkennung.basisSatz({ grund: 'port' }, release),
          titel: 'Falsche Linie: diese ROM passt nur zu Linie 2.x (Unbound 2.1.1.1)', untertitel: 'Unbound EN 2.1.1.1 erkannt',
          text: 'Wähle oben „Linie 2.x (Unbound 2.1.1.1)“, dann passt deine ROM. Für Linie 1.x (Unbound 1.0.1) brauchst du FireRed (USA) Rev 0 oder Unbound EN 1.0.1.' };
      }
      return null;
    }

    // GOLD-Liste Nr. 1: erwartete Quell-CRC32 aus dem BPS neben der CRC32 der gewählten Datei (nur Anzeige, nichts wird gesendet).
    // Der gerade geladene Patch wird aus dem Browser-Cache gelesen (Rom Patcher hat ihn eben geholt), seine Fußzeile ist die Quelle.
    // Die übrigen Wege kommen aus release.json; der Deploy (sync_release.py, verify_bps) bricht ab, wenn sie nicht zur BPS-Fußzeile passen.
    const WEG_VON_MODUS = { firered: 'firered', port_firered: 'firered', unbound: 'unbound', port_unbound: 'port',
      savefix_101: 'unbound', savefix_port: 'port' };
    const WEG_NAME = { firered: 'FireRed Rev 0', unbound: 'Unbound EN 1.0.1', port: 'Unbound EN 2.1.1.1' };
    const quellCrc = { firered: release.baseCrc32, unbound: patchUnbound ? release.unboundBaseCrc32 : null, port: port ? port.baseCrc32 : null };
    const ausBps = {};
    let pruefLauf = 0;

    function pruefsummeZeigen(eigenCrc, md5) {
      const erwartet = Object.keys(WEG_NAME).filter(w => quellCrc[w]).map(w => `${WEG_NAME[w]} ${quellCrc[w]}`);
      ui.hilfePruefsumme.textContent = `Deine Datei: CRC32 ${eigenCrc || '–'} · MD5 ${md5.slice(0, 8)}… · Erwartet laut Patch (CRC32): ${erwartet.join(' · ')}`;
      ui.hilfePruefsumme.hidden = false;
    }

    async function bpsQuelleLesen(m) {
      const weg = WEG_VON_MODUS[m];
      if (!PATCHES[m] || ausBps[weg]) return false;
      try {
        const antwort = await fetch(PATCHES[m].file, { cache: 'force-cache' });
        if (!antwort.ok) return false;
        const crc = RomErkennung.bpsQuellCrc(new Uint8Array(await antwort.arrayBuffer()));
        if (!crc) return false;
        if (crc !== quellCrc[weg]) console.warn(`Patch-Seite: Quell-CRC32 im BPS ${crc}, in release.json ${quellCrc[weg]}`);
        quellCrc[weg] = crc;
        ausBps[weg] = true;
        return true;
      } catch (_) { return false; }
    }

    function fehlerZeigen(info, md5, eigenCrc = '') {
      ui.fileSubtitle.textContent = info.untertitel || 'Nicht unterstützte ROM';
      setStatus(info.titel || 'Falsche Basis.', 'bad');
      hilfeZeigen(Object.assign({ md5, crc32: eigenCrc, version: release.version, browser: navigator.userAgent }, info));
      ui.hilfeAktion.hidden = !(port && info.aktion === 'zur_port_beta' && ziel !== 'port');
      if (md5) {
        pruefsummeZeigen(eigenCrc, md5);
        const lauf = ++pruefLauf;
        bpsQuelleLesen(modus).then(neu => {
          if (neu && lauf === pruefLauf && !ui.hilfe.hidden) pruefsummeZeigen(eigenCrc, md5);
        });
      }
    }

    function patchWaehlen(neu) {
      RomPatcherWeb.setEmbededPatches(PATCHES[neu]);   // wirft, solange noch ein Patch lädt
      wechsel = romGeladen;                            // nach Patchwechsel: Bibliothek schaltet nur nach CRC-Lauf frei
      modus = neu;
      if (romGeladen) setStatus('Passender Patch wird geladen …');
      directPatch.href = PATCHES[modus].file;
      directPatch.download = `${PATCHES[modus].outputName}.bps`;
      bpsBeschriften();
      knopfBeschriften();
    }

    // 27.11. (Spieler-Prüfung): Der Direkt-Download nennt, für welche Basis der BPS ist (vorher immer nur „BPS-Patch“,
    // Unbound-1.0.1-Nutzer luden den FireRed-Patch und er schlug im Emulator fehl).
    function bpsBeschriften() {
      // Ohne eindeutige Linie oder bei unpassender ROM keinen veralteten Direktlink zeigen.
      directPatch.hidden = ziel === null || (ziel === 'port') !== istPort(modus)
        || (ziel === 'ensave') !== istSavefix(modus);
      directPatch.textContent = `Nur BPS-Patch direkt herunterladen (für ${WEG_NAME[WEG_VON_MODUS[modus]]}${istPort(modus) ? ', v' + port.version : istSavefix(modus) ? '' : ', ' + release.version})`;
    }
    bpsBeschriften();

    // Kopfzeile und Release-Link folgen auch der automatischen Auswahl und einem abgelehnten Wechsel.
    function kopfAktualisieren() {
      const beide = ziel === null && port;
      const zweite = ziel === 'port' && port;
      const releases = 'https://github.com/pokemon-unbound-de/pokemon-unbound-de/releases';
      ui.version.textContent = beide ? release.version + ' / v' + port.version
        : zweite ? 'v' + port.version : release.version;
      ui.unboundVersion.textContent = beide ? release.unboundVersion + ' oder 2.1.1.1'
        : zweite ? '2.1.1.1' : release.unboundVersion;
      ui.releaseLink.href = beide ? releases : zweite ? releases + '/tag/' + encodeURIComponent(portTag) : release.releaseUrl;
      if (port && ziel !== 'ensave') {
        const basis = 'FireRed USA Rev 0 oder Unbound EN ' + ui.unboundVersion.textContent;
        ui.feldHinweis.textContent = '.gba · ' + basis;
        if (!romGeladen) ui.fileSubtitle.textContent = basis;
      }
      bpsBeschriften();
    }
    kopfAktualisieren();

    function zielSetzen(neu) {
      ziel = neu;
      kopfAktualisieren();
      for (const radio of ui.ziel.querySelectorAll('input[name=ziel]')) radio.checked = radio.value === neu;
      // Untertitel im Dateifeld folgt der Auswahl, solange noch keine ROM gewählt ist (vorher blieb „… Unbound EN 1.0.1“ beim Port stehen)
      if (!romGeladen) {
        ui.fileSubtitle.textContent = neu === null ? 'FireRed USA Rev 0 oder Unbound EN ' + ui.unboundVersion.textContent
          : neu === 'port' ? 'FireRed (USA) Rev 0 oder Unbound EN 2.1.1.1'
          : neu === 'ensave' ? 'Unbound EN 1.0.1 oder Unbound EN 2.1.1.1'   // Speicherfix nur für die englischen ROMs
          : 'FireRed (USA) Rev 0 oder Unbound EN 1.0.1';
      }
      const versionWahl = neu === 'port' && portVarianten.length > 1;   // Version für 2.x nur zeigen, wenn der Port gewählt ist
      ui.portVersion.hidden = !versionWahl;
      ui.portVersionHinweis.hidden = !versionWahl;
    }

    // Version für 2.x umschalten: Patch (beide Wege) und Ziel-MD5 folgen der Wahl. Ist schon ein Port-Patch geladen, wird er
    // wie beim Linienwechsel neu geladen; die Bibliothek prüft die ROM dann erneut, erst danach ist der Knopf frei.
    // Während ein Patch läuft, gilt die Version vom Klick (Review #85): Ergebnisprüfung und Zählung nutzen diesen Stand,
    // die Versionswahl ist so lange gesperrt. Die Bibliothek gibt den Knopf nach dem Lauf (oder Fehler) wieder frei.
    function portWahlSperren(an) {
      for (const radio of ui.portVersion.querySelectorAll('input')) radio.disabled = an;
    }
    ui.apply.addEventListener('click', () => {
      lauf = { outputMd5: port ? port.outputMd5 : null, version: port ? port.version : null, tag: portTag };
      portWahlSperren(true);
      setTimeout(() => { if (lauf && !ui.apply.disabled) { lauf = null; portWahlSperren(false); } }, 0);  // Lauf nicht gestartet
    }, true);

    function portVersionGeaendert(index) {
      const neu = portVarianten[index];
      if (!neu || neu === port || lauf) return;
      const vorher = port;
      port = neu;
      portTag = portTagVon(port);
      kopfAktualisieren();
      Object.assign(PATCHES, portPatchesFuer(port));
      if (!istPort(modus)) return;
      hilfeVerbergen();
      try {
        patchWaehlen(modus);
      } catch (_) {
        port = vorher;
        portTag = portTagVon(port);
        kopfAktualisieren();
        Object.assign(PATCHES, portPatchesFuer(port));
        for (const radio of ui.portVersion.querySelectorAll('input')) radio.checked = portVarianten[+radio.value] === port;
        setStatus('Der Patch lädt noch. Bitte kurz warten und dann erneut wählen.', 'bad');
      }
    }

    function zielGeaendert(neu) {
      if (!mitWahl || neu === ziel) return;
      const vorher = ziel;
      const vorherAuto = zielAuto;
      zielSetzen(neu);
      zielAuto = false;                        // aktive Wahl der Person
      hilfeVerbergen();
      const fehler = falscheBasis();
      if (fehler) {
        ui.apply.disabled = true;
        fehlerZeigen(fehler, '');
        return;
      }
      // Review #64: Bei abgeschaltetem Port heisst eine 2.1.1.1-ROM „port_gesperrt“; sie braucht trotzdem den Port-Speicherfix
      const basis = ['firered', 'unbound101', 'port', 'port_gesperrt'].includes(romGrund) ? romGrund : null;
      const zielModus = (basis && modusFuer(basis)) || (ziel === 'ensave' ? 'savefix_101' : ziel === 'port' ? 'port_firered' : 'firered');
      if (warteAufLinie && zielModus === modus) {   // passender Patch ist schon geladen und geprüft: nur freigeben
        warteAufLinie = false;
        ui.apply.disabled = false;
        setStatus(`${RomErkennung.basisSatz({ grund: romGrund }, mitGewaehltemPort())} Bereit zum Patchen (${release.version}).`, 'good');
        return;
      }
      try {
        patchWaehlen(zielModus);
        warteAufLinie = false;                 // erst nach gelungenem Wechsel; scheitert er, bleibt der Knopf aus
      } catch (_) {
        zielSetzen(vorher);
        zielAuto = vorherAuto;
        setStatus('Der Patch lädt noch. Bitte kurz warten und dann erneut wählen.', 'bad');
      }
    }

    if (mitWahl) {
      for (const radio of ui.ziel.querySelectorAll('input[name=ziel]')) {
        radio.addEventListener('change', () => zielGeaendert(radio.value));
      }
    }
    if (port) {
      // Unbound 2.x erkannt: ein Klick wählt oben den Port
      ui.hilfeAktion.addEventListener('click', () => zielGeaendert('port'));
      portVarianten.forEach((variante, index) => {     // Texte aus release.json nur als Text einsetzen
        const label = document.createElement('label');
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'port-version';
        radio.value = String(index);
        radio.checked = index === 0;
        radio.addEventListener('change', () => portVersionGeaendert(index));
        const zusatz = document.createElement('small');
        zusatz.textContent = `(${variante.label})`;
        label.append(radio, ` v${variante.version} `, zusatz);
        ui.portVersion.append(label);
      });
      if (portVarianten.length > 1) {
        ui.portVersionHinweis.textContent = `Empfohlen ist v${portVarianten[0].version}. `
          + portVarianten.slice(1).map(v => `v${v.version} nur ${v.label}`).join(', ') + '.';
      }
    }
    RomPatcherWeb.initialize({
      language: 'de',
      requireValidation: true,
      allowDropFiles: false,
      onloadrom(romFile) {
        fehlerGezaehlt = false;
        warteAufLinie = false;
        if (zielAuto) {                         // automatische Wahl galt nur für die vorige ROM
          zielSetzen(null);
          zielAuto = false;
        }
        romGeladen = true;
        romGrund = null;
        zipKaputt = false;
        hilfeVerbergen();
        ciaPanelVerbergen();
        trackEvent('rom-gewaehlt');
        ui.fileLabel.textContent = romFile.fileName || ui.fileInput.files[0]?.name || 'ROM ausgewählt';
        ui.fileSubtitle.textContent = 'Basis wird geprüft';
        setStatus('Prüfsumme wird berechnet …');
      },
      onvalidaterom(romFile, valid) {
        if (valid) {
          if (wechsel) ui.apply.disabled = false;   // nach Patchwechsel: Bibliothek schaltet nur nach CRC-Lauf frei
          wechsel = false;
          hilfeVerbergen();
          romGrund = BASIS_VON_MODUS[modus];
          ui.fileSubtitle.textContent = ERKANNT[modus];
          if (istSavefix(modus)) {
            const satz = RomErkennung.basisSatz({ grund: modus === 'savefix_port' ? 'savefix_port' : 'savefix_101' }, release);
            setStatus(`${satz} Bereit für den Speicherfix ${savefix.tag}.`, 'good');
            return;
          }
          if (ziel === null) {
            if (romGrund === 'firered') {          // FireRed Rev 0 passt zu beiden Linien: die Person wählt aktiv
              warteAufLinie = true;
              ui.apply.disabled = true;
              setStatus('FireRed (USA) Rev 0 erkannt. Wähle oben die Version: Linie 1.x oder Linie 2.x.');
              return;
            }
            zielSetzen(romGrund === 'port' ? 'port' : 'v101');
            zielAuto = true;
          }
          const satz = RomErkennung.basisSatz({ grund: romGrund }, mitGewaehltemPort());
          setStatus(`${satz} ${istPort(modus) ? `Bereit für v${port.version}.` : `Bereit zum Patchen (${release.version}).`}`, 'good');
          return;
        }
        const md5 = romFile.hashMD5().toLowerCase();
        // Dateiname nur lokal für die Endung (.sav, .bps, .7z …), er wird nicht gezählt oder gesendet
        const dateiname = romFile.fileName || ui.fileInput.files[0]?.name || '';
        const info = RomErkennung.erkenne(md5, romFile.fileSize, romFile._u8array, release, kennungen, dateiname);
        romGrund = info.grund;
        if (info.grund === 'port' && ziel !== 'port' && ziel !== 'ensave') {   // 2.1.1.1 passt nur zum Port (außer Speicherfix)
          zielSetzen('port');
          zielAuto = true;
        }
        // automatisch den passenden Patch nehmen (Unbound EN 1.0.1 / FireRed Rev 0 / Port); höchstens ein Wechsel je ROM
        const gewuenscht = modusFuer(info.grund);
        if (!wechsel && gewuenscht && gewuenscht !== modus) {
          ui.fileSubtitle.textContent = ERKANNT[gewuenscht];
          patchWaehlen(gewuenscht);
          return;
        }
        const fehlerInfo = falscheBasis() || info;               // z. B. Port gewählt, ROM ist Unbound 1.0.1
        if (!fehlerGezaehlt) {
          fehlerZaehlen(fehlerInfo.grund, zielTag());             // nur Grund und Release-Tag, keine Dateidaten
          if (LERN_GRUENDE.includes(info.grund)) {                // nur Größenklasse + Spielcode-Familie, KEINE Prüfsumme
            trackEvent('rom-unbekannt', RomErkennung.zaehlKennung(romFile.fileSize, romFile._u8array));
          }
          fehlerGezaehlt = true;
        }
        let eigenCrc = '';
        try { eigenCrc = (romFile.hashCRC32() >>> 0).toString(16).padStart(8, '0'); } catch (_) { /* Anzeige ist optional */ }
        fehlerZeigen(fehlerInfo, md5, eigenCrc);
      },
      onpatch(romFile) {
        const hash = romFile.hashMD5().toLowerCase();
        const erwartet = istSavefix(modus) ? savefix.wege[savefixWegVon(modus)].outputMd5
          : istPort(modus) ? (lauf ? lauf.outputMd5 : port.outputMd5) : release.outputMd5;
        if (hash !== erwartet) {
          fehlerZaehlen('ergebnis', tagVon(modus));
          const info = { grund: 'ergebnis', titel: 'Ergebnis weicht ab',
            text: 'Die erzeugte ROM hat nicht die erwartete Prüfsumme. Es wurde nichts heruntergeladen.' };
          setStatus('Ergebnis weicht von der erwarteten Prüfsumme ab. Kein Download.', 'bad');
          hilfeZeigen(Object.assign({ md5: hash, version: versionVon(modus), browser: navigator.userAgent }, info));
          throw new Error('Patch-Check fehlgeschlagen');
        }
        setStatus(`Fertig. Ergebnis geprüft (${versionVon(modus)}).`, 'good');
        if (ausgabeFormat === 'cia' && !istSavefix(modus)) {
          const romCopy = new Uint8Array(romFile._u8array);
          const zielName = PATCHES[modus].outputName;
          const aktiverModus = modus;
          romFile.save = () => {};
          setTimeout(() => { baueUndZeigeCia(romCopy, aktiverModus, zielName); }, 0);
        }
      },
      ondownloadstart() {
        if (ausgabeFormat === 'cia' && !istSavefix(modus)) return;
        trackEvent('patch-erfolg', tagVon(modus));             // Linie folgt aus dem Tag (port-v… = Port)
        // Basis-ROM je Erfolg (26.11.): „erfolg-basis-<firered|unbound101|port>-<tag>“. Nur die Art der Basis, keine
        // Prüfsumme; der Name beginnt nicht mit „patch-erfolg“, damit statistik.py Erfolge nicht doppelt zählt.
        trackEvent('erfolg-basis', `${BASIS_VON_MODUS[modus]}-${tagVon(modus)}`);
        const vorher = fehlerAbholen();
        if (vorher) trackEvent('patch-erfolg-nach-fehler', vorher);
      }
    }, patchFireRed);
    // 27.11. (Spieler-Prüfung): Ein ZIP, das sich nicht entpacken lässt, ruft keinen unserer Haken auf. Die Bibliothek
    // schrieb nur „Fehler beim Entpacken“ und gab den Knopf frei; ein Klick zeigte englisch „Invalid input ROM checksum“.
    new MutationObserver(() => {
      if (/Entpacken|unzip/i.test(document.getElementById('rom-patcher-error-message').textContent)) {
        zipKaputt = true;
        ui.apply.disabled = true;
        ui.fileSubtitle.textContent = 'ZIP lässt sich nicht öffnen';
        setStatus('Diese ZIP-Datei lässt sich nicht öffnen. Bitte entpacke sie zuerst und wähle dann die .gba-Datei.', 'bad');
      }
    }).observe(document.getElementById('rom-patcher-error-message'), { childList: true, characterData: true, subtree: true });
    // Review #62: Ein Wechsel Stable/Port lädt den Patch neu, die Bibliothek ruft dann enableAll() und gibt den Knopf frei,
    // obwohl die kaputte ZIP noch gewählt ist. Solange zipKaputt gilt, bleibt er aus.
    new MutationObserver(() => {
      if ((zipKaputt || warteAufLinie) && !ui.apply.disabled) ui.apply.disabled = true;
      // Knopf wieder frei = Lauf beendet (enableAll nach Ergebnis oder Fehler; Beobachter laufen nach onpatch/ondownloadstart)
      if (lauf && !ui.apply.disabled) { lauf = null; portWahlSperren(false); }
    }).observe(ui.apply, { attributes: true, attributeFilter: ['disabled'] });
    setStatus(port ? 'Bereit. Bitte die passende .gba-Datei auswählen.'
      : 'Bereit. Bitte FireRed (USA) Rev 0 oder Unbound EN 1.0.1 wählen.');
  } catch (error) {
    setStatus(`Patcher nicht bereit: ${error.message}`, 'bad');
    ui.apply.disabled = true;
  }
}

window.addEventListener('load', start);
