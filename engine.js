/* ============================================================================
1. CORE LOGIC LAYER（純粋なオセロルールエンジン・共通ユーティリティ）
   ============================================================================ */

const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [ 0, -1],          [ 0, 1],
  [ 1, -1], [ 1, 0], [ 1, 1]
];

const RULE_MODES = {
  standard: {
    id: "standard",
    name: "通常ルール",
    shortName: "通常",
    badge: "",
    description: "標準の中央4石から開始し、終局時に石が多い方が勝ちです。"
  },
  reverse: {
    id: "reverse",
    name: "逆転オセロ",
    shortName: "逆転オセロ",
    badge: "🔀 逆転オセロ（少ない方が勝ち）",
    description: "標準の中央4石から開始し、終局時に石が少ない方が勝ちです（0対Nなら0石の勝ち）。"
  },
  four_corners: {
    id: "four_corners",
    name: "4隅スタート",
    shortName: "4隅スタート",
    badge: "📐 4隅スタート（a1・h8黒 / a8・h1白）",
    description: "中央4石に加え、最初から4隅（a1・h8に黒、a8・h1に白）が置かれた状態で開始します。"
  },
  handicap_black: {
    id: "handicap_black",
    name: "黒ハンデ（黒に2隅）",
    shortName: "黒ハンデ",
    badge: "⚫ 黒ハンデ（a1・h8に黒2隅）",
    description: "中央4石に加え、a1・h8に黒石を配置して開始します（黒番有利）。"
  },
  handicap_white: {
    id: "handicap_white",
    name: "白ハンデ（白に2隅）",
    shortName: "白ハンデ",
    badge: "⚪ 白ハンデ（a8・h1に白2隅）",
    description: "中央4石に加え、a8・h1に白石を配置して開始します（白番有利）。"
  },
  parallel: {
    id: "parallel",
    name: "平行スタート",
    shortName: "平行スタート",
    badge: "🟰 平行スタート（中央が平行配置）",
    description: "中央4石が斜めではなく、d4・e4に黒、d5・e5に白の平行配置から開始します。"
  }
};

// ▼ ここに禁止したい名前（NGワード）をカンマ区切りで追加してください
const NG_PLAYER_NAMES = [
  "木戸", "りょうま", "りんご", "リンゴ", "キド", "キドウ", "きど", "西川"
  // 例: "ngword1", "ngword2"
];

function normalizePlayerNameForNg(name) {
  if (typeof name !== "string") return "";
  return name
    .replace(/[\s\u3000]+/g, "")
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/[\u30A1-\u30F6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60))
    .toLowerCase();
}

function isNgPlayerName(name) {
  const normalizedName = normalizePlayerNameForNg(name);
  if (!normalizedName || !Array.isArray(NG_PLAYER_NAMES) || NG_PLAYER_NAMES.length === 0) {
    return false;
  }
  return NG_PLAYER_NAMES.some(word => {
    if (typeof word !== "string") return false;
    const normalizedWord = normalizePlayerNameForNg(word);
    return normalizedWord.length > 0 && normalizedName.includes(normalizedWord);
  });
}

