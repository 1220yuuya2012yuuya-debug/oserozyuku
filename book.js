/* ============================================================================
3. BOOK LAYER（IndexedDB永続化 + Edax互換バイナリ厳格パーサ + 8対称検索）
   ============================================================================ */

// 8対称（回転・反転）の事前計算テーブル
const SYM_TABLES = (() => {
  const fns = [
    (r, c) => [r, c],
    (r, c) => [r, 7 - c],
    (r, c) => [7 - r, c],
    (r, c) => [7 - r, 7 - c],
    (r, c) => [c, r],
    (r, c) => [7 - c, r],
    (r, c) => [c, 7 - r],
    (r, c) => [7 - c, 7 - r]
  ];
  const maps = fns.map(fn => {
    const arr = new Uint8Array(64);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const [nr, nc] = fn(r, c);
        arr[r * 8 + c] = nr * 8 + nc;
      }
    }
    return arr;
  });
  // 各対称変換の逆変換インデックス
  const inv = [0, 1, 2, 3, 4, 6, 5, 7];
  return { maps, inv };
})();

function transformBitboard(bb, symIdx) {
  const map = SYM_TABLES.maps[symIdx];
  let out = 0n;
  for (let sq = 0; sq < 64; sq++) {
    if ((bb >> BigInt(sq)) & 1n) {
      out |= (1n << BigInt(map[sq]));
    }
  }
  return out;
}

function readU64LE(view, off) {
  const lo = BigInt(view.getUint32(off, true));
  const hi = BigInt(view.getUint32(off + 4, true));
  return lo | (hi << 32n);
}

function popcountU32(x) {
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24;
}

function popcountU64(bb) {
  return popcountU32(Number(bb & 0xFFFFFFFFn)) + popcountU32(Number((bb >> 32n) & 0xFFFFFFFFn));
}

function formatHexDump(buffer, maxBytes = 64) {
  const bytes = new Uint8Array(buffer, 0, Math.min(buffer.byteLength, maxBytes));
  if (bytes.length === 0) return "（0バイトの空ファイルです）";
  const lines = [];
  for (let off = 0; off < bytes.length; off += 16) {
    const chunk = bytes.slice(off, off + 16);
    const hexParts = [];
    let ascii = "";
    for (let i = 0; i < 16; i++) {
      if (i < chunk.length) {
        const b = chunk[i];
        hexParts.push(b.toString(16).toUpperCase().padStart(2, "0"));
        ascii += (b >= 32 && b <= 126) ? String.fromCharCode(b) : ".";
      } else {
        hexParts.push("  ");
        ascii += " ";
      }
    }
    const leftHex = hexParts.slice(0, 8).join(" ");
    const rightHex = hexParts.slice(8, 16).join(" ");
    lines.push(`${off.toString(16).toUpperCase().padStart(4, "0")}: ${leftHex}  ${rightHex}  |${ascii}|`);
  }
  return lines.join("\n");
}

function formatBytes(bytes) {
  const mb = (bytes / (1024 * 1024)).toFixed(2);
  return `${bytes.toLocaleString()} bytes (${mb} MB)`;
}

function formatSigned(val) {
  if (val > 0) return `+${val}`;
  return `${val}`;
}

// IndexedDB 永続化ラッパー（失敗時は静かにフォールバック）
const BookStorage = {
  dbName: "OthelloTrainerBookDB",
  storeName: "books",
  keyName: "activeBook",

  open() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        reject(new Error("IndexedDB非対応"));
        return;
      }
      try {
        const req = indexedDB.open(this.dbName, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(this.storeName)) {
            db.createObjectStore(this.storeName);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error("IndexedDB open error"));
      } catch (err) {
        reject(err);
      }
    });
  },

  async save(record) {
    try {
      const db = await this.open();
      return await new Promise(resolve => {
        const tx = db.transaction(this.storeName, "readwrite");
        tx.objectStore(this.storeName).put(record, this.keyName);
        tx.oncomplete = () => { db.close(); resolve({ ok: true }); };
        tx.onerror = () => { db.close(); resolve({ ok: false, reason: tx.error?.message || "保存失敗" }); };
        tx.onabort = () => { db.close(); resolve({ ok: false, reason: tx.error?.message || "容量超過または中断" }); };
      });
    } catch (err) {
      return { ok: false, reason: err.message || "IndexedDB利用不可" };
    }
  },

  async load() {
    try {
      const db = await this.open();
      return await new Promise(resolve => {
        const tx = db.transaction(this.storeName, "readonly");
        const req = tx.objectStore(this.storeName).get(this.keyName);
        req.onsuccess = () => { db.close(); resolve(req.result || null); };
        req.onerror = () => { db.close(); resolve(null); };
      });
    } catch {
      return null;
    }
  },

  async clear() {
    try {
      const db = await this.open();
      return await new Promise(resolve => {
        const tx = db.transaction(this.storeName, "readwrite");
        tx.objectStore(this.storeName).delete(this.keyName);
        tx.oncomplete = () => { db.close(); resolve(true); };
        tx.onerror = () => { db.close(); resolve(false); };
      });
    } catch {
      return false;
    }
  }
};

