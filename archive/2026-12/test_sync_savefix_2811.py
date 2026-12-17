"""EN-Speicherfix im Sync (I3 28.11. 12:58 P3): Block wird übernommen, bei enabled=true fail-closed geprüft.
python patcher/test_sync_savefix_2811.py   (keine Netzwerkzugriffe, BPS-Dateien nur synthetisch im Temp-Ordner)"""
import hashlib
import struct
import sys
import tempfile
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sync_release as S  # noqa: E402


def bps(source_crc, target_crc=0x12345678):
    body = b"BPS1" + b"\x80\x80\x80" + struct.pack("<II", source_crc, target_crc)
    return body + struct.pack("<I", zlib.crc32(body))


def weg(md5, crc, name, data):
    return {"baseMd5": md5, "baseCrc32": "%08x" % crc, "outputMd5": "a" * 32,
            "patch": "patches/ensavefix_%s.bps" % name, "patchSha256": hashlib.sha256(data).hexdigest()}


fehler = 0


def ist(name, ok):
    global fehler
    fehler += not ok
    print(("OK   " if ok else "FEHL ") + name)


def wirft(f):
    try:
        f()
        return False
    except ValueError:
        return True


ist("ohne Block -> AUS", S.savefix_block(None) == S.SAVEFIX_AUS)
ist("AUS bleibt AUS", S.savefix_block({"enabled": False, "tag": "en-savefix-v1.0", "wege": {}})["enabled"] is False)
with tempfile.TemporaryDirectory() as t:
    S.SITE = Path(t)
    (S.SITE / "patches").mkdir()
    d101, d2111 = bps(S.UNBOUND_CRC32), bps(0x4B3D4957)
    (S.SITE / "patches/ensavefix_unbound_101.bps").write_bytes(d101)
    (S.SITE / "patches/ensavefix_unbound_2111.bps").write_bytes(d2111)
    an = {"enabled": True, "tag": "en-savefix-v1.0",
          "wege": {"unbound101": weg(S.UNBOUND_MD5, S.UNBOUND_CRC32, "unbound_101", d101),
                   "port": weg(S.SAVEFIX_WEGE["port"], 0x4B3D4957, "unbound_2111", d2111)}}
    ist("AN vollständig -> übernommen", S.savefix_block(an) == an)
    falsch = {**an, "wege": {**an["wege"], "port": {**an["wege"]["port"], "patchSha256": "0" * 64}}}
    ist("SHA256 falsch -> ROT", wirft(lambda: S.savefix_block(falsch)))
    falsch = {**an, "wege": {**an["wege"], "port": {**an["wege"]["port"], "baseCrc32": "00000000"}}}
    ist("Quell-CRC falsch -> ROT", wirft(lambda: S.savefix_block(falsch)))
    falsch = {**an, "wege": {"unbound101": an["wege"]["unbound101"]}}
    ist("Weg fehlt -> ROT", wirft(lambda: S.savefix_block(falsch)))
    falsch = {**an, "wege": {**an["wege"], "unbound101": {**an["wege"]["unbound101"], "baseMd5": "f" * 32}}}
    ist("falsche Basis -> ROT", wirft(lambda: S.savefix_block(falsch)))
    (S.SITE / "patches/ensavefix_unbound_2111.bps").rename(S.SITE / "patches/weg.bps")
    ist("Datei fehlt -> ROT", wirft(lambda: S.savefix_block(an)))
print("ALLE OK" if not fehler else "%d FEHLER" % fehler)
sys.exit(1 if fehler else 0)