const Othello = {
  opponent(player) {
    return player === BLACK ? WHITE : BLACK;
  },

  normalizeRuleMode(ruleMode) {
    if (typeof ruleMode === "string" && Object.prototype.hasOwnProperty.call(RULE_MODES, ruleMode)) {
      return ruleMode;
    }
    return "standard";
  },

  getRuleModeInfo(ruleMode) {
    return RULE_MODES[this.normalizeRuleMode(ruleMode)];
  },

  createInitialBoard(ruleMode = "standard") {
    const mode = this.normalizeRuleMode(ruleMode);
    const b = Array.from({ length: 8 }, () => Array(8).fill(EMPTY));

    if (mode === "parallel") {
      // 平行スタート：d4=黒, e4=黒, d5=白, e5=白
      b[3][3] = BLACK; b[3][4] = BLACK;
      b[4][3] = WHITE; b[4][4] = WHITE;
      return b;
    }

    // 標準の中央4石
    b[3][3] = WHITE; b[3][4] = BLACK;
    b[4][3] = BLACK; b[4][4] = WHITE;

    if (mode === "four_corners") {
      // 4隅スタート：a1=黒, h8=黒, a8=白, h1=白
      b[0][0] = BLACK; b[7][7] = BLACK;
      b[7][0] = WHITE; b[0][7] = WHITE;
    } else if (mode === "handicap_black") {
      // 黒ハンデ：a1・h8に黒石
      b[0][0] = BLACK; b[7][7] = BLACK;
    } else if (mode === "handicap_white") {
      // 白ハンデ：a8・h1に白石
      b[7][0] = WHITE; b[0][7] = WHITE;
    }

    return b;
  },

  judgeWinner(board, ruleMode = "standard") {
    const mode = this.normalizeRuleMode(ruleMode);
    const { black, white } = this.countDiscs(board);
    const isReverse = mode === "reverse";
    let winner = EMPTY;

    if (black !== white) {
      if (isReverse) {
        winner = black < white ? BLACK : WHITE;
      } else {
        winner = black > white ? BLACK : WHITE;
      }
    }

    return {
      black,
      white,
      winner,
      isReverse,
      isDraw: winner === EMPTY
    };
  },

  parseBoard(rows) {
    return rows.map(row =>
      row.split("").map(ch => (ch === "B" ? BLACK : ch === "W" ? WHITE : EMPTY))
    );
  },

  cloneBoard(board) {
    return board.map(row => row.slice());
  },

  inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  },

  coordLabel(r, c) {
    return "abcdefgh"[c] + (r + 1);
  },

  // 座標文字列（全角/大文字含む 例: "G6", "ｇ６"）→ [r, c] 変換
  parseCoord(input) {
    if (Array.isArray(input) && input.length === 2) {
      const r = Number(input[0]);
      const c = Number(input[1]);
      return this.inBounds(r, c) ? [r, c] : null;
    }
    if (typeof input !== "string") return null;
    const normalized = input
      .trim()
      .replace(/[Ａ-Ｚａ-ｚ０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .toLowerCase();
    if (!/^[a-h][1-8]$/.test(normalized)) return null;
    const c = normalized.charCodeAt(0) - 97;
    const r = Number(normalized[1]) - 1;
    return [r, c];
  },

  // data.js の board（8x8文字列配列 / 数値配列）または moves（初期配置からの手順配列）を盤面へ展開
  resolveBoardState(item) {
    if (!item) return null;

    if (Array.isArray(item.board) && item.board.length === 8) {
      const board = typeof item.board[0] === "string"
        ? this.parseBoard(item.board)
        : this.cloneBoard(item.board);
      const turn = item.turn === WHITE ? WHITE : BLACK;
      return { board, turn };
    }

    if (Array.isArray(item.moves) && item.moves.length > 0) {
      let board = this.createInitialBoard();
      let cur = BLACK;
      for (const mv of item.moves) {
        const coord = this.parseCoord(mv);
        if (!coord) return null;
        let flips = this.getFlips(board, coord[0], coord[1], cur);
        if (flips.length === 0) {
          const opp = this.opponent(cur);
          const oppFlips = this.getFlips(board, coord[0], coord[1], opp);
          if (oppFlips.length === 0) return null;
          cur = opp;
          flips = oppFlips;
        }
        board = this.applyMove(board, coord[0], coord[1], cur, flips);
        const next = this.opponent(cur);
        if (this.getValidMoves(board, next).length > 0) {
          cur = next;
        } else if (this.getValidMoves(board, cur).length === 0) {
          cur = EMPTY;
        }
      }
      const turn = (item.turn === BLACK || item.turn === WHITE) ? item.turn : cur;
      return { board, turn };
    }

    return null;
  },

  // highlights配列（["f7", ...] や [[r, c], ...]）を Set("r,c") に変換
  toCoordKeySet(list) {
    if (!Array.isArray(list) || list.length === 0) return null;
    const set = new Set();
    for (const item of list) {
      const coord = this.parseCoord(item);
      if (coord) set.add(`${coord[0]},${coord[1]}`);
    }
    return set.size > 0 ? set : null;
  },

  getFlips(board, r, c, player) {
    if (board[r][c] !== EMPTY) return [];
    const opp = this.opponent(player);
    const flips = [];

    for (const [dr, dc] of DIRS) {
      let nr = r + dr;
      let nc = c + dc;
      const line = [];
      while (this.inBounds(nr, nc) && board[nr][nc] === opp) {
        line.push([nr, nc]);
        nr += dr;
        nc += dc;
      }
      if (line.length > 0 && this.inBounds(nr, nc) && board[nr][nc] === player) {
        for (const pos of line) flips.push(pos);
      }
    }
    return flips;
  },

  getValidMoves(board, player) {
    const moves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] !== EMPTY) continue;
        const flips = this.getFlips(board, r, c, player);
        if (flips.length > 0) moves.push({ r, c, flips });
      }
    }
    return moves;
  },

  applyMove(board, r, c, player, preFlips = null) {
    const flips = preFlips || this.getFlips(board, r, c, player);
    const next = this.cloneBoard(board);
    next[r][c] = player;
    for (const [fr, fc] of flips) next[fr][fc] = player;
    return next;
  },

  calcLiberty(board, r, c, flips) {
    let total = 0;
    for (const [fr, fc] of flips) {
      for (const [dr, dc] of DIRS) {
        const nr = fr + dr;
        const nc = fc + dc;
        if (!this.inBounds(nr, nc)) continue;
        if (nr === r && nc === c) continue;
        if (board[nr][nc] === EMPTY) total++;
      }
    }
    return total;
  },

  getDangerMap(board) {
    const map = {};
    for (const item of APP_CONFIG.corners) {
      const [cr, cc] = item.corner;
      if (board[cr][cc] !== EMPTY) continue;
      map[`${item.x[0]},${item.x[1]}`] = "X";
      for (const [cRow, cCol] of item.c) map[`${cRow},${cCol}`] = "C";
    }
    return map;
  },

  countDiscs(board) {
    let black = 0, white = 0, empty = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] === BLACK) black++;
        else if (board[r][c] === WHITE) white++;
        else empty++;
      }
    }
    return { black, white, empty };
  },

  // 2次元配列 → 手番視点ビットボード (player, opponent)
  toBitboards(board, player) {
    const opp = this.opponent(player);
    let p = 0n, o = 0n;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = board[r][c];
        if (cell === EMPTY) continue;
        const bit = 1n << BigInt(r * 8 + c);
        if (cell === player) p |= bit;
        else if (cell === opp) o |= bit;
      }
    }
    return { player: p, opponent: o };
  },

  // 学習用盤面データ（スライド・実践問題）の整合性を自動検証
  validateBoardItem(item) {
    const issues = [];
    const resolved = this.resolveBoardState(item);
    if (!resolved) return issues;

    const { board, turn } = resolved;

    // 1. 中心4マス（d4, e4, d5, e5）が埋まっているか
    const centers = [[3, 3], [3, 4], [4, 3], [4, 4]];
    for (const [r, c] of centers) {
      if (board[r][c] === EMPTY) {
        issues.push(`中心${this.coordLabel(r, c)}が空`);
      }
    }

    // 2. 実践問題の正解手が合法手か
    const ansList = Array.isArray(item.answers)
      ? item.answers
      : (item.answer ? [item.answer] : []);
    for (const ans of ansList) {
      const coord = this.parseCoord(ans);
      if (!coord) {
        issues.push(`正解座標不正:${ans}`);
        continue;
      }
      if (this.getFlips(board, coord[0], coord[1], turn).length === 0) {
        issues.push(`正解${this.coordLabel(coord[0], coord[1])}が非合法`);
      }
    }

    // 3. highlights.good / bad が手番から合法手か（既に石が置かれた確定石ハイライトは除外）
    if (item.highlights) {
      ["good", "bad"].forEach(kind => {
        const list = item.highlights[kind];
        if (!Array.isArray(list)) return;
        list.forEach(coordStr => {
          const coord = this.parseCoord(coordStr);
          if (!coord) return;
          if (board[coord[0]][coord[1]] !== EMPTY) return;
          if (this.getFlips(board, coord[0], coord[1], turn).length === 0) {
            issues.push(`注目手${this.coordLabel(coord[0], coord[1])}が非合法`);
          }
        });
      });
    }

    // 4. checks（合法・非合法・返す石数・開放度・着手後検証）
    if (Array.isArray(item.checks)) {
      for (const chk of item.checks) {
        let simBoard = this.cloneBoard(board);
        let simTurn = turn;
        let simFailed = false;

        if (Array.isArray(chk.after)) {
          for (const step of chk.after) {
            const stepCoord = this.parseCoord(typeof step === "string" ? step : step.coord);
            const stepPlayer = (typeof step === "object" && step && (step.player === BLACK || step.player === WHITE))
              ? step.player
              : simTurn;
            if (!stepCoord) {
              issues.push("検証手順の座標不正");
              simFailed = true;
              break;
            }
            const stepFlips = this.getFlips(simBoard, stepCoord[0], stepCoord[1], stepPlayer);
            if (stepFlips.length === 0) {
              issues.push(`前提手${this.coordLabel(stepCoord[0], stepCoord[1])}が非合法`);
              simFailed = true;
              break;
            }
            simBoard = this.applyMove(simBoard, stepCoord[0], stepCoord[1], stepPlayer, stepFlips);
            simTurn = this.opponent(stepPlayer);
          }
        }
        if (simFailed) continue;

        const target = this.parseCoord(chk.coord);
        if (!target) {
          issues.push(`検証座標不正:${chk.coord}`);
          continue;
        }
        const player = (chk.player === BLACK || chk.player === WHITE) ? chk.player : simTurn;
        const flips = this.getFlips(simBoard, target[0], target[1], player);
        const isLegal = flips.length > 0;
        const label = this.coordLabel(target[0], target[1]);

        if (typeof chk.legal === "boolean" && isLegal !== chk.legal) {
          issues.push(`${label}は${chk.legal ? "合法想定だが非合法" : "非合法想定だが合法"}`);
          continue;
        }
        if (isLegal) {
          if (typeof chk.flips === "number" && flips.length !== chk.flips) {
            issues.push(`${label}返り石:${flips.length}(想定${chk.flips})`);
          }
          if (typeof chk.liberty === "number") {
            const lib = this.calcLiberty(simBoard, target[0], target[1], flips);
            if (lib !== chk.liberty) {
              issues.push(`${label}開放度:${lib}(想定${chk.liberty})`);
            }
          }
        }
      }
    }

    return issues;
  },

  // 不整合がある場合のみ、盤面ラッパーの隅に小さな警告を表示（問題なければ何も出さない）
  renderValidationBadge(containerId, item) {
    const boardEl = document.getElementById(containerId);
    if (!boardEl) return;
    const wrap = boardEl.closest(".board-wrap");
    if (!wrap) return;

    let badge = wrap.querySelector(".data-check-warn");
    const issues = item ? this.validateBoardItem(item) : [];

    if (issues.length === 0) {
      if (badge) badge.remove();
      return;
    }

    if (!badge) {
      badge = document.createElement("div");
      badge.className = "data-check-warn";
      badge.style.cssText =
        "margin-top:6px;padding:4px 8px;border-radius:6px;background:rgba(245,158,11,0.16);" +
        "border:1px solid rgba(245,158,11,0.55);color:#fde68a;font-size:0.72rem;font-weight:700;text-align:right;";
      wrap.appendChild(badge);
    }
    badge.textContent = `⚠ データ確認要（${issues.join(" / ")}）`;
  }
};