// Edax互換バイナリBookエンジン
const EdaxBookEngine = {
  CENTER_MASK: 0x0000001818000000n,

  // 状態
  loaded: false,
  valid: false,
  abortFlag: false,
  map: null,          // Map<BigInt(128bit), Int32(packed)>
  meta: null,
  lastDiag: null,

  reset() {
    this.loaded = false;
    this.valid = false;
    this.abortFlag = false;
    this.map = null;
    this.meta = null;
    this.lastDiag = null;
  },

  // 1局面分のデータを32bit整数にパック（メモリ節約）
  // bit 0..7:   score + 64 (0..128)
  // bit 8..15:  level (0..64)
  // bit 16..23: leafMove (0..63, 64=PASS, 65/255=NOMOVE)
  // bit 24..31: (leafScore + 128) & 0xFF
  packEntry(score, level, leafMove, leafScore) {
    const s = (score + 64) & 0xFF;
    const lv = level & 0xFF;
    const lm = leafMove & 0xFF;
    const ls = (leafScore + 128) & 0xFF;
    return (s | (lv << 8) | (lm << 16) | (ls << 24)) | 0;
  },

  unpackEntry(packed) {
    const score = (packed & 0xFF) - 64;
    const level = (packed >>> 8) & 0xFF;
    const leafMove = (packed >>> 16) & 0xFF;
    const rawLeafScore = (packed >>> 24) & 0xFF;
    const leafScore = rawLeafScore - 128;
    return { score, level, leafMove, leafScore };
  },

  // 1レコード読み取り＋厳格検証（失敗時は null）
  readRecordStrict(view, off, schema) {
    const len = view.byteLength;
    const baseSize = 16 + schema.countsBytes + schema.scoreBytes * 3 + 4; // 最小サイズ(n_link=0時)
    if (off + baseSize > len) return null;

    const player = readU64LE(view, off);
    const opponent = readU64LE(view, off + 8);
    if ((player & opponent) !== 0n) return null;

    const occupied = player | opponent;
    if ((occupied & this.CENTER_MASK) !== this.CENTER_MASK) return null;

    const pCnt = popcountU64(player);
    const oCnt = popcountU64(opponent);
    const total = pCnt + oCnt;
    if (total < 4 || total > 64) return null;

    let cur = off + 16;

    // 勝敗・ライン数（整合チェック）
    if (schema.countsBytes === 16) {
      const w = view.getUint32(cur, true);
      const d = view.getUint32(cur + 4, true);
      const l = view.getUint32(cur + 8, true);
      const lines = view.getUint32(cur + 12, true);
      if (w > 200000000 || d > 200000000 || l > 200000000 || lines > 2000000000) return null;
      cur += 16;
    } else if (schema.countsBytes === 12) {
      const w = view.getUint32(cur, true);
      const d = view.getUint32(cur + 4, true);
      const l = view.getUint32(cur + 8, true);
      if (w > 200000000 || d > 200000000 || l > 200000000) return null;
      cur += 12;
    } else if (schema.countsBytes === 4) {
      const lines = view.getUint32(cur, true);
      if (lines > 2000000000) return null;
      cur += 4;
    }

    // 評価値（value, lower, upper）
    let value, lower, upper;
    if (schema.scoreBytes === 2) {
      value = view.getInt16(cur, true);
      lower = view.getInt16(cur + 2, true);
      upper = view.getInt16(cur + 4, true);
      cur += 6;
    } else {
      value = view.getInt8(cur);
      lower = view.getInt8(cur + 1);
      upper = view.getInt8(cur + 2);
      cur += 3;
    }

    // 厳格な評価値範囲検証（-64〜+64）
    if (value < -64 || value > 64) return null;
    if (lower < -127 || lower > 64 || upper < -64 || upper > 127) return null;
    if (lower > value || value > upper) return null;

    let nLink = 0, level = 0, leafScore = -128, leafMove = 65;

    const readLinkPair = (pos) => {
      if (schema.linkOrder === "score_move") {
        return { sc: view.getInt8(pos), mv: view.getUint8(pos + 1) };
      }
      return { mv: view.getUint8(pos), sc: view.getInt8(pos + 1) };
    };

    const validateLeaf = (mv, sc) => {
      if (mv < 64) {
        if ((occupied & (1n << BigInt(mv))) !== 0n) return false;
        if (sc < -64 || sc > 64) return false;
      } else if (mv === 64) {
        if (sc < -64 || sc > 64) return false;
      } else if (mv !== 65 && mv !== 255) {
        return false;
      }
      return true;
    };

    const validateLinks = (startPos, count) => {
      if (startPos + count * 2 > len) return false;
      for (let i = 0; i < count; i++) {
        const { sc, mv } = readLinkPair(startPos + i * 2);
        if (sc < -64 || sc > 64) return false;
        if (mv > 64) return false;
        if (mv < 64 && (occupied & (1n << BigInt(mv))) !== 0n) return false;
      }
      return true;
    };

    if (schema.tailLayout === "nlink_level_links_leaf") {
      nLink = view.getUint8(cur);
      level = view.getUint8(cur + 1);
      cur += 2;
      if (nLink > 36 || level > 64) return null;
      if (!validateLinks(cur, nLink)) return null;
      cur += nLink * 2;
      if (cur + 2 > len) return null;
      const lf = readLinkPair(cur);
      leafScore = lf.sc; leafMove = lf.mv;
      if (!validateLeaf(leafMove, leafScore)) return null;
      cur += 2;
    } else if (schema.tailLayout === "nlink_level_leaf_links") {
      nLink = view.getUint8(cur);
      level = view.getUint8(cur + 1);
      cur += 2;
      if (nLink > 36 || level > 64) return null;
      if (cur + 2 > len) return null;
      const lf = readLinkPair(cur);
      leafScore = lf.sc; leafMove = lf.mv;
      if (!validateLeaf(leafMove, leafScore)) return null;
      cur += 2;
      if (!validateLinks(cur, nLink)) return null;
      cur += nLink * 2;
    } else if (schema.tailLayout === "leaf_nlink_level_links") {
      const lf = readLinkPair(cur);
      leafScore = lf.sc; leafMove = lf.mv;
      if (!validateLeaf(leafMove, leafScore)) return null;
      nLink = view.getUint8(cur + 2);
      level = view.getUint8(cur + 3);
      cur += 4;
      if (nLink > 36 || level > 64) return null;
      if (!validateLinks(cur, nLink)) return null;
      cur += nLink * 2;
    } else if (schema.tailLayout === "nlink_level_links_leaf_done") {
      nLink = view.getUint8(cur);
      level = view.getUint8(cur + 1);
      cur += 2;
      if (nLink > 36 || level > 64) return null;
      if (!validateLinks(cur, nLink)) return null;
      cur += nLink * 2;
      if (cur + 3 > len) return null;
      const lf = readLinkPair(cur);
      leafScore = lf.sc; leafMove = lf.mv;
      if (!validateLeaf(leafMove, leafScore)) return null;
      const done = view.getUint8(cur + 2);
      if (done > 1) return null;
      cur += 3;
    } else {
      return null;
    }

    return {
      nextOff: cur,
      player,
      opponent,
      empties: 64 - total,
      score: value,
      level,
      leafMove,
      leafScore
    };
  },

  // 候補スキーマを先頭最大120レコードで高速検証
  probeSchema(view, schema) {
    const len = view.byteLength;
    let off = schema.headerOffset;
    if (off + 4 > len) return false;

    const MAX_PROBE = 120;
    let checked = 0;

    if (schema.container === "flat") {
      const totalCount = view.getUint32(off, true);
      off += 4;
      if (totalCount < 1 || totalCount > 40000000) return false;
      const limit = Math.min(totalCount, MAX_PROBE);
      for (let i = 0; i < limit; i++) {
        const rec = this.readRecordStrict(view, off, schema);
        if (!rec) return false;
        off = rec.nextOff;
        checked++;
      }
      if (totalCount <= MAX_PROBE && off !== len) return false;
      return checked > 0;
    }

    if (schema.container === "bucket61") {
      let totalFound = 0;
      for (let b = 0; b <= 60; b++) {
        if (off + 4 > len) return false;
        const n = view.getUint32(off, true);
        off += 4;
        if (n > 20000000) return false;
        totalFound += n;
        for (let j = 0; j < n; j++) {
          const rec = this.readRecordStrict(view, off, schema);
          if (!rec) return false;
          // バケット番号と空きマス数の整合（昇順または降順を許容）
          if (rec.empties !== b && rec.empties !== (60 - b)) return false;
          off = rec.nextOff;
          checked++;
          if (checked >= MAX_PROBE) return true;
        }
      }
      return totalFound > 0 && off === len;
    }

    return false;
  },

  detectHeader(buffer) {
    const len = buffer.byteLength;
    const dump = formatHexDump(buffer, 64);
    if (len < 16) {
      return { ok: false, reason: "ファイルサイズが16バイト未満のため、Bookヘッダが存在しません。", dump };
    }
    const bytes = new Uint8Array(buffer, 0, Math.min(len, 16));
    const ascii8 = Array.from(bytes.slice(0, 8)).map(b => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ".")).join("");
    const view = new DataView(buffer);

    const isXadeKoob = ascii8 === "XADEKOOB";
    const isEdaxBook = ascii8 === "EDAXBOOK";

    if (!isXadeKoob && !isEdaxBook) {
      let hint = "先頭8バイトが Edax 形式のマジック（XADEKOOB / EDAXBOOK）と一致しません。";
      if (ascii8.startsWith("EGAR") || ascii8.toLowerCase().includes("egar")) {
        hint = "Egaroucid形式のBookと思われます（現在のパーサはEdaxバイナリ形式のみ対応）。";
      }
      return {
        ok: false,
        magic: ascii8,
        reason: `${hint}（検出先頭文字: "${ascii8}"）`,
        dump
      };
    }

    const ver = view.getUint8(8);
    const rel = view.getUint8(9);
    let dateStr = "不明";
    if (len >= 17) {
      const y = view.getInt16(10, true);
      const mo = view.getUint8(12);
      const d = view.getUint8(13);
      const h = view.getUint8(14);
      const mi = view.getUint8(15);
      const s = view.getUint8(16);
      if (y >= 1990 && y <= 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && h <= 23 && mi <= 59 && s <= 59) {
        const pad = n => String(n).padStart(2, "0");
        dateStr = `${y}-${pad(mo)}-${pad(d)} ${pad(h)}:${pad(mi)}:${pad(s)}`;
      }
    }

    return { ok: true, magic: ascii8, ver, rel, dateStr, dump };
  },

  // 非同期チャンク解析（メインスレッドを固めない）
  async parseBuffer(buffer, fileName, onProgress) {
    this.abortFlag = false;
    const size = buffer.byteLength;
    const header = this.detectHeader(buffer);

    if (!header.ok) {
      return {
        ok: false,
        fileName,
        size,
        dump: header.dump,
        formatLabel: `未対応 (${header.magic || "不明"})`,
        reason: header.reason
      };
    }

    const view = new DataView(buffer);

    // Edax 4.x の既知バイナリ構造候補を厳格プローブ
    const headerOffsets = [37, 38, 33, 34, 41, 42, 36, 40, 21, 22];
    const containers = ["bucket61", "flat"];
    const countsOptions = [16, 12, 4];
    const scoreOptions = [2, 1];
    const tailLayouts = [
      "nlink_level_links_leaf",
      "nlink_level_leaf_links",
      "leaf_nlink_level_links",
      "nlink_level_links_leaf_done"
    ];
    const linkOrders = ["score_move", "move_score"];

    const matchedSchemas = [];
    for (const headerOffset of headerOffsets) {
      for (const container of containers) {
        for (const countsBytes of countsOptions) {
          for (const scoreBytes of scoreOptions) {
            for (const tailLayout of tailLayouts) {
              for (const linkOrder of linkOrders) {
                const candidate = { headerOffset, container, countsBytes, scoreBytes, tailLayout, linkOrder };
                if (this.probeSchema(view, candidate)) {
                  matchedSchemas.push(candidate);
                }
              }
            }
          }
        }
      }
    }

    if (matchedSchemas.length === 0) {
      return {
        ok: false,
        fileName,
        size,
        dump: header.dump,
        formatLabel: `${header.magic} v${header.ver}.${header.rel}（構造検証エラー）`,
        reason: `Edaxヘッダ（${header.magic} v${header.ver}.${header.rel} / 作成:${header.dateStr}）は検出できましたが、レコード構造の厳格検証（石数・評価値-64〜+64・リンク整合性）に一致しませんでした。誤った評価値を防ぐため読み込みを中止しました。先頭64バイトダンプを確認してください。`
      };
    }

    // 候補を全件パース＆EOF完全一致チェック
    for (const schema of matchedSchemas) {
      const map = new Map();
      let off = schema.headerOffset;
      let count = 0;
      let maxLevel = 0;
      let failed = false;
      let failDetail = "";

      const YIELD_STEP = 8000;

      if (schema.container === "flat") {
        const totalExpected = view.getUint32(off, true);
        off += 4;
        for (let i = 0; i < totalExpected; i++) {
          if (this.abortFlag) return { ok: false, aborted: true, fileName, size, dump: header.dump, formatLabel: "中断", reason: "ユーザーにより読み込みが中止されました。" };
          const rec = this.readRecordStrict(view, off, schema);
          if (!rec) {
            failed = true;
            failDetail = `局面 #${i}（オフセット 0x${off.toString(16)}）で整合性エラー`;
            break;
          }
          const key = (rec.player << 64n) | rec.opponent;
          map.set(key, this.packEntry(rec.score, rec.level, rec.leafMove, rec.leafScore));
          if (rec.level > maxLevel) maxLevel = rec.level;
          off = rec.nextOff;
          count++;
          if (count % YIELD_STEP === 0) {
            if (onProgress) onProgress(Math.min(99, Math.floor((off / size) * 100)), count);
            await new Promise(r => setTimeout(r, 0));
          }
        }
      } else {
        // bucket61
        for (let b = 0; b <= 60; b++) {
          if (off + 4 > size) { failed = true; failDetail = `バケット ${b} で終端超過`; break; }
          const n = view.getUint32(off, true);
          off += 4;
          for (let j = 0; j < n; j++) {
            if (this.abortFlag) return { ok: false, aborted: true, fileName, size, dump: header.dump, formatLabel: "中断", reason: "ユーザーにより読み込みが中止されました。" };
            const rec = this.readRecordStrict(view, off, schema);
            if (!rec || (rec.empties !== b && rec.empties !== (60 - b))) {
              failed = true;
              failDetail = `バケット ${b} 局面 #${j}（オフセット 0x${off.toString(16)}）で整合性エラー`;
              break;
            }
            const key = (rec.player << 64n) | rec.opponent;
            map.set(key, this.packEntry(rec.score, rec.level, rec.leafMove, rec.leafScore));
            if (rec.level > maxLevel) maxLevel = rec.level;
            off = rec.nextOff;
            count++;
            if (count % YIELD_STEP === 0) {
              if (onProgress) onProgress(Math.min(99, Math.floor((off / size) * 100)), count);
              await new Promise(r => setTimeout(r, 0));
            }
          }
          if (failed) break;
        }
      }

      if (!failed && off === size && count > 0) {
        if (onProgress) onProgress(100, count);
        this.map = map;
        this.loaded = true;
        this.valid = true;

        // 初期局面が登録されているか確認（検証ログ用）
        const initBoard = Othello.createInitialBoard();
        const initHit = this.lookupPosition(initBoard, BLACK);
        const initNote = initHit
          ? `初期局面あり（評価値 ${formatSigned(initHit.score)} / Lv${initHit.level}）`
          : "初期局面は未登録（途中局面専用Bookの可能性）";

        this.meta = {
          fileName,
          size,
          magic: header.magic,
          ver: header.ver,
          rel: header.rel,
          dateStr: header.dateStr,
          count,
          maxLevel,
          schemaDesc: `${schema.container} / off:${schema.headerOffset} / sc:${schema.scoreBytes}B / ${schema.tailLayout}`,
          initNote
        };

        return {
          ok: true,
          fileName,
          size,
          dump: header.dump,
          formatLabel: `Edax互換 (${header.magic} v${header.ver}.${header.rel})`,
          meta: this.meta
        };
      }
    }

    return {
      ok: false,
      fileName,
      size,
      dump: header.dump,
      formatLabel: `${header.magic} v${header.ver}.${header.rel}（全件検証失敗）`,
      reason: `先頭プローブには一致しましたが、ファイル末尾までの全件整合性チェック（EOF一致・全局面検証）を通過できませんでした。ファイル破損または未対応のサブ形式のため、安全のため評価値は表示しません。`
    };
  },

  // 8対称を考慮して現在局面を検索
  lookupPosition(board, player) {
    if (!this.valid || !this.map) return null;
    const { player: p, opponent: o } = Othello.toBitboards(board, player);
    for (let s = 0; s < 8; s++) {
      const sp = transformBitboard(p, s);
      const so = transformBitboard(o, s);
      const packed = this.map.get((sp << 64n) | so);
      if (packed !== undefined) {
        const entry = this.unpackEntry(packed);
        return { ...entry, symIdx: s };
      }
    }
    return null;
  },

  // 現在局面の全合法手についてBook評価値を照合
  // 戻り値: { hasAny: boolean, bestScore: number|null, currentHit: object|null, movesMap: { "r,c": { score, level, source } } }
  evaluateLegalMoves(board, player, legalMoves) {
    const movesMap = {};
    if (!this.valid || !this.map || legalMoves.length === 0) {
      return { hasAny: false, bestScore: null, currentHit: null, movesMap };
    }

    const opp = Othello.opponent(player);
    const currentHit = this.lookupPosition(board, player);

    // 親局面の leaf 手を実盤面座標に逆変換
    let leafCoordKey = null;
    let leafEval = null;
    if (currentHit && currentHit.leafMove < 64 && currentHit.leafScore >= -64 && currentHit.leafScore <= 64) {
      const invMap = SYM_TABLES.maps[SYM_TABLES.inv[currentHit.symIdx]];
      const origSq = invMap[currentHit.leafMove];
      leafCoordKey = `${Math.floor(origSq / 8)},${origSq % 8}`;
      leafEval = { score: currentHit.leafScore, level: currentHit.level, source: "leaf" };
    }

    let bestScore = -Infinity;
    let hasAny = false;

    for (const m of legalMoves) {
      const key = `${m.r},${m.c}`;
      const nextBoard = Othello.applyMove(board, m.r, m.c, player, m.flips);
      const oppMoves = Othello.getValidMoves(nextBoard, opp);

      let nextPlayer = opp;
      let sign = -1; // 次が相手番なら符号反転
      if (oppMoves.length === 0) {
        const myAgain = Othello.getValidMoves(nextBoard, player);
        if (myAgain.length > 0) {
          nextPlayer = player;
          sign = 1; // 相手パスで自分の連続手番なら同符号
        }
      }

      const childHit = this.lookupPosition(nextBoard, nextPlayer);
      if (childHit) {
        const scoreForMe = sign * childHit.score;
        movesMap[key] = { score: scoreForMe, level: childHit.level, source: "node" };
        hasAny = true;
        if (scoreForMe > bestScore) bestScore = scoreForMe;
      } else if (leafCoordKey === key && leafEval) {
        movesMap[key] = leafEval;
        hasAny = true;
        if (leafEval.score > bestScore) bestScore = leafEval.score;
      }
    }

    return {
      hasAny,
      bestScore: hasAny ? bestScore : null,
      currentHit,
      movesMap
    };
  }
};

