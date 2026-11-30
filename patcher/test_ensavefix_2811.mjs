// EN-Speicherfix (I3 28.11. 12:58 P3): Feature-Flag, Wege, Erkennung. Keine ROMs: node patcher/test_ensavefix_2811.mjs
import { createRequire } from 'module';
import { readFileSync } from 'fs';
const require = createRequire(import.meta.url);
const E = require('./rom_erkennung.js');
const echt = JSON.parse(readFileSync(new URL('./release.json', import.meta.url), 'utf8'));

const EN101 = '52192d7e7268245e2e30b7d1a802d33d', EN2111 = '9cad8e771940e7f7094d13911552cef0';
const weg = (md5, crc, aus, datei) => ({ baseMd5: md5, baseCrc32: crc, outputMd5: aus,
  patch: `patches/ensavefix_${datei}.bps`, patchSha256: 'c'.repeat(64) });
const an = { enabled: true, tag: 'en-savefix-v1.0',
  wege: { unbound101: weg(EN101, '95ea47fc', 'a'.repeat(32), 'unbound_101'), port: weg(EN2111, '4b3d4957', 'b'.repeat(32), 'unbound_2111') } };
const basis = { baseMd5: 'e26ee0d44e809351c8ce2d73c7400cdd', unboundBaseMd5: EN101, port: { enabled: false, baseMd5: EN2111 } };
const mit = s => Object.assign({}, basis, { enSavefix: s });

let fehler = 0;
function ist(name, wert, soll) {
  const ok = JSON.stringify(wert) === JSON.stringify(soll);
  if (!ok) fehler++;
  console.log(`${ok ? 'OK  ' : 'FEHL'} ${name}: ${JSON.stringify(wert)}${ok ? '' : ` (soll ${JSON.stringify(soll)})`}`);
}

// Feature-Flag
ist('ausgelieferter Stand: AUS', E.enSavefixBereit(echt), false);
ist('ohne Block: AUS', E.enSavefixBereit(basis), false);
ist('enabled false: AUS', E.enSavefixBereit(mit(Object.assign({}, an, { enabled: false }))), false);
ist('vollständig: AN', E.enSavefixBereit(mit(an)), true);
ist('ein Weg fehlt: AUS', E.enSavefixBereit(mit(Object.assign({}, an, { wege: { unbound101: an.wege.unbound101 } }))), false);
ist('falscher Patchname: AUS', E.enSavefixBereit(mit(Object.assign({}, an, {
  wege: Object.assign({}, an.wege, { port: Object.assign({}, an.wege.port, { patch: 'patches/port_unbound_2111.bps' }) }) }))), false);
ist('falscher Tag: AUS', E.enSavefixBereit(mit(Object.assign({}, an, { tag: 'v1.0.0' }))), false);
ist('Wert "true" als Text: AUS', E.enSavefixBereit(mit(Object.assign({}, an, { enabled: 'true' }))), false);

// Wege
ist('Weg EN 1.0.1', E.savefixWeg(EN101, mit(an)), 'unbound101');
ist('Weg EN 2.1.1.1', E.savefixWeg(EN2111.toUpperCase(), mit(an)), 'port');
ist('Weg FireRed: keiner', E.savefixWeg(basis.baseMd5, mit(an)), null);
ist('Weg bei AUS: keiner', E.savefixWeg(EN101, basis), null);

// Erkennung: ohne Freigabe bleibt alles wie bisher, mit Freigabe wird das Speicherfix-Ergebnis als „schon drin“ erkannt
const kopf = new Uint8Array(0xC0);
'BPRE'.split('').forEach((c, i) => { kopf[0xAC + i] = c.charCodeAt(0); });
kopf[0xB2] = 0x96;
ist('EN 1.0.1 bleibt unbound101', E.erkenne(EN101, 33554432, kopf, mit(an), {}, 'a.gba').grund, 'unbound101');
const r = E.erkenne('a'.repeat(32), 33554432, kopf, mit(an), {}, 'a.gba');
ist('Ergebnis 1.0.1 mit Speicherfix', [r.grund, r.version_de, r.aktuell], ['bereits_gepatcht', 'Unbound EN 1.0.1 mit Speicherfix', true]);
ist('Ergebnis bei AUS: nicht erkannt', E.erkenne('a'.repeat(32), 33554432, kopf, basis, {}, 'a.gba').grund !== 'bereits_gepatcht', true);
ist('Satz Speicherfix 2.1.1.1', E.basisSatz({ grund: 'savefix_port' }, mit(an)),
  'Das ist Unbound 2.1.1.1 englisch, passend: der Speicherfix (Spiel bleibt englisch).');

console.log(fehler ? `${fehler} FEHLER` : 'ALLE OK');
process.exit(fehler ? 1 : 0);