/* ============================================================================
2. AI ENGINE LAYER（CPU Lv1〜Lv3 & STEP 3 球児戦 & ヒント & 簡易AI参考値）
   ============================================================================ */

const OthelloAI = {
  evaluateBoard(board, player, ruleMode = "standard") {
    const isReverse = Othello.normalizeRuleMode(ruleMode) === "reverse";
    const sign = isReverse ? -1 : 1;
    const opp = Othello.opponent(player);
    const counts = Othello.countDiscs(board);
    const myMoves = Othello.getValidMoves(board, player);
    const oppMoves = Othello.getValidMoves(board, opp);

    if (myMoves.length === 0 && oppMoves.length === 0) {
      const diff = (player === BLACK ? counts.black - counts.white : counts.white - counts.black);
      return diff * 1000 * sign;
    }

    const dangerMap = Othello.getDangerMap(board);
    let posScore = 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = board[r][c];
        if (cell === EMPTY) continue;
        let w = APP_CONFIG.posWeights[r][c];
        if ((w === -45 || w === -25) && !dangerMap[`${r},${c}`]) w = 5;
        posScore += (cell === player ? w : -w);
      }
    }

    const mobilityScore = (myMoves.length - oppMoves.length) * 10;
    const discDiff = player === BLACK ? counts.black - counts.white : counts.white - counts.black;
    const discWeight = counts.empty <= 12 ? 8 : (counts.empty >= 44 ? -1.5 : 0);

    return (posScore + mobilityScore + discDiff * discWeight) * sign;
  },

  pickLv1(board, moves, ruleMode = "standard") {
    const isReverse = Othello.normalizeRuleMode(ruleMode) === "reverse";
    let bestVal = isReverse ? Infinity : -Infinity;
    let bestList = [];
    for (const m of moves) {
      const better = isReverse ? (m.flips.length < bestVal) : (m.flips.length > bestVal);
      if (better) {
        bestVal = m.flips.length;
        bestList = [m];
      } else if (m.flips.length === bestVal) {
        bestList.push(m);
      }
    }
    return bestList[Math.floor(Math.random() * bestList.length)];
  },

  pickLv2(board, player, moves, ruleMode = "standard") {
    const isReverse = Othello.normalizeRuleMode(ruleMode) === "reverse";
    const sign = isReverse ? -1 : 1;
    const dangerMap = Othello.getDangerMap(board);
    const opp = Othello.opponent(player);
    let bestScore = -Infinity;
    let bestMove = moves[0];

    for (const m of moves) {
      const key = `${m.r},${m.c}`;
      const lib = Othello.calcLiberty(board, m.r, m.c, m.flips);
      const next = Othello.applyMove(board, m.r, m.c, player, m.flips);
      const oppMob = Othello.getValidMoves(next, opp).length;

      let score = -lib * 6 - oppMob * 3;
      if ((m.r === 0 || m.r === 7) && (m.c === 0 || m.c === 7)) score += 140;
      else if (dangerMap[key] === "X") score -= 80;
      else if (dangerMap[key] === "C") score -= 35;

      score = score * sign + Math.random() * 2;
      if (score > bestScore) {
        bestScore = score;
        bestMove = m;
      }
    }
    return bestMove;
  },

  alphaBeta(board, depth, alpha, beta, current, rootPlayer, ruleMode = "standard") {
    const moves = Othello.getValidMoves(board, current);
    const opp = Othello.opponent(current);

    if (depth === 0) return this.evaluateBoard(board, rootPlayer, ruleMode);

    if (moves.length === 0) {
      const oppMoves = Othello.getValidMoves(board, opp);
      if (oppMoves.length === 0) return this.evaluateBoard(board, rootPlayer, ruleMode);
      return this.alphaBeta(board, depth - 1, alpha, beta, opp, rootPlayer, ruleMode);
    }

    if (current === rootPlayer) {
      let best = -Infinity;
      for (const m of moves) {
        const next = Othello.applyMove(board, m.r, m.c, current, m.flips);
        const val = this.alphaBeta(next, depth - 1, alpha, beta, opp, rootPlayer, ruleMode);
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const m of moves) {
        const next = Othello.applyMove(board, m.r, m.c, current, m.flips);
        const val = this.alphaBeta(next, depth - 1, alpha, beta, opp, rootPlayer, ruleMode);
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (beta <= alpha) break;
      }
      return best;
    }
  },

  pickLv3(board, player, moves, ruleMode = "standard") {
    const isReverse = Othello.normalizeRuleMode(ruleMode) === "reverse";
    const sign = isReverse ? -1 : 1;
    const counts = Othello.countDiscs(board);
    const depth = counts.empty <= 10 ? 4 : 3;
    const opp = Othello.opponent(player);
    let bestScore = -Infinity;
    let bestMove = moves[0];

    for (const m of moves) {
      const next = Othello.applyMove(board, m.r, m.c, player, m.flips);
      const libBonus = -Othello.calcLiberty(board, m.r, m.c, m.flips) * 0.8 * sign;
      const val = this.alphaBeta(next, depth - 1, -Infinity, Infinity, opp, player, ruleMode) + libBonus;
      if (val > bestScore) {
        bestScore = val;
        bestMove = m;
      }
    }
    return bestMove;
  },

  // STEP 3練習試合 対戦相手「球児」のブロック別スタイル定義
  step3Profiles: {
    "block-1": {
      name: "球児",
      description: "【石欲張りスタイル】序〜中盤はとにかく最も多く石を返せる手を優先して打ってきます。こちらは石を取り過ぎずに受け、相手の打てる場所が減る感覚を体感しましょう。",
      goalText: "序盤はできるだけ少なく取ることを意識して打ってみよう（全滅には注意！）",
      strategy: "pickStep3Block1"
    },
    "block-2": {
      name: "球児",
      description: "【外打ち・開放スタイル】中割りを狙わず、開放度が大きくなりやすい手や外側に石が増える手を優先して打ってきます。中割りと1方向返しで主導権を握る練習に最適です。",
      goalText: "1方向返しと中割りを意識して、自分の打てる箇所数を相手より多く保とう",
      strategy: "pickStep3Block2"
    },
    "block-3": {
      name: "球児",
      description: "【うっかりX・Cスタイル】基本はLv2相当で打ちますが、Xマス・Cマスが打てる局面でうっかり打ってくることがあります。危険マスを避けつつ隅と確定石を狙いましょう。",
      goalText: "辺を取りすぎず、理由のないX・C打ちを避けて隅と確定石を狙おう！",
      strategy: "pickStep3Block3"
    },
    "block-4": {
      name: "球児",
      description: "【中盤実践スタイル】Lv2〜3ベースで手ごわく打ってきます。返し戻しを避け、開放度と着手可能数を意識して中割りを徹底すればしっかり競り勝てます。",
      goalText: "むき出しになりにくい中割り・開放度と着手可能数を意識して競り勝とう",
      strategy: "pickStep3Block4"
    },
    "block-5": {
      name: "球児",
      description: "【終盤うっかりスタイル】序〜中盤はLv2相当で手堅く打ちますが、終盤（残り14マス以下）になると偶数空きに先に手を出したり手止まりを後回しにすることがあります。偶数理論・逆偶数理論・カウンティングを実践して勝ち切りましょう。",
      goalText: "1マス空きの手止まり・3マス空き（偶数理論）・最終盤のカウンティングを意識して勝ち切ろう！",
      strategy: "pickStep3Block5"
    }
  },

  getStep3CpuProfile(blockId) {
    if (blockId && Object.prototype.hasOwnProperty.call(this.step3Profiles, blockId)) {
      return this.step3Profiles[blockId];
    }
    return {
      name: "球児",
      description: "授業で学んだ手筋を意識しながら対局できる練習試合の相手です。",
      goalText: "授業で学んだ手筋を意識して打ってみよう",
      strategy: null
    };
  },

  // ブロック1：石欲張りCPU（序〜中盤は最多返し優先、終盤は通常寄り）
  pickStep3Block1(board, player, moves) {
    const { empty } = Othello.countDiscs(board);
    if (empty > 12) {
      return this.pickLv1(board, moves);
    }
    return this.pickLv2(board, player, moves);
  },

  // ブロック2：外打ち・開放CPU（中割りを避け、開放度が大きい手・外側の手を優先）
  pickStep3Block2(board, player, moves) {
    const { empty } = Othello.countDiscs(board);
    if (empty <= 8) {
      return this.pickLv2(board, player, moves);
    }

    const scored = moves.map(m => {
      const lib = Othello.calcLiberty(board, m.r, m.c, m.flips);
      const outerDist = Math.max(Math.abs(m.r - 3.5), Math.abs(m.c - 3.5));
      let score = lib * 7 + outerDist * 8 + m.flips.length * 1.5;
      if (lib === 0) score -= 30;
      return { move: m, lib, score };
    });

    if (Math.random() < 0.85) {
      let bestScore = -Infinity;
      let bestMove = scored[0].move;
      for (const item of scored) {
        const val = item.score + Math.random() * 4;
        if (val > bestScore) {
          bestScore = val;
          bestMove = item.move;
        }
      }
      return bestMove;
    }

    const nonNakawari = scored.filter(item => item.lib > 0);
    const pool = nonNakawari.length > 0 ? nonNakawari : scored;
    return pool[Math.floor(Math.random() * pool.length)].move;
  },

  // ブロック3：うっかりX・C型CPU（基本はLv2相当、X/Cが打てる局面で一定確率でうっかり打つ）
  pickStep3Block3(board, player, moves) {
    const cornerMoves = moves.filter(m => (m.r === 0 || m.r === 7) && (m.c === 0 || m.c === 7));
    if (cornerMoves.length > 0) {
      return cornerMoves[Math.floor(Math.random() * cornerMoves.length)];
    }

    const dangerMap = Othello.getDangerMap(board);
    const dangerMoves = moves.filter(m => {
      const tag = dangerMap[`${m.r},${m.c}`];
      return tag === "X" || tag === "C";
    });

    if (dangerMoves.length > 0 && Math.random() < 0.45) {
      return dangerMoves[Math.floor(Math.random() * dangerMoves.length)];
    }

    return this.pickLv2(board, player, moves);
  },

  // ブロック4：中盤実践CPU（Lv2〜3ベース、中割り徹底で競り勝てる実践バランス）
  pickStep3Block4(board, player, moves) {
    const { empty } = Othello.countDiscs(board);
    const opp = Othello.opponent(player);
    const depth = empty <= 10 ? 2 : 1;
    const noiseRange = empty <= 10 ? 8 : 14;
    let bestScore = -Infinity;
    let bestMove = moves[0];

    for (const m of moves) {
      const next = Othello.applyMove(board, m.r, m.c, player, m.flips);
      const libBonus = -Othello.calcLiberty(board, m.r, m.c, m.flips) * 1.4;
      const val = this.alphaBeta(next, depth, -Infinity, Infinity, opp, player) + libBonus + Math.random() * noiseRange;
      if (val > bestScore) {
        bestScore = val;
        bestMove = m;
      }
    }
    return bestMove;
  },

  // 指定マスを含む空きマス連結領域（8方向隣接）のマス数を数える（最大64）
  getEmptyRegionSize(board, startR, startC) {
    if (!Othello.inBounds(startR, startC) || board[startR][startC] !== EMPTY) return 0;
    const visited = new Uint8Array(64);
    const queue = [[startR, startC]];
    visited[startR * 8 + startC] = 1;
    let count = 0;

    while (queue.length > 0) {
      const [r, c] = queue.shift();
      count++;
      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (!Othello.inBounds(nr, nc) || board[nr][nc] !== EMPTY) continue;
        const idx = nr * 8 + nc;
        if (visited[idx]) continue;
        visited[idx] = 1;
        queue.push([nr, nc]);
      }
    }
    return count;
  },

  // ブロック5：終盤うっかりCPU（序〜中盤はLv2、終盤は偶数空き先着・手止まり後回し等が出やすい）
  pickStep3Block5(board, player, moves) {
    const { empty } = Othello.countDiscs(board);
    if (empty > 14) {
      return this.pickLv2(board, player, moves);
    }

    const dangerMap = Othello.getDangerMap(board);
    const opp = Othello.opponent(player);
    const hasNonSingleMove = moves.some(m => this.getEmptyRegionSize(board, m.r, m.c) !== 1);
    const deferSingle = hasNonSingleMove && Math.random() < 0.75;

    let bestScore = -Infinity;
    let bestMove = moves[0];

    for (const m of moves) {
      const key = `${m.r},${m.c}`;
      const lib = Othello.calcLiberty(board, m.r, m.c, m.flips);
      const next = Othello.applyMove(board, m.r, m.c, player, m.flips);
      const oppMob = Othello.getValidMoves(next, opp).length;
      const isCorner = (m.r === 0 || m.r === 7) && (m.c === 0 || m.c === 7);

      let score = -lib * 5 - oppMob * 2.5 + m.flips.length * 1.5;
      if (isCorner) score += 110;
      else if (dangerMap[key] === "X") score -= 65;
      else if (dangerMap[key] === "C") score -= 28;

      const regionSize = this.getEmptyRegionSize(board, m.r, m.c);
      if (empty <= 3) {
        if (isCorner) score += 60;
        score += Math.random() * 28;
      } else {
        if (regionSize === 2 || regionSize === 4) {
          score += 45;
        } else if (regionSize === 1 && deferSingle) {
          score -= 40;
        } else if (regionSize === 3) {
          score -= 10;
        }
        score += Math.random() * 6;
      }

      if (score > bestScore) {
        bestScore = score;
        bestMove = m;
      }
    }
    return bestMove;
  },

  chooseStep3Move(board, player, blockId) {
    const moves = Othello.getValidMoves(board, player);
    if (moves.length === 0) return null;
    const profile = this.step3Profiles[blockId];
    if (profile && profile.strategy && typeof this[profile.strategy] === "function") {
      return this[profile.strategy](board, player, moves);
    }
    return this.pickLv2(board, player, moves);
  },

  chooseMove(board, player, level, ruleMode = "standard") {
    const mode = Othello.normalizeRuleMode(ruleMode);
    const moves = Othello.getValidMoves(board, player);
    if (moves.length === 0) return null;
    if (level === 1) return this.pickLv1(board, moves, mode);
    if (level === 2) return this.pickLv2(board, player, moves, mode);
    return this.pickLv3(board, player, moves, mode);
  },

  // 簡易AI参考値（Book未登録時にユーザーが明示ONにした場合のみ使用）
  getReferenceScores(board, player, legalMoves, ruleMode = "standard") {
    const mode = Othello.normalizeRuleMode(ruleMode);
    const opp = Othello.opponent(player);
    const map = {};
    for (const m of legalMoves) {
      const next = Othello.applyMove(board, m.r, m.c, player, m.flips);
      const raw = this.alphaBeta(next, 1, -Infinity, Infinity, opp, player, mode);
      const scaled = Math.max(-99, Math.min(99, Math.round(raw / 15)));
      map[`${m.r},${m.c}`] = scaled;
    }
    return map;
  },

  getHint(board, player, ruleMode = "standard") {
    const mode = Othello.normalizeRuleMode(ruleMode);
    const moves = Othello.getValidMoves(board, player);
    if (moves.length === 0) return null;

    // 通常ルールかつBookが有効で登録手があれば優先して提示（カスタムルール時は自動スキップ）
    if (mode === "standard" && EdaxBookEngine.valid) {
      const evalRes = EdaxBookEngine.evaluateLegalMoves(board, player, moves);
      if (evalRes.hasAny) {
        let bestMove = null;
        let bestEntry = null;
        for (const m of moves) {
          const entry = evalRes.movesMap[`${m.r},${m.c}`];
          if (!entry) continue;
          if (!bestEntry || entry.score > bestEntry.score) {
            bestMove = m;
            bestEntry = entry;
          }
        }
        if (bestMove && bestEntry) {
          const lv = bestEntry.level > 0 ? ` / Lv${bestEntry.level}` : "";
          return {
            move: bestMove,
            reason: `📖 Book最善手（評価値 ${formatSigned(bestEntry.score)}${lv}）です。`
          };
        }
      }
    }

    const best = this.pickLv3(board, player, moves, mode);
    const lib = Othello.calcLiberty(board, best.r, best.c, best.flips);
    const isCorner = (best.r === 0 || best.r === 7) && (best.c === 0 || best.c === 7);

    if (mode === "reverse") {
      let reason = `石を減らしやすい展開を狙える手です（逆転オセロAI）。`;
      if (!isCorner) {
        const dangerMap = Othello.getDangerMap(board);
        const tag = dangerMap[`${best.r},${best.c}`];
        if (tag === "X" || tag === "C") {
          reason = `相手に隅を取らせて石を増やさせる狙いの手です（逆転オセロAI）。`;
        }
      }
      return { move: best, reason };
    }

    let reason = `開放度 ${lib} でバランスが良い手です（簡易AI）。`;
    if (isCorner) reason = "隅を確保できる絶好のチャンスです！";
    else if (lib === 0) reason = "開放度0の「中割り」です。相手に新しい選択肢を与えません。";
    else if (lib <= 2) reason = `開放度 ${lib} と低く、相手の手を広げにくい好手です（簡易AI）。`;

    return { move: best, reason };
  }
};