/* -------------------- BOOK PANEL CONTROLLER -------------------- */
const BookPanelUI = {
  isLoading: false,
  lastCopyText: "",

  init() {
    const fileInput = document.getElementById("book-file-input");
    const dropzone = document.getElementById("book-dropzone");

    document.getElementById("btn-pick-book").addEventListener("click", () => {
      if (!this.isLoading) fileInput.click();
    });

    fileInput.addEventListener("change", e => {
      const file = e.target.files && e.target.files[0];
      fileInput.value = "";
      if (file) this.handleFile(file);
    });

    // ドラッグ＆ドロップ
    ["dragenter", "dragover"].forEach(ev => {
      dropzone.addEventListener(ev, e => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach(ev => {
      dropzone.addEventListener(ev, e => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove("dragover");
      });
    });
    dropzone.addEventListener("drop", e => {
      if (this.isLoading) return;
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) this.handleFile(file);
    });

    // ウィンドウ全体への誤ドロップ防止
    window.addEventListener("dragover", e => e.preventDefault());
    window.addEventListener("drop", e => e.preventDefault());

    document.getElementById("btn-abort-book").addEventListener("click", () => {
      EdaxBookEngine.abortFlag = true;
    });

    document.getElementById("btn-clear-book").addEventListener("click", () => this.clearBook());
    document.getElementById("btn-copy-diag").addEventListener("click", () => this.copyDiag());

    const toggleCollapse = () => {
      const panel = document.getElementById("book-panel");
      const collapsed = panel.classList.toggle("collapsed");
      document.getElementById("btn-collapse-book").textContent = collapsed ? "展開する" : "折りたたむ";
      document.getElementById("header-book-arrow").textContent = collapsed ? "▼" : "▲";
    };
    document.getElementById("btn-collapse-book").addEventListener("click", toggleCollapse);
    document.getElementById("btn-toggle-book-panel").addEventListener("click", toggleCollapse);

    // 起動時にIndexedDBから前回保存Bookを自動復元（失敗してもエラーにしない）
    this.restoreFromStorage();
  },

  setHeaderSummary(text, stateClass = "") {
    document.getElementById("header-book-summary").textContent = text;
    const pill = document.getElementById("btn-toggle-book-panel");
    pill.classList.remove("loaded", "error");
    if (stateClass) pill.classList.add(stateClass);
  },

  setStatusBadge(text, kind) {
    const el = document.getElementById("book-status-badge");
    el.textContent = text;
    el.className = "diag-badge " + kind;
  },

  setDiagMessage(text, type = "") {
    const el = document.getElementById("diag-message");
    el.textContent = text;
    el.className = "status-box" + (type ? " " + type : "");
  },

  setSizeWarning(text) {
    const el = document.getElementById("book-size-warn");
    if (!text) {
      el.style.display = "none";
      el.textContent = "";
    } else {
      el.style.display = "block";
      el.textContent = text;
    }
  },

  setProgress(active, pct = 0, text = "") {
    const wrap = document.getElementById("book-progress-wrap");
    wrap.classList.toggle("active", active);
    document.getElementById("book-progress-bar").style.width = `${pct}%`;
    if (text) document.getElementById("book-progress-text").textContent = text;
  },

  async restoreFromStorage() {
    const saved = await BookStorage.load();
    if (!saved || !saved.buffer) return;
    await this.processArrayBuffer(saved.buffer, saved.name || "book.dat", true);
  },

  async handleFile(file) {
    if (file.size > APP_CONFIG.bookExtremeSizeBytes) {
      const mb = (file.size / (1024 * 1024)).toFixed(1);
      const ok = confirm(
        `選択されたファイル（${mb} MB）は非常に大きく、ブラウザのメモリ不足や処理遅延が起きる可能性があります。\nこのまま読み込みを試しますか？`
      );
      if (!ok) {
        this.setSizeWarning(`読み込みをキャンセルしました（${mb} MB）。軽量な book.dat の使用をおすすめします。`);
        return;
      }
    }

    if (file.size > APP_CONFIG.bookWarnSizeBytes) {
      const mb = (file.size / (1024 * 1024)).toFixed(1);
      this.setSizeWarning(
        `注意：ファイルサイズが大きめ（${mb} MB）です。解析に時間がかかる場合があります。` +
        (file.size > APP_CONFIG.bookMaxPersistBytes ? " 50MB超のためIndexedDBへの自動保存は行わずメモリ上で動作します。" : "")
      );
    } else {
      this.setSizeWarning("");
    }

    this.isLoading = true;
    this.setProgress(true, 5, "ファイルを読み込み中…");
    try {
      const buffer = await file.arrayBuffer();
      await this.processArrayBuffer(buffer, file.name, false);
    } catch (err) {
      this.isLoading = false;
      this.setProgress(false);
      this.setStatusBadge("読込失敗", "ng");
      this.setHeaderSummary("Book: 読込失敗", "error");
      this.setDiagMessage(`ファイルの読み取りに失敗しました：${err.message || err}`, "ng");
    }
  },

  async processArrayBuffer(buffer, fileName, fromCache) {
    this.isLoading = true;
    EdaxBookEngine.reset();

    const dump = formatHexDump(buffer, 64);
    document.getElementById("diag-name").textContent = fileName;
    document.getElementById("diag-size").textContent = formatBytes(buffer.byteLength);
    document.getElementById("diag-hexdump").textContent = dump;
    document.getElementById("diag-format").textContent = "解析中…";
    document.getElementById("diag-count").textContent = "—";
    document.getElementById("btn-copy-diag").disabled = false;
    document.getElementById("btn-clear-book").disabled = false;

    this.setStatusBadge("解析中", "warn");
    this.setProgress(true, 10, fromCache ? "保存済みBookを復元・検証中…" : "ヘッダ診断・全件検証中…");

    const res = await EdaxBookEngine.parseBuffer(buffer, fileName, (pct, parsedCount) => {
      this.setProgress(true, pct, `解析中… ${pct}%（${parsedCount.toLocaleString()}局面）`);
    });

    this.isLoading = false;
    this.setProgress(false);

    if (res.ok) {
      let persistNote = fromCache ? "IndexedDBから復元" : "メモリ動作中";
      if (!fromCache) {
        if (buffer.byteLength <= APP_CONFIG.bookMaxPersistBytes) {
          const saveRes = await BookStorage.save({
            name: fileName,
            size: buffer.byteLength,
            buffer,
            savedAt: Date.now()
          });
          persistNote = saveRes.ok ? "IndexedDB保存済" : `メモリ動作（保存不可: ${saveRes.reason}）`;
        } else {
          persistNote = "メモリ動作（50MB超のため未保存）";
        }
      }

      document.getElementById("diag-format").textContent = res.formatLabel;
      document.getElementById("diag-count").textContent = `${res.meta.count.toLocaleString()}局面 / ${persistNote}`;
      this.setStatusBadge("有効（検証OK）", "ok");
      this.setHeaderSummary(`Book: ${res.meta.count.toLocaleString()}局面`, "loaded");
      this.setDiagMessage(
        `Edax形式として正常に検証・読込完了しました。作成日時: ${res.meta.dateStr} / 最大Lv: ${res.meta.maxLevel} / ${res.meta.initNote}`,
        "ok"
      );

      this.lastCopyText = [
        `[Book診断レポート]`,
        `ファイル名: ${fileName}`,
        `サイズ: ${formatBytes(buffer.byteLength)}`,
        `判定: ${res.formatLabel} (OK)`,
        `局面数: ${res.meta.count} / 最大Lv: ${res.meta.maxLevel}`,
        `構造: ${res.meta.schemaDesc}`,
        `初期局面: ${res.meta.initNote}`,
        `先頭64バイト:\n${res.dump}`
      ].join("\n");
    } else {
      EdaxBookEngine.reset();
      document.getElementById("diag-format").textContent = res.formatLabel || "未対応";
      document.getElementById("diag-count").textContent = "0局面（読込中止）";
      this.setStatusBadge(res.aborted ? "中断" : "検証エラー", "ng");
      this.setHeaderSummary(res.aborted ? "Book: 中断" : "Book: 検証エラー", "error");
      this.setDiagMessage(res.reason, "ng");

      this.lastCopyText = [
        `[Book診断レポート（エラー）]`,
        `ファイル名: ${fileName}`,
        `サイズ: ${formatBytes(buffer.byteLength)}`,
        `判定: ${res.formatLabel}`,
        `原因: ${res.reason}`,
        `先頭64バイト:\n${res.dump}`
      ].join("\n");
    }

    PlayApp.render();
  },

  async clearBook() {
    EdaxBookEngine.abortFlag = true;
    EdaxBookEngine.reset();
    await BookStorage.clear();

    this.setSizeWarning("");
    this.setProgress(false);
    document.getElementById("diag-name").textContent = "（未選択）";
    document.getElementById("diag-size").textContent = "—";
    document.getElementById("diag-format").textContent = "待機中";
    document.getElementById("diag-count").textContent = "—";
    document.getElementById("diag-hexdump").textContent = "（ファイル未選択）";
    document.getElementById("btn-copy-diag").disabled = true;
    document.getElementById("btn-clear-book").disabled = true;
    this.lastCopyText = "";

    this.setStatusBadge("未読込", "idle");
    this.setHeaderSummary("Book: 未読込", "");
    this.setDiagMessage("Bookを解除しました（保存データも削除済み）。新しい book.dat を読み込めます。");
    PlayApp.render();
  },

  async copyDiag() {
    if (!this.lastCopyText) return;
    try {
      await navigator.clipboard.writeText(this.lastCopyText);
      const btn = document.getElementById("btn-copy-diag");
      const orig = btn.textContent;
      btn.textContent = "コピーしました";
      setTimeout(() => { btn.textContent = orig; }, 1400);
    } catch {
      alert("クリップボードへのコピーに失敗しました。先頭ダンプを手動選択してコピーしてください。");
    }
  }
};