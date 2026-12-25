// Synthetischer Offline-Test fuer cia_builder.js und qr_gen.js (keine ROMs): node patcher/test_cia_builder.mjs
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CiaBuilder = require('./cia_builder.js');
const QrGen = require('./qr_gen.js');

const tplBytes = new Uint8Array(readFileSync(new URL('./assets/3ds/cia_template.bin', import.meta.url)));
const sha256 = u8 => crypto.createHash('sha256').update(u8).digest();
const eqBytes = (a, b) => Buffer.from(a).equals(Buffer.from(b));
const align64 = x => Math.ceil(x / 64) * 64;

function readU16BE(u8, off) { return new DataView(u8.buffer, u8.byteOffset, u8.byteLength).getUint16(off, false); }
function readU32LE(u8, off) { return new DataView(u8.buffer, u8.byteOffset, u8.byteLength).getUint32(off, true); }
function readU64LE(u8, off) { return new DataView(u8.buffer, u8.byteOffset, u8.byteLength).getBigUint64(off, true); }
function readU64BE(u8, off) { return new DataView(u8.buffer, u8.byteOffset, u8.byteLength).getBigUint64(off, false); }

async function verifyCia(cia, expectedTidHex, expectedTicketIdHex, expectedVer, expectedPc) {
  const tid = BigInt('0x' + expectedTidHex);
  const hdrSz = readU32LE(cia, 0);
  const certSz = readU32LE(cia, 8);
  const tikSz = readU32LE(cia, 12);
  const tmdSz = readU32LE(cia, 16);
  const metaSz = readU32LE(cia, 20);
  const contentSz = Number(readU64LE(cia, 24));

  let off = align64(hdrSz);
  off += align64(certSz);
  const tik = cia.subarray(off, off + tikSz); off += align64(tikSz);
  const tmd = cia.subarray(off, off + tmdSz); off += align64(tmdSz);
  const cxi = cia.subarray(off, off + contentSz); off += align64(contentSz);
  const meta = cia.subarray(off, off + metaSz);

  // 7 Title IDs + unique Ticket ID + Title Version
  assert.equal(readU64BE(tik, 0x1d0), BigInt('0x' + expectedTicketIdHex), 'Ticket ID');
  assert.equal(readU16BE(tik, 0x1e6), expectedVer, 'Ticket Title Version');
  assert.equal(readU16BE(tmd, 0x1dc), expectedVer, 'TMD Title Version');
  assert.equal(readU64BE(tik, 0x1dc), tid, 'Ticket TID');
  assert.equal(readU64BE(tmd, 0x18c), tid, 'TMD TID');
  assert.equal(readU64LE(cxi, 0x108), tid, 'NCCH PartitionID');
  assert.equal(readU64LE(cxi, 0x118), tid, 'NCCH ProgramID');
  assert.equal(readU64LE(cxi, 0x200 + 0x1c8), tid, 'ExHdr 0x1c8');
  assert.equal(readU64LE(cxi, 0x200 + 0x200), tid, 'ExHdr 0x200');
  assert.equal(readU64LE(cxi, 0x200 + 0x600), tid, 'ExHdr 0x600');

  // Product code
  const pc = Buffer.from(cxi.subarray(0x150, 0x160)).toString('ascii').replace(/\0+$/, '');
  assert.equal(pc, expectedPc, 'Product Code');

  // 11 Hashes
  const ccr = tmd.subarray(0xb04, 0xb34);
  assert.equal(Number(readU64BE(ccr, 8)), cxi.length, 'TMD CCR size');
  assert.ok(eqBytes(ccr.subarray(16, 48), sha256(cxi)), 'TMD CCR SHA-256');
  assert.ok(eqBytes(tmd.subarray(0x208, 0x228), sha256(ccr)), 'TMD CIR0 SHA-256');
  assert.ok(eqBytes(tmd.subarray(0x1e4, 0x204), sha256(tmd.subarray(0x204, 0xb04))), 'TMD Header SHA-256');
  assert.ok(eqBytes(cxi.subarray(0x160, 0x180), sha256(cxi.subarray(0x200, 0x600))), 'NCCH ExHdr SHA-256');

  const exefsOff = readU32LE(cxi, 0x1a0) * 0x200;
  const exefsSz = readU32LE(cxi, 0x1a4) * 0x200;
  const romfsOff = readU32LE(cxi, 0x1b0) * 0x200;
  assert.ok(eqBytes(cxi.subarray(0x1c0, 0x1e0), sha256(cxi.subarray(exefsOff, exefsOff + 0x200))), 'ExeFS Superblock');
  assert.ok(eqBytes(cxi.subarray(0x1e0, 0x200), sha256(cxi.subarray(romfsOff, romfsOff + 0x200))), 'RomFS Superblock');

  const exefs = cxi.subarray(exefsOff, exefsOff + exefsSz);
  const files = {};
  for (let i = 0; i < 4; i++) {
    const name = Buffer.from(exefs.subarray(i * 16, i * 16 + 8)).toString('ascii').replace(/\0+$/, '');
    const foff = readU32LE(exefs, i * 16 + 8);
    const fsz = readU32LE(exefs, i * 16 + 12);
    const fdata = exefs.subarray(0x200 + foff, 0x200 + foff + fsz);
    const hSlot = exefs.subarray(0xc0 + (9 - i) * 32, 0xc0 + (10 - i) * 32);
    assert.ok(eqBytes(hSlot, sha256(fdata)), `ExeFS[${i}] ${name}`);
    files[name] = fdata;
  }
  assert.ok(eqBytes(meta.subarray(0x400, 0x400 + 0x36c0), files.icon), 'Meta SMDH == ExeFS icon');

  // Magic checks
  assert.equal(Buffer.from(files.banner.subarray(0, 4)).toString('ascii'), 'CBMD', 'CBMD magic');
  const cwavOff = readU32LE(files.banner, 0x84);
  const cwav = files.banner.subarray(cwavOff);
  assert.equal(Buffer.from(cwav.subarray(0, 4)).toString('ascii'), 'CWAV', 'CWAV magic');
  assert.equal(Buffer.from(cwav.subarray(0x40, 0x44)).toString('ascii'), 'INFO', 'CWAV INFO magic');
  assert.equal(cwav[0x48], 1, 'CWAV encoding PCM16');
  assert.equal(readU32LE(cwav, 0x4c), 22050, 'CWAV sample rate 22050');
  assert.equal(readU32LE(cwav, 0x5c), 2, 'CWAV stereo channel count');
  assert.equal(Buffer.from(cwav.subarray(0xa0, 0xa4)).toString('ascii'), 'DATA', 'CWAV DATA magic');
  assert.equal(Buffer.from(files.icon.subarray(0, 4)).toString('ascii'), 'SMDH', 'SMDH magic');
  const pub = Buffer.from(files.icon.subarray(8 + 0x180, 8 + 0x200)).toString('utf16le').replace(/\0+$/, '');
  assert.equal(pub, 'Nintendo, Skeli, NevioCore', 'SMDH Publisher');
  const shortTitle = Buffer.from(files.icon.subarray(8, 8 + 0x80)).toString('utf16le').replace(/\0+$/, '');
  assert.equal(shortTitle, 'Pokémon Unbound Deutsche Version', 'SMDH Title');

  const code = files['.code'];
  assert.equal(code.length, 32 * 1024 * 1024 + 0x360, '.code length');
  assert.equal(Buffer.from(code.subarray(code.length - 16, code.length - 12)).toString('ascii'), '.CAA', 'AGB footer .CAA');
}