/* ============================================================================
3. SHARED BOARD RENDERING & SOUND LAYER（共通盤面描画・効果音）
   ============================================================================ */

function initBoardLabels(colId, rowId) {
  const colEl = document.getElementById(colId);
  const rowEl = document.getElementById(rowId);
  if (colEl) colEl.innerHTML = "abcdefgh".split("").map(ch => `<div>${ch}</div>`).join("");
  if (rowEl) rowEl.innerHTML = "12345678".split("").map(n => `<div>${n}</div>`).join("");
}

function renderBoardElement(containerId, board, options = {}) {
  const {
    moves = [],
    showLiberty = false,
    showDanger = false,
    showBook = false,
    bookEval = null,
    showAiRef = false,
    aiRefMap = null,
    lastMove = null,
    hintCoord = null,
    goodSet = null,
    badSet = null,
    threatCoord = null,
    threatSet = null,
    onCellClick = null
  } = options;

  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";

  const moveMap = {};
  for (const m of moves) moveMap[`${m.r},${m.c}`] = m;
  const dangerMap = showDanger ? Othello.getDangerMap(board) : {};

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const key = `${r},${c}`;
      const cell = document.createElement("div");
      cell.className = "cell";

      const m = moveMap[key];
      if (m) {
        cell.classList.add("legal");
        if (onCellClick) cell.addEventListener("click", () => onCellClick(m));
      }

      if (showDanger && board[r][c] === EMPTY && dangerMap[key]) {
        cell.classList.add(dangerMap[key] === "X" ? "danger-x" : "danger-c");
        const tag = document.createElement("span");
        tag.className = "danger-tag";
        tag.textContent = dangerMap[key];
        cell.appendChild(tag);
      }

      if (lastMove && lastMove[0] === r && lastMove[1] === c) cell.classList.add("last-move");
      if (hintCoord && hintCoord[0] === r && hintCoord[1] === c) cell.classList.add("hint-cell");
      if (goodSet && goodSet.has(key)) cell.classList.add("good-mark");
      if (badSet && badSet.has(key)) cell.classList.add("bad-mark");
      if ((threatCoord && threatCoord[0] === r && threatCoord[1] === c) || (threatSet && threatSet.has(key))) {
        cell.classList.add("threat-mark");
      }

      if (board[r][c] !== EMPTY) {
        const disc = document.createElement("div");
        disc.className = "disc " + (board[r][c] === BLACK ? "black" : "white");
        cell.appendChild(disc);
      } else if (m) {
        const bookEntry = (showBook && bookEval && bookEval.movesMap) ? bookEval.movesMap[key] : null;
        const lib = showLiberty ? Othello.calcLiberty(board, r, c, m.flips) : null;

        if (bookEntry) {
          const isBest = bookEntry.score === bookEval.bestScore;
          const badge = document.createElement("div");
          badge.className = "book-badge " + (
            isBest ? "book-best" :
            bookEntry.score > 0 ? "book-pos" :
            bookEntry.score === 0 ? "book-zero" : "book-neg"
          );
          badge.textContent = formatSigned(bookEntry.score);
          cell.title = `Book評価値: ${formatSigned(bookEntry.score)}石差` + (bookEntry.level > 0 ? ` (Lv${bookEntry.level})` : "");
          cell.appendChild(badge);

          if (showLiberty && lib !== null) {
            const cornerLib = document.createElement("span");
            cornerLib.className = "lib-corner " + (lib <= 2 ? "lib-low" : lib <= 5 ? "lib-mid" : "lib-high");
            cornerLib.textContent = lib;
            cell.appendChild(cornerLib);
          }
        } else if (showAiRef && aiRefMap && aiRefMap[key] !== undefined) {
          const aiBadge = document.createElement("div");
          aiBadge.className = "ai-ref-badge";
          aiBadge.innerHTML = `<span class="ai-ref-tag">参考AI</span><span>${formatSigned(aiRefMap[key])}</span>`;
          cell.title = `参考値（内蔵簡易AI目安）: ${formatSigned(aiRefMap[key])} ※Book未登録`;
          cell.appendChild(aiBadge);

          if (showLiberty && lib !== null) {
            const cornerLib = document.createElement("span");
            cornerLib.className = "lib-corner " + (lib <= 2 ? "lib-low" : lib <= 5 ? "lib-mid" : "lib-high");
            cornerLib.textContent = lib;
            cell.appendChild(cornerLib);
          }
        } else if (showLiberty && lib !== null) {
          const badge = document.createElement("span");
          badge.className = "liberty-badge " + (lib <= 2 ? "lib-low" : lib <= 5 ? "lib-mid" : "lib-high");
          badge.textContent = lib;
          cell.appendChild(badge);
        } else {
          const dot = document.createElement("div");
          dot.className = "legal-dot";
          cell.appendChild(dot);
        }
      }

      container.appendChild(cell);
    }
  }
}

