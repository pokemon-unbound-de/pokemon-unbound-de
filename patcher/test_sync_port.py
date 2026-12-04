"""Offline-Test des Port-Teils von sync_release.py (keine ROMs, keine Netzzugriffe): python patcher/test_sync_port.py
Prüft mit erfundenen Mini-Patches und dem Prüfsummen-Format der Port-Vorschau (tools/vorschau_paket.py):
  - Port AUS: Block ohne Patches, kein Zugriff auf das Port-Release
  - Port AN: Block aus PRUEFSUMMEN.txt + Assets, Patches geprüft (SHA256, BPS-CRC), Fehlerfälle brechen ab"""
import hashlib
import struct
import sys
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sync_release as S  # noqa: E402


def fake_bps(source_crc, target_crc, marker):
    body = b"BPS1" + marker
    head = body + struct.pack("<II", source_crc, target_crc)
    return head + struct.pack("<I", zlib.crc32(head))


OUT_CRC = 0x1234ABCD
UNBOUND_CRC = 0xCAFEBABE
PATCH_FR = fake_bps(S.BASE_CRC32, OUT_CRC, b"fr")
PATCH_UN = fake_bps(UNBOUND_CRC, OUT_CRC, b"un")
sha = lambda d: hashlib.sha256(d).hexdigest()  # noqa: E731


def pruefsummen(md5_un=S.PORT_UNBOUND_MD5, patch_fr=PATCH_FR):
    return "\n".join([
        "Prüfsummen – Pokémon Unbound DE Port-Beta", "",
        "== Weg A: Basis Pokémon FireRed (USA) Rev 0  (16777216 Byte)", f"  MD5     {S.BASE_MD5}", "  SHA-256 " + "1" * 64,
        f"  CRC32   {S.BASE_CRC32:08x}", f"  Patch   Unbound_DE_Port_x_von_FireRed.bps  (SHA-256 {sha(patch_fr)})", "",
        "== Weg B: Basis Pokémon Unbound 2.1.1.1 EN  (33554432 Byte)", f"  MD5     {md5_un}", f"  SHA-256 {S.PORT_UNBOUND_SHA256}",
        f"  CRC32   {UNBOUND_CRC:08x}", f"  Patch   Unbound_DE_Port_x_von_Unbound.bps  (SHA-256 {sha(PATCH_UN)})", "",
        "== Ergebnis (bei beiden Wegen identisch)  (33554432 Byte)", "  MD5     " + "f" * 32, "  SHA-256 " + "2" * 64,
        f"  CRC32   {OUT_CRC:08x}", ""]).encode("utf-8")


TAG = "port-v2.1.1.1-DE-0.1-beta"


def api(sums, patch_fr=PATCH_FR, tag=TAG, prerelease=False):
    def asset(name, data):
        return {"name": name, "digest": "sha256:" + sha(data), "browser_download_url": "https://x/" + name}
    return {"tag_name": tag, "draft": False, "prerelease": prerelease, "html_url": "https://github.com/x/releases/tag/" + tag,
            "assets": [asset("PRUEFSUMMEN.txt", sums), asset("Unbound_DE_Port_x_von_FireRed.bps", patch_fr),
                       asset("Unbound_DE_Port_x_von_Unbound.bps", PATCH_UN)]}


def mit_netz(sums, patch_fr=PATCH_FR, meta_fr=None, tag=TAG, prerelease=False):
    import json
    meta = api(sums, meta_fr or patch_fr, tag, prerelease)
    dateien = {"PRUEFSUMMEN.txt": sums, "Unbound_DE_Port_x_von_FireRed.bps": patch_fr, "Unbound_DE_Port_x_von_Unbound.bps": PATCH_UN}

    def fetch(url, binary=True):
        if url.startswith(S.PORT_API):
            return json.dumps(meta).encode("utf-8")
        return dateien[url.rsplit("/", 1)[1]]
    S.fetch = fetch


rot = 0


def pruefe(name, ok):
    global rot
    rot += 0 if ok else 1
    print(("OK  " if ok else "ROT ") + name)


def wirft(fn):
    try:
        fn()
    except (ValueError, KeyError):
        return True
    return False


# 1) AUS: nur Basis-Kennung, kein Release-Zugriff
aus = S.port_block_aus({"enabled": False, "tag": ""})
pruefe("AUS: enabled false, keine Patch-Felder", aus["enabled"] is False and "fireredPatch" not in aus and aus["baseMd5"] == S.PORT_UNBOUND_MD5)
pruefe("AUS: ungültiger Tag wird verworfen", S.port_block_aus({"tag": "../evil"})["tag"] == "")
pruefe("AUS: gültiger Tag bleibt erhalten", S.port_block_aus({"tag": TAG})["tag"] == TAG)

# 2) AN: Release lesen, Block bauen, Patches prüfen
mit_netz(pruefsummen())
info = S.load_port_release(TAG)
block = S.port_block_an(info)
pruefe("AN: Version aus Tag", block["version"] == "2.1.1.1-DE-0.1-beta" and block["enabled"] is True)
pruefe("AN: Ergebnis-MD5/CRC aus PRUEFSUMMEN.txt", block["outputMd5"] == "f" * 32 and block["outputCrc32"] == f"{OUT_CRC:08x}")
pruefe("AN: Unbound-Basis-CRC aus PRUEFSUMMEN.txt", block["baseCrc32"] == f"{UNBOUND_CRC:08x}")
pruefe("AN: Patch-Hashes", block["fireredPatchSha256"] == sha(PATCH_FR) and block["unboundPatchSha256"] == sha(PATCH_UN))
pruefe("AN: Pfade unter patches/port_", block["fireredPatch"].startswith("patches/port_") and block["unboundPatch"].startswith("patches/port_"))
dateien = S.port_patches(info)
pruefe("AN: beide Patches geladen und geprüft", [d for d, _ in dateien] == [PATCH_FR, PATCH_UN])

# 3) Fehlerfälle
pruefe("FEHLER: ungültiger Tag", wirft(lambda: S.load_port_release("v0.1.8")))
mit_netz(pruefsummen(md5_un="0" * 32))
pruefe("FEHLER: falsche Unbound-2.1.1.1-Basis", wirft(lambda: S.load_port_release(TAG)))
kaputt = fake_bps(0xDEADBEEF, OUT_CRC, b"fr")                       # falsche Quell-CRC
mit_netz(pruefsummen(patch_fr=kaputt), patch_fr=kaputt)
pruefe("FEHLER: BPS mit falscher Quell-CRC", wirft(lambda: S.port_patches(S.load_port_release(TAG))))
mit_netz(pruefsummen(), patch_fr=PATCH_FR, meta_fr=kaputt)
pruefe("FEHLER: Asset-Digest weicht von PRUEFSUMMEN.txt ab", wirft(lambda: S.load_port_release(TAG)))
# 4) Gepinnter Beta-Tag
beta_tag = "port-beta3b"
mit_netz(pruefsummen(), tag=beta_tag)
pruefe("FEHLER: Beta-Tag ohne Prerelease", wirft(lambda: S.load_port_release(beta_tag)))
mit_netz(pruefsummen(), tag=beta_tag, prerelease=True)
beta = S.load_port_release(beta_tag)
pins = dict(block, outputSha256=beta["output_sha256"])
pruefe("BETA: gepinntes Prerelease akzeptiert", S.port_block_an(beta, pins)["version"] == "2.1.1.1-beta3b")
disabled = S.port_block_aus(S.port_block_an(beta, pins))
pruefe("BETA AUS: kein Patchpfad und Pins erhalten", disabled["enabled"] is False and "unboundPatch" not in disabled
        and all(disabled[field] == pins[field] for field in S.PORT_PIN_FIELDS))
pruefe("BETA WIEDER AN: gleiches Prerelease bleibt gültig", S.port_block_an(beta, disabled) == S.port_block_an(beta, pins))
pruefe("FEHLER: Beta ohne Freigabe-Pin", wirft(lambda: S.port_block_an(beta)))
pruefe("FEHLER: Beta mit anderem Ziel-SHA", wirft(lambda: S.port_block_an(beta, dict(pins, outputSha256="0"*64))))
pruefe("FEHLER: Beta mit anderem BPS-SHA", wirft(lambda: S.port_block_an(beta, dict(pins, unboundPatchSha256="0"*64))))
# 5) Versionswahl: weitere Port-Versionen (port.weitere)
alt_tag = "port-v2.0.0"
haupt = {"enabled": True, "tag": "port-v2.0.1"}
pruefe("WEITERE: gültige Konfiguration", S.weitere_config(dict(haupt, weitere=[{"tag": alt_tag, "label": "für Online", "outputMd5": "f" * 32}]))
        == [(alt_tag, "für Online", "f" * 32)])
pruefe("WEITERE: eigene Pfade, nicht die des Hauptports",
        S.weitere_pfade(alt_tag) == ("patches/port_v2_0_0_firered_rev0.bps", "patches/port_v2_0_0_unbound_2111.bps"))
pruefe("WEITERE: v2.0.10 und v2.0.1.0 bekommen verschiedene Pfade", S.weitere_pfade("port-v2.0.10") != S.weitere_pfade("port-v2.0.1.0"))
pruefe("FEHLER: Pfad-Kollision (v2.0.0-rc.1 / v2.0.0-rc_1)", wirft(lambda: S.weitere_config(dict(haupt, weitere=[
    {"tag": "port-v2.0.0-rc.1", "label": "x", "outputMd5": "f" * 32}, {"tag": "port-v2.0.0-rc_1", "label": "y", "outputMd5": "f" * 32}]))))
pruefe("FEHLER: weitere = Haupt-Tag", wirft(lambda: S.weitere_config(dict(haupt, weitere=[{"tag": "port-v2.0.1", "label": "x", "outputMd5": "f" * 32}]))))
pruefe("FEHLER: weitere doppelt", wirft(lambda: S.weitere_config(dict(haupt, weitere=[{"tag": alt_tag, "label": "x", "outputMd5": "f" * 32}] * 2))))
pruefe("FEHLER: weitere Beta-Tag", wirft(lambda: S.weitere_config(dict(haupt, weitere=[{"tag": "port-beta3b", "label": "x", "outputMd5": "f" * 32}]))))
pruefe("FEHLER: weitere ohne gepinnte MD5", wirft(lambda: S.weitere_config(dict(haupt, weitere=[{"tag": alt_tag, "label": "x"}]))))
pruefe("FEHLER: weitere Label mit Markup", wirft(lambda: S.weitere_config(dict(haupt, weitere=[{"tag": alt_tag, "label": "<b>x</b>", "outputMd5": "f" * 32}]))))
mit_netz(pruefsummen(), tag=alt_tag)
alt_info = S.load_port_release(alt_tag)
alt_block = S.weitere_block(alt_info, "für Online", "f" * 32, info)
pruefe("WEITERE: Block mit eigener Ziel-MD5, Patches und Pfaden", alt_block["outputMd5"] == "f" * 32 and alt_block["version"] == "2.0.0"
        and alt_block["fireredPatch"] == "patches/port_v2_0_0_firered_rev0.bps" and alt_block["unboundPatchSha256"] == sha(PATCH_UN))
pruefe("FEHLER: Release-MD5 weicht vom Pin ab", wirft(lambda: S.weitere_block(alt_info, "x", "0" * 32, info)))
mit_netz(pruefsummen(), tag=alt_tag, prerelease=True)
pruefe("FEHLER: weitere Version ist als Vorabversion markiert",
        wirft(lambda: S.weitere_block(S.load_port_release(alt_tag), "für Online", "f" * 32, info)))
mit_netz(pruefsummen(), tag=alt_tag)
pruefe("WEITERE: Patches in eigene Pfade",
        [p.name for _, p in S.port_patches(alt_info, alt_block["fireredPatch"], alt_block["unboundPatch"])]
        == ["port_v2_0_0_firered_rev0.bps", "port_v2_0_0_unbound_2111.bps"])
pruefe("AUS: Konfiguration der Versionswahl bleibt ohne Patchpfade",
        S.port_block_aus(dict(haupt, enabled=False, weitere=[alt_block]))["weitere"] == [{"tag": alt_tag, "label": "für Online", "outputMd5": "f" * 32}])
print("ROT: %d" % rot if rot else "GRUEN")
sys.exit(1 if rot else 0)