// Synthetische 32-MB-Test-ROM (keine echte ROM)
const fakeRom = new Uint8Array(32 * 1024 * 1024);
for (let i = 0; i < fakeRom.length; i += 4096) fakeRom[i] = (i >>> 12) & 0xff;

const tpl = CiaBuilder.parseTemplate(tplBytes);
const testVersions = { port: ['v2.1.4', 2068], v101: ['v1.1.4', 1044] };
for (const key of ['port', 'v101']) {
  const def = CiaBuilder.LINE_DEFAULTS[key];
  const [verStr, verNum] = testVersions[key];
  assert.equal(CiaBuilder.parseVersionNum(verStr), verNum, `parseVersionNum(${verStr})`);
  const cia = await CiaBuilder.build(fakeRom, tpl, Object.assign({}, def, { version: verStr }));
  await verifyCia(cia, def.titleIdHex, def.ticketIdHex, verNum, def.productCode);
  console.log(`OK  CIA ${key}: ${def.titleIdHex} / tik=${def.ticketIdHex} / ver=${verNum} (${verStr}) / ${def.productCode} (${cia.length} bytes, 11/11 SHA-256 + 7/7 TID)`);
}

// QR-Code Test
const testUrl = 'http://192.168.178.183:18765/Pokemon_Unbound_2.1.1.1_DE_Port-2.1.4.cia';
const qr = QrGen.encode(testUrl);
const svg = QrGen.toSvg(testUrl, 240);
assert.ok(qr.version >= 4 && qr.version <= 6, `Unexpected QR version: ${qr.version}`);
assert.ok(svg.startsWith('<svg ') && svg.includes('<path d="M') && svg.endsWith('</svg>'), 'Invalid SVG');
console.log(`OK  QR  V${qr.version} (${qr.size}x${qr.size}, mask ${qr.mask}, SVG ${svg.length} bytes)`);
