/*
 * Minimal ISO/IEC 18004 QR Code generator (Byte mode, Error Correction Level M, Versions 1..10).
 * Zero external dependencies. Designed for local LAN URLs scanned by Nintendo 3DS FBI.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QrGen = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // GF(256) with primitive polynomial 0x11D
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGf() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = new Uint8Array([1]);
    for (let i = 0; i < degree; i++) {
      const next = new Uint8Array(poly.length + 1);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const rem = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      rem.copyWithin(0, 1);
      rem[ecLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  // Error Correction Level M tables for versions 1..10
  // [totalCodewords, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
  const VERSION_M = [
    null,
    [26, 10, 1, 16, 0, 0],     // V1  (21x21) max 14 bytes
    [44, 16, 1, 28, 0, 0],     // V2  (25x25) max 26 bytes
    [70, 26, 1, 44, 0, 0],     // V3  (29x29) max 42 bytes
    [100, 18, 2, 32, 0, 0],    // V4  (33x33) max 62 bytes
    [134, 24, 2, 43, 0, 0],    // V5  (37x37) max 84 bytes
    [172, 16, 4, 27, 0, 0],    // V6  (41x41) max 106 bytes
    [196, 18, 4, 31, 0, 0],    // V7  (45x45) max 122 bytes
    [242, 22, 2, 38, 2, 39],   // V8  (49x49) max 152 bytes
    [292, 22, 3, 36, 2, 37],   // V9  (53x53) max 180 bytes
    [346, 26, 4, 43, 1, 44]    // V10 (57x57) max 213 bytes
  ];

  const ALIGNMENT = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50]
  ];

  function selectVersion(byteLen) {
    for (let v = 1; v <= 10; v++) {
      const t = VERSION_M[v];
      const totalData = t[2] * t[3] + t[4] * t[5];
      const headerBits = 4 + (v <= 9 ? 8 : 16);
      const neededBytes = Math.ceil((headerBits + byteLen * 8) / 8);
      if (neededBytes <= totalData) return v;
    }
    throw new Error(`QR-Text zu lang (${byteLen} Bytes).`);
  }

  function encodeDataBytes(payload, version) {
    const t = VERSION_M[version];
    const totalData = t[2] * t[3] + t[4] * t[5];
    const bits = [];
    const pushBits = (val, count) => {
      for (let i = count - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(payload.length, version <= 9 ? 8 : 16);
    for (let i = 0; i < payload.length; i++) pushBits(payload[i], 8);
    // Terminator (up to 4 zeros)
    const remaining = totalData * 8 - bits.length;
    pushBits(0, Math.min(4, Math.max(0, remaining)));
    while (bits.length % 8 !== 0) bits.push(0);

    const data = new Uint8Array(totalData);
    for (let i = 0; i < bits.length / 8; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
      data[i] = b;
    }
    const pad = [0xec, 0x11];
    let pIdx = 0;
    for (let i = bits.length / 8; i < totalData; i++) {
      data[i] = pad[pIdx & 1];
      pIdx++;
    }
    return data;
  }

  function interleaveCodewords(data, version) {
    const t = VERSION_M[version];
    const ecLen = t[1];
    const g1Blocks = t[2], g1Data = t[3], g2Blocks = t[4], g2Data = t[5];
    const dataBlocks = [];
    const ecBlocks = [];
    let pos = 0;
    for (let b = 0; b < g1Blocks; b++) {
      const blk = data.subarray(pos, pos + g1Data);
      pos += g1Data;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecLen));
    }
    for (let b = 0; b < g2Blocks; b++) {
      const blk = data.subarray(pos, pos + g2Data);
      pos += g2Data;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecLen));
    }
    const out = [];
    const maxData = Math.max(g1Data, g2Data);
    for (let i = 0; i < maxData; i++) {
      for (const blk of dataBlocks) if (i < blk.length) out.push(blk[i]);
    }
    for (let i = 0; i < ecLen; i++) {
      for (const blk of ecBlocks) out.push(blk[i]);
    }
    return new Uint8Array(out);
  }

  function computeFormatBits(ecLevelBits, mask) {
    // ecLevelBits: M = 0b00
    const data = (ecLevelBits << 3) | mask;
    let rem = data << 10;
    for (let i = 14; i >= 10; i--) {
      if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function computeVersionBits(version) {
    let rem = version << 12;
    for (let i = 17; i >= 12; i--) {
      if ((rem >>> i) & 1) rem ^= 0x1f25 << (i - 12);
    }
    return (version << 12) | rem;
  }

  function makeMatrix(version) {
    const size = 17 + version * 4;
    const mod = Array.from({ length: size }, () => new Uint8Array(size));
    const func = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (x, y, val) => {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      mod[y][x] = val ? 1 : 0;
      func[y][x] = 1;
    };

    const drawFinder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          const isDark = d === 0 || d === 1 || d === 3;
          setFunc(cx + dx, cy + dy, isDark);
        }
      }
    };
    drawFinder(3, 3);
    drawFinder(size - 4, 3);
    drawFinder(3, size - 4);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      const dark = i % 2 === 0;
      setFunc(i, 6, dark);
      setFunc(6, i, dark);
    }

    // Alignment patterns
    const pos = ALIGNMENT[version];
    for (const cy of pos) {
      for (const cx of pos) {
        if ((cx < 9 && cy < 9) || (cx > size - 10 && cy < 9) || (cx < 9 && cy > size - 10)) continue;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const d = Math.max(Math.abs(dx), Math.abs(dy));
            setFunc(cx + dx, cy + dy, d === 0 || d === 2);
          }
        }
      }
    }

    // Reserve format info + dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, 0);
        setFunc(i, 8, 0);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(size - 1 - i, 8, 0);
      setFunc(8, size - 1 - i, 0);
    }
    setFunc(8, size - 8, 1);

    // Reserve version info (v >= 7)
    if (version >= 7) {
      const bits = computeVersionBits(version);
      for (let i = 0; i < 18; i++) {
        const dark = (bits >>> i) & 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, dark);
        setFunc(b, a, dark);
      }
    }

    return { size, mod, func, setFunc };
  }

  function applyFormat(m, mask) {
    const { size, setFunc } = m;
    const bits = computeFormatBits(0b00, mask); // M
    for (let i = 0; i <= 5; i++) setFunc(8, i, (bits >>> i) & 1);
    setFunc(8, 7, (bits >>> 6) & 1);
    setFunc(8, 8, (bits >>> 7) & 1);
    setFunc(7, 8, (bits >>> 8) & 1);
    for (let i = 9; i < 15; i++) setFunc(14 - i, 8, (bits >>> i) & 1);
    for (let i = 0; i < 8; i++) setFunc(size - 1 - i, 8, (bits >>> i) & 1);
    for (let i = 8; i < 15; i++) setFunc(8, size - 15 + i, (bits >>> i) & 1);
    setFunc(8, size - 8, 1);
  }

  function maskFn(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function penaltyScore(mod, size) {
    let score = 0;
    // Rule 1: runs >= 5
    for (let y = 0; y < size; y++) {
      let run = 1;
      for (let x = 1; x < size; x++) {
        if (mod[y][x] === mod[y][x - 1]) run++;
        else { if (run >= 5) score += run - 2; run = 1; }
      }
      if (run >= 5) score += run - 2;
    }
    for (let x = 0; x < size; x++) {
      let run = 1;
      for (let y = 1; y < size; y++) {
        if (mod[y][x] === mod[y - 1][x]) run++;
        else { if (run >= 5) score += run - 2; run = 1; }
      }
      if (run >= 5) score += run - 2;
    }
    // Rule 2: 2x2 blocks
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const v = mod[y][x];
        if (v === mod[y][x + 1] && v === mod[y + 1][x] && v === mod[y + 1][x + 1]) score += 3;
      }
    }
    // Rule 4: balance
    let dark = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) dark += mod[y][x];
    const pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function encode(text) {
    const payload = new TextEncoder().encode(String(text));
    const version = selectVersion(payload.length);
    const data = encodeDataBytes(payload, version);
    const codewords = interleaveCodewords(data, version);

    const base = makeMatrix(version);
    const { size } = base;
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < size; step++) {
        const y = upward ? size - 1 - step : step;
        for (let col = 0; col < 2; col++) {
          const x = right - col;
          if (!base.func[y][x]) {
            let dark = 0;
            if (bitIdx < totalBits) {
              dark = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            base.mod[y][x] = dark;
          }
        }
      }
      upward = !upward;
    }

    let bestMask = 0;
    let bestScore = Infinity;
    let bestMod = null;
    for (let mask = 0; mask < 8; mask++) {
      const m = {
        size,
        mod: base.mod.map(row => new Uint8Array(row)),
        func: base.func,
        setFunc(x, y, val) {
          m.mod[y][x] = val ? 1 : 0;
        }
      };
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (!m.func[y][x] && maskFn(mask, y, x)) m.mod[y][x] ^= 1;
        }
      }
      applyFormat(m, mask);
      const s = penaltyScore(m.mod, size);
      if (s < bestScore) {
        bestScore = s;
        bestMask = mask;
        bestMod = m.mod;
      }
    }
    return { version, size, mask: bestMask, modules: bestMod };
  }

  function toSvg(text, pixelSize = 240, border = 4) {
    const qr = encode(text);
    const total = qr.size + border * 2;
    const parts = [];
    for (let y = 0; y < qr.size; y++) {
      for (let x = 0; x < qr.size; x++) {
        if (qr.modules[y][x]) {
          parts.push(`M${x + border},${y + border}h1v1h-1z`);
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges" role="img" aria-label="QR-Code für FBI auf dem 3DS"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${parts.join('')}" fill="#000000"/></svg>`;
  }

  return { encode, toSvg };
});