/* -------------------- 効果音マネージャ（Web Audio API） -------------------- */
const SoundManager = {
  ctx: null,
  enabled: true,
  volume: 0.5,

  setEnabled(flag) {
    this.enabled = Boolean(flag);
  },

  setVolume(vol01) {
    const n = Number(vol01);
    if (Number.isFinite(n)) {
      this.volume = Math.max(0, Math.min(1, n));
    }
  },

  ensureContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch (e) {
      return null;
    }
  },

  playPlace(force = false) {
    if (!force && (!this.enabled || this.volume <= 0)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const gainLevel = Math.max(0.01, (force && this.volume <= 0 ? 0.5 : this.volume) * 0.35);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);

      gain.gain.setValueAtTime(gainLevel, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } catch (e) {
      // 再生不可環境では無音で継続
    }
  },

  playCorrect(delaySec = 0, force = false) {
    if (!force && (!this.enabled || this.volume <= 0)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + Math.max(0, delaySec);
      const gainLevel = Math.max(0.01, (force && this.volume <= 0 ? 0.5 : this.volume) * 0.28);
      const notes = [
        { freq: 587.33, offset: 0, dur: 0.11 },
        { freq: 880.0, offset: 0.09, dur: 0.2 }
      ];

      notes.forEach(n => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.freq, start + n.offset);

        gain.gain.setValueAtTime(0.001, start + n.offset);
        gain.gain.linearRampToValueAtTime(gainLevel, start + n.offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + n.offset + n.dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start + n.offset);
        osc.stop(start + n.offset + n.dur + 0.01);
      });
    } catch (e) {
      // 再生不可環境では無音で継続
    }
  },

  playWrong(delaySec = 0, force = false) {
    if (!force && (!this.enabled || this.volume <= 0)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + Math.max(0, delaySec);
      const gainLevel = Math.max(0.01, (force && this.volume <= 0 ? 0.5 : this.volume) * 0.24);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(220, start);
      osc.frequency.exponentialRampToValueAtTime(165, start + 0.16);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(gainLevel, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.19);
    } catch (e) {
      // 再生不可環境では無音で継続
    }
  }
};