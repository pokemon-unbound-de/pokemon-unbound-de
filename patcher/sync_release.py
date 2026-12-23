"""Refresh this static site from the public, patch-only GitHub release."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import struct
import tempfile
from urllib.request import Request, urlopen
import zlib


SITE = Path(__file__).resolve().parent
API = "https://api.github.com/repos/pokemon-unbound-de/pokemon-unbound-de/releases/latest"
BASE_MD5 = "e26ee0d44e809351c8ce2d73c7400cdd"
BASE_CRC32 = 0xDD88761C
# Weg B (Besitzer der englischen Unbound-ROM): Basis Unbound EN 1.0.1 – die Seite erkennt sie per MD5 und nimmt
# automatisch diesen Patch (Fehlerquote 26.10.: 59 Fehler auf 71 Erfolge, u. a. falsche Basis)
UNBOUND_MD5 = "52192d7e7268245e2e30b7d1a802d33d"
UNBOUND_CRC32 = 0x95EA47FC


def fetch(url, binary=True):
    accept = "application/octet-stream" if binary else "application/vnd.github+json"
    headers = {"User-Agent": "unbound-de-patcher-sync", "Accept": accept}
    # Ohne Anmeldung gilt das Limit je IP, das sich fremde Actions-Läufe teilen (23.12.: 403 beim Ausliefern)
    token = os.environ.get("GITHUB_TOKEN")
    if token and url.startswith("https://api.github.com/"):
        headers["Authorization"] = "Bearer " + token
    request = Request(url, headers=headers)
    with urlopen(request, timeout=60) as response:
        return response.read()


def md5_in(section):
    match = re.search(r"\bMD5\s+([a-fA-F0-9]{32})\b", section)
    if not match:
        raise ValueError("MD5 missing in release notes")
    return match.group(1).lower()


def unbound_version_in(release_body):
    explicit = re.search(r"(?im)^\s*(?:\*\*)?Unbound-Basis(?:\*\*)?\s*:\s*v?(\d+(?:\.\d+){2,3})\b", release_body)
    legacy = re.search(r"\bUnbound\s+EN\s+v?(\d+(?:\.\d+){2,3})\b", release_body, re.I)
    match = explicit or legacy
    if not match:
        raise ValueError("Unbound version missing; add 'Unbound-Basis: X.Y.Z' to release notes")
    return match.group(1)


def verify_bps(data, source_crc=BASE_CRC32):
    if len(data) < 16 or data[:4] != b"BPS1":
        raise ValueError("not a BPS patch")
    source, target, patch = struct.unpack_from("<III", data, len(data) - 12)
    if source != source_crc or zlib.crc32(data[:-4]) != patch:
        raise ValueError("BPS source or patch CRC mismatch")
    return target


def asset_sha256(asset):
    digest = asset.get("digest") or ""
    if not re.fullmatch(r"sha256:[a-f0-9]{64}", digest):
        raise ValueError(f"SHA256 digest missing for {asset['name']}")
    return digest.split(":", 1)[1]


def cached_patch_matches(patch, expected_sha, expected_crc, source_crc=BASE_CRC32):
    try:
        return (hashlib.sha256(patch).hexdigest() == expected_sha
                and f"{verify_bps(patch, source_crc):08x}" == expected_crc)
    except (ValueError, struct.error):
        return False


# --- EN-Speicherfix (I3 28.11. 12:58 P3) ---------------------------------------------------------------------------
# Wer englisch spielt, bekommt nur den Speicherfix auf seine Unbound-EN-ROM. Der Block in release.json wird übernommen
# (der Sync baut das Manifest sonst neu und würde ihn verwerfen). Standard AUS; live erst nach FF-GRÜN und I1-Deploy.
# Bei enabled=true prüft der Sync jeden Weg fail-closed: Feldformat, BPS-Datei vorhanden, SHA256, BPS-Quell-CRC = baseCrc32.
SAVEFIX_WEGE = {"unbound101": UNBOUND_MD5, "port": "9cad8e771940e7f7094d13911552cef0"}
SAVEFIX_AUS = {"enabled": False, "tag": "en-savefix-v1.0", "wege": {}}


def savefix_block(local_block):
    # 17.12.: kein EN-Speicherfix auf der Patch-Seite (Absprache mit dem Unbound-Team), immer aus.
    return dict(SAVEFIX_AUS)
    if not isinstance(local_block, dict):
        return dict(SAVEFIX_AUS)
    if local_block.get("enabled") is not True:
        return {"enabled": False, "tag": str(local_block.get("tag", SAVEFIX_AUS["tag"])),
                "wege": local_block.get("wege") if isinstance(local_block.get("wege"), dict) else {}}
    if not re.fullmatch(r"en-savefix-v\d+(?:\.\d+){0,2}", str(local_block.get("tag", ""))):
        raise ValueError("enSavefix.tag invalid")
    wege = local_block.get("wege") or {}
    for name, base_md5 in SAVEFIX_WEGE.items():
        w = wege.get(name)
        if not isinstance(w, dict) or w.get("baseMd5") != base_md5:
            raise ValueError(f"enSavefix.{name}: baseMd5 must be {base_md5}")
        if not (re.fullmatch(r"[a-f0-9]{8}", w.get("baseCrc32", "")) and re.fullmatch(r"[a-f0-9]{32}", w.get("outputMd5", ""))
                and re.fullmatch(r"patches/ensavefix_[a-z0-9_]+\.bps", w.get("patch", ""))
                and re.fullmatch(r"[a-f0-9]{64}", w.get("patchSha256", ""))):
            raise ValueError(f"enSavefix.{name}: incomplete")
        path = SITE / w["patch"]
        if not path.exists():
            raise ValueError(f"enSavefix.{name}: {w['patch']} missing")
        data = path.read_bytes()
        if hashlib.sha256(data).hexdigest() != w["patchSha256"]:
            raise ValueError(f"enSavefix.{name}: patch SHA256 mismatch")
        verify_bps(data, int(w["baseCrc32"], 16))
    return local_block


# --- Port-Beta (Unbound 2.1.1.1 DE) ------------------------------------------------------------------------------
# Bei aktiviertem Port lädt der Sync das separate Release mit Prüfsummendatei und zwei BPS.
# Für port-beta-Tags bindet das eingecheckte Manifest die Freigabe an den geprüften Kandidaten.
PORT_API = "https://api.github.com/repos/pokemon-unbound-de/pokemon-unbound-de/releases/tags/"
PORT_TAG = re.compile(r"port-(?:v\d+(?:\.\d+){2,3}(?:-[A-Za-z0-9._]+)*|beta[1-9][0-9]*[a-z]?)")
PORT_UNBOUND_MD5 = "9cad8e771940e7f7094d13911552cef0"          # Unbound EN 2.1.1.1 (Basis des Ports)
PORT_UNBOUND_SHA256 = "7aa25bbf568f7cfcf6ee1cf2e9e6ff637350b3d0705c2375cabb6baa7d9739f7"
PORT_UNBOUND_SIZE = 33554432
PORT_FIRERED_PATH = "patches/port_firered_rev0.bps"
PORT_UNBOUND_PATH = "patches/port_unbound_2111.bps"
PORT_PIN_FIELDS = ("outputMd5", "outputCrc32", "outputSha256", "fireredPatchSha256", "unboundPatchSha256",
                   "checksumsAssetSha256")


def port_block_aus(local_port):
    tag = str(local_port.get("tag", ""))
    tag = tag if PORT_TAG.fullmatch(tag) else ""
    block = {"enabled": False, "tag": tag, "baseMd5": PORT_UNBOUND_MD5,
             "baseSha256": PORT_UNBOUND_SHA256, "baseSize": PORT_UNBOUND_SIZE}
    if tag.startswith("port-beta"):
        block.update({field: local_port[field] for field in PORT_PIN_FIELDS if field in local_port})
    if local_port.get("weitere"):                     # Konfiguration der Versionswahl bleibt erhalten, ohne Patchpfade
        block["weitere"] = [{"tag": tag, "label": label, "outputMd5": md5}
                            for tag, label, md5 in weitere_config(local_port)]
    return block


def sums_in(section):
    def grab(pattern, label):
        match = re.search(pattern, section, re.I)
        if not match:
            raise ValueError(f"{label} missing in port checksums")
        return match.group(1).lower()
    return {"md5": md5_in(section),
            "sha256": grab(r"\bSHA-256\s+([a-f0-9]{64})\b", "SHA-256"),
            "crc32": grab(r"\bCRC32\s+([a-f0-9]{8})\b", "CRC32"),
            "size": int(grab(r"\((\d+)\s*Byte\)", "size"))}


def patch_in(section):
    match = re.search(r"^\s*Patch\s+(\S+\.bps)\s+\(SHA-256\s+([a-f0-9]{64})\)", section, re.I | re.M)
    if not match:
        raise ValueError("patch line missing in port checksums")
    return match.group(1), match.group(2).lower()


def load_port_release(tag):
    """Liest das Port-Release (nur Metadaten + PRUEFSUMMEN.txt, noch keine Patches) und prüft Basis-Kennungen."""
    if not PORT_TAG.fullmatch(tag):
        raise ValueError(f"port.enabled is true but port.tag is invalid: {tag!r}")
    release = json.loads(fetch(PORT_API + tag, binary=False))
    if release.get("tag_name") != tag or release.get("draft"):
        raise ValueError(f"port release {tag} not found or still a draft")
    beta_tag = tag.startswith("port-beta")
    if beta_tag and release.get("prerelease") is not True:
        raise ValueError(f"port release {tag} must be a prerelease")
    assets = {item["name"]: item for item in release["assets"]}
    if "PRUEFSUMMEN.txt" not in assets:
        raise ValueError("port release lacks PRUEFSUMMEN.txt")
    checksums_sha = asset_sha256(assets["PRUEFSUMMEN.txt"])
    data = fetch(assets["PRUEFSUMMEN.txt"]["browser_download_url"])
    if hashlib.sha256(data).hexdigest() != checksums_sha:
        raise ValueError("port checksum asset digest mismatch")
    notes = data.decode("utf-8-sig")
    if not ("== Weg A:" in notes and "== Weg B:" in notes and "== Ergebnis" in notes):
        raise ValueError("unexpected port checksum format")
    section_a = notes.split("== Weg A:", 1)[1].split("== Weg B:", 1)[0]
    section_b = notes.split("== Weg B:", 1)[1].split("== Ergebnis", 1)[0]
    section_r = notes.split("== Ergebnis", 1)[1]
    sum_a, sum_b, sum_r = sums_in(section_a), sums_in(section_b), sums_in(section_r)
    if sum_a["md5"] != BASE_MD5 or sum_a["crc32"] != f"{BASE_CRC32:08x}":
        raise ValueError("port: FireRed base ROM changed")
    if (sum_b["md5"], sum_b["sha256"], sum_b["size"]) != (PORT_UNBOUND_MD5, PORT_UNBOUND_SHA256, PORT_UNBOUND_SIZE):
        raise ValueError("port: Unbound 2.1.1.1 base ROM changed")
    patches = {}
    for key, section in (("firered", section_a), ("unbound", section_b)):
        name, sha = patch_in(section)
        if name not in assets:
            raise ValueError(f"port release lacks asset {name}")
        if asset_sha256(assets[name]) != sha:
            raise ValueError(f"port asset {name}: digest differs from PRUEFSUMMEN.txt")
        patches[key] = {"name": name, "sha256": sha, "url": assets[name]["browser_download_url"]}
    if sum_r["size"] != PORT_UNBOUND_SIZE:
        raise ValueError("unexpected port result size")
    version = "2.1.1.1-" + tag[len("port-"):] if beta_tag else tag[len("port-v"):]
    return {"tag": tag, "version": version, "url": release["html_url"], "checksums_sha": checksums_sha,
            "prerelease": release.get("prerelease") is True,
            "base_crc32": sum_b["crc32"], "output_md5": sum_r["md5"], "output_crc32": sum_r["crc32"],
            "output_sha256": sum_r["sha256"], "patches": patches}


def port_block_an(info, configured=None):
    block = {"enabled": True, "tag": info["tag"], "version": info["version"],
            "baseMd5": PORT_UNBOUND_MD5, "baseSha256": PORT_UNBOUND_SHA256, "baseSize": PORT_UNBOUND_SIZE,
            "baseCrc32": info["base_crc32"], "outputMd5": info["output_md5"], "outputCrc32": info["output_crc32"],
            "fireredPatch": PORT_FIRERED_PATH, "fireredPatchSha256": info["patches"]["firered"]["sha256"],
            "unboundPatch": PORT_UNBOUND_PATH, "unboundPatchSha256": info["patches"]["unbound"]["sha256"],
            "checksumsAssetSha256": info["checksums_sha"], "releaseUrl": info["url"]}
    if info["tag"].startswith("port-beta"):
        block["outputSha256"] = info["output_sha256"]
        for field in PORT_PIN_FIELDS:
            if (configured or {}).get(field) != block[field]:
                raise ValueError(f"port release {info['tag']} differs from approved manifest: {field}")
    return block


# --- Weitere Port-Versionen (Versionswahl auf der Seite, 03.12.) ------------------------------------------------------
# release.json -> port.weitere: [{"tag": "port-v2.0.0", "label": "…", "outputMd5": "<32 hex>"}]. Der Hauptblock (port.*)
# bleibt die empfohlene Version, damit alles, was ihn schon liest, unverändert funktioniert. Jede weitere Version kommt
# aus ihrem eigenen regulären Release, ihre Ergebnis-MD5 ist im Repo gepinnt und muss zu PRUEFSUMMEN.txt passen.
WEITERE_LABEL = re.compile(r"[^<>\"&]{1,80}")


def weitere_pfade(tag):
    slug = re.sub(r"[^a-z0-9]+", "_", tag[len("port-"):].lower())   # Trenner bleiben: v2.0.10 ≠ v2.0.1.0 (Review #85)
    return f"patches/port_{slug}_firered_rev0.bps", f"patches/port_{slug}_unbound_2111.bps"


def weitere_config(local_port):
    """Prüft die eingecheckte Liste port.weitere -> [(tag, label, outputMd5)]. Ungültiges bricht ab."""
    eintraege = local_port.get("weitere") or []
    if not isinstance(eintraege, list):
        raise ValueError("port.weitere must be a list")
    gesehen = {str(local_port.get("tag", ""))}
    config = []
    for eintrag in eintraege:
        tag, label, md5 = (str(eintrag.get(k, "")) for k in ("tag", "label", "outputMd5"))
        if not PORT_TAG.fullmatch(tag) or tag.startswith("port-beta") or tag in gesehen:
            raise ValueError(f"port.weitere: invalid or duplicate tag {tag!r}")
        if not WEITERE_LABEL.fullmatch(label) or not re.fullmatch(r"[a-f0-9]{32}", md5):
            raise ValueError(f"port.weitere {tag}: label or outputMd5 invalid")
        if any(weitere_pfade(tag) == weitere_pfade(alt) for alt, _, _ in config):
            raise ValueError(f"port.weitere {tag}: patch paths collide with another version")
        gesehen.add(tag)
        config.append((tag, label, md5))
    return config


def weitere_block(info, label, pinned_md5, main_info):
    if info["tag"].startswith("port-beta") or info.get("prerelease") is not False:
        raise ValueError(f"port.weitere {info['tag']}: prereleases are not allowed")
    if info["output_md5"] != pinned_md5:
        raise ValueError(f"port.weitere {info['tag']}: output MD5 {info['output_md5']} differs from pinned {pinned_md5}")
    if info["base_crc32"] != main_info["base_crc32"]:
        raise ValueError(f"port.weitere {info['tag']}: Unbound base CRC differs from main port")
    firered_path, unbound_path = weitere_pfade(info["tag"])
    return {"tag": info["tag"], "version": info["version"], "label": label,
            "outputMd5": info["output_md5"], "outputCrc32": info["output_crc32"],
            "fireredPatch": firered_path, "fireredPatchSha256": info["patches"]["firered"]["sha256"],
            "unboundPatch": unbound_path, "unboundPatchSha256": info["patches"]["unbound"]["sha256"],
            "checksumsAssetSha256": info["checksums_sha"], "releaseUrl": info["url"]}


def port_wege(info, firered_path=PORT_FIRERED_PATH, unbound_path=PORT_UNBOUND_PATH):
    return (("firered", SITE / firered_path, BASE_CRC32),
            ("unbound", SITE / unbound_path, int(info["base_crc32"], 16)))


def port_cached(info, firered_path=PORT_FIRERED_PATH, unbound_path=PORT_UNBOUND_PATH):
    """True, wenn beide Port-Patches lokal schon vorliegen und zu Release und Zielprüfsumme passen."""
    try:
        return all(cached_patch_matches(path.read_bytes(), info["patches"][key]["sha256"], info["output_crc32"], source_crc)
                   for key, path, source_crc in port_wege(info, firered_path, unbound_path))
    except OSError:
        return False


def port_patches(info, firered_path=PORT_FIRERED_PATH, unbound_path=PORT_UNBOUND_PATH):
    """Lädt beide Port-Patches, prüft SHA256 und BPS-CRCs (beide Wege -> dieselbe Ergebnis-CRC). -> [(Daten, Pfad)]"""
    files = []
    for key, path, source_crc in port_wege(info, firered_path, unbound_path):
        data = fetch(info["patches"][key]["url"])
        if hashlib.sha256(data).hexdigest() != info["patches"][key]["sha256"]:
            raise ValueError(f"port patch {key}: asset digest mismatch")
        if f"{verify_bps(data, source_crc):08x}" != info["output_crc32"]:
            raise ValueError(f"port patch {key}: BPS target differs from checksum file")
        files.append((data, path))
    return files


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="validate the local mirror, do not write")
    parser.add_argument("--expect-version", default="", help="fail if GitHub latest has not reached this release tag")
    args = parser.parse_args()
    release = json.loads(fetch(API, binary=False))
    version = release["tag_name"]
    if not re.fullmatch(r"v\d+\.\d+(?:\.\d+){0,2}", version):   # auch Hotfix-Tags wie v0.1.7.1
        raise ValueError("unexpected release tag")
    if args.expect_version and version != args.expect_version:
        raise ValueError(f"GitHub latest is {version}, expected {args.expect_version}")
    assets = {item["name"]: item for item in release["assets"]}
    patch_name = f"pokemon_unbound_de_{version}_von_firered_usa.bps"
    unbound_name = f"pokemon_unbound_de_{version}.bps"
    if patch_name not in assets or unbound_name not in assets or "MD5.txt" not in assets:
        raise ValueError("latest release lacks FireRed patch, Unbound patch or MD5.txt")
    patch_sha = asset_sha256(assets[patch_name])
    unbound_sha = asset_sha256(assets[unbound_name])
    checksums_sha = asset_sha256(assets["MD5.txt"])
    unbound_version = unbound_version_in(release.get("body") or "")
    manifest_path = SITE / "release.json"
    patch_path = SITE / "patches/latest_firered_rev0.bps"
    unbound_path = SITE / "patches/latest_unbound_101.bps"
    local = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
    local_port = local.get("port") if isinstance(local.get("port"), dict) else {}
    port_info = load_port_release(str(local_port.get("tag", ""))) if local_port.get("enabled") is True else None
    port_wanted = port_block_an(port_info, local_port) if port_info else port_block_aus(local_port)
    weitere = []                                                   # [(info, block)] je weiterer Port-Version
    if port_info:
        for tag, label, pinned_md5 in weitere_config(local_port):
            info = load_port_release(tag)
            weitere.append((info, weitere_block(info, label, pinned_md5, port_info)))
        if weitere:
            port_wanted["weitere"] = [block for _, block in weitere]
    savefix_wanted = savefix_block(local.get("enSavefix"))
    if manifest_path.exists() and patch_path.exists() and unbound_path.exists():
        local_patch = patch_path.read_bytes()
        same = (local.get("version") == version and local.get("port") == port_wanted
                and local.get("enSavefix") == savefix_wanted
                and (port_info is None or port_cached(port_info))
                and all(port_cached(info, block["fireredPatch"], block["unboundPatch"]) for info, block in weitere)
                and local.get("unboundVersion") == unbound_version
                and local.get("patchSha256") == patch_sha and local.get("checksumsAssetSha256") == checksums_sha
                and local.get("baseMd5") == BASE_MD5 and local.get("baseCrc32") == f"{BASE_CRC32:08x}"
                and local.get("releaseUrl") == release["html_url"]
                and cached_patch_matches(local_patch, patch_sha, local.get("outputCrc32"))
                and local.get("unboundPatchSha256") == unbound_sha and local.get("unboundBaseMd5") == UNBOUND_MD5
                and cached_patch_matches(unbound_path.read_bytes(), unbound_sha, local.get("outputCrc32"), UNBOUND_CRC32)
                and re.fullmatch(r"[a-f0-9]{32}", local.get("outputMd5", "")))
        if same:
            print(f"{'CHECK OK' if args.check else 'CURRENT'} {version}: BPS SHA256 {patch_sha}; no asset download")
            return
    if args.check:
        raise ValueError("site is not synchronized with latest release")
    notes_data = fetch(assets["MD5.txt"]["browser_download_url"])
    if hashlib.sha256(notes_data).hexdigest() != checksums_sha:
        raise ValueError("release checksum asset digest mismatch")
    notes = notes_data.decode("utf-8-sig")
    if "== Weg A:" not in notes or "== Ergebnis" not in notes:
        raise ValueError("unexpected release checksum format")
    base_section = notes.split("== Weg A:", 1)[1].split("== Weg B:", 1)[0]
    result_section = notes.split("== Ergebnis", 1)[1]
    if md5_in(base_section) != BASE_MD5:
        raise ValueError("release base ROM changed")
    result_md5 = md5_in(result_section)
    if "== Weg B:" not in notes or md5_in(notes.split("== Weg B:", 1)[1].split("== Ergebnis", 1)[0]) != UNBOUND_MD5:
        raise ValueError("release Unbound base ROM changed")
    patch = fetch(assets[patch_name]["browser_download_url"])
    target_crc = verify_bps(patch)
    if hashlib.sha256(patch).hexdigest() != patch_sha:
        raise ValueError("release patch asset digest mismatch")
    unbound_patch = fetch(assets[unbound_name]["browser_download_url"])
    if verify_bps(unbound_patch, UNBOUND_CRC32) != target_crc:       # beide Wege -> dasselbe Ergebnis
        raise ValueError("Unbound patch target differs from FireRed patch target")
    if hashlib.sha256(unbound_patch).hexdigest() != unbound_sha:
        raise ValueError("release Unbound patch asset digest mismatch")
    manifest = {
        "version": version,
        "unboundVersion": unbound_version,
        "base": "Pokémon FireRed (USA), Rev 0",
        "baseMd5": BASE_MD5,
        "baseCrc32": f"{BASE_CRC32:08x}",
        "outputMd5": result_md5,
        "outputCrc32": f"{target_crc:08x}",
        "patch": "patches/latest_firered_rev0.bps",
        "patchSha256": patch_sha,
        "unboundBase": "Pokémon Unbound (EN) 1.0.1",
        "unboundBaseMd5": UNBOUND_MD5,
        "unboundBaseCrc32": f"{UNBOUND_CRC32:08x}",
        "unboundPatch": "patches/latest_unbound_101.bps",
        "unboundPatchSha256": unbound_sha,
        "checksumsAssetSha256": checksums_sha,
        "releaseUrl": release["html_url"],
        "port": port_wanted,
        "enSavefix": savefix_wanted,
    }
    port_files = port_patches(port_info) if port_info else []     # nur bei port.enabled; vor dem ersten Schreiben geprüft
    for info, block in weitere:
        port_files += port_patches(info, block["fireredPatch"], block["unboundPatch"])
    for data, path in ((patch, patch_path), (unbound_patch, unbound_path), *port_files):
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as staged:
            staged.write(data)
            staged_patch = staged.name
        os.replace(staged_patch, path)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=SITE, delete=False) as staged:
        json.dump(manifest, staged, ensure_ascii=False, indent=2)
        staged.write("\n")
        staged_manifest = staged.name
    os.replace(staged_manifest, manifest_path)
    port_text = f"Port {port_info['version']} AN" if port_info else "Port AUS"
    if weitere:
        port_text += " (+ " + ", ".join(block["version"] for _, block in weitere) + ")"
    print(f"SYNCED {version}: BPS CRC {target_crc:08x}, SHA256 {patch_sha}; {port_text}")


if __name__ == "__main__":
    main()
