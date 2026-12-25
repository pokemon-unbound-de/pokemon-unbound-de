/*
 * Client-side Nintendo 3DS GBA Virtual Console (.cia) builder.
 * Zero external dependencies; uses Web Crypto SHA-256 (works in browsers and Node.js 20+).
 * Template file cia_template.bin contains only structural headers, banner, icon, and
 * AGB_FIRM footer metadata (no ROM data).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CiaBuilder = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MEDIA_UNIT = 0x200;
  const CIA_ALIGN = 64;
  const EXEFS_HEADER_SIZE = 0x200;
  const ROM_SIZE_EXPECTED = 32 * 1024 * 1024;
  const AGB_FOOTER_SIZE = 0x360;
  const TEMPLATE_MAGIC = 'UB3T';

  const LINE_DEFAULTS = {
    'port': {
      titleIdHex: '0004000000DE2100',
      ticketIdHex: '0004DE2100000001',
      productCode: 'AGB-P-UB2D',
      label: 'Linie 2.x (Unbound 2.1.1.1)'
    },
    'v101': {
      titleIdHex: '0004000000DE1100',
      ticketIdHex: '0004DE1100000001',
      productCode: 'AGB-P-UB1D',
      label: 'Linie 1.x (Unbound 1.0.1)'
    }
  };

  function align(val, boundary) {
    return Math.ceil(val / boundary) * boundary;
  }

  async function sha256(u8) {
    const subtle = globalThis.crypto && globalThis.crypto.subtle;
    if (!subtle) {
      throw new Error('SHA-256 (Web Crypto API) ist in diesem Browser nicht verfügbar.');
    }
    const buf = u8.byteOffset === 0 && u8.byteLength === u8.buffer.byteLength
      ? u8.buffer
      : u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
    const digest = await subtle.digest('SHA-256', buf);
    return new Uint8Array(digest);
  }

  function writeU32LE(arr, off, val) {
    arr[off] = val & 0xff;
    arr[off + 1] = (val >>> 8) & 0xff;
    arr[off + 2] = (val >>> 16) & 0xff;
    arr[off + 3] = (val >>> 24) & 0xff;
  }

  function writeU64LE(arr, off, bigVal) {
    let v = BigInt(bigVal);
    for (let i = 0; i < 8; i++) {
      arr[off + i] = Number(v & 0xffn);
      v >>= 8n;
    }
  }

  function writeU16BE(arr, off, val) {
    arr[off] = (val >>> 8) & 0xff;
    arr[off + 1] = val & 0xff;
  }

  function writeU64BE(arr, off, bigVal) {
    let v = BigInt(bigVal);
    for (let i = 7; i >= 0; i--) {
      arr[off + i] = Number(v & 0xffn);
      v >>= 8n;
    }
  }

  function parseVersionNum(versionStr) {
    const m = String(versionStr || '').match(/(\d+)\.(\d+)(?:\.(\d+))?/);
    if (!m) return 1;
    const major = Math.min(63, parseInt(m[1], 10));
    const minor = Math.min(63, parseInt(m[2], 10));
    const patch = Math.min(15, m[3] ? parseInt(m[3], 10) : 0);
    return (major << 10) | (minor << 4) | patch;
  }

  function parseTitleId(hex) {
    const clean = String(hex || '').trim().toLowerCase().replace(/^0x/, '');
    if (!/^[0-9a-f]{16}$/.test(clean)) {
      throw new Error(`Ungültige Title ID: ${hex}`);
    }
    return BigInt('0x' + clean);
  }

  function parseTemplate(bytes) {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (u8.length < 8) {
      throw new Error('CIA-Vorlage ist zu klein.');
    }
    const magic = String.fromCharCode(u8[0], u8[1], u8[2], u8[3]);
    if (magic !== TEMPLATE_MAGIC) {
      throw new Error(`Ungültiges Vorlagen-Format (${magic}).`);
    }
    const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const metaLen = view.getUint32(4, true);
    const metaEnd = 8 + metaLen;
    if (metaEnd > u8.length) {
      throw new Error('CIA-Vorlage ist abgeschnitten.');
    }
    const metaText = new TextDecoder('utf-8').decode(u8.subarray(8, metaEnd));
    const index = JSON.parse(metaText);
    const dataStart = metaEnd;
    const sections = {};
    for (const key of Object.keys(index)) {
      const pair = index[key];
      const off = dataStart + pair[0];
      const len = pair[1];
      if (off + len > u8.length) {
        throw new Error(`Vorlagen-Sektion "${key}" liegt außerhalb der Datei.`);
      }
      sections[key] = u8.subarray(off, off + len);
    }
    const required = [
      'cia_hdr', 'cert', 'tik', 'tmd', 'ncch_hdr', 'exhdr',
      'agb_footer', 'banner', 'icon', 'logo', 'romfs', 'meta'
    ];
    for (const name of required) {
      if (!sections[name]) {
        throw new Error(`Vorlagen-Sektion fehlt: ${name}`);
      }
    }
    if (sections.agb_footer.length !== AGB_FOOTER_SIZE) {
      throw new Error('AGB-Footer in der Vorlage hat eine unerwartete Größe.');
    }
    const f = sections.agb_footer;
    const marker = String.fromCharCode(f[f.length - 16], f[f.length - 15], f[f.length - 14], f[f.length - 13]);
    if (marker !== '.CAA') {
      throw new Error('AGB-Footer-Kennung (.CAA) fehlt.');
    }
    return sections;
  }

  async function buildExeFs(entries) {
    const header = new Uint8Array(EXEFS_HEADER_SIZE);
    let bodyLen = 0;
    const offsets = [];
    for (let i = 0; i < entries.length; i++) {
      offsets.push(bodyLen);
      bodyLen = align(bodyLen + entries[i].data.length, MEDIA_UNIT);
    }
    const exefs = new Uint8Array(EXEFS_HEADER_SIZE + bodyLen);
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const name = entry.name;
      if (name.length > 8) throw new Error(`ExeFS-Name zu lang: ${name}`);
      for (let c = 0; c < name.length; c++) {
        header[i * 16 + c] = name.charCodeAt(c);
      }
      writeU32LE(header, i * 16 + 8, offsets[i]);
      writeU32LE(header, i * 16 + 12, entry.data.length);
      const digest = await sha256(entry.data);
      header.set(digest, 0xc0 + (9 - i) * 32);
      exefs.set(entry.data, EXEFS_HEADER_SIZE + offsets[i]);
    }
    exefs.set(header, 0);
    return exefs;
  }

  async function build(romBytes, templateBytes, options = {}) {
    const rom = romBytes instanceof Uint8Array ? romBytes : new Uint8Array(romBytes);
    if (rom.length !== ROM_SIZE_EXPECTED) {
      throw new Error(`Erwartet eine 32-MB-ROM (${ROM_SIZE_EXPECTED} Bytes), erhalten: ${rom.length}.`);
    }
    const tpl = templateBytes instanceof Uint8Array
      ? parseTemplate(templateBytes)
      : (templateBytes && templateBytes.cia_hdr ? templateBytes : parseTemplate(new Uint8Array(templateBytes)));

    const titleId = parseTitleId(options.titleIdHex || LINE_DEFAULTS.port.titleIdHex);
    const ticketId = parseTitleId(options.ticketIdHex || LINE_DEFAULTS.port.ticketIdHex);
    const titleVersion = Number.isInteger(options.titleVersion)
      ? (options.titleVersion & 0xffff)
      : parseVersionNum(options.version);
    const productCode = String(options.productCode || LINE_DEFAULTS.port.productCode);
    if (productCode.length > 16) {
      throw new Error('Product Code darf maximal 16 Zeichen lang sein.');
    }

    const code = new Uint8Array(rom.length + tpl.agb_footer.length);
    code.set(rom, 0);
    code.set(tpl.agb_footer, rom.length);

    const exefs = await buildExeFs([
      { name: '.code', data: code },
      { name: 'banner', data: tpl.banner },
      { name: 'icon', data: tpl.icon },
      { name: 'logo', data: tpl.logo }
    ]);

    const exefsOff = 0xa00;
    const exefsSz = exefs.length;
    const romfsOff = align(exefsOff + exefsSz, 0x1000);
    const romfsSz = tpl.romfs.length;
    const cxiSz = romfsOff + romfsSz;

    // Patch ExHeader Title IDs (LE)
    const exhdr = new Uint8Array(tpl.exhdr);
    writeU64LE(exhdr, 0x1c8, titleId);
    writeU64LE(exhdr, 0x200, titleId);
    writeU64LE(exhdr, 0x600, titleId);

    // Patch NCCH Header
    const ncchHdr = new Uint8Array(tpl.ncch_hdr);
    writeU32LE(ncchHdr, 0x104, cxiSz / MEDIA_UNIT);
    writeU64LE(ncchHdr, 0x108, titleId);
    writeU64LE(ncchHdr, 0x118, titleId);
    ncchHdr.fill(0, 0x150, 0x160);
    for (let i = 0; i < productCode.length; i++) {
      ncchHdr[0x150 + i] = productCode.charCodeAt(i);
    }
    ncchHdr.set(await sha256(exhdr.subarray(0, 0x400)), 0x160);
    writeU32LE(ncchHdr, 0x1a0, exefsOff / MEDIA_UNIT);
    writeU32LE(ncchHdr, 0x1a4, exefsSz / MEDIA_UNIT);
    writeU32LE(ncchHdr, 0x1a8, 1);
    writeU32LE(ncchHdr, 0x1b0, romfsOff / MEDIA_UNIT);
    writeU32LE(ncchHdr, 0x1b4, romfsSz / MEDIA_UNIT);
    writeU32LE(ncchHdr, 0x1b8, 1);
    ncchHdr.set(await sha256(exefs.subarray(0, 0x200)), 0x1c0);
    ncchHdr.set(await sha256(tpl.romfs.subarray(0, 0x200)), 0x1e0);

    // Assemble CXI
    const cxi = new Uint8Array(cxiSz);
    cxi.set(ncchHdr, 0);
    cxi.set(exhdr, 0x200);
    cxi.set(exefs, exefsOff);
    cxi.set(tpl.romfs, romfsOff);

    // Patch Ticket ID, Title ID, and Title Version (BE)
    const tik = new Uint8Array(tpl.tik);
    writeU64BE(tik, 0x1d0, ticketId);
    writeU64BE(tik, 0x1dc, titleId);
    writeU16BE(tik, 0x1e6, titleVersion);

    // Patch TMD Title ID, Title Version, CCR, CIR0, and Header hash
    const tmd = new Uint8Array(tpl.tmd);
    writeU64BE(tmd, 0x18c, titleId);
    writeU16BE(tmd, 0x1dc, titleVersion);
    writeU64BE(tmd, 0xb0c, cxi.length);
    tmd.set(await sha256(cxi), 0xb14);
    const ccr = tmd.subarray(0xb04, 0xb34);
    tmd.set(await sha256(ccr), 0x208);
    tmd.set(await sha256(tmd.subarray(0x204, 0xb04)), 0x1e4);

    // Patch Meta SMDH copy
    const meta = new Uint8Array(tpl.meta);
    meta.set(tpl.icon, 0x400);

    // Patch CIA Header content_size (LE u64 at 0x18)
    const ciaHdr = new Uint8Array(tpl.cia_hdr);
    writeU64LE(ciaHdr, 0x18, cxi.length);

    // Concatenate all 64-byte-aligned sections
    const parts = [ciaHdr, tpl.cert, tik, tmd, cxi, meta];
    let totalLen = 0;
    for (const part of parts) {
      totalLen += align(part.length, CIA_ALIGN);
    }
    const out = new Uint8Array(totalLen);
    let cursor = 0;
    for (const part of parts) {
      out.set(part, cursor);
      cursor += align(part.length, CIA_ALIGN);
    }
    return out;
  }

  return {
    LINE_DEFAULTS,
    parseVersionNum,
    parseTemplate,
    build
  };
});
