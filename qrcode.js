// Pure-JS ISO/IEC 18004 QR Code Generator (Byte mode, EC Level M, Versions 1-6)
// Zero external dependencies — works 100% offline on local Wi-Fi.
(function (global) {
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    EXP[i + 255] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGenerator(ecLen);
    const res = new Uint8Array(data.length + ecLen);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Versions 1-6, Error Correction Level M
  const VERSIONS = [
    null,
    { size: 21, dataBytes: 16, blocks: 1, blockData: 16, ecLen: 10, align: [] },
    { size: 25, dataBytes: 28, blocks: 1, blockData: 28, ecLen: 16, align: [6, 18] },
    { size: 29, dataBytes: 44, blocks: 1, blockData: 44, ecLen: 26, align: [6, 22] },
    { size: 33, dataBytes: 64, blocks: 2, blockData: 32, ecLen: 18, align: [6, 26] },
    { size: 37, dataBytes: 86, blocks: 2, blockData: 43, ecLen: 24, align: [6, 30] },
    { size: 41, dataBytes: 108, blocks: 4, blockData: 27, ecLen: 16, align: [6, 34] }
  ];

  const MASK_FNS = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
  ];

  function encodeDataBits(bytes, ver) {
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, 8); // Count (8 bits for V1..V9)
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    const maxBits = ver.dataBytes * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    const out = new Uint8Array(ver.dataBytes);
    for (let i = 0; i < bits.length / 8; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
      out[i] = b;
    }
    const pads = [0xec, 0x11];
    let pIdx = 0;
    for (let i = bits.length / 8; i < ver.dataBytes; i++) {
      out[i] = pads[pIdx++ % 2];
    }
    return out;
  }

  function interleaveCodewords(data, ver) {
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let b = 0; b < ver.blocks; b++) {
      const slice = data.slice(offset, offset + ver.blockData);
      offset += ver.blockData;
      dataBlocks.push(slice);
      ecBlocks.push(rsEncode(slice, ver.ecLen));
    }
    const result = [];
    for (let i = 0; i < ver.blockData; i++) {
      for (let b = 0; b < ver.blocks; b++) result.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < ver.ecLen; i++) {
      for (let b = 0; b < ver.blocks; b++) result.push(ecBlocks[b][i]);
    }
    return result;
  }

  function createMatrix(ver) {
    const n = ver.size;
    const mat = Array.from({ length: n }, () => new Int8Array(n).fill(-1));
    const fixed = Array.from({ length: n }, () => new Uint8Array(n));

    const setFixed = (r, c, v) => {
      if (r >= 0 && r < n && c >= 0 && c < n) {
        mat[r][c] = v ? 1 : 0;
        fixed[r][c] = 1;
      }
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr;
          const c = c0 + dc;
          if (r < 0 || r >= n || c < 0 || c >= n) continue;
          const isSep = dr === -1 || dr === 7 || dc === -1 || dc === 7;
          const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const isCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFixed(r, c, !isSep && (isBorder || isCore));
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    // Timing patterns
    for (let i = 8; i < n - 8; i++) {
      setFixed(6, i, i % 2 === 0);
      setFixed(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    for (const r of ver.align) {
      for (const c of ver.align) {
        if (fixed[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const on = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
            setFixed(r + dr, c + dc, on);
          }
        }
      }
    }

    // Reserve format info & dark module
    for (let i = 0; i < 9; i++) {
      if (!fixed[8][i]) setFixed(8, i, 0);
      if (!fixed[i][8]) setFixed(i, 8, 0);
    }
    for (let i = n - 8; i < n; i++) {
      if (!fixed[8][i]) setFixed(8, i, 0);
      if (!fixed[i][8]) setFixed(i, 8, 0);
    }
    setFixed(n - 8, 8, 1);

    return { mat, fixed };
  }

  function placeData(mat, fixed, codewords) {
    const n = mat.length;
    const totalBits = codewords.length * 8;
    let bitIdx = 0;
    let up = true;

    for (let col = n - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < n; step++) {
        const r = up ? n - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (fixed[r][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            const byte = codewords[bitIdx >> 3];
            bit = (byte >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          mat[r][c] = bit;
        }
      }
      up = !up;
    }
  }

  function formatBits(maskIdx) {
    // EC Level M = 00
    const data = (0b00 << 3) | maskIdx;
    let rem = data << 10;
    const gen = 0x537;
    for (let i = 4; i >= 0; i--) {
      if ((rem >> (i + 10)) & 1) rem ^= gen << i;
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function applyFormat(mat, maskIdx) {
    const n = mat.length;
    const fmt = formatBits(maskIdx);
    const bit = (i) => (fmt >> i) & 1;

    const coords1 = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
    ];
    for (let i = 0; i < 15; i++) {
      const b = bit(14 - i);
      mat[coords1[i][0]][coords1[i][1]] = b;
      if (i < 7) {
        mat[n - 1 - i][8] = b;
      } else {
        mat[8][n - 15 + i] = b;
      }
    }
  }

  function penaltyScore(mat) {
    const n = mat.length;
    let score = 0;
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (mat[r][c] === mat[r][c - 1]) run++;
        else { if (run >= 5) score += run - 2; run = 1; }
      }
      if (run >= 5) score += run - 2;
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (mat[r][c] === mat[r - 1][c]) run++;
        else { if (run >= 5) score += run - 2; run = 1; }
      }
      if (run >= 5) score += run - 2;
    }
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = mat[r][c];
        if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) {
          score += 3;
        }
      }
    }
    return score;
  }

  function generateMatrix(text) {
    const bytes = new TextEncoder().encode(String(text));
    const ver = VERSIONS.find((v) => v && bytes.length <= v.dataBytes - 2);
    if (!ver) {
      throw new Error(`QR text too long (${bytes.length} bytes)`);
    }

    const data = encodeDataBits(bytes, ver);
    const codewords = interleaveCodewords(data, ver);
    const { mat: baseMat, fixed } = createMatrix(ver);
    placeData(baseMat, fixed, codewords);

    let bestMat = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const candidate = baseMat.map((row) => Int8Array.from(row));
      const fn = MASK_FNS[m];
      for (let r = 0; r < ver.size; r++) {
        for (let c = 0; c < ver.size; c++) {
          if (!fixed[r][c] && fn(r, c)) candidate[r][c] ^= 1;
        }
      }
      applyFormat(candidate, m);
      const sc = penaltyScore(candidate);
      if (sc < bestScore) {
        bestScore = sc;
        bestMat = candidate;
      }
    }
    return bestMat;
  }

  function drawToCanvas(canvas, text, quiet = 3) {
    const mat = generateMatrix(text);
    const n = mat.length;
    const total = n + quiet * 2;
    const size = canvas.width || 200;
    const scale = Math.max(2, Math.floor(size / total));
    const actualSize = total * scale;
    canvas.width = actualSize;
    canvas.height = actualSize;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, actualSize, actualSize);
    ctx.fillStyle = "#0f172a";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c] === 1) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
    return mat;
  }

  global.SimpleQR = { generateMatrix, drawToCanvas };
})(window);
