/* ============================================================================
2. CORE LOGIC LAYER（純粋なオセロルールエンジン）
   ============================================================================ */

const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [ 0, -1],          [ 0, 1],
  [ 1, -1], [ 1, 0], [ 1, 1]
];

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

  createInitialBoard() {
    const b = Array.from({ length: 8 }, () => Array(8).fill(EMPTY));
    b[3][3] = WHITE; b[3][4] = BLACK;
    b[4][3] = BLACK; b[4][4] = WHITE;
    return b;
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
4. AI ENGINE LAYER（CPU Lv1〜Lv3 & ヒント & 簡易AI参考値）
   ============================================================================ */

const OthelloAI = {
  evaluateBoard(board, player) {
    const opp = Othello.opponent(player);
    const counts = Othello.countDiscs(board);
    const myMoves = Othello.getValidMoves(board, player);
    const oppMoves = Othello.getValidMoves(board, opp);

    if (myMoves.length === 0 && oppMoves.length === 0) {
      const diff = (player === BLACK ? counts.black - counts.white : counts.white - counts.black);
      return diff * 1000;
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

    return posScore + mobilityScore + discDiff * discWeight;
  },

  pickLv1(board, moves) {
    let bestVal = -Infinity;
    let bestList = [];
    for (const m of moves) {
      if (m.flips.length > bestVal) {
        bestVal = m.flips.length;
        bestList = [m];
      } else if (m.flips.length === bestVal) {
        bestList.push(m);
      }
    }
    return bestList[Math.floor(Math.random() * bestList.length)];
  },

  pickLv2(board, player, moves) {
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

      score += Math.random() * 2;
      if (score > bestScore) {
        bestScore = score;
        bestMove = m;
      }
    }
    return bestMove;
  },

  alphaBeta(board, depth, alpha, beta, current, rootPlayer) {
    const moves = Othello.getValidMoves(board, current);
    const opp = Othello.opponent(current);

    if (depth === 0) return this.evaluateBoard(board, rootPlayer);

    if (moves.length === 0) {
      const oppMoves = Othello.getValidMoves(board, opp);
      if (oppMoves.length === 0) return this.evaluateBoard(board, rootPlayer);
      return this.alphaBeta(board, depth - 1, alpha, beta, opp, rootPlayer);
    }

    if (current === rootPlayer) {
      let best = -Infinity;
      for (const m of moves) {
        const next = Othello.applyMove(board, m.r, m.c, current, m.flips);
        const val = this.alphaBeta(next, depth - 1, alpha, beta, opp, rootPlayer);
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const m of moves) {
        const next = Othello.applyMove(board, m.r, m.c, current, m.flips);
        const val = this.alphaBeta(next, depth - 1, alpha, beta, opp, rootPlayer);
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (beta <= alpha) break;
      }
      return best;
    }
  },

  pickLv3(board, player, moves) {
    const counts = Othello.countDiscs(board);
    const depth = counts.empty <= 10 ? 4 : 3;
    const opp = Othello.opponent(player);
    let bestScore = -Infinity;
    let bestMove = moves[0];

    for (const m of moves) {
      const next = Othello.applyMove(board, m.r, m.c, player, m.flips);
      const libBonus = -Othello.calcLiberty(board, m.r, m.c, m.flips) * 0.8;
      const val = this.alphaBeta(next, depth - 1, -Infinity, Infinity, opp, player) + libBonus;
      if (val > bestScore) {
        bestScore = val;
        bestMove = m;
      }
    }
    return bestMove;
  },

  // STEP 3練習試合 専用CPU定義（ブロックIDに紐づけ、ブロック5以降もここへ追加可能）
  step3Profiles: {
    "block-1": {
      name: "石欲張りCPU",
      description: "序〜中盤はとにかく最も多く石を返せる手を優先して打ってきます。こちらは石を取り過ぎずに受け、相手の打てる場所が減る感覚を体感しましょう。",
      goalText: "序盤はできるだけ少なく取ることを意識して打ってみよう（全滅には注意！）",
      strategy: "pickStep3Block1"
    },
    "block-2": {
      name: "外打ち・開放CPU",
      description: "中割りを狙わず、開放度が大きくなりやすい手や外側に石が増える手を優先して打ってきます。中割りと1方向返しで主導権を握る練習に最適です。",
      goalText: "1方向返しと中割りを意識して、自分の打てる箇所数を相手より多く保とう",
      strategy: "pickStep3Block2"
    },
    "block-3": {
      name: "うっかりX・C型CPU",
      description: "基本はLv2相当で打ちますが、Xマス・Cマスが打てる局面でうっかり打ってくることがあります。危険マスを避けつつ隅と確定石を狙いましょう。",
      goalText: "辺を取りすぎず、理由のないX・C打ちを避けて隅と確定石を狙おう！",
      strategy: "pickStep3Block3"
    },
    "block-4": {
      name: "中盤実践CPU",
      description: "Lv2〜3ベースで手ごわく打ってきます。返し戻しを避け、開放度と着手可能数を意識して中割りを徹底すればしっかり競り勝てます。",
      goalText: "むき出しになりにくい中割り・開放度と着手可能数を意識して競り勝とう",
      strategy: "pickStep3Block4"
    },
    "block-5": {
      name: "終盤うっかりCPU",
      description: "序〜中盤はLv2相当で手堅く打ちますが、終盤（残り14マス以下）になると偶数空きに先に手を出したり手止まりを後回しにすることがあります。偶数理論・逆偶数理論・カウンティングを実践して勝ち切りましょう。",
      goalText: "1マス空きの手止まり・3マス空き（偶数理論）・最終盤のカウンティングを意識して勝ち切ろう！",
      strategy: "pickStep3Block5"
    }
  },

  getStep3CpuProfile(blockId) {
    if (blockId && Object.prototype.hasOwnProperty.call(this.step3Profiles, blockId)) {
      return this.step3Profiles[blockId];
    }
    return {
      name: "練習試合CPU",
      description: "授業で学んだ手筋を意識しながら対局できる練習用CPUです。",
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

  chooseMove(board, player, level) {
    const moves = Othello.getValidMoves(board, player);
    if (moves.length === 0) return null;
    if (level === 1) return this.pickLv1(board, moves);
    if (level === 2) return this.pickLv2(board, player, moves);
    return this.pickLv3(board, player, moves);
  },

  // 簡易AI参考値（Book未登録時にユーザーが明示ONにした場合のみ使用）
  getReferenceScores(board, player, legalMoves) {
    const opp = Othello.opponent(player);
    const map = {};
    for (const m of legalMoves) {
      const next = Othello.applyMove(board, m.r, m.c, player, m.flips);
      const raw = this.alphaBeta(next, 1, -Infinity, Infinity, opp, player);
      const scaled = Math.max(-99, Math.min(99, Math.round(raw / 15)));
      map[`${m.r},${m.c}`] = scaled;
    }
    return map;
  },

  getHint(board, player) {
    const moves = Othello.getValidMoves(board, player);
    if (moves.length === 0) return null;

    // Bookが有効で登録手があれば優先して提示
    if (EdaxBookEngine.valid) {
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

    const best = this.pickLv3(board, player, moves);
    const lib = Othello.calcLiberty(board, best.r, best.c, best.flips);
    const isCorner = (best.r === 0 || best.r === 7) && (best.c === 0 || best.c === 7);

    let reason = `開放度 ${lib} でバランスが良い手です（簡易AI）。`;
    if (isCorner) reason = "隅を確保できる絶好のチャンスです！";
    else if (lib === 0) reason = "開放度0の「中割り」です。相手に新しい選択肢を与えません。";
    else if (lib <= 2) reason = `開放度 ${lib} と低く、相手の手を広げにくい好手です（簡易AI）。`;

    return { move: best, reason };
  }
};

/* ============================================================================
5. UI CONTROLLER LAYER（描画・ホーム・ドロワー・用語集・学習の記録・画面制御）
   ============================================================================ */

/* -------------------- 初出1回限定 用語説明ポップアップ -------------------- */
const GlossaryUI = {
  firstOccurrenceMap: new Map(), // term -> contextKey
  popoverEl: null,
  titleEl: null,
  bodyEl: null,
  activeBtn: null,
  activeTerm: null,

  getDict() {
    return (typeof GLOSSARY_DATA !== "undefined" && GLOSSARY_DATA && typeof GLOSSARY_DATA === "object")
      ? GLOSSARY_DATA
      : {};
  },

  init() {
    this.buildFirstOccurrenceIndex();
    this.createPopover();
    this.bindGlobalEvents();
  },

  scanTextForFirstOccurrence(text, contextKey, dict) {
    if (typeof text !== "string" || !text) return;
    const regex = /\[\[([^\[\]]+)\]\]/g;
    let match;
    while ((match = regex.exec(text)) !== null) {
      const term = match[1].trim();
      if (term && Object.prototype.hasOwnProperty.call(dict, term) && !this.firstOccurrenceMap.has(term)) {
        this.firstOccurrenceMap.set(term, contextKey);
      }
    }
  },

  buildFirstOccurrenceIndex() {
    this.firstOccurrenceMap = new Map();
    const dict = this.getDict();
    if (!STEP2_CURRICULUM || !Array.isArray(STEP2_CURRICULUM.blocks)) return;

    STEP2_CURRICULUM.blocks.forEach(block => {
      if (block.status !== "ready") return;

      if (Array.isArray(block.units)) {
        block.units.forEach(unit => {
          if (!Array.isArray(unit.cards)) return;
          unit.cards.forEach((card, slideIdx) => {
            const ctxKey = `slide:${block.id}:${unit.id}:${slideIdx}`;
            if (Array.isArray(card.dialogues)) {
              card.dialogues.forEach(d => {
                if (d && typeof d.text === "string") {
                  this.scanTextForFirstOccurrence(d.text, ctxKey, dict);
                }
              });
            }
            this.scanTextForFirstOccurrence(card.body, ctxKey, dict);
            if (Array.isArray(card.bullets)) {
              card.bullets.forEach(b => this.scanTextForFirstOccurrence(b, ctxKey, dict));
            }
          });
        });
      }

      if (block.practice && Array.isArray(block.practice.questions)) {
        block.practice.questions.forEach((q, qIdx) => {
          const ctxKey = `practice:${block.id}:${q.id || qIdx}`;
          this.scanTextForFirstOccurrence(q.explanation, ctxKey, dict);
        });
      }
    });
  },

  createPopover() {
    if (this.popoverEl) return;
    const pop = document.createElement("div");
    pop.className = "glossary-popover";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-live", "polite");
    pop.setAttribute("aria-hidden", "true");

    const head = document.createElement("div");
    head.className = "glossary-popover-head";

    const title = document.createElement("span");
    title.className = "glossary-popover-title";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "glossary-popover-close";
    closeBtn.setAttribute("aria-label", "閉じる");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => this.close());

    head.appendChild(title);
    head.appendChild(closeBtn);

    const body = document.createElement("div");
    body.className = "glossary-popover-body";

    pop.appendChild(head);
    pop.appendChild(body);
    document.body.appendChild(pop);

    this.popoverEl = pop;
    this.titleEl = title;
    this.bodyEl = body;
  },

  bindGlobalEvents() {
    document.addEventListener("click", e => {
      if (!this.popoverEl || !this.popoverEl.classList.contains("is-open")) return;
      if (this.popoverEl.contains(e.target)) return;
      if (e.target.closest && e.target.closest(".glossary-term")) return;
      this.close();
    });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape") this.close();
    });

    window.addEventListener("resize", () => {
      if (this.popoverEl && this.popoverEl.classList.contains("is-open") && this.activeBtn) {
        this.positionPopover(this.activeBtn);
      }
    });
  },

  buildRichTextFragment(text, contextKey, usedTermsSet = null) {
    const frag = document.createDocumentFragment();
    if (typeof text !== "string" || !text) return frag;

    const dict = this.getDict();
    const used = usedTermsSet || new Set();
    const regex = /\[\[([^\[\]]+)\]\]/g;
    let lastIdx = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIdx) {
        this.appendPlainText(frag, text.slice(lastIdx, match.index));
      }

      const term = match[1].trim();
      const hasDef = Boolean(term && Object.prototype.hasOwnProperty.call(dict, term));
      const isFirstInCurriculum = hasDef && contextKey && this.firstOccurrenceMap.get(term) === contextKey;
      const isFirstInContext = !used.has(term);

      if (isFirstInCurriculum && isFirstInContext) {
        used.add(term);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "glossary-term";
        btn.dataset.term = term;
        btn.setAttribute("aria-expanded", "false");
        btn.textContent = term;
        btn.addEventListener("click", e => {
          e.stopPropagation();
          this.toggle(term, btn);
        });
        frag.appendChild(btn);
      } else {
        this.appendPlainText(frag, term);
      }

      lastIdx = regex.lastIndex;
    }

    if (lastIdx < text.length) {
      this.appendPlainText(frag, text.slice(lastIdx));
    }

    return frag;
  },

  appendPlainText(parent, str) {
    const parts = str.split("\n");
    parts.forEach((part, idx) => {
      if (idx > 0) parent.appendChild(document.createElement("br"));
      if (part) parent.appendChild(document.createTextNode(part));
    });
  },

  toggle(term, anchorBtn) {
    if (this.activeBtn === anchorBtn && this.activeTerm === term && this.popoverEl.classList.contains("is-open")) {
      this.close();
      return;
    }
    this.open(term, anchorBtn);
  },

  open(term, anchorBtn) {
    const dict = this.getDict();
    const desc = dict[term];
    if (!desc || !this.popoverEl) return;

    if (this.activeBtn && this.activeBtn !== anchorBtn) {
      this.activeBtn.classList.remove("is-active");
      this.activeBtn.setAttribute("aria-expanded", "false");
    }

    this.activeBtn = anchorBtn;
    this.activeTerm = term;
    anchorBtn.classList.add("is-active");
    anchorBtn.setAttribute("aria-expanded", "true");

    this.titleEl.textContent = term;
    this.bodyEl.textContent = desc;
    this.popoverEl.classList.add("is-open");
    this.popoverEl.setAttribute("aria-hidden", "false");

    this.positionPopover(anchorBtn);
  },

  positionPopover(anchorBtn) {
    if (!this.popoverEl || !anchorBtn) return;

    // スマホ幅（600px以下）はCSSで画面下部固定カード表示するためJS位置指定をリセット
    if (window.innerWidth <= 600) {
      this.popoverEl.style.left = "";
      this.popoverEl.style.top = "";
      return;
    }

    const rect = anchorBtn.getBoundingClientRect();
    const popRect = this.popoverEl.getBoundingClientRect();
    const margin = 10;

    let left = rect.left + (rect.width / 2) - (popRect.width / 2);
    left = Math.max(margin, Math.min(left, window.innerWidth - popRect.width - margin));

    let top = rect.bottom + 8;
    if (top + popRect.height > window.innerHeight - margin) {
      top = rect.top - popRect.height - 8;
    }
    top = Math.max(margin, top);

    this.popoverEl.style.left = `${Math.round(left)}px`;
    this.popoverEl.style.top = `${Math.round(top)}px`;
  },

  close() {
    if (this.activeBtn) {
      this.activeBtn.classList.remove("is-active");
      this.activeBtn.setAttribute("aria-expanded", "false");
    }
    this.activeBtn = null;
    this.activeTerm = null;
    if (this.popoverEl) {
      this.popoverEl.classList.remove("is-open");
      this.popoverEl.setAttribute("aria-hidden", "true");
    }
  }
};

/* -------------------- ホーム画面コントローラ（#tab-home） -------------------- */
const HomeApp = {
  LAST_ACTIVITY_KEY: "othello_last_activity_v1",
  lastActivity: null,
  recentTarget: null,
  frontierTarget: null,

  init() {
    this.loadLastActivity();

    const recentBtn = document.getElementById("btn-home-recent");
    if (recentBtn) {
      recentBtn.addEventListener("click", () => {
        if (!this.recentTarget) return;
        if (this.recentTarget.type === "unit") {
          LessonApp.openUnit(this.recentTarget.blockId, this.recentTarget.unitIdx, this.recentTarget.slideIndex);
        } else if (this.recentTarget.type === "practice") {
          LessonApp.openPractice(this.recentTarget.blockId, this.recentTarget.questionIndex);
        }
      });
    }

    const frontierBtn = document.getElementById("btn-home-frontier");
    if (frontierBtn) {
      frontierBtn.addEventListener("click", () => {
        if (this.frontierTarget) {
          LessonApp.openUnit(this.frontierTarget.blockId, this.frontierTarget.unitIdx, 0);
        } else {
          LessonApp.showOverview();
        }
      });
    }

    document.querySelectorAll("[data-home-nav]").forEach(btn => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.homeNav;
        if (!target) return;
        DrawerUI.close();
        switchTab(target);
        if (target === "lesson" && LessonApp.view === "overview") {
          LessonApp.renderOverview();
        } else if (target === "play") {
          PlayApp.openFreeMode();
        }
        window.scrollTo({ top: 0, behavior: "auto" });
      });
    });

    this.render();
  },

  loadLastActivity() {
    this.lastActivity = null;
    try {
      const raw = localStorage.getItem(this.LAST_ACTIVITY_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      if (parsed.type === "unit" && typeof parsed.blockId === "string" && typeof parsed.unitId === "string") {
        const slideIdx = Number.isFinite(Number(parsed.slideIndex)) ? Math.max(0, Math.floor(Number(parsed.slideIndex))) : 0;
        this.lastActivity = {
          type: "unit",
          blockId: parsed.blockId,
          unitId: parsed.unitId,
          slideIndex: slideIdx
        };
      } else if (parsed.type === "practice" && typeof parsed.blockId === "string") {
        const qIdx = Number.isFinite(Number(parsed.questionIndex)) ? Math.max(0, Math.floor(Number(parsed.questionIndex))) : 0;
        this.lastActivity = {
          type: "practice",
          blockId: parsed.blockId,
          questionId: typeof parsed.questionId === "string" ? parsed.questionId : "",
          questionIndex: qIdx
        };
      }
    } catch (e) {
      this.lastActivity = null;
    }
  },

  saveLastActivity(activity) {
    if (!activity || typeof activity !== "object") return;
    this.lastActivity = activity;
    try {
      localStorage.setItem(this.LAST_ACTIVITY_KEY, JSON.stringify(activity));
    } catch (e) {
      // 保存不可環境でもメモリ上で継続動作
    }
    if (currentActiveTab === "home") {
      this.render();
    }
    if (typeof CloudSync !== "undefined") {
      CloudSync.scheduleSave();
    }
  },

  clearLastActivity() {
    this.lastActivity = null;
    this.recentTarget = null;
    try {
      localStorage.removeItem(this.LAST_ACTIVITY_KEY);
    } catch (e) {
      // 削除不可環境でもメモリ上の初期化は継続
    }
    this.render();
  },

  resolveRecentTarget() {
    if (!this.lastActivity) return null;
    const blocks = (STEP2_CURRICULUM && Array.isArray(STEP2_CURRICULUM.blocks))
      ? STEP2_CURRICULUM.blocks
      : [];
    const block = blocks.find(b => b.id === this.lastActivity.blockId && b.status === "ready");
    if (!block) return null;

    if (this.lastActivity.type === "unit" && Array.isArray(block.units) && block.units.length > 0) {
      const unitIdx = block.units.findIndex(u => u.id === this.lastActivity.unitId);
      if (unitIdx < 0) return null;
      const unit = block.units[unitIdx];
      const maxSlide = Array.isArray(unit.cards) && unit.cards.length > 0 ? unit.cards.length - 1 : 0;
      const slideIndex = Math.max(0, Math.min(this.lastActivity.slideIndex || 0, maxSlide));
      return {
        type: "unit",
        block,
        blockId: block.id,
        unit,
        unitIdx,
        slideIndex,
        totalSlides: Array.isArray(unit.cards) ? unit.cards.length : 1
      };
    }

    if (this.lastActivity.type === "practice" && block.practice && Array.isArray(block.practice.questions) && block.practice.questions.length > 0) {
      const qs = block.practice.questions;
      let qIdx = -1;
      if (this.lastActivity.questionId) {
        qIdx = qs.findIndex(q => q.id === this.lastActivity.questionId);
      }
      if (qIdx < 0) {
        qIdx = Math.max(0, Math.min(this.lastActivity.questionIndex || 0, qs.length - 1));
      }
      return {
        type: "practice",
        block,
        blockId: block.id,
        practice: block.practice,
        question: qs[qIdx],
        questionIndex: qIdx,
        totalQuestions: qs.length
      };
    }

    return null;
  },

  findResumeInfo() {
    const blocks = (STEP2_CURRICULUM && Array.isArray(STEP2_CURRICULUM.blocks))
      ? STEP2_CURRICULUM.blocks
      : [];

    let totalUnits = 0;
    let doneUnits = 0;
    let totalQuestions = 0;
    let doneQuestions = 0;
    let firstUnit = null;
    let firstIncomplete = null;

    blocks.forEach(block => {
      if (block.status !== "ready") return;

      const uList = Array.isArray(block.units) ? block.units : [];
      uList.forEach((unit, idx) => {
        totalUnits++;
        if (!firstUnit) {
          firstUnit = { block, unit, unitIdx: idx };
        }
        if (LessonApp.completedUnits.has(unit.id)) {
          doneUnits++;
        } else if (!firstIncomplete) {
          firstIncomplete = { block, unit, unitIdx: idx };
        }
      });

      if (block.practice && Array.isArray(block.practice.questions)) {
        totalQuestions += block.practice.questions.length;
        block.practice.questions.forEach(q => {
          if (LessonApp.completedQuestions.has(q.id)) doneQuestions++;
        });
      }
    });

    return {
      totalUnits,
      doneUnits,
      totalQuestions,
      doneQuestions,
      firstUnit,
      firstIncomplete
    };
  },

  render() {
    // 1-A. 直近やってたところからの続き
    const recentPanel = document.querySelector(".home-resume-recent");
    const recentBadge = document.getElementById("home-recent-badge");
    const recentBlock = document.getElementById("home-recent-block");
    const recentTitle = document.getElementById("home-recent-title");
    const recentBtn = document.getElementById("btn-home-recent");

    const recent = this.resolveRecentTarget();
    this.recentTarget = recent;

    if (recent && recent.type === "unit") {
      if (recentPanel) recentPanel.classList.remove("is-empty");
      if (recentBadge) recentBadge.textContent = `授業 ${recent.slideIndex + 1}/${recent.totalSlides}`;
      if (recentBlock) recentBlock.textContent = `ブロック${recent.block.number}：${recent.block.title}`;
      if (recentTitle) recentTitle.textContent = `${recent.unit.code} ${recent.unit.title}`;
      if (recentBtn) {
        recentBtn.disabled = false;
        recentBtn.textContent = "続きから再開 →";
      }
    } else if (recent && recent.type === "practice") {
      if (recentPanel) recentPanel.classList.remove("is-empty");
      if (recentBadge) recentBadge.textContent = `演習 ${recent.questionIndex + 1}/${recent.totalQuestions}`;
      if (recentBlock) recentBlock.textContent = `ブロック${recent.block.number}：${recent.block.title}`;
      if (recentTitle) recentTitle.textContent = `${recent.practice.title}（${recent.question.title}）`;
      if (recentBtn) {
        recentBtn.disabled = false;
        recentBtn.textContent = "演習を再開 →";
      }
    } else {
      if (recentPanel) recentPanel.classList.add("is-empty");
      if (recentBadge) recentBadge.textContent = "履歴なし";
      if (recentBlock) recentBlock.textContent = "直近の学習位置";
      if (recentTitle) recentTitle.textContent = "まだ学習履歴がありません";
      if (recentBtn) {
        recentBtn.disabled = true;
        recentBtn.textContent = "続きから再開 →";
      }
    }

    // 1-B. 一番進んでるところからの続き（最前線）／初回は「初めから」表記
    const info = this.findResumeInfo();
    const isFirstTime = info.doneUnits === 0 && info.doneQuestions === 0 && !recent;
    const frontierHeading = document.getElementById("home-frontier-heading");
    const frontierBadge = document.getElementById("home-frontier-badge");
    const frontierBlock = document.getElementById("home-frontier-block");
    const frontierTitle = document.getElementById("home-frontier-title");
    const frontierBtn = document.getElementById("btn-home-frontier");

    if (frontierHeading) {
      frontierHeading.textContent = isFirstTime ? "初めから学ぶ" : "一番進んでるところからの続き";
    }

    if (info.firstIncomplete) {
      const { block, unit, unitIdx } = info.firstIncomplete;
      this.frontierTarget = { blockId: block.id, unitIdx };

      if (frontierBadge) frontierBadge.textContent = isFirstTime ? "初めから" : (block.stepLabel || `Step ${block.step || 1}`);
      if (frontierBlock) frontierBlock.textContent = `ブロック${block.number}：${block.title}`;
      if (frontierTitle) frontierTitle.textContent = `${unit.code} ${unit.title}`;
      if (frontierBtn) frontierBtn.textContent = isFirstTime ? "初めから始める →" : "続きから始める →";
    } else if (info.firstUnit) {
      const { block, unit, unitIdx } = info.firstUnit;
      this.frontierTarget = { blockId: block.id, unitIdx };

      if (frontierBadge) frontierBadge.textContent = "全単元完了";
      if (frontierBlock) frontierBlock.textContent = "実装済み単元をすべて完了！";
      if (frontierTitle) frontierTitle.textContent = `最初から復習：${unit.code} ${unit.title}`;
      if (frontierBtn) frontierBtn.textContent = "復習する →";
    } else {
      this.frontierTarget = null;
      if (frontierBadge) frontierBadge.textContent = "カリキュラム";
      if (frontierBlock) frontierBlock.textContent = "カリキュラム一覧から学習を始めましょう";
      if (frontierTitle) frontierTitle.textContent = "授業を開く";
      if (frontierBtn) frontierBtn.textContent = "授業を開く →";
    }

    // 2. 全体の学習進捗サマリー
    const pctEl = document.getElementById("home-progress-pct");
    const unitsEl = document.getElementById("home-progress-units");
    const subEl = document.getElementById("home-progress-sub");
    const barEl = document.getElementById("home-progress-bar");
    const noteEl = document.getElementById("home-progress-note");

    const unitPct = info.totalUnits > 0
      ? Math.round((info.doneUnits / info.totalUnits) * 100)
      : 0;

    if (pctEl) pctEl.textContent = `${unitPct}%`;
    if (unitsEl) unitsEl.textContent = `${info.doneUnits} / ${info.totalUnits} 単元`;
    if (subEl) subEl.textContent = `演習 ${info.doneQuestions} / ${info.totalQuestions} 問 クリア`;
    if (barEl) barEl.style.width = `${unitPct}%`;
    if (noteEl) {
      noteEl.textContent = (info.totalUnits > 0 && info.doneUnits === info.totalUnits)
        ? "実装済みの全単元を完了しています！演習やCPU対戦でさらに定着させましょう。"
        : "実装済みの全単元の完了状況を表示しています。";
    }
  }
};

/* -------------------- ドロワーメニューコントローラ -------------------- */
const DrawerUI = {
  isOpen: false,
  playSubmenuOpen: false,
  drawerEl: null,
  overlayEl: null,
  menuBtn: null,
  closeBtn: null,
  playGroupEl: null,
  playToggleBtn: null,
  playSubmenuEl: null,
  playChevronEl: null,

  init() {
    this.drawerEl = document.getElementById("app-drawer");
    this.overlayEl = document.getElementById("drawer-overlay");
    this.menuBtn = document.getElementById("btn-menu");
    this.closeBtn = document.getElementById("btn-drawer-close");
    this.playGroupEl = document.getElementById("drawer-play-group");
    this.playToggleBtn = document.getElementById("btn-drawer-play-toggle");
    this.playSubmenuEl = document.getElementById("drawer-play-submenu");
    this.playChevronEl = document.getElementById("drawer-play-chevron");

    if (this.menuBtn) {
      this.menuBtn.addEventListener("click", () => this.toggle());
    }
    if (this.closeBtn) {
      this.closeBtn.addEventListener("click", () => this.close());
    }
    if (this.overlayEl) {
      this.overlayEl.addEventListener("click", () => this.close());
    }
    if (this.playToggleBtn) {
      this.playToggleBtn.addEventListener("click", () => this.togglePlaySubmenu());
    }

    document.querySelectorAll(".drawer-item").forEach(item => {
      item.addEventListener("click", () => {
        const target = item.dataset.drawerTab;
        const playMode = item.dataset.playMode;
        if (target) {
          switchTab(target);
          if (target === "lesson" && LessonApp.view === "overview") {
            LessonApp.renderOverview();
          } else if (target === "play") {
            if (playMode === "step3") PlayApp.openStep3Mode();
            else if (playMode === "online") PlayApp.openOnlineMode();
            else PlayApp.openFreeMode();
          }
          window.scrollTo({ top: 0, behavior: "auto" });
        }
        this.close();
      });
    });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && this.isOpen) {
        this.close();
      }
    });

    this.setPlaySubmenuOpen(false);
  },

  setPlaySubmenuOpen(isOpen) {
    this.playSubmenuOpen = Boolean(isOpen);
    if (this.playGroupEl) {
      this.playGroupEl.classList.toggle("is-open", this.playSubmenuOpen);
    }
    if (this.playToggleBtn) {
      this.playToggleBtn.setAttribute("aria-expanded", this.playSubmenuOpen ? "true" : "false");
    }
    if (this.playSubmenuEl) {
      this.playSubmenuEl.setAttribute("aria-hidden", this.playSubmenuOpen ? "false" : "true");
    }
    if (this.playChevronEl) {
      this.playChevronEl.textContent = this.playSubmenuOpen ? "▾" : "▸";
    }
  },

  togglePlaySubmenu() {
    this.setPlaySubmenuOpen(!this.playSubmenuOpen);
  },

  open() {
    if (!this.drawerEl || !this.overlayEl) return;
    GlossaryUI.close();
    this.isOpen = true;
    this.setPlaySubmenuOpen(currentActiveTab === "play");
    updateDrawerActiveState();
    this.drawerEl.classList.add("is-open");
    this.drawerEl.setAttribute("aria-hidden", "false");
    this.overlayEl.classList.add("is-open");
    this.overlayEl.setAttribute("aria-hidden", "false");
    document.body.classList.add("drawer-open");
    if (this.menuBtn) {
      this.menuBtn.setAttribute("aria-expanded", "true");
    }
    updateMenuButtonState();
  },

  close() {
    if (!this.drawerEl || !this.overlayEl) return;
    this.isOpen = false;
    this.drawerEl.classList.remove("is-open");
    this.drawerEl.setAttribute("aria-hidden", "true");
    this.overlayEl.classList.remove("is-open");
    this.overlayEl.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-open");
    if (this.menuBtn) {
      this.menuBtn.setAttribute("aria-expanded", "false");
    }
    updateMenuButtonState();
  },

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }
};

/* -------------------- オセロ用語集画面コントローラ（#tab-glossary） -------------------- */
const GlossaryPageApp = {
  searchQuery: "",

  init() {
    const inputEl = document.getElementById("glossary-search-input");
    const clearBtn = document.getElementById("btn-glossary-clear");

    if (inputEl) {
      inputEl.addEventListener("input", () => {
        this.searchQuery = inputEl.value;
        this.render();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        this.searchQuery = "";
        if (inputEl) {
          inputEl.value = "";
          inputEl.focus();
        }
        this.render();
      });
    }

    this.render();
  },

  render() {
    const listEl = document.getElementById("glossary-list");
    const emptyEl = document.getElementById("glossary-empty");
    const countBadge = document.getElementById("glossary-count-badge");
    const clearBtn = document.getElementById("btn-glossary-clear");
    if (!listEl) return;

    const dict = GlossaryUI.getDict();
    const entries = Object.entries(dict);
    const keyword = this.searchQuery.trim().toLowerCase();

    if (clearBtn) {
      clearBtn.style.display = this.searchQuery.length > 0 ? "inline-block" : "none";
    }

    const filtered = keyword
      ? entries.filter(([term, desc]) => {
          return term.toLowerCase().includes(keyword) || String(desc).toLowerCase().includes(keyword);
        })
      : entries;

    if (countBadge) {
      countBadge.textContent = keyword
        ? `${filtered.length} / ${entries.length} 語`
        : `全 ${entries.length} 語`;
    }

    listEl.innerHTML = "";

    if (filtered.length === 0) {
      if (emptyEl) emptyEl.style.display = "block";
      return;
    }

    if (emptyEl) emptyEl.style.display = "none";

    filtered.forEach(([term, desc]) => {
      const card = document.createElement("article");
      card.className = "glossary-card";

      const title = document.createElement("h3");
      title.className = "glossary-card-title";
      title.textContent = term;

      const body = document.createElement("p");
      body.className = "glossary-card-body";
      body.textContent = String(desc);

      card.appendChild(title);
      card.appendChild(body);
      listEl.appendChild(card);
    });
  }
};

/* -------------------- 学習の記録画面コントローラ（#tab-records） -------------------- */
const RecordsApp = {
  STORAGE_KEY: "othello_play_records_v1",
  LEVEL_META: [
    { level: 1, label: "CPU Lv1：多く取る初心者" },
    { level: 2, label: "CPU Lv2：隅と開放度を意識" },
    { level: 3, label: "CPU Lv3：簡易先読み" }
  ],
  playRecords: null,

  createEmptyRecords() {
    return {
      version: 1,
      levels: {
        "1": { win: 0, loss: 0, draw: 0 },
        "2": { win: 0, loss: 0, draw: 0 },
        "3": { win: 0, loss: 0, draw: 0 }
      }
    };
  },

  init() {
    this.loadPlayRecords();
  },

  normalizeCount(val) {
    const n = Number(val);
    return (Number.isFinite(n) && n >= 0) ? Math.floor(n) : 0;
  },

  loadPlayRecords() {
    const base = this.createEmptyRecords();
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && parsed.levels && typeof parsed.levels === "object") {
          ["1", "2", "3"].forEach(lv => {
            const entry = parsed.levels[lv];
            if (entry && typeof entry === "object") {
              base.levels[lv] = {
                win: this.normalizeCount(entry.win),
                loss: this.normalizeCount(entry.loss),
                draw: this.normalizeCount(entry.draw)
              };
            }
          });
        }
      }
    } catch (e) {
      // 保存不可環境・旧データ破損でも初期値で動作
    }
    this.playRecords = base;
  },

  savePlayRecords() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.playRecords));
    } catch (e) {
      // 保存不可環境でもメモリ上で継続動作
    }
  },

  recordGameResult(level, result) {
    if (!this.playRecords) this.loadPlayRecords();
    const lvKey = String(level === 1 || level === 2 || level === 3 ? level : 2);
    if (!this.playRecords.levels[lvKey]) {
      this.playRecords.levels[lvKey] = { win: 0, loss: 0, draw: 0 };
    }
    if (result === "win" || result === "loss" || result === "draw") {
      this.playRecords.levels[lvKey][result] += 1;
      this.savePlayRecords();
      if (typeof CloudSync !== "undefined") {
        CloudSync.scheduleSave();
      }
      if (currentActiveTab === "records") {
        this.render();
      }
    }
  },

  resetPlayRecords() {
    this.playRecords = this.createEmptyRecords();
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (e) {
      // 削除不可環境でもメモリ上の初期化は継続
    }
    this.render();
  },

  render() {
    if (!this.playRecords) this.loadPlayRecords();
    this.renderCurriculumProgress();
    this.renderPlayRecords();
  },

  renderCurriculumProgress() {
    const blocks = (STEP2_CURRICULUM && Array.isArray(STEP2_CURRICULUM.blocks))
      ? STEP2_CURRICULUM.blocks
      : [];

    let totalUnits = 0;
    let doneUnits = 0;
    let totalQuestions = 0;
    let doneQuestions = 0;
    let readyBlocks = 0;
    let doneBlocks = 0;

    blocks.forEach(block => {
      if (block.status !== "ready") return;
      readyBlocks++;
      const uList = Array.isArray(block.units) ? block.units : [];
      const qList = (block.practice && Array.isArray(block.practice.questions))
        ? block.practice.questions
        : [];
      const uDone = uList.filter(u => LessonApp.completedUnits.has(u.id)).length;
      const qDone = qList.filter(q => LessonApp.completedQuestions.has(q.id)).length;

      totalUnits += uList.length;
      doneUnits += uDone;
      totalQuestions += qList.length;
      doneQuestions += qDone;

      const bTotal = uList.length + qList.length;
      if (bTotal > 0 && (uDone + qDone) === bTotal) {
        doneBlocks++;
      }
    });

    const totalItems = totalUnits + totalQuestions;
    const doneItems = doneUnits + doneQuestions;
    const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

    const pctEl = document.getElementById("records-curr-pct");
    const barEl = document.getElementById("records-curr-bar");
    const unitsEl = document.getElementById("records-units-val");
    const questionsEl = document.getElementById("records-questions-val");
    const blocksEl = document.getElementById("records-blocks-val");
    const listEl = document.getElementById("records-block-list");

    if (pctEl) pctEl.textContent = `達成率 ${pct}%`;
    if (barEl) barEl.style.width = `${pct}%`;
    if (unitsEl) unitsEl.textContent = `${doneUnits} / ${totalUnits}`;
    if (questionsEl) questionsEl.textContent = `${doneQuestions} / ${totalQuestions}`;
    if (blocksEl) blocksEl.textContent = `${doneBlocks} / ${readyBlocks}`;
    if (!listEl) return;

    listEl.innerHTML = "";

    const stepGroups = [
      { step: 1, badge: "Step 1", label: "初心者コース" },
      { step: 2, badge: "Step 2", label: "初級者コース" }
    ];

    stepGroups.forEach(group => {
      const groupBlocks = blocks.filter(b => (b.step || 1) === group.step);
      if (groupBlocks.length === 0) return;

      const heading = document.createElement("div");
      heading.className = "records-step-heading";
      heading.innerHTML = `<span class="step-badge step-${group.step}">${LessonApp.escapeHtml(group.badge)}</span><span>${LessonApp.escapeHtml(group.label)}</span>`;
      listEl.appendChild(heading);

      groupBlocks.forEach(block => {
        const isReady = block.status === "ready";
        const row = document.createElement("div");
        row.className = "record-block-row" + (isReady ? "" : " is-coming-soon");

        const mainRow = document.createElement("div");
        mainRow.className = "record-block-main";

        const titleEl = document.createElement("div");
        titleEl.className = "record-block-title";
        titleEl.innerHTML = `<span class="curr-block-num">ブロック${block.number}</span><span>${LessonApp.escapeHtml(block.title)}</span>`;

        const metaEl = document.createElement("div");
        metaEl.className = "record-block-meta";

        if (isReady) {
          const uList = Array.isArray(block.units) ? block.units : [];
          const qList = (block.practice && Array.isArray(block.practice.questions))
            ? block.practice.questions
            : [];
          const uDone = uList.filter(u => LessonApp.completedUnits.has(u.id)).length;
          const qDone = qList.filter(q => LessonApp.completedQuestions.has(q.id)).length;
          const bTotal = uList.length + qList.length;
          const bDone = uDone + qDone;
          const bPct = bTotal > 0 ? Math.round((bDone / bTotal) * 100) : 0;

          metaEl.textContent = bTotal > 0 && bDone === bTotal ? `✓ 完了（100%）` : `${bPct}%`;
          mainRow.appendChild(titleEl);
          mainRow.appendChild(metaEl);
          row.appendChild(mainRow);

          const subEl = document.createElement("div");
          subEl.className = "record-block-sub";
          subEl.textContent = `単元 ${uDone} / ${uList.length} ・ 演習 ${qDone} / ${qList.length}`;
          row.appendChild(subEl);

          const barBg = document.createElement("div");
          barBg.className = "record-block-bar-bg";
          const barFill = document.createElement("div");
          barFill.className = "record-block-bar-fill";
          barFill.style.width = `${bPct}%`;
          barBg.appendChild(barFill);
          row.appendChild(barBg);
        } else {
          metaEl.textContent = "準備中";
          mainRow.appendChild(titleEl);
          mainRow.appendChild(metaEl);
          row.appendChild(mainRow);
        }

        listEl.appendChild(row);
      });
    });
  },

  renderPlayRecords() {
    const levels = this.playRecords.levels;
    let totalWin = 0;
    let totalLoss = 0;
    let totalDraw = 0;

    this.LEVEL_META.forEach(item => {
      const rec = levels[String(item.level)] || { win: 0, loss: 0, draw: 0 };
      totalWin += rec.win;
      totalLoss += rec.loss;
      totalDraw += rec.draw;
    });

    const totalGames = totalWin + totalLoss + totalDraw;
    const totalRate = totalGames > 0 ? `${Math.round((totalWin / totalGames) * 100)}%` : "—";

    const totalEl = document.getElementById("records-play-total");
    const winEl = document.getElementById("records-win-total");
    const lossEl = document.getElementById("records-loss-total");
    const drawEl = document.getElementById("records-draw-total");
    const rateEl = document.getElementById("records-winrate-total");
    const cpuListEl = document.getElementById("records-cpu-list");

    if (totalEl) totalEl.textContent = `通算 ${totalGames} 戦`;
    if (winEl) winEl.textContent = String(totalWin);
    if (lossEl) lossEl.textContent = String(totalLoss);
    if (drawEl) drawEl.textContent = String(totalDraw);
    if (rateEl) rateEl.textContent = totalRate;
    if (!cpuListEl) return;

    cpuListEl.innerHTML = "";

    this.LEVEL_META.forEach(item => {
      const rec = levels[String(item.level)] || { win: 0, loss: 0, draw: 0 };
      const games = rec.win + rec.loss + rec.draw;
      const rate = games > 0 ? `${Math.round((rec.win / games) * 100)}%` : "—";

      const row = document.createElement("div");
      row.className = "record-cpu-row";

      const nameEl = document.createElement("div");
      nameEl.className = "record-cpu-name";
      nameEl.textContent = item.label;

      const statsEl = document.createElement("div");
      statsEl.className = "record-cpu-stats";
      statsEl.innerHTML = `
        <span class="record-cpu-chip is-win">${rec.win}勝</span>
        <span class="record-cpu-chip is-loss">${rec.loss}敗</span>
        <span class="record-cpu-chip is-draw">${rec.draw}分</span>
        <span class="record-cpu-chip is-rate">勝率 ${rate}</span>
      `;

      row.appendChild(nameEl);
      row.appendChild(statsEl);
      cpuListEl.appendChild(row);
    });
  }
};

/* -------------------- マイページ・プロフィール管理（#tab-records 上部） -------------------- */
const ProfileApp = {
  STORAGE_KEY: "othello_user_profile_v1",
  LEGACY_NAME_KEY: "othello_player_name_v1",
  DEFAULT_NAME: "あなた",
  MAX_NAME_LEN: 12,
  MAX_BIO_LEN: 40,
  AVATAR_SIZE: 128,
  MAX_DATA_URL_LEN: 80000,
  PRESET_ICONS: [
    { id: "othello", label: "オセロ石", kind: "othello", glyph: "" },
    { id: "crown",   label: "王冠",     kind: "emoji",   glyph: "👑" },
    { id: "cat",     label: "ネコ",     kind: "emoji",   glyph: "🐱" },
    { id: "dog",     label: "イヌ",     kind: "emoji",   glyph: "🐶" },
    { id: "fox",     label: "キツネ",   kind: "emoji",   glyph: "🦊" },
    { id: "panda",   label: "パンダ",   kind: "emoji",   glyph: "🐼" },
    { id: "owl",     label: "フクロウ", kind: "emoji",   glyph: "🦉" },
    { id: "fire",    label: "炎",       kind: "emoji",   glyph: "🔥" },
    { id: "bolt",    label: "雷",       kind: "emoji",   glyph: "⚡" },
    { id: "clover",  label: "クローバー", kind: "emoji", glyph: "🍀" },
    { id: "star",    label: "星",       kind: "emoji",   glyph: "⭐" },
    { id: "target",  label: "的",       kind: "emoji",   glyph: "🎯" }
  ],
  PRESET_COLORS: [
    { id: "emerald", color: "#0f8a5f", label: "エメラルド" },
    { id: "blue",    color: "#0284c7", label: "ブルー" },
    { id: "indigo",  color: "#4f46e5", label: "インディゴ" },
    { id: "purple",  color: "#9333ea", label: "パープル" },
    { id: "rose",    color: "#e11d48", label: "ローズ" },
    { id: "orange",  color: "#ea580c", label: "オレンジ" },
    { id: "amber",   color: "#ca8a04", label: "アンバー" },
    { id: "slate",   color: "#334155", label: "スレート" }
  ],
  CPU_AVATAR: { type: "special", glyph: "🤖", bg: "#475569" },
  DEFAULT_PEER_AVATAR: { type: "preset", iconId: "othello", bg: "#334155" },
  state: {
    name: "",
    bio: "",
    avatar: {
      type: "preset",
      iconId: "othello",
      bg: "#0f8a5f",
      dataUrl: ""
    }
  },

  init() {
    this.loadProfile();
    this.buildPickers();
    this.bindEvents();
    this.renderAll();
  },

  sanitizeName(raw) {
    if (typeof raw !== "string") return "";
    return raw.trim().slice(0, this.MAX_NAME_LEN);
  },

  sanitizeBio(raw, doTrim = true) {
    if (typeof raw !== "string") return "";
    let out = raw.replace(/[\r\n]+/g, " ");
    if (doTrim) out = out.trim();
    return out.slice(0, this.MAX_BIO_LEN);
  },

  isValidIconId(iconId) {
    return this.PRESET_ICONS.some(item => item.id === iconId);
  },

  isValidBgColor(color) {
    return this.PRESET_COLORS.some(item => item.color === color);
  },

  isValidCustomDataUrl(url) {
    if (typeof url !== "string" || url.length === 0 || url.length > this.MAX_DATA_URL_LEN) {
      return false;
    }
    return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(url);
  },

  pickRandomPreset(excludeIconId = null, excludeBg = null) {
    let icon = this.PRESET_ICONS[Math.floor(Math.random() * this.PRESET_ICONS.length)];
    let col = this.PRESET_COLORS[Math.floor(Math.random() * this.PRESET_COLORS.length)];
    for (let i = 0; i < 6; i++) {
      if (icon.id !== excludeIconId || col.color !== excludeBg) break;
      icon = this.PRESET_ICONS[Math.floor(Math.random() * this.PRESET_ICONS.length)];
      col = this.PRESET_COLORS[Math.floor(Math.random() * this.PRESET_COLORS.length)];
    }
    return { iconId: icon.id, bg: col.color };
  },

  getRawName() {
    const cleaned = this.sanitizeName(this.state.name);
    if (!cleaned || isNgPlayerName(cleaned)) return "";
    return cleaned;
  },

  formatOtherPlayerName(rawName) {
    const cleaned = this.sanitizeName(rawName);
    if (!cleaned || cleaned === this.DEFAULT_NAME || isNgPlayerName(cleaned)) {
      return "相手";
    }
    return cleaned;
  },

  getName() {
    const cleaned = this.getRawName();
    return cleaned || this.DEFAULT_NAME;
  },

  getBio() {
    return this.sanitizeBio(this.state.bio, true);
  },

  getAvatar() {
    return this.state.avatar;
  },

  getOutgoingAvatar() {
    const av = this.state.avatar;
    if (av.type === "custom" && this.isValidCustomDataUrl(av.dataUrl)) {
      return { type: "custom", dataUrl: av.dataUrl };
    }
    return {
      type: "preset",
      iconId: this.isValidIconId(av.iconId) ? av.iconId : this.PRESET_ICONS[0].id,
      bg: this.isValidBgColor(av.bg) ? av.bg : this.PRESET_COLORS[0].color
    };
  },

  sanitizeRemoteAvatar(raw) {
    if (!raw || typeof raw !== "object") {
      return { ...this.DEFAULT_PEER_AVATAR };
    }
    if (raw.type === "custom" && this.isValidCustomDataUrl(raw.dataUrl)) {
      return { type: "custom", dataUrl: raw.dataUrl };
    }
    if (raw.type === "preset" && this.isValidIconId(raw.iconId) && this.isValidBgColor(raw.bg)) {
      return { type: "preset", iconId: raw.iconId, bg: raw.bg };
    }
    return { ...this.DEFAULT_PEER_AVATAR };
  },

  loadProfile() {
    let loaded = false;
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          const cleanName = this.sanitizeName(parsed.name);
          const cleanBio = this.sanitizeBio(parsed.bio, true);
          this.state.name = (cleanName && !isNgPlayerName(cleanName)) ? cleanName : "";
          this.state.bio = (cleanBio && !isNgPlayerName(cleanBio)) ? cleanBio : "";

          const av = parsed.avatar && typeof parsed.avatar === "object" ? parsed.avatar : {};
          const fallback = this.pickRandomPreset();
          const iconId = this.isValidIconId(av.iconId) ? av.iconId : fallback.iconId;
          const bg = this.isValidBgColor(av.bg) ? av.bg : fallback.bg;
          const isCustom = av.type === "custom" && this.isValidCustomDataUrl(av.dataUrl);

          this.state.avatar = {
            type: isCustom ? "custom" : "preset",
            iconId,
            bg,
            dataUrl: isCustom ? av.dataUrl : ""
          };
          loaded = true;
        }
      }
    } catch (e) {
      loaded = false;
    }

    if (!loaded) {
      // 初回起動：プリセット＋背景色をランダム自動設定し、旧キーの名前があれば引き継ぐ
      const initialPreset = this.pickRandomPreset();
      let legacyName = "";
      try {
        const savedLegacy = localStorage.getItem(this.LEGACY_NAME_KEY);
        if (typeof savedLegacy === "string") {
          const cleaned = this.sanitizeName(savedLegacy);
          if (cleaned && !isNgPlayerName(cleaned)) {
            legacyName = cleaned;
          }
        }
      } catch (e) {
        legacyName = "";
      }

      this.state = {
        name: legacyName,
        bio: "",
        avatar: {
          type: "preset",
          iconId: initialPreset.iconId,
          bg: initialPreset.bg,
          dataUrl: ""
        }
      };
      this.saveProfile();
    }
  },

  saveProfile() {
    try {
      const payload = {
        version: 1,
        name: this.state.name,
        bio: this.state.bio,
        avatar: {
          type: this.state.avatar.type,
          iconId: this.state.avatar.iconId,
          bg: this.state.avatar.bg,
          dataUrl: this.state.avatar.type === "custom" ? this.state.avatar.dataUrl : ""
        }
      };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(payload));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e };
    }
  },

  renderAvatarElement(el, avatarData) {
    if (!el) return;
    el.innerHTML = "";
    el.style.background = "";

    const data = avatarData || this.DEFAULT_PEER_AVATAR;

    if (data.type === "custom" && this.isValidCustomDataUrl(data.dataUrl)) {
      el.style.background = "var(--bg-inset)";
      const img = document.createElement("img");
      img.src = data.dataUrl;
      img.alt = "";
      el.appendChild(img);
      return;
    }

    if (data.type === "special") {
      el.style.background = data.bg || "#475569";
      const span = document.createElement("span");
      span.className = "avatar-glyph";
      span.textContent = data.glyph || "🤖";
      el.appendChild(span);
      return;
    }

    const preset = this.PRESET_ICONS.find(item => item.id === data.iconId) || this.PRESET_ICONS[0];
    const bg = this.isValidBgColor(data.bg) ? data.bg : this.PRESET_COLORS[0].color;
    el.style.background = bg;

    if (preset.kind === "othello") {
      const mark = document.createElement("span");
      mark.className = "avatar-othello-mark";
      el.appendChild(mark);
    } else {
      const span = document.createElement("span");
      span.className = "avatar-glyph";
      span.textContent = preset.glyph;
      el.appendChild(span);
    }
  },

  buildPickers() {
    const iconGrid = document.getElementById("profile-icon-grid");
    if (iconGrid) {
      iconGrid.innerHTML = "";
      this.PRESET_ICONS.forEach(item => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "profile-icon-btn";
        btn.dataset.iconId = item.id;
        btn.setAttribute("aria-label", item.label);
        btn.title = item.label;
        if (item.kind === "othello") {
          const mark = document.createElement("span");
          mark.className = "avatar-othello-mark";
          mark.style.width = "22px";
          mark.style.height = "22px";
          mark.style.borderColor = "var(--border)";
          btn.appendChild(mark);
        } else {
          btn.textContent = item.glyph;
        }
        btn.addEventListener("click", () => this.selectPresetIcon(item.id));
        iconGrid.appendChild(btn);
      });
    }

    const colorGrid = document.getElementById("profile-color-grid");
    if (colorGrid) {
      colorGrid.innerHTML = "";
      this.PRESET_COLORS.forEach(item => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "profile-color-btn";
        btn.dataset.bgColor = item.color;
        btn.style.background = item.color;
        btn.setAttribute("aria-label", `背景色：${item.label}`);
        btn.title = item.label;
        btn.addEventListener("click", () => this.selectPresetColor(item.color));
        colorGrid.appendChild(btn);
      });
    }
  },

  bindEvents() {
    // プレイヤー名入力（マイページ・友達と対戦ロビーを双方向同期）
    const profileNameInput = document.getElementById("profile-name-input");
    const onlineNameInput = document.getElementById("online-player-name");
    [profileNameInput, onlineNameInput].forEach(inputEl => {
      if (!inputEl) return;
      inputEl.addEventListener("input", () => {
        this.handleNameInput(inputEl.value, inputEl);
      });
      inputEl.addEventListener("blur", () => {
        this.syncNameUI(null, "");
      });
    });

    // ひとことコメント入力
    const bioInput = document.getElementById("profile-bio-input");
    if (bioInput) {
      bioInput.addEventListener("input", () => {
        this.handleBioInput(bioInput.value, bioInput);
      });
      bioInput.addEventListener("blur", () => {
        this.syncBioUI(null, "");
      });
    }

    // アイコン操作ボタン
    const randomBtn = document.getElementById("btn-profile-random");
    const uploadBtn = document.getElementById("btn-profile-upload");
    const removeBtn = document.getElementById("btn-profile-remove-image");
    const fileInput = document.getElementById("profile-avatar-file");

    if (randomBtn) {
      randomBtn.addEventListener("click", () => this.randomizePreset());
    }
    if (uploadBtn && fileInput) {
      uploadBtn.addEventListener("click", () => fileInput.click());
    }
    if (fileInput) {
      fileInput.addEventListener("change", e => {
        const file = e.target.files && e.target.files[0];
        fileInput.value = "";
        if (file) this.handleAvatarFile(file);
      });
    }
    if (removeBtn) {
      removeBtn.addEventListener("click", () => this.removeCustomImage());
    }
  },

  setAvatarMessage(text = "", type = "") {
    const el = document.getElementById("profile-avatar-msg");
    if (!el) return;
    if (!text) {
      el.style.display = "none";
      el.textContent = "";
      el.className = "status-box";
      return;
    }
    el.style.display = "block";
    el.textContent = text;
    el.className = "status-box" + (type ? " " + type : "");
  },

  setNameError(message = "") {
    const hasError = Boolean(message);
    const profileInput = document.getElementById("profile-name-input");
    const onlineInput = document.getElementById("online-player-name");
    const profileErr = document.getElementById("profile-name-error");
    const onlineErr = document.getElementById("online-player-name-error");

    [profileInput, onlineInput].forEach(el => {
      if (el) el.classList.toggle("is-error", hasError);
    });
    [profileErr, onlineErr].forEach(el => {
      if (!el) return;
      el.textContent = message;
      el.style.display = hasError ? "block" : "none";
    });
  },

  setBioError(message = "") {
    const hasError = Boolean(message);
    const bioInput = document.getElementById("profile-bio-input");
    const bioErr = document.getElementById("profile-bio-error");
    if (bioInput) bioInput.classList.toggle("is-error", hasError);
    if (bioErr) {
      bioErr.textContent = message;
      bioErr.style.display = hasError ? "block" : "none";
    }
  },

  hasCurrentNameNgError() {
    const profileInput = document.getElementById("profile-name-input");
    const onlineInput = document.getElementById("online-player-name");
    const rawA = profileInput ? profileInput.value : "";
    const rawB = onlineInput ? onlineInput.value : "";
    return isNgPlayerName(rawA) || isNgPlayerName(rawB);
  },

  syncNameUI(sourceEl = null, errorMessage = "") {
    const rawVal = this.state.name;
    const displayName = this.getName();
    const profileInput = document.getElementById("profile-name-input");
    const onlineInput = document.getElementById("online-player-name");
    const countEl = document.getElementById("profile-name-count");
    const settingsBadge = document.getElementById("settings-player-name-badge");

    if (profileInput && sourceEl !== profileInput) {
      profileInput.value = rawVal;
    }
    if (onlineInput && sourceEl !== onlineInput) {
      onlineInput.value = rawVal;
    }
    const countSource = errorMessage ? this.sanitizeName(sourceEl ? sourceEl.value : rawVal) : rawVal;
    if (countEl) {
      countEl.textContent = `${countSource.length} / ${this.MAX_NAME_LEN}文字`;
    }
    if (settingsBadge) {
      settingsBadge.textContent = displayName;
    }
    this.setNameError(errorMessage);
    this.renderPreview();
  },

  syncBioUI(sourceEl = null, errorMessage = "") {
    const rawVal = this.state.bio;
    const bioInput = document.getElementById("profile-bio-input");
    const countEl = document.getElementById("profile-bio-count");

    if (bioInput && sourceEl !== bioInput) {
      bioInput.value = rawVal;
    }
    const countSource = errorMessage ? this.sanitizeBio(sourceEl ? sourceEl.value : rawVal, false) : (sourceEl ? this.sanitizeBio(sourceEl.value, false) : rawVal);
    if (countEl) {
      countEl.textContent = `${countSource.length} / ${this.MAX_BIO_LEN}文字`;
    }
    this.setBioError(errorMessage);
    this.renderPreview();
  },

  handleNameInput(rawValue, sourceEl = null) {
    const sanitized = this.sanitizeName(rawValue);
    if (isNgPlayerName(sanitized)) {
      this.syncNameUI(sourceEl, "この名前は使用できません");
      return;
    }

    this.state.name = sanitized;
    this.saveProfile();
    this.syncNameUI(sourceEl, "");
    this.notifyProfileChanged();
  },

  handleBioInput(rawValue, sourceEl = null) {
    const cleaned = this.sanitizeBio(rawValue, false);
    if (sourceEl && sourceEl.value !== cleaned) {
      sourceEl.value = cleaned;
    }
    if (isNgPlayerName(cleaned)) {
      this.syncBioUI(sourceEl, "このコメントは使用できません");
      return;
    }

    this.state.bio = cleaned.trim();
    this.saveProfile();
    this.syncBioUI(sourceEl, "");
    this.notifyProfileChanged();
  },

  selectPresetIcon(iconId) {
    if (!this.isValidIconId(iconId)) return;
    this.state.avatar.type = "preset";
    this.state.avatar.iconId = iconId;
    this.state.avatar.dataUrl = "";
    this.saveProfile();
    this.setAvatarMessage("");
    this.renderAll();
    this.notifyProfileChanged();
  },

  selectPresetColor(color) {
    if (!this.isValidBgColor(color)) return;
    this.state.avatar.type = "preset";
    this.state.avatar.bg = color;
    this.state.avatar.dataUrl = "";
    this.saveProfile();
    this.setAvatarMessage("");
    this.renderAll();
    this.notifyProfileChanged();
  },

  randomizePreset() {
    const next = this.pickRandomPreset(this.state.avatar.iconId, this.state.avatar.bg);
    this.state.avatar.type = "preset";
    this.state.avatar.iconId = next.iconId;
    this.state.avatar.bg = next.bg;
    this.state.avatar.dataUrl = "";
    this.saveProfile();
    this.setAvatarMessage("");
    this.renderAll();
    this.notifyProfileChanged();
  },

  removeCustomImage() {
    this.state.avatar.type = "preset";
    this.state.avatar.dataUrl = "";
    this.saveProfile();
    this.setAvatarMessage("画像を削除し、プリセットアイコンに戻しました。", "ok");
    this.renderAll();
    this.notifyProfileChanged();
  },

  handleAvatarFile(file) {
    if (!file) return;
    const mimeType = typeof file.type === "string" ? file.type.trim().toLowerCase() : "";
    const fileName = typeof file.name === "string" ? file.name.trim() : "";
    const hasImageMime = mimeType.startsWith("image/");
    const hasImageExt = /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(fileName);
    if (!hasImageMime && !hasImageExt) {
      this.setAvatarMessage("画像ファイル（JPEG / PNG / WebP / GIF / BMP / AVIF 等）を選択してください。", "ng");
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      this.setAvatarMessage("画像の読み込みに失敗しました。別の画像ファイルをお試しください。", "ng");
    };
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        this.setAvatarMessage("この画像形式は読み込めませんでした。JPEG・PNG・WebP形式の画像を選択してください。", "ng");
      };
      img.onload = () => {
        try {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          if (!w || !h) {
            this.setAvatarMessage("画像のサイズを取得できませんでした。別の画像をお試しください。", "ng");
            return;
          }

          const side = Math.min(w, h);
          const sx = Math.floor((w - side) / 2);
          const sy = Math.floor((h - side) / 2);

          const canvas = document.createElement("canvas");
          canvas.width = this.AVATAR_SIZE;
          canvas.height = this.AVATAR_SIZE;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            this.setAvatarMessage("画像変換（Canvas）に対応していない環境です。", "ng");
            return;
          }

          // 透過画像（PNG / GIF / WebP 等）でも黒背景にならないよう白で下塗りしてから中央正方形を描画
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, this.AVATAR_SIZE, this.AVATAR_SIZE);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, this.AVATAR_SIZE, this.AVATAR_SIZE);

          let dataUrl = canvas.toDataURL("image/jpeg", 0.8);
          if (dataUrl.length > this.MAX_DATA_URL_LEN) {
            dataUrl = canvas.toDataURL("image/jpeg", 0.62);
          }

          if (!this.isValidCustomDataUrl(dataUrl)) {
            this.setAvatarMessage("画像サイズを十分に圧縮できませんでした。別の画像をお試しください。", "ng");
            return;
          }

          const prevAvatar = { ...this.state.avatar };
          this.state.avatar = {
            ...prevAvatar,
            type: "custom",
            dataUrl
          };

          const saved = this.saveProfile();
          if (!saved.ok) {
            this.state.avatar = prevAvatar;
            this.setAvatarMessage("ブラウザの保存容量上限のため画像を保存できませんでした。プリセットまたは別の画像をご利用ください。", "ng");
            this.renderAll();
            return;
          }

          this.setAvatarMessage("プロフィール画像を更新しました（128×128pxに自動リサイズ済み）。", "ok");
          this.renderAll();
          this.notifyProfileChanged();
        } catch (err) {
          this.setAvatarMessage("画像の変換中にエラーが発生しました。別の画像ファイルをお試しください。", "ng");
        }
      };
      img.src = String(reader.result || "");
    };

    try {
      reader.readAsDataURL(file);
    } catch (e) {
      this.setAvatarMessage("ファイルの読み取りに失敗しました。", "ng");
    }
  },

  renderPreview() {
    const previewAvatar = document.getElementById("profile-preview-avatar");
    const previewName = document.getElementById("profile-preview-name");
    const previewBio = document.getElementById("profile-preview-bio");
    const headerAvatar = document.getElementById("header-profile-avatar");
    const headerBtn = document.getElementById("btn-header-profile");

    const name = this.getName();
    const bio = this.getBio();

    if (previewAvatar) this.renderAvatarElement(previewAvatar, this.state.avatar);
    if (headerAvatar) this.renderAvatarElement(headerAvatar, this.state.avatar);
    if (headerBtn) headerBtn.title = `マイページ（${name}）`;

    if (previewName) previewName.textContent = name;
    if (previewBio) {
      if (bio) {
        previewBio.textContent = bio;
        previewBio.classList.remove("is-empty");
      } else {
        previewBio.textContent = "ひとことコメント未設定";
        previewBio.classList.add("is-empty");
      }
    }
  },

  renderPickerStates() {
    const isCustom = this.state.avatar.type === "custom" && this.isValidCustomDataUrl(this.state.avatar.dataUrl);
    const modeBadge = document.getElementById("profile-avatar-mode-badge");
    const removeBtn = document.getElementById("btn-profile-remove-image");

    if (modeBadge) {
      modeBadge.textContent = isCustom ? "アップロード画像" : "プリセット";
      modeBadge.classList.toggle("is-custom", isCustom);
    }
    if (removeBtn) {
      removeBtn.style.display = isCustom ? "inline-block" : "none";
    }

    document.querySelectorAll("#profile-icon-grid .profile-icon-btn").forEach(btn => {
      const isSelected = !isCustom && btn.dataset.iconId === this.state.avatar.iconId;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });

    document.querySelectorAll("#profile-color-grid .profile-color-btn").forEach(btn => {
      const isSelected = !isCustom && btn.dataset.bgColor === this.state.avatar.bg;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });
  },

  renderAll() {
    this.syncNameUI(null, "");
    this.syncBioUI(null, "");
    this.renderPickerStates();
    this.renderPreview();
  },

  resetProfile() {
    const nextPreset = this.pickRandomPreset();
    this.state = {
      name: "",
      bio: "",
      avatar: {
        type: "preset",
        iconId: nextPreset.iconId,
        bg: nextPreset.bg,
        dataUrl: ""
      }
    };
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      localStorage.removeItem(this.LEGACY_NAME_KEY);
    } catch (e) {
      // 削除不可環境でもメモリ上の初期化は継続
    }
    this.saveProfile();
    this.setAvatarMessage("");
    this.renderAll();
    if (typeof PlayApp !== "undefined") {
      PlayApp.render();
    }
    if (typeof OnlineMatch !== "undefined") {
      if (OnlineMatch.isPlaying()) {
        OnlineMatch.sendHello();
      }
      OnlineMatch.updateTurnUI();
    }
  },

  notifyProfileChanged() {
    if (typeof PlayApp !== "undefined") {
      PlayApp.render();
    }
    if (typeof OnlineMatch !== "undefined") {
      if (OnlineMatch.isPlaying()) {
        OnlineMatch.sendHello();
      }
      OnlineMatch.updateTurnUI();
    }
    if (typeof CloudSync !== "undefined") {
      CloudSync.scheduleSave();
    }
  }
};

const MAIN_TABS = new Set(["home", "lesson", "practice", "play"]);
const SUB_TABS = new Set(["glossary", "records", "settings"]);
let lastMainTab = "home";
let currentActiveTab = "home";

function updateMenuButtonState() {
  const menuBtn = document.getElementById("btn-menu");
  if (menuBtn) {
    const isSubActive = SUB_TABS.has(currentActiveTab);
    menuBtn.classList.toggle("active", DrawerUI.isOpen || isSubActive);
  }
  const headerProfileBtn = document.getElementById("btn-header-profile");
  if (headerProfileBtn) {
    headerProfileBtn.classList.toggle("active", currentActiveTab === "records");
  }
}

function updateDrawerActiveState() {
  const activePlayMode = (typeof PlayApp !== "undefined" && (PlayApp.playMode === "step3" || PlayApp.playMode === "online"))
    ? PlayApp.playMode
    : "free";

  document.querySelectorAll(".drawer-item").forEach(item => {
    const tab = item.dataset.drawerTab;
    let isActive = tab === currentActiveTab;
    if (isActive && tab === "play" && item.dataset.playMode) {
      isActive = item.dataset.playMode === activePlayMode;
    }
    item.classList.toggle("active", isActive);
  });

  const playToggleBtn = document.getElementById("btn-drawer-play-toggle");
  if (playToggleBtn) {
    playToggleBtn.classList.toggle("active", currentActiveTab === "play");
  }
}

function switchTab(target) {
  const safeTarget = (MAIN_TABS.has(target) || SUB_TABS.has(target)) ? target : "home";
  GlossaryUI.close();
  currentActiveTab = safeTarget;

  if (MAIN_TABS.has(safeTarget)) {
    lastMainTab = safeTarget;
  }

  document.querySelectorAll(".tab-panel").forEach(p => {
    p.classList.toggle("active", p.id === `tab-${safeTarget}`);
  });

  updateDrawerActiveState();
  updateMenuButtonState();

  if (safeTarget === "home") {
    HomeApp.render();
  } else if (safeTarget === "glossary") {
    GlossaryPageApp.render();
  } else if (safeTarget === "records") {
    if (typeof CloudSync !== "undefined") {
      CloudSync.renderUI();
    }
    if (typeof FriendService !== "undefined") {
      FriendService.renderAll();
    }
    ProfileApp.renderAll();
    RecordsApp.render();
  }
}

function closeSubpage() {
  const dest = (MAIN_TABS.has(lastMainTab) && lastMainTab !== currentActiveTab)
    ? lastMainTab
    : "home";
  DrawerUI.close();
  switchTab(dest);
  if (dest === "lesson" && LessonApp.view === "overview") {
    LessonApp.renderOverview();
  }
  window.scrollTo({ top: 0, behavior: "auto" });
}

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

/* -------------------- 友達とパーティコード対戦（PeerJS / WebRTC） -------------------- */
const OnlineMatch = {
  ROOM_PREFIX: "othello-app-room-",
  DEFAULT_PEER_NAME: "相手",
  peer: null,
  conn: null,
  state: "idle", // "idle" | "creating" | "waiting" | "connecting" | "playing"
  role: null,    // "host" | "guest" | null
  roomCode: "",
  myColor: BLACK,
  peerName: "相手",
  peerBio: "",
  peerAvatar: null,
  manualClose: false,
  retryCount: 0,
  connectTimeout: null,
  copyMsgTimer: null,
  rematchRequestedByMe: false,
  rematchRequestedByPeer: false,
  gameStarted: false,
  CHAT_MAX_LEN: 120,
  CHAT_MAX_HISTORY: 80,
  chatMessages: [],

  getPeerDisplayName() {
    if (typeof ProfileApp !== "undefined" && typeof ProfileApp.formatOtherPlayerName === "function") {
      return ProfileApp.formatOtherPlayerName(this.peerName);
    }
    const cleaned = String(this.peerName || "").trim().slice(0, 12);
    return (!cleaned || cleaned === "あなた") ? this.DEFAULT_PEER_NAME : cleaned;
  },

  getPeerBio() {
    return typeof this.peerBio === "string" ? this.peerBio : "";
  },

  getPeerAvatar() {
    if (this.peerAvatar) return this.peerAvatar;
    return (typeof ProfileApp !== "undefined") ? ProfileApp.DEFAULT_PEER_AVATAR : null;
  },

  resetPeerProfile() {
    this.peerName = this.DEFAULT_PEER_NAME;
    this.peerBio = "";
    this.peerAvatar = null;
  },

  sendHello() {
    const myRawName = (typeof ProfileApp !== "undefined" && typeof ProfileApp.getRawName === "function")
      ? ProfileApp.getRawName()
      : "";
    const myBio = (typeof ProfileApp !== "undefined") ? ProfileApp.getBio() : "";
    const myAvatar = (typeof ProfileApp !== "undefined") ? ProfileApp.getOutgoingAvatar() : null;
    return this.send({ type: "hello", name: myRawName, bio: myBio, avatar: myAvatar });
  },

  init() {
    const btnCreate = document.getElementById("btn-online-create");
    const btnJoin = document.getElementById("btn-online-join");
    const codeInput = document.getElementById("online-code-input");
    const btnCopy = document.getElementById("btn-online-copy");
    const btnCancel = document.getElementById("btn-online-cancel");
    const btnLeave = document.getElementById("btn-online-leave");
    const btnLeaveBottom = document.getElementById("btn-online-leave-bottom");
    const btnRematch = document.getElementById("btn-online-rematch");

    if (btnCreate) btnCreate.addEventListener("click", () => this.createRoom());
    if (btnJoin) btnJoin.addEventListener("click", () => this.joinRoom());
    if (codeInput) {
      codeInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.joinRoom();
        }
      });
    }
    if (btnCopy) btnCopy.addEventListener("click", () => this.copyRoomCode());
    if (btnCancel) btnCancel.addEventListener("click", () => this.disconnect(true, true, "部屋を閉じました。"));
    if (btnLeave) btnLeave.addEventListener("click", () => this.disconnect(true, true, "部屋を抜けました。"));
    if (btnLeaveBottom) btnLeaveBottom.addEventListener("click", () => this.disconnect(true, true, "部屋を抜けました。"));
    if (btnRematch) btnRematch.addEventListener("click", () => this.handleRematchClick());

    const chatInput = document.getElementById("online-chat-input");
    const chatSendBtn = document.getElementById("btn-online-chat-send");
    if (chatSendBtn) {
      chatSendBtn.addEventListener("click", () => this.sendChatFromInput());
    }
    if (chatInput) {
      chatInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.sendChatFromInput();
        }
      });
      chatInput.addEventListener("input", () => this.setChatError(""));
    }
    document.querySelectorAll(".chat-quick-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const msg = btn.dataset.chatQuick || "";
        if (msg) this.sendChatMessage(msg);
      });
    });

    window.addEventListener("online", () => this.refreshAvailability());
    window.addEventListener("offline", () => {
      if (this.state !== "idle") {
        this.disconnect(false, true, "ネットワーク接続が切れました。オンライン接続時に再度お試しください。", "warn");
      } else {
        this.refreshAvailability();
      }
    });
    window.addEventListener("beforeunload", () => {
      this.send({ type: "leave" });
      this.cleanupResources();
    });

    this.refreshAvailability();
  },

  isAvailable() {
    const hasPeer = typeof Peer === "function";
    const isOnline = (typeof navigator === "undefined") || (navigator.onLine !== false);
    const isFileProtocol = (typeof window !== "undefined" && window.location && window.location.protocol === "file:");
    return hasPeer && isOnline && !isFileProtocol;
  },

  isPlaying() {
    return this.state === "playing" && Boolean(this.conn && this.conn.open);
  },

  generateRoomCode() {
    return String(1000 + Math.floor(Math.random() * 9000));
  },

  normalizeCodeInput(raw) {
    return String(raw || "")
      .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/[^0-9]/g, "")
      .slice(0, 6);
  },

  clearConnectTimeout() {
    if (this.connectTimeout) {
      clearTimeout(this.connectTimeout);
      this.connectTimeout = null;
    }
  },

  cleanupResources() {
    this.clearConnectTimeout();
    this.manualClose = true;
    if (this.conn) {
      try { this.conn.close(); } catch (e) {}
      this.conn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch (e) {}
      this.peer = null;
    }
  },

  send(payload) {
    if (!this.conn || !this.conn.open) return false;
    try {
      this.conn.send(payload);
      return true;
    } catch (e) {
      return false;
    }
  },

  createRoomForInvite(targetName, onRoomReady) {
    this.inviteTargetName = targetName || "フレンド";
    this.onRoomReadyCallback = typeof onRoomReady === "function" ? onRoomReady : null;
    this.createRoom(false, true);
  },

  createRoom(isRetry = false, isInvite = false) {
    if (!this.isAvailable()) {
      this.refreshAvailability();
      return;
    }
    if (typeof SettingsApp !== "undefined" && SettingsApp.hasCurrentNameNgError()) {
      SettingsApp.setPlayerNameError("この名前は使用できません");
      PlayApp.setStatus("この名前は使用できません。別の名前に変更してから部屋を作ってください。", "ng");
      return;
    }
    if (!isRetry) {
      this.retryCount = 0;
      if (!isInvite) {
        this.inviteTargetName = "";
        this.onRoomReadyCallback = null;
      }
    }
    this.cleanupResources();
    this.manualClose = false;
    this.role = "host";
    this.myColor = BLACK;
    this.roomCode = this.generateRoomCode();
    this.state = "creating";
    this.gameStarted = false;
    this.rematchRequestedByMe = false;
    this.rematchRequestedByPeer = false;
    this.resetPeerProfile();

    this.syncUI();
    PlayApp.setStatus(
      this.inviteTargetName ? `${this.inviteTargetName}さんへの対戦部屋を準備しています…` : "部屋を作成しています…",
      ""
    );

    const peerId = this.ROOM_PREFIX + this.roomCode;
    let peer;
    try {
      peer = new Peer(peerId);
    } catch (e) {
      this.handleFatalError("通信の初期化に失敗しました。時間をおいて再度お試しください。");
      return;
    }

    this.peer = peer;

    this.connectTimeout = setTimeout(() => {
      if (this.state === "creating") {
        this.handleFatalError("シグナリングサーバーへ接続できませんでした。通信環境を確認してください。");
      }
    }, 12000);

    peer.on("open", () => {
      if (this.peer !== peer) return;
      this.clearConnectTimeout();
      this.state = "waiting";
      this.syncUI();

      if (this.inviteTargetName) {
        PlayApp.setStatus(`${this.inviteTargetName}さんへ対戦招待を送りました。応答を待っています…`, "");
      } else {
        PlayApp.setStatus(`パーティコード「${this.roomCode}」を発行しました。友達の参加を待っています…`, "");
      }
      PlayApp.render();

      if (typeof this.onRoomReadyCallback === "function") {
        const cb = this.onRoomReadyCallback;
        this.onRoomReadyCallback = null;
        cb(this.roomCode);
      }
    });

    peer.on("connection", conn => {
      if (this.peer !== peer) return;
      if (this.conn && this.conn.open) {
        try { conn.close(); } catch (e) {}
        return;
      }
      this.attachConnection(conn);
    });

    peer.on("error", err => {
      if (this.peer !== peer || this.manualClose) return;
      const errType = err && err.type ? err.type : "";
      if (errType === "unavailable-id" && this.state === "creating" && this.retryCount < 3) {
        this.retryCount++;
        this.createRoom(true, Boolean(this.inviteTargetName));
        return;
      }
      this.handleFatalError("部屋の作成または通信でエラーが発生しました。もう一度お試しください。");
    });

    peer.on("disconnected", () => {
      if (this.peer !== peer || this.manualClose) return;
      if (this.state === "waiting") {
        this.handleFatalError("サーバーとの接続が切れました。再度「部屋を作る」を押してください。");
      }
    });
  },

  joinWithCode(directCode) {
    this.joinRoom(directCode);
  },

  joinRoom(directCode = null) {
    if (!this.isAvailable()) {
      this.refreshAvailability();
      return;
    }
    if (typeof SettingsApp !== "undefined" && SettingsApp.hasCurrentNameNgError()) {
      SettingsApp.setPlayerNameError("この名前は使用できません");
      PlayApp.setStatus("この名前は使用できません。別の名前に変更してから参加してください。", "ng");
      return;
    }
    const inputEl = document.getElementById("online-code-input");
    const rawCode = (typeof directCode === "string" && directCode.length > 0)
      ? directCode
      : (inputEl ? inputEl.value : "");
    const code = this.normalizeCodeInput(rawCode);
    if (inputEl) inputEl.value = code;

    if (code.length < 4 || code.length > 6) {
      PlayApp.setStatus("パーティコードは4〜6桁の半角数字で入力してください。", "warn");
      return;
    }

    this.cleanupResources();
    this.manualClose = false;
    this.role = "guest";
    this.myColor = WHITE;
    this.roomCode = code;
    this.state = "connecting";
    this.gameStarted = false;
    this.rematchRequestedByMe = false;
    this.rematchRequestedByPeer = false;
    this.resetPeerProfile();

    this.syncUI();
    PlayApp.setStatus(`パーティコード「${code}」の部屋に接続しています…`, "");

    let peer;
    try {
      peer = new Peer();
    } catch (e) {
      this.handleFatalError("通信の初期化に失敗しました。時間をおいて再度お試しください。");
      return;
    }

    this.peer = peer;

    this.connectTimeout = setTimeout(() => {
      if (this.state === "connecting") {
        this.handleFatalError(`部屋「${code}」に接続できませんでした。コードが正しいか、相手が待機中か確認してください。`);
      }
    }, 12000);

    peer.on("open", () => {
      if (this.peer !== peer) return;
      try {
        const conn = peer.connect(this.ROOM_PREFIX + code, { reliable: true });
        this.attachConnection(conn);
      } catch (e) {
        this.handleFatalError("部屋への接続開始に失敗しました。");
      }
    });

    peer.on("error", err => {
      if (this.peer !== peer || this.manualClose) return;
      const errType = err && err.type ? err.type : "";
      if (errType === "peer-unavailable") {
        this.handleFatalError(`パーティコード「${code}」の部屋が見つかりませんでした。コードを確認してください。`);
      } else {
        this.handleFatalError("接続中にエラーが発生しました。通信環境とコードを確認して再度お試しください。");
      }
    });
  },

  attachConnection(conn) {
    this.conn = conn;
    this.resetPeerProfile();
    let opened = false;

    const onOpen = () => {
      if (opened || this.conn !== conn) return;
      opened = true;
      this.clearConnectTimeout();
      this.state = "playing";
      this.rematchRequestedByMe = false;
      this.rematchRequestedByPeer = false;

      // 接続確立時にお互いのプロフィール（名前・ひとこと・アイコン）を交換
      this.sendHello();

      if (this.role === "host") {
        this.myColor = BLACK;
        this.send({ type: "start", hostColor: BLACK, roomCode: this.roomCode });
        this.gameStarted = true;
        this.syncUI();
        PlayApp.startOnlineMatch(this.myColor, false);
      } else {
        // ゲスト側：ホストからの start 通知を待つ（未着でも既定の白番で開始できるよう保険）
        this.syncUI();
        if (!this.gameStarted) {
          this.gameStarted = true;
          PlayApp.startOnlineMatch(WHITE, false);
        }
      }
    };

    if (conn.open) {
      onOpen();
    } else {
      conn.on("open", onOpen);
    }

    conn.on("data", data => {
      if (this.conn !== conn) return;
      this.handleIncomingData(data);
    });

    conn.on("close", () => {
      if (this.conn !== conn || this.manualClose) return;
      this.disconnect(false, true, "相手との接続が切れました。新しい部屋を作るか再参加してください。", "warn");
    });

    conn.on("error", () => {
      if (this.conn !== conn || this.manualClose) return;
      this.disconnect(false, true, "通信エラーにより接続が切断されました。", "ng");
    });
  },

  handleIncomingData(data) {
    if (!data || typeof data !== "object") return;

    if (data.type === "hello") {
      this.peerName = (typeof ProfileApp !== "undefined" && typeof ProfileApp.formatOtherPlayerName === "function")
        ? ProfileApp.formatOtherPlayerName(data.name)
        : this.DEFAULT_PEER_NAME;

      const incomingBio = (typeof ProfileApp !== "undefined")
        ? ProfileApp.sanitizeBio(data.bio, true)
        : String(data.bio || "").replace(/[\r\n]+/g, " ").trim().slice(0, 40);
      this.peerBio = (incomingBio && !isNgPlayerName(incomingBio)) ? incomingBio : "";

      this.peerAvatar = (typeof ProfileApp !== "undefined")
        ? ProfileApp.sanitizeRemoteAvatar(data.avatar)
        : null;

      this.syncUI();
      if (PlayApp.playMode === "online") {
        PlayApp.render();
      }
      return;
    }

    if (data.type === "start") {
      const hostColor = data.hostColor === WHITE ? WHITE : BLACK;
      const guestColor = Othello.opponent(hostColor);
      this.myColor = this.role === "host" ? hostColor : guestColor;
      this.state = "playing";
      this.gameStarted = true;
      this.rematchRequestedByMe = false;
      this.rematchRequestedByPeer = false;
      this.sendHello();
      this.syncUI();
      PlayApp.startOnlineMatch(this.myColor, false);
      return;
    }

    if (data.type === "move") {
      if (!this.isPlaying()) return;
      const r = Number(data.r);
      const c = Number(data.c);
      if (Othello.inBounds(r, c)) {
        PlayApp.applyOnlineMove(r, c, false);
      }
      return;
    }

    if (data.type === "rematch_request") {
      if (!this.isPlaying() || !PlayApp.gameOver) return;
      if (this.rematchRequestedByMe) {
        this.send({ type: "rematch_accept" });
        this.startRematch();
      } else {
        this.rematchRequestedByPeer = true;
        this.syncRematchUI();
        PlayApp.setStatus("相手が「もう一度対戦（先後交代）」を希望しています！承諾すると再戦が始まります。", "ok");
      }
      return;
    }

    if (data.type === "rematch_accept") {
      if (!this.isPlaying() || !PlayApp.gameOver) return;
      this.startRematch();
      return;
    }

    if (data.type === "chat") {
      if (!this.isPlaying()) return;
      const incomingText = this.sanitizeChatText(data.text);
      if (incomingText && !isNgPlayerName(incomingText)) {
        this.appendChatMessage("peer", incomingText, data.ts);
      }
      return;
    }

    if (data.type === "leave") {
      this.disconnect(false, true, "相手が部屋を抜けました。", "warn");
    }
  },

  sendMove(r, c) {
    return this.send({ type: "move", r, c });
  },

  onGameOver() {
    this.rematchRequestedByMe = false;
    this.rematchRequestedByPeer = false;
    this.syncRematchUI();
    this.updateTurnUI();
  },

  handleRematchClick() {
    if (!this.isPlaying() || !PlayApp.gameOver) return;

    if (this.rematchRequestedByPeer) {
      this.send({ type: "rematch_accept" });
      this.startRematch();
      return;
    }

    if (this.rematchRequestedByMe) return;
    this.rematchRequestedByMe = true;
    this.send({ type: "rematch_request" });
    this.syncRematchUI();
    PlayApp.setStatus("再戦リクエストを送信しました。相手の承認を待っています…", "");
  },

  startRematch() {
    this.rematchRequestedByMe = false;
    this.rematchRequestedByPeer = false;
    this.myColor = Othello.opponent(this.myColor);
    this.syncUI();
    PlayApp.startOnlineMatch(this.myColor, true);
  },

  disconnect(notifyPeer = true, showStatus = true, customMsg = null, msgType = "") {
    if (notifyPeer) {
      this.send({ type: "leave" });
    }
    if (typeof FriendService !== "undefined" && FriendService.outgoingInvite) {
      FriendService.cancelOutgoingInvite(false);
    }
    this.cleanupResources();
    this.state = "idle";
    this.role = null;
    this.roomCode = "";
    this.inviteTargetName = "";
    this.onRoomReadyCallback = null;
    this.gameStarted = false;
    this.rematchRequestedByMe = false;
    this.rematchRequestedByPeer = false;
    this.resetPeerProfile();
    this.clearChat();

    this.syncUI();

    if (PlayApp.playMode === "online") {
      PlayApp.resetOnlineBoardState(
        showStatus ? (customMsg || "部屋を作るか、パーティコードを入力して参加してください。") : null,
        msgType
      );
    }
  },

  handleFatalError(message) {
    if (typeof FriendService !== "undefined" && FriendService.outgoingInvite) {
      FriendService.cancelOutgoingInvite(false);
    }
    this.cleanupResources();
    this.state = "idle";
    this.role = null;
    this.roomCode = "";
    this.inviteTargetName = "";
    this.onRoomReadyCallback = null;
    this.gameStarted = false;
    this.rematchRequestedByMe = false;
    this.rematchRequestedByPeer = false;
    this.resetPeerProfile();
    this.clearChat();

    this.syncUI();
    if (PlayApp.playMode === "online") {
      PlayApp.resetOnlineBoardState(message, "ng");
    }
  },

  copyRoomCode() {
    if (!this.roomCode) return;
    const msgEl = document.getElementById("online-copy-msg");
    const showCopied = () => {
      if (!msgEl) return;
      msgEl.textContent = "コピーしました";
      if (this.copyMsgTimer) clearTimeout(this.copyMsgTimer);
      this.copyMsgTimer = setTimeout(() => {
        msgEl.textContent = "";
      }, 2200);
    };

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(this.roomCode).then(showCopied).catch(() => {
          this.fallbackCopyText(this.roomCode, showCopied);
        });
      } else {
        this.fallbackCopyText(this.roomCode, showCopied);
      }
    } catch (e) {
      this.fallbackCopyText(this.roomCode, showCopied);
    }
  },

  fallbackCopyText(text, onDone) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      if (onDone) onDone();
    } catch (e) {
      // コピー不可環境でもエラーにしない
    }
  },

  refreshAvailability() {
    this.syncUI();
    if (PlayApp.playMode === "online" && this.state === "idle") {
      if (!this.isAvailable()) {
        PlayApp.setStatus("オンライン接続時（GitHub Pages等）に利用できます。", "warn");
      } else {
        PlayApp.setStatus("「部屋を作る」か、友達のパーティコードを入力して「参加する」を押してください。", "");
      }
      PlayApp.render();
    }
  },

  syncRematchUI() {
    const box = document.getElementById("online-rematch-box");
    const note = document.getElementById("online-rematch-note");
    const btn = document.getElementById("btn-online-rematch");
    if (!box || !note || !btn) return;

    const showBox = this.isPlaying() && PlayApp.gameOver;
    box.style.display = showBox ? "block" : "none";
    if (!showBox) return;

    if (this.rematchRequestedByPeer) {
      note.textContent = "相手が先後を入れ替えての再戦を希望しています！";
      btn.disabled = false;
      btn.textContent = "再戦を承諾する（先後交代）";
    } else if (this.rematchRequestedByMe) {
      note.textContent = "再戦リクエストを送信しました。相手の承認を待っています…";
      btn.disabled = true;
      btn.textContent = "承認待ち…";
    } else {
      note.textContent = "終局しました。先後を入れ替えてもう一度対戦できます。";
      btn.disabled = false;
      btn.textContent = "もう一度対戦（先後交代）";
    }
  },

  updateTurnUI() {
    const myName = (typeof ProfileApp !== "undefined") ? ProfileApp.getName() : "あなた";
    const oppName = this.getPeerDisplayName();
    const colorBadge = document.getElementById("online-my-color-badge");
    const turnBadge = document.getElementById("online-turn-badge");
    if (colorBadge) {
      colorBadge.textContent = this.myColor === BLACK ? `${myName}：黒（先手）` : `${myName}：白（後手）`;
    }
    if (turnBadge) {
      if (!this.isPlaying()) {
        turnBadge.textContent = "待機中";
        turnBadge.className = "online-turn-pill is-opp-turn";
      } else if (PlayApp.gameOver) {
        turnBadge.textContent = "終局";
        turnBadge.className = "online-turn-pill is-gameover";
      } else if (PlayApp.turn === this.myColor) {
        turnBadge.textContent = `${myName}の手番`;
        turnBadge.className = "online-turn-pill is-my-turn";
      } else {
        turnBadge.textContent = `${oppName}の手番`;
        turnBadge.className = "online-turn-pill is-opp-turn";
      }
    }
  },

  updatePeerCardUI() {
    const card = document.getElementById("online-peer-card");
    const waitNote = document.getElementById("online-peer-wait-note");
    const avatarEl = document.getElementById("online-peer-avatar");
    const nameEl = document.getElementById("online-peer-name");
    const bioEl = document.getElementById("online-peer-bio");

    const isOnlineMode = typeof PlayApp !== "undefined" && PlayApp.playMode === "online";
    const show = this.state === "playing";

    if (waitNote) {
      waitNote.style.display = (isOnlineMode && !show) ? "block" : "none";
    }
    if (!card) return;

    card.style.display = show ? "flex" : "none";
    if (!show) return;

    if (avatarEl && typeof ProfileApp !== "undefined") {
      ProfileApp.renderAvatarElement(avatarEl, this.getPeerAvatar());
    }
    if (nameEl) {
      nameEl.textContent = this.getPeerDisplayName();
    }
    if (bioEl) {
      const bio = this.getPeerBio();
      bioEl.textContent = bio;
      bioEl.style.display = bio ? "block" : "none";
    }
  },

  /* ---------- オンライン対戦チャット ---------- */
  sanitizeChatText(raw) {
    if (typeof raw !== "string") return "";
    return raw.replace(/[\r\n]+/g, " ").trim().slice(0, this.CHAT_MAX_LEN);
  },

  setChatError(message = "") {
    const errEl = document.getElementById("online-chat-error");
    const inputEl = document.getElementById("online-chat-input");
    const hasErr = Boolean(message);
    if (inputEl) inputEl.classList.toggle("is-error", hasErr);
    if (errEl) {
      errEl.textContent = message;
      errEl.style.display = hasErr ? "block" : "none";
    }
  },

  formatChatTime(ts) {
    const d = new Date(Number.isFinite(Number(ts)) ? Number(ts) : Date.now());
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  },

  sendChatFromInput() {
    const inputEl = document.getElementById("online-chat-input");
    if (!inputEl) return;
    const sent = this.sendChatMessage(inputEl.value);
    if (sent) {
      inputEl.value = "";
    }
  },

  sendChatMessage(rawText) {
    if (!this.isPlaying()) return false;
    const text = this.sanitizeChatText(rawText);
    if (!text) return false;
    if (isNgPlayerName(text)) {
      this.setChatError("使用できない言葉が含まれているため送信できません");
      return false;
    }

    this.setChatError("");
    const ts = Date.now();
    const ok = this.send({ type: "chat", text, ts });
    if (!ok) {
      this.setChatError("メッセージの送信に失敗しました");
      return false;
    }
    this.appendChatMessage("me", text, ts);
    return true;
  },

  appendChatMessage(sender, text, ts = Date.now()) {
    const clean = this.sanitizeChatText(text);
    if (!clean) return;
    this.chatMessages.push({
      sender: sender === "me" ? "me" : "peer",
      text: clean,
      ts: Number(ts) || Date.now()
    });
    if (this.chatMessages.length > this.CHAT_MAX_HISTORY) {
      this.chatMessages = this.chatMessages.slice(-this.CHAT_MAX_HISTORY);
    }
    this.renderChatMessages();
  },

  clearChat() {
    this.chatMessages = [];
    const inputEl = document.getElementById("online-chat-input");
    if (inputEl) inputEl.value = "";
    this.setChatError("");
    this.renderChatMessages();
  },

  renderChatMessages() {
    const listEl = document.getElementById("online-chat-messages");
    if (!listEl) return;
    listEl.innerHTML = "";

    if (this.chatMessages.length === 0) {
      const empty = document.createElement("div");
      empty.className = "online-chat-empty";
      empty.id = "online-chat-empty";
      empty.textContent = this.isPlaying()
        ? "メッセージを送ってあいさつしてみましょう！"
        : "対局が始まると相手とチャットできます。";
      listEl.appendChild(empty);
      return;
    }

    const myName = (typeof ProfileApp !== "undefined") ? ProfileApp.getName() : "あなた";
    const oppName = this.getPeerDisplayName();

    this.chatMessages.forEach(msg => {
      const row = document.createElement("div");
      row.className = "chat-msg-row " + (msg.sender === "me" ? "is-me" : "is-peer");

      const meta = document.createElement("div");
      meta.className = "chat-meta";
      meta.textContent = `${msg.sender === "me" ? myName : oppName} ・ ${this.formatChatTime(msg.ts)}`;

      const bubble = document.createElement("div");
      bubble.className = "chat-bubble";
      bubble.textContent = msg.text;

      row.appendChild(meta);
      row.appendChild(bubble);
      listEl.appendChild(row);
    });

    listEl.scrollTop = listEl.scrollHeight;
  },

  syncChatUI() {
    const playing = this.isPlaying();
    const badge = document.getElementById("online-chat-badge");
    const inputEl = document.getElementById("online-chat-input");
    const sendBtn = document.getElementById("btn-online-chat-send");

    if (badge) {
      badge.textContent = playing ? "接続中" : "未接続";
    }
    if (inputEl) inputEl.disabled = !playing;
    if (sendBtn) sendBtn.disabled = !playing;

    document.querySelectorAll(".chat-quick-btn").forEach(btn => {
      btn.disabled = !playing;
    });

    this.renderChatMessages();
  },

  syncUI() {
    const available = this.isAvailable();
    const offlineNote = document.getElementById("online-offline-note");
    const nameBar = document.getElementById("online-name-bar");
    const lobby = document.getElementById("online-lobby");
    const waiting = document.getElementById("online-waiting");
    const connectedBar = document.getElementById("online-connected-bar");
    const actionsCard = document.getElementById("play-online-actions-card");
    const connBadge = document.getElementById("online-conn-badge");
    const btnCreate = document.getElementById("btn-online-create");
    const btnJoin = document.getElementById("btn-online-join");
    const codeInput = document.getElementById("online-code-input");
    const roomCodeEl = document.getElementById("online-room-code");
    const activeCodeEl = document.getElementById("online-active-code");

    if (offlineNote) {
      offlineNote.style.display = available ? "none" : "block";
    }

    const disableLobbyInputs = !available || this.state === "creating" || this.state === "connecting";
    if (btnCreate) btnCreate.disabled = disableLobbyInputs;
    if (btnJoin) btnJoin.disabled = disableLobbyInputs;
    if (codeInput) codeInput.disabled = disableLobbyInputs;

    const showLobby = this.state === "idle" || this.state === "creating" || this.state === "connecting";
    if (nameBar) {
      nameBar.style.display = showLobby ? "flex" : "none";
    }
    if (lobby) {
      lobby.style.display = showLobby ? "grid" : "none";
    }
    if (waiting) {
      waiting.style.display = this.state === "waiting" ? "flex" : "none";
    }
    if (connectedBar) {
      connectedBar.style.display = this.state === "playing" ? "flex" : "none";
    }
    if (actionsCard && PlayApp.playMode === "online") {
      actionsCard.style.display = this.state === "playing" ? "block" : "none";
    }

    if (roomCodeEl) roomCodeEl.textContent = this.roomCode || "----";
    if (activeCodeEl) activeCodeEl.textContent = this.roomCode || "----";

    if (connBadge) {
      if (!available) {
        connBadge.textContent = "オフライン";
        connBadge.className = "online-conn-badge is-offline";
      } else if (this.state === "playing") {
        connBadge.textContent = "接続中（対局中）";
        connBadge.className = "online-conn-badge is-connected";
      } else if (this.state === "waiting") {
        connBadge.textContent = "接続待機中…";
        connBadge.className = "online-conn-badge is-waiting";
      } else if (this.state === "creating" || this.state === "connecting") {
        connBadge.textContent = "接続処理中…";
        connBadge.className = "online-conn-badge is-waiting";
      } else {
        connBadge.textContent = "未接続";
        connBadge.className = "online-conn-badge is-idle";
      }
    }

    this.updatePeerCardUI();
    this.updateTurnUI();
    this.syncRematchUI();
    this.syncChatUI();
    if (typeof FriendService !== "undefined") {
      FriendService.renderInviteBanner();
    }
  }
};

/* -------------------- TAB 1: 実戦コントローラ -------------------- */
const PlayApp = {
  board: Othello.createInitialBoard(),
  turn: BLACK,
  humanColor: BLACK,
  cpuLevel: 2,
  playMode: "free", // "free" | "step3" | "online"
  step3BlockId: "block-1",
  freeAssistOptions: {
    book: false,
    aiRef: false,
    liberty: false,
    mobility: true,
    danger: false
  },
  history: [],
  historyIdx: 0,
  lastMove: null,
  hintCoord: null,
  gameOver: false,
  resultRecorded: false,
  cpuTimer: null,

  init() {
    initBoardLabels("play-col-labels", "play-row-labels");

    this.populateStep3BlockSelector();

    const btnFree = document.getElementById("btn-play-free");
    const btnStep3 = document.getElementById("btn-play-step3");
    const btnOnline = document.getElementById("btn-play-online");
    if (btnFree) {
      btnFree.addEventListener("click", () => {
        if (this.playMode !== "free") {
          this.setPlayMode("free", { shouldReset: true });
        }
      });
    }
    if (btnStep3) {
      btnStep3.addEventListener("click", () => {
        if (this.playMode !== "step3") {
          this.setPlayMode("step3", { blockId: this.step3BlockId, shouldReset: true });
        }
      });
    }
    if (btnOnline) {
      btnOnline.addEventListener("click", () => {
        if (this.playMode !== "online") {
          this.setPlayMode("online", { shouldReset: true });
        }
      });
    }

    const blockSelect = document.getElementById("step3-block-select");
    if (blockSelect) {
      blockSelect.addEventListener("change", e => {
        const nextBlockId = e.target.value;
        if (!nextBlockId) return;
        this.setPlayMode("step3", { blockId: nextBlockId, shouldReset: true });
      });
    }

    document.getElementById("cpu-level").addEventListener("change", e => {
      this.cpuLevel = Number(e.target.value);
    });
    document.getElementById("human-color").addEventListener("change", e => {
      this.humanColor = Number(e.target.value);
      this.reset();
    });
    document.getElementById("btn-reset").addEventListener("click", () => this.reset());
    document.getElementById("btn-hint").addEventListener("click", () => this.showHint());

    const prevBtn = document.getElementById("btn-play-prev");
    const nextBtn = document.getElementById("btn-play-next");
    if (prevBtn) prevBtn.addEventListener("click", () => this.stepBack());
    if (nextBtn) nextBtn.addEventListener("click", () => this.stepForward());

    const dismissBtn = document.getElementById("btn-dismiss-goal");
    if (dismissBtn) {
      dismissBtn.addEventListener("click", () => this.hideGoalBanner());
    }

    ["opt-book", "opt-ai-ref", "opt-liberty", "opt-mobility", "opt-danger"].forEach(id => {
      document.getElementById(id).addEventListener("change", () => {
        if (this.playMode === "free") {
          this.saveFreeAssistOptions();
        }
        this.render();
      });
    });

    this.applyFreeAssistOptions();
    this.syncModeUI();
    this.reset();
  },

  getReadyBlocks() {
    if (!STEP2_CURRICULUM || !Array.isArray(STEP2_CURRICULUM.blocks)) return [];
    return STEP2_CURRICULUM.blocks.filter(b => b.status === "ready");
  },

  getStep3Block(blockId = null) {
    const ready = this.getReadyBlocks();
    if (ready.length === 0) return null;
    const targetId = blockId || this.step3BlockId;
    return ready.find(b => b.id === targetId) || ready[0];
  },

  resolveBlockIdFromConfig(config, explicitBlockId = null) {
    const ready = this.getReadyBlocks();
    if (ready.length === 0) return explicitBlockId || "block-1";
    if (explicitBlockId && ready.some(b => b.id === explicitBlockId)) {
      return explicitBlockId;
    }
    if (config && typeof config === "object") {
      if (typeof config.blockId === "string" && ready.some(b => b.id === config.blockId)) {
        return config.blockId;
      }
      const matched = ready.find(b =>
        b.cpuPractice === config ||
        (b.cpuPractice && config.bannerText && b.cpuPractice.bannerText === config.bannerText)
      );
      if (matched) return matched.id;
    }
    return ready[0].id;
  },

  populateStep3BlockSelector() {
    const select = document.getElementById("step3-block-select");
    if (!select) return;
    const ready = this.getReadyBlocks();
    select.innerHTML = "";
    ready.forEach(block => {
      const opt = document.createElement("option");
      opt.value = block.id;
      opt.textContent = `ブロック${block.number}：${block.title}`;
      select.appendChild(opt);
    });
    if (ready.length > 0 && !ready.some(b => b.id === this.step3BlockId)) {
      this.step3BlockId = ready[0].id;
    }
    select.value = this.step3BlockId;
  },

  getMyDisplayName() {
    if (typeof SettingsApp !== "undefined" && typeof SettingsApp.getPlayerName === "function") {
      return SettingsApp.getPlayerName();
    }
    return "あなた";
  },

  getCpuDisplayName() {
    if (this.playMode === "step3") {
      const profile = OthelloAI.getStep3CpuProfile(this.step3BlockId);
      return profile.name;
    }
    return "CPU";
  },

  getOnlinePeerDisplayName() {
    if (typeof OnlineMatch !== "undefined" && typeof OnlineMatch.getPeerDisplayName === "function") {
      return OnlineMatch.getPeerDisplayName();
    }
    return "相手";
  },

  saveFreeAssistOptions() {
    const optBook = document.getElementById("opt-book");
    const optAiRef = document.getElementById("opt-ai-ref");
    const optLib = document.getElementById("opt-liberty");
    const optMob = document.getElementById("opt-mobility");
    const optDanger = document.getElementById("opt-danger");
    this.freeAssistOptions = {
      book: Boolean(optBook && optBook.checked),
      aiRef: Boolean(optAiRef && optAiRef.checked),
      liberty: Boolean(optLib && optLib.checked),
      mobility: Boolean(optMob && optMob.checked),
      danger: Boolean(optDanger && optDanger.checked)
    };
  },

  applyAssistOptions(opts) {
    const optBook = document.getElementById("opt-book");
    const optAiRef = document.getElementById("opt-ai-ref");
    const optLib = document.getElementById("opt-liberty");
    const optMob = document.getElementById("opt-mobility");
    const optDanger = document.getElementById("opt-danger");
    if (optBook) optBook.checked = Boolean(opts.book);
    if (optAiRef) optAiRef.checked = Boolean(opts.aiRef);
    if (optLib) optLib.checked = Boolean(opts.liberty);
    if (optMob) optMob.checked = Boolean(opts.mobility);
    if (optDanger) optDanger.checked = Boolean(opts.danger);
  },

  applyFreeAssistOptions() {
    this.applyAssistOptions(this.freeAssistOptions);
  },

  applyStep3AssistOptions(block, overrideConfig = null) {
    const cfg = overrideConfig || (block && block.cpuPractice) || {};
    this.applyAssistOptions({
      book: false,
      aiRef: false,
      liberty: Boolean(cfg.showLiberty),
      mobility: typeof cfg.showMobility === "boolean" ? cfg.showMobility : true,
      danger: Boolean(cfg.showDanger)
    });
  },

  syncModeUI() {
    const isFree = this.playMode === "free";
    const isStep3 = this.playMode === "step3";
    const isOnline = this.playMode === "online";

    const btnFree = document.getElementById("btn-play-free");
    const btnStep3 = document.getElementById("btn-play-step3");
    const btnOnline = document.getElementById("btn-play-online");
    if (btnFree) {
      btnFree.classList.toggle("active", isFree);
      btnFree.setAttribute("aria-selected", isFree ? "true" : "false");
    }
    if (btnStep3) {
      btnStep3.classList.toggle("active", isStep3);
      btnStep3.setAttribute("aria-selected", isStep3 ? "true" : "false");
    }
    if (btnOnline) {
      btnOnline.classList.toggle("active", isOnline);
      btnOnline.setAttribute("aria-selected", isOnline ? "true" : "false");
    }

    // 従来の単一目標バナーは非表示
    this.hideGoalBanner();

    const mainGrid = document.getElementById("play-main-grid");
    const statusTitle = document.getElementById("play-status-panel-title");
    const chatCol = document.getElementById("play-online-chat-col");
    const step3Panel = document.getElementById("play-step3-panel");
    const onlinePanel = document.getElementById("play-online-panel");
    const cpuSettingsCard = document.getElementById("play-cpu-settings-card");
    const onlineActionsCard = document.getElementById("play-online-actions-card");
    const assistCard = document.getElementById("play-assist-card");
    const historyBar = document.getElementById("play-history-bar");
    const playLegend = document.getElementById("play-legend");
    const onlineLegend = document.getElementById("play-online-legend");
    const cpuLevelSelect = document.getElementById("cpu-level");
    const cpuCard = document.getElementById("step3-cpu-card");

    if (mainGrid) mainGrid.classList.toggle("is-online-mode", isOnline);
    if (statusTitle) statusTitle.textContent = isOnline ? "対戦相手・スコア" : "対局ステータス";
    if (chatCol) chatCol.style.display = isOnline ? "flex" : "none";
    if (step3Panel) step3Panel.style.display = isStep3 ? "flex" : "none";
    if (onlinePanel) onlinePanel.style.display = isOnline ? "flex" : "none";
    if (cpuSettingsCard) cpuSettingsCard.style.display = isOnline ? "none" : "block";
    if (assistCard) assistCard.style.display = isOnline ? "none" : "block";
    if (historyBar) historyBar.style.display = isOnline ? "none" : "flex";
    if (playLegend) playLegend.style.display = isOnline ? "none" : "flex";
    if (onlineLegend) onlineLegend.style.display = isOnline ? "flex" : "none";

    if (onlineActionsCard) {
      const showOnlineActions = isOnline && typeof OnlineMatch !== "undefined" && OnlineMatch.isPlaying();
      onlineActionsCard.style.display = showOnlineActions ? "block" : "none";
    }

    if (cpuLevelSelect) cpuLevelSelect.style.display = isFree ? "" : "none";
    if (cpuCard) cpuCard.style.display = isStep3 ? "block" : "none";

    if (isStep3) {
      const block = this.getStep3Block();
      const activeId = block ? block.id : this.step3BlockId;
      const profile = OthelloAI.getStep3CpuProfile(activeId);

      const headingEl = document.getElementById("step3-block-heading");
      const goalEl = document.getElementById("step3-goal-text");
      const selectEl = document.getElementById("step3-block-select");
      const cpuNameEl = document.getElementById("step3-cpu-name");
      const cpuDescEl = document.getElementById("step3-cpu-desc");

      if (headingEl && block) {
        headingEl.textContent = `ブロック${block.number} 練習試合：${block.title}`;
      }
      if (goalEl) {
        const fallbackGoal = block && block.cpuPractice && block.cpuPractice.bannerText
          ? block.cpuPractice.bannerText.replace(/^ブロック\d+目標：/, "")
          : "";
        goalEl.textContent = profile.goalText || fallbackGoal;
      }
      if (selectEl && block) {
        selectEl.value = block.id;
      }
      if (cpuNameEl) cpuNameEl.textContent = profile.name;
      if (cpuDescEl) cpuDescEl.textContent = profile.description;
    }

    if (isOnline && typeof OnlineMatch !== "undefined") {
      OnlineMatch.syncUI();
    }

    updateDrawerActiveState();
  },

  setPlayMode(mode, options = {}) {
    const nextMode = (mode === "step3" || mode === "online") ? mode : "free";
    if (this.playMode === "free" && nextMode !== "free") {
      this.saveFreeAssistOptions();
    }
    if (this.playMode === "online" && nextMode !== "online" && typeof OnlineMatch !== "undefined") {
      if (OnlineMatch.state !== "idle") {
        OnlineMatch.disconnect(true, false);
      }
    }

    this.playMode = nextMode;

    if (nextMode === "step3") {
      const resolvedId = this.resolveBlockIdFromConfig(options.config, options.blockId || this.step3BlockId);
      this.step3BlockId = resolvedId;
      const block = this.getStep3Block(resolvedId);
      this.applyStep3AssistOptions(block, options.config || null);
    } else if (nextMode === "free") {
      this.applyFreeAssistOptions();
    }

    // オンライン対戦からCPU対戦に戻ったときは手番セレクトの選択値へ復元
    if (nextMode !== "online") {
      const humanSelect = document.getElementById("human-color");
      if (humanSelect) this.humanColor = Number(humanSelect.value) === WHITE ? WHITE : BLACK;
    }

    this.syncModeUI();
    if (nextMode === "online") {
      if (typeof OnlineMatch !== "undefined") {
        OnlineMatch.refreshAvailability();
      }
      if (options.shouldReset !== false) {
        this.resetOnlineBoardState();
      } else {
        this.render();
      }
    } else if (options.shouldReset !== false) {
      this.reset();
    } else {
      this.render();
    }
  },

  // ホーム画面・ドロワーメニューから「フリー対戦」を開いたとき
  openFreeMode() {
    if (this.playMode !== "free") {
      this.setPlayMode("free", { shouldReset: true });
    } else {
      this.syncModeUI();
      this.render();
    }
  },

  // ホーム画面・ドロワーメニューから「練習試合（STEP 3）」を開いたとき
  openStep3Mode() {
    if (this.playMode !== "step3") {
      this.setPlayMode("step3", { blockId: this.step3BlockId, shouldReset: true });
    } else {
      this.syncModeUI();
      this.render();
    }
  },

  // ホーム画面・ドロワーメニューから「友達と対戦（オンライン）」を開いたとき
  openOnlineMode() {
    if (this.playMode !== "online") {
      this.setPlayMode("online", { shouldReset: true });
    } else {
      this.syncModeUI();
      if (typeof OnlineMatch !== "undefined") OnlineMatch.refreshAvailability();
      this.render();
    }
  },

  createSnapshot(statusText, statusType = "") {
    return {
      board: Othello.cloneBoard(this.board),
      turn: this.turn,
      lastMove: this.lastMove ? [...this.lastMove] : null,
      gameOver: this.gameOver,
      statusText,
      statusType
    };
  },

  pushHistory(statusText, statusType = "") {
    if (this.historyIdx < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIdx + 1);
    }
    this.history.push(this.createSnapshot(statusText, statusType));
    this.historyIdx = this.history.length - 1;
  },

  findPrevHumanIndex() {
    for (let i = this.historyIdx - 1; i >= 0; i--) {
      const snap = this.history[i];
      if (!snap.gameOver && snap.turn === this.humanColor) {
        return i;
      }
    }
    return -1;
  },

  findNextStopIndex() {
    for (let i = this.historyIdx + 1; i < this.history.length; i++) {
      const snap = this.history[i];
      if (snap.gameOver || snap.turn === this.humanColor) {
        return i;
      }
    }
    return -1;
  },

  restoreSnapshot(idx, overrideMsg = null, overrideType = null) {
    if (this.playMode === "online") return;
    const snap = this.history[idx];
    if (!snap) return;
    this.clearTimer();
    this.historyIdx = idx;
    this.board = Othello.cloneBoard(snap.board);
    this.turn = snap.turn;
    this.lastMove = snap.lastMove ? [...snap.lastMove] : null;
    this.gameOver = snap.gameOver;
    this.hintCoord = null;
    this.setStatus(
      overrideMsg !== null ? overrideMsg : snap.statusText,
      overrideType !== null ? overrideType : snap.statusType
    );
    this.render();
  },

  stepBack() {
    if (this.playMode === "online") return;
    const targetIdx = this.findPrevHumanIndex();
    if (targetIdx < 0) return;
    this.restoreSnapshot(targetIdx, "1手戻しました。あなたの番です。", "");
  },

  stepForward() {
    if (this.playMode === "online") return;
    const targetIdx = this.findNextStopIndex();
    if (targetIdx < 0) return;
    const snap = this.history[targetIdx];
    const msg = snap.gameOver ? snap.statusText : "1手進めました。あなたの番です。";
    const type = snap.gameOver ? snap.statusType : "";
    this.restoreSnapshot(targetIdx, msg, type);
  },

  showGoalBanner(text) {
    const banner = document.getElementById("play-goal-banner");
    const textEl = document.getElementById("play-goal-text");
    if (!banner || !textEl) return;
    textEl.textContent = text;
    banner.style.display = "flex";
  },

  hideGoalBanner() {
    const banner = document.getElementById("play-goal-banner");
    if (banner) banner.style.display = "none";
  },

  // 授業タブ・演習問題終了後の「STEP 3：CPUと対戦して試す」ボタンから呼び出す
  startPracticeSession(config, blockId = null) {
    const resolvedBlockId = this.resolveBlockIdFromConfig(config, blockId);
    this.setPlayMode("step3", {
      blockId: resolvedBlockId,
      config: config || null,
      shouldReset: false
    });
    switchTab("play");
    this.reset();
    window.scrollTo({ top: 0, behavior: "auto" });
  },

  clearTimer() {
    if (this.cpuTimer) {
      clearTimeout(this.cpuTimer);
      this.cpuTimer = null;
    }
  },

  // オンライン待機・切断時の盤面初期化
  resetOnlineBoardState(customMsg = null, msgType = "") {
    this.clearTimer();
    this.board = Othello.createInitialBoard();
    this.turn = BLACK;
    this.history = [];
    this.historyIdx = 0;
    this.lastMove = null;
    this.hintCoord = null;
    this.gameOver = false;
    this.resultRecorded = false;

    if (customMsg !== null) {
      this.setStatus(customMsg, msgType);
    } else if (typeof OnlineMatch !== "undefined" && !OnlineMatch.isAvailable()) {
      this.setStatus("オンライン接続時（GitHub Pages等）に利用できます。", "warn");
    } else {
      this.setStatus("「部屋を作る」か、友達のパーティコードを入力して「参加する」を押してください。", "");
    }
    this.render();
  },

  // オンライン対局開始（初回／再戦共通）
  startOnlineMatch(myColor, isRematch = false) {
    this.clearTimer();
    this.board = Othello.createInitialBoard();
    this.turn = BLACK;
    this.humanColor = myColor === WHITE ? WHITE : BLACK;
    this.history = [];
    this.historyIdx = 0;
    this.lastMove = null;
    this.hintCoord = null;
    this.gameOver = false;
    this.resultRecorded = false;

    this.syncModeUI();
    const myName = this.getMyDisplayName();
    const oppName = this.getOnlinePeerDisplayName();
    const colorText = this.humanColor === BLACK ? "黒（先手）" : "白（後手）";
    const prefix = isRematch ? "先後交代で再戦スタート！" : "友達と接続しました！";
    const turnNote = this.turn === this.humanColor
      ? `${myName}の手番です。盤面の合法手をタップしてください。`
      : `${oppName}（黒）の手番を待っています…`;
    this.setStatus(`${prefix} ${myName}は ${colorText} です。${turnNote}`, "ok");
    this.render();
  },

  reset() {
    if (this.playMode === "online") {
      this.resetOnlineBoardState();
      return;
    }

    this.clearTimer();
    this.board = Othello.createInitialBoard();
    this.turn = BLACK;
    this.history = [];
    this.historyIdx = 0;
    this.lastMove = null;
    this.hintCoord = null;
    this.gameOver = false;
    this.resultRecorded = false;

    const myName = this.getMyDisplayName();
    const cpuName = this.getCpuDisplayName();
    document.getElementById("label-black").textContent = this.humanColor === BLACK ? `黒（${myName}）` : `黒（${cpuName}）`;
    document.getElementById("label-white").textContent = this.humanColor === WHITE ? `白（${myName}）` : `白（${cpuName}）`;

    if (this.turn === this.humanColor) {
      const initMsg = this.playMode === "step3"
        ? `練習試合スタート（対戦相手：${cpuName}）。${myName}の手番です。`
        : `${myName}の手番です。盤面の合法手をクリックしてください。`;
      this.history = [this.createSnapshot(initMsg, "")];
      this.historyIdx = 0;
      this.setStatus(initMsg);
      this.render();
    } else {
      const initMsg = `${cpuName}（黒）が考えています…`;
      this.history = [this.createSnapshot(initMsg, "")];
      this.historyIdx = 0;
      this.setStatus(initMsg);
      this.render();
      this.scheduleCpu();
    }
  },

  setStatus(text, type = "") {
    const el = document.getElementById("play-status");
    el.textContent = text;
    el.className = "status-box" + (type ? " " + type : "");
  },

  handleHumanMove(move) {
    if (this.playMode === "online") {
      if (this.gameOver || typeof OnlineMatch === "undefined" || !OnlineMatch.isPlaying()) return;
      if (this.turn !== this.humanColor) return;
      const sent = OnlineMatch.sendMove(move.r, move.c);
      if (!sent) {
        this.setStatus("送信に失敗しました。接続状態を確認してください。", "ng");
        return;
      }
      this.applyOnlineMove(move.r, move.c, true);
      return;
    }

    if (this.gameOver || this.turn !== this.humanColor) return;
    // 戻した状態から新しい手を打った場合は、それより先の「進む」履歴を破棄する
    if (this.historyIdx < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIdx + 1);
    }
    this.executeMove(move);
  },

  applyOnlineMove(r, c, isLocal) {
    if (this.playMode !== "online" || this.gameOver) return;
    const mover = this.turn;
    const expectedMover = isLocal ? this.humanColor : Othello.opponent(this.humanColor);
    if (mover !== expectedMover) return;

    const flips = Othello.getFlips(this.board, r, c, mover);
    if (flips.length === 0) return;

    this.hintCoord = null;
    SoundManager.playPlace();
    this.board = Othello.applyMove(this.board, r, c, mover, flips);
    this.lastMove = [r, c];

    const myName = this.getMyDisplayName();
    const oppName = this.getOnlinePeerDisplayName();
    const nextPlayer = Othello.opponent(mover);
    const nextMoves = Othello.getValidMoves(this.board, nextPlayer);
    const curMoves = Othello.getValidMoves(this.board, mover);
    const coord = Othello.coordLabel(r, c);
    const moverName = mover === this.humanColor ? myName : oppName;

    if (nextMoves.length > 0) {
      this.turn = nextPlayer;
      const turnNote = this.turn === this.humanColor
        ? `${myName}の手番です。`
        : `${oppName}の手番を待っています…`;
      this.setStatus(`${moverName}が ${coord} に打ちました。${turnNote}`, "");
      this.render();
    } else if (curMoves.length > 0) {
      const passedName = nextPlayer === this.humanColor ? myName : oppName;
      this.turn = mover;
      const contNote = this.turn === this.humanColor
        ? `引き続き${myName}の手番です。`
        : `引き続き${oppName}の手番です…`;
      this.setStatus(`${passedName}は打てる場所がないためパス！${contNote}`, "warn");
      this.render();
    } else {
      this.gameOver = true;
      const { black, white } = Othello.countDiscs(this.board);
      const blackName = this.humanColor === BLACK ? myName : oppName;
      const whiteName = this.humanColor === WHITE ? myName : oppName;
      const myCount = this.humanColor === BLACK ? black : white;
      const oppCount = this.humanColor === BLACK ? white : black;
      let msg = `終局！ ● ${blackName} ${black} − ${white} ${whiteName} ○：`;
      let type = "";
      if (myCount > oppCount) {
        msg += `${myName}の勝ちです！`;
        type = "ok";
      } else if (myCount < oppCount) {
        msg += `${oppName}の勝ちです。`;
        type = "ng";
      } else {
        msg += "引き分けです！";
        type = "warn";
      }
      // オンライン対戦の勝敗はCPU戦績（Lv1〜Lv3）には混ぜない
      this.setStatus(msg, type);
      if (typeof OnlineMatch !== "undefined") OnlineMatch.onGameOver();
      this.render();
    }
  },

  executeMove(move) {
    const mover = this.turn;
    const myName = this.getMyDisplayName();
    const cpuName = this.getCpuDisplayName();
    this.hintCoord = null;
    SoundManager.playPlace();
    this.board = Othello.applyMove(this.board, move.r, move.c, mover, move.flips);
    this.lastMove = [move.r, move.c];

    const nextPlayer = Othello.opponent(mover);
    const nextMoves = Othello.getValidMoves(this.board, nextPlayer);
    const curMoves = Othello.getValidMoves(this.board, mover);
    const coord = Othello.coordLabel(move.r, move.c);
    const moverName = mover === this.humanColor ? myName : cpuName;

    if (nextMoves.length > 0) {
      this.turn = nextPlayer;
      if (this.turn === this.humanColor) {
        const msg = `${moverName}が ${coord} に打ちました。${myName}の手番です。`;
        this.pushHistory(msg, "");
        this.setStatus(msg);
        this.render();
      } else {
        const msg = `${moverName}が ${coord} に打ちました。${cpuName}が考えています…`;
        this.pushHistory(msg, "");
        this.setStatus(msg);
        this.render();
        this.scheduleCpu();
      }
    } else if (curMoves.length > 0) {
      const passedName = nextPlayer === this.humanColor ? myName : cpuName;
      this.turn = mover;
      if (this.turn === this.humanColor) {
        const msg = `${passedName}は打てる場所がないためパス！引き続き${myName}の手番です。`;
        this.pushHistory(msg, "warn");
        this.setStatus(msg, "warn");
        this.render();
      } else {
        const msg = `${passedName}は打てる場所がないためパス！${cpuName}の連続手番です…`;
        this.pushHistory(msg, "warn");
        this.setStatus(msg, "warn");
        this.render();
        this.scheduleCpu();
      }
    } else {
      this.gameOver = true;
      const { black, white } = Othello.countDiscs(this.board);
      const blackName = this.humanColor === BLACK ? myName : cpuName;
      const whiteName = this.humanColor === WHITE ? myName : cpuName;
      const myCount = this.humanColor === BLACK ? black : white;
      const cpuCount = this.humanColor === BLACK ? white : black;
      let msg = `終局！ ● ${blackName} ${black} − ${white} ${whiteName} ○：`;
      let type = "";
      let outcome = "draw";
      if (myCount > cpuCount) {
        msg += `${myName}の勝ちです！`;
        type = "ok";
        outcome = "win";
      } else if (myCount < cpuCount) {
        msg += `${cpuName}の勝ちです。←で戻すかリセットで再挑戦できます。`;
        type = "ng";
        outcome = "loss";
      } else {
        msg += "引き分けです！";
        type = "warn";
        outcome = "draw";
      }

      // 戦績記録はフリー対戦（Lv1〜Lv3）のみ記録し、練習試合は混ぜない
      if (!this.resultRecorded && this.playMode === "free") {
        this.resultRecorded = true;
        RecordsApp.recordGameResult(this.cpuLevel, outcome);
      }

      this.pushHistory(msg, type);
      this.setStatus(msg, type);
      this.render();
    }
  },

  scheduleCpu() {
    this.clearTimer();
    this.cpuTimer = setTimeout(() => {
      this.cpuTimer = null;
      if (this.playMode === "online" || this.gameOver || this.turn === this.humanColor) return;
      const move = this.playMode === "step3"
        ? OthelloAI.chooseStep3Move(this.board, this.turn, this.step3BlockId)
        : OthelloAI.chooseMove(this.board, this.turn, this.cpuLevel);
      if (move) this.executeMove(move);
    }, 380);
  },

  showHint() {
    if (this.playMode === "online") return;
    if (this.gameOver || this.turn !== this.humanColor) return;
    const hint = OthelloAI.getHint(this.board, this.humanColor);
    if (!hint) return;
    this.hintCoord = [hint.move.r, hint.move.c];
    const label = Othello.coordLabel(hint.move.r, hint.move.c);
    this.setStatus(`ヒント：${label} がおすすめ — ${hint.reason}`, "ok");
    this.render();
  },

  renderHudAvatars(isOnline, isOnlinePlaying) {
    if (typeof ProfileApp === "undefined") return;
    const avatarBlack = document.getElementById("avatar-black");
    const avatarWhite = document.getElementById("avatar-white");
    if (!avatarBlack || !avatarWhite) return;

    const myAvatar = ProfileApp.getAvatar();
    const cpuAvatar = ProfileApp.CPU_AVATAR;

    if (isOnline) {
      if (isOnlinePlaying && typeof OnlineMatch !== "undefined") {
        const oppAvatar = OnlineMatch.getPeerAvatar();
        ProfileApp.renderAvatarElement(avatarBlack, this.humanColor === BLACK ? myAvatar : oppAvatar);
        ProfileApp.renderAvatarElement(avatarWhite, this.humanColor === WHITE ? myAvatar : oppAvatar);
      } else {
        ProfileApp.renderAvatarElement(avatarBlack, ProfileApp.DEFAULT_PEER_AVATAR);
        ProfileApp.renderAvatarElement(avatarWhite, ProfileApp.DEFAULT_PEER_AVATAR);
      }
    } else {
      ProfileApp.renderAvatarElement(avatarBlack, this.humanColor === BLACK ? myAvatar : cpuAvatar);
      ProfileApp.renderAvatarElement(avatarWhite, this.humanColor === WHITE ? myAvatar : cpuAvatar);
    }
  },

  render() {
    const isOnline = this.playMode === "online";
    const isOnlinePlaying = isOnline && typeof OnlineMatch !== "undefined" && OnlineMatch.isPlaying();
    const myName = this.getMyDisplayName();
    const cpuName = this.getCpuDisplayName();
    const oppName = this.getOnlinePeerDisplayName();

    const { black, white } = Othello.countDiscs(this.board);
    const blackMoves = Othello.getValidMoves(this.board, BLACK);
    const whiteMoves = Othello.getValidMoves(this.board, WHITE);

    document.getElementById("score-black").textContent = black;
    document.getElementById("score-white").textContent = white;

    const labelBlack = document.getElementById("label-black");
    const labelWhite = document.getElementById("label-white");
    if (isOnline) {
      if (isOnlinePlaying) {
        if (labelBlack) labelBlack.textContent = this.humanColor === BLACK ? `黒（${myName}）` : `黒（${oppName}）`;
        if (labelWhite) labelWhite.textContent = this.humanColor === WHITE ? `白（${myName}）` : `白（${oppName}）`;
      } else {
        if (labelBlack) labelBlack.textContent = "黒（ホスト）";
        if (labelWhite) labelWhite.textContent = "白（ゲスト）";
      }
    } else {
      if (labelBlack) labelBlack.textContent = this.humanColor === BLACK ? `黒（${myName}）` : `黒（${cpuName}）`;
      if (labelWhite) labelWhite.textContent = this.humanColor === WHITE ? `白（${myName}）` : `白（${cpuName}）`;
    }

    this.renderHudAvatars(isOnline, isOnlinePlaying);

    const bookBox = document.getElementById("play-book-box");
    const mobBox = document.getElementById("play-mobility-box");

    // オンライン対戦時は公平性ルールにより「合法手ドット」以外はすべて非表示・無効化
    if (isOnline) {
      if (bookBox) bookBox.style.display = "none";
      if (mobBox) mobBox.style.display = "none";

      document.getElementById("box-black").classList.toggle("active-turn", isOnlinePlaying && !this.gameOver && this.turn === BLACK);
      document.getElementById("box-white").classList.toggle("active-turn", isOnlinePlaying && !this.gameOver && this.turn === WHITE);
      document.getElementById("play-turn-label").textContent = !isOnlinePlaying
        ? "未接続"
        : (this.gameOver ? "終局" : (this.turn === this.humanColor ? `${myName}の手番` : `${oppName}の手番`));

      if (typeof OnlineMatch !== "undefined") {
        OnlineMatch.updateTurnUI();
      }

      const canPlay = isOnlinePlaying && !this.gameOver && this.turn === this.humanColor;
      const activeMoves = canPlay ? (this.turn === BLACK ? blackMoves : whiteMoves) : [];

      renderBoardElement("play-board", this.board, {
        moves: activeMoves,
        showLiberty: false,
        showDanger: false,
        showBook: false,
        bookEval: null,
        showAiRef: false,
        aiRefMap: null,
        lastMove: this.lastMove,
        hintCoord: null,
        onCellClick: canPlay ? (m => this.handleHumanMove(m)) : null
      });
      return;
    }

    if (bookBox) bookBox.style.display = "flex";

    const showBook = document.getElementById("opt-book").checked;
    const showAiRef = document.getElementById("opt-ai-ref").checked;
    const showLib = document.getElementById("opt-liberty").checked;
    const showMob = document.getElementById("opt-mobility").checked;
    const showDanger = document.getElementById("opt-danger").checked;

    document.getElementById("mob-black").textContent = blackMoves.length;
    document.getElementById("mob-white").textContent = whiteMoves.length;
    if (mobBox) mobBox.style.display = showMob ? "flex" : "none";

    document.getElementById("box-black").classList.toggle("active-turn", !this.gameOver && this.turn === BLACK);
    document.getElementById("box-white").classList.toggle("active-turn", !this.gameOver && this.turn === WHITE);
    const turnOwner = this.turn === this.humanColor ? myName : cpuName;
    document.getElementById("play-turn-label").textContent = this.gameOver
      ? "終局"
      : `${turnOwner}の手番`;

    const prevBtn = document.getElementById("btn-play-prev");
    const nextBtn = document.getElementById("btn-play-next");
    if (prevBtn) prevBtn.disabled = this.findPrevHumanIndex() < 0;
    if (nextBtn) nextBtn.disabled = this.findNextStopIndex() < 0;

    document.getElementById("btn-hint").disabled = this.gameOver || this.turn !== this.humanColor;

    const isHumanTurn = !this.gameOver && this.turn === this.humanColor;
    const activeMoves = isHumanTurn ? (this.turn === BLACK ? blackMoves : whiteMoves) : [];

    // Book評価値の照合
    const bookText = document.getElementById("play-book-text");
    let bookEval = null;

    if (!EdaxBookEngine.valid) {
      bookBox.className = "info-strip book-miss";
      bookText.textContent = "Book未読込";
    } else if (this.gameOver) {
      bookBox.className = "info-strip book-miss";
      bookText.textContent = "終局";
    } else {
      const turnMoves = this.turn === BLACK ? blackMoves : whiteMoves;
      bookEval = EdaxBookEngine.evaluateLegalMoves(this.board, this.turn, turnMoves);
      if (bookEval.hasAny) {
        const hitKeys = Object.keys(bookEval.movesMap);
        const bestCoords = turnMoves
          .filter(m => bookEval.movesMap[`${m.r},${m.c}`]?.score === bookEval.bestScore)
          .map(m => Othello.coordLabel(m.r, m.c))
          .join("/");
        const curLv = bookEval.currentHit && bookEval.currentHit.level > 0 ? ` / 局面Lv${bookEval.currentHit.level}` : "";
        bookBox.className = "info-strip book-hit";
        bookText.textContent = `登録あり（${hitKeys.length}/${turnMoves.length}手・最善 ${bestCoords}: ${formatSigned(bookEval.bestScore)}${curLv}）`;
      } else {
        bookBox.className = "info-strip book-miss";
        bookText.textContent = "Book未登録（この局面の登録手なし）";
      }
    }

    // 参考値（簡易AI）：ユーザーが明示的にONにしたときのみ計算
    let aiRefMap = null;
    if (showAiRef && isHumanTurn && activeMoves.length > 0) {
      const missingMoves = activeMoves.filter(m => !(showBook && bookEval && bookEval.movesMap[`${m.r},${m.c}`]));
      if (missingMoves.length > 0) {
        aiRefMap = OthelloAI.getReferenceScores(this.board, this.turn, missingMoves);
      }
    }

    renderBoardElement("play-board", this.board, {
      moves: activeMoves,
      showLiberty: showLib,
      showDanger: showDanger,
      showBook: showBook && EdaxBookEngine.valid,
      bookEval: isHumanTurn ? bookEval : null,
      showAiRef,
      aiRefMap,
      lastMove: this.lastMove,
      hintCoord: this.hintCoord,
      onCellClick: m => this.handleHumanMove(m)
    });
  }
};

/* -------------------- TAB 2: 授業コントローラ（Step 1〜Step 2 カリキュラム） -------------------- */
const LessonApp = {
  SPEAKERS: {
    shota: { name: "翔太", short: "翔" },
    teruaki: { name: "輝明", short: "輝" }
  },
  view: "overview", // "overview" | "unit"
  activeBlockId: "block-1",
  openBlockId: null, // アコーディオン展開中のブロックID（初期状態は全閉じ）
  activeUnitIdx: 0,
  activeSlideIdx: 0,
  activePracticeIdx: 0,

  // 単元スライドの連動盤面状態（board/moves 登録済みスライド用）
  unitBoard: null,
  unitTurn: BLACK,
  unitLastMove: null,
  unitHistory: [],
  unitHistoryIdx: 0,
  unitGoodMark: null,
  unitBadMark: null,

  // 演習問題の回答状態
  practiceBoard: null,
  practiceTurn: BLACK,
  practiceAnswered: false,
  practiceRevealed: false,
  practiceLastMove: null,
  practiceGoodSet: null,
  practiceBadSet: null,

  // 進捗データ（localStorage保存）
  completedUnits: new Set(),
  completedQuestions: new Set(),

  init() {
    initBoardLabels("unit-col-labels", "unit-row-labels");
    initBoardLabels("practice-col-labels", "practice-row-labels");
    initBoardLabels("practice-col-labels-b", "practice-row-labels-b");
    this.loadProgress();
    this.bindEvents();
    this.setPracticeMode("step2");
    this.loadPracticeQuestion(0, false);
    this.openBlockId = null;
    this.setView("overview");
    this.renderOverview();
  },

  loadProgress() {
    this.completedUnits = new Set();
    this.completedQuestions = new Set();
    try {
      const raw = localStorage.getItem(STEP2_CURRICULUM.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (Array.isArray(parsed.completedUnits)) {
            parsed.completedUnits.forEach(id => {
              if (typeof id === "string" && id) this.completedUnits.add(id);
            });
          }
          if (Array.isArray(parsed.completedQuestions)) {
            parsed.completedQuestions.forEach(id => {
              if (typeof id === "string" && id) this.completedQuestions.add(id);
            });
          }
        }
        return;
      }

      // 旧セーブデータ（旧ブロック1＝新ブロック4）があれば自動移行して衝突を防ぐ
      if (STEP2_CURRICULUM.legacyStorageKey) {
        const legacyRaw = localStorage.getItem(STEP2_CURRICULUM.legacyStorageKey);
        if (legacyRaw) {
          const legacy = JSON.parse(legacyRaw);
          if (legacy && typeof legacy === "object") {
            if (Array.isArray(legacy.completedUnits)) {
              legacy.completedUnits.forEach(id => {
                if (typeof id === "string" && id.startsWith("unit-1-")) {
                  this.completedUnits.add(id.replace(/^unit-1-/, "unit-4-"));
                }
              });
            }
            if (Array.isArray(legacy.completedQuestions)) {
              legacy.completedQuestions.forEach(id => {
                if (typeof id === "string" && id.startsWith("p1-")) {
                  this.completedQuestions.add(id.replace(/^p1-/, "p4-"));
                }
              });
            }
            this.saveProgress();
          }
        }
      }
    } catch (e) {
      // 古いデータ破損やfile://でのstorage制限でもエラーにしない
      this.completedUnits = new Set();
      this.completedQuestions = new Set();
    }
  },

  saveProgress() {
    try {
      const payload = {
        version: 1,
        completedUnits: Array.from(this.completedUnits),
        completedQuestions: Array.from(this.completedQuestions)
      };
      localStorage.setItem(STEP2_CURRICULUM.storageKey, JSON.stringify(payload));
    } catch (e) {
      // 保存不可環境でもメモリ上で継続動作
    }
    HomeApp.render();
    if (typeof CloudSync !== "undefined") {
      CloudSync.scheduleSave();
    }
  },

  resetProgress() {
    this.completedUnits = new Set();
    this.completedQuestions = new Set();
    try {
      if (STEP2_CURRICULUM.storageKey) {
        localStorage.removeItem(STEP2_CURRICULUM.storageKey);
      }
      if (STEP2_CURRICULUM.legacyStorageKey) {
        localStorage.removeItem(STEP2_CURRICULUM.legacyStorageKey);
      }
      localStorage.removeItem("othello_step2_progress_v1");
    } catch (e) {
      // 削除不可環境でもメモリ上の初期化は継続
    }

    this.renderOverview();
    if (this.view === "unit") {
      this.loadUnitSlide(this.activeSlideIdx, false);
    }
    this.loadPracticeQuestion(this.activePracticeIdx, false);
    HomeApp.render();
  },

  getBlock(blockId) {
    return STEP2_CURRICULUM.blocks.find(b => b.id === blockId) || STEP2_CURRICULUM.blocks[0];
  },

  bindEvents() {
    // 単元画面
    document.getElementById("btn-unit-back").addEventListener("click", () => this.showOverview());
    document.getElementById("btn-slide-prev").addEventListener("click", () => this.prevSlide());
    document.getElementById("btn-slide-next").addEventListener("click", () => this.nextSlide());
    document.getElementById("btn-unit-complete").addEventListener("click", () => this.toggleCurrentUnitComplete());
    document.getElementById("btn-unit-board-reset").addEventListener("click", () => this.resetUnitBoard());

    const unitPrevBtn = document.getElementById("btn-unit-prev");
    const unitNextBtn = document.getElementById("btn-unit-next");
    if (unitPrevBtn) unitPrevBtn.addEventListener("click", () => this.stepUnitBack());
    if (unitNextBtn) unitNextBtn.addEventListener("click", () => this.stepUnitForward());

    // 演習画面
    document.getElementById("btn-practice-back").addEventListener("click", () => this.showOverview());
    document.getElementById("btn-practice-check").addEventListener("click", () => this.checkPracticeCoordInput());
    document.getElementById("practice-coord-input").addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.checkPracticeCoordInput();
      }
    });
    document.getElementById("btn-practice-reveal").addEventListener("click", () => this.revealPracticeAnswer());
    document.getElementById("btn-practice-mark-clear").addEventListener("click", () => this.toggleCurrentQuestionClear());
    document.getElementById("btn-practice-retry").addEventListener("click", () => this.loadPracticeQuestion(this.activePracticeIdx, true));
    document.getElementById("btn-practice-prev").addEventListener("click", () => {
      if (this.activePracticeIdx > 0) this.loadPracticeQuestion(this.activePracticeIdx - 1, true);
    });
    document.getElementById("btn-practice-next").addEventListener("click", () => {
      const block = this.getBlock(this.activeBlockId);
      const total = block && block.practice ? block.practice.questions.length : 0;
      if (this.activePracticeIdx + 1 < total) {
        this.loadPracticeQuestion(this.activePracticeIdx + 1, true);
      } else if (block && block.cpuPractice) {
        PlayApp.startPracticeSession(block.cpuPractice, block.id);
      }
    });
    document.getElementById("btn-practice-to-cpu").addEventListener("click", () => {
      const block = this.getBlock(this.activeBlockId);
      if (block && block.cpuPractice) PlayApp.startPracticeSession(block.cpuPractice, block.id);
    });

    // 問題タブ内の切替（Step 2 実践問題 ／ Step 1 次の一手ドリル）
    const btnModeStep2 = document.getElementById("btn-mode-step2");
    const btnModeDrill = document.getElementById("btn-mode-drill");
    if (btnModeStep2) btnModeStep2.addEventListener("click", () => this.setPracticeMode("step2"));
    if (btnModeDrill) btnModeDrill.addEventListener("click", () => this.setPracticeMode("drill"));
  },

  setView(viewName) {
    GlossaryUI.close();
    this.view = viewName;
    const overviewEl = document.getElementById("lesson-view-overview");
    const unitEl = document.getElementById("lesson-view-unit");
    if (overviewEl) overviewEl.style.display = viewName === "overview" ? "block" : "none";
    if (unitEl) unitEl.style.display = viewName === "unit" ? "block" : "none";
  },

  setPracticeMode(mode) {
    GlossaryUI.close();
    const step2El = document.getElementById("practice-mode-step2");
    const drillEl = document.getElementById("practice-mode-drill");
    const btnStep2 = document.getElementById("btn-mode-step2");
    const btnDrill = document.getElementById("btn-mode-drill");
    const isStep2 = mode !== "drill";

    if (step2El) step2El.style.display = isStep2 ? "block" : "none";
    if (drillEl) drillEl.style.display = isStep2 ? "none" : "block";
    if (btnStep2) btnStep2.classList.toggle("active", isStep2);
    if (btnDrill) btnDrill.classList.toggle("active", !isStep2);
  },

  /* ---------- ビュー1：カリキュラム一覧（アコーディオン） ---------- */
  toggleBlock(blockId) {
    const block = this.getBlock(blockId);
    if (!block || block.status !== "ready") return;
    this.openBlockId = (this.openBlockId === blockId) ? null : blockId;
    this.renderOverview();
  },

  showOverview() {
    switchTab("lesson");
    this.setView("overview");
    this.renderOverview();
  },

  renderOverview() {
    let totalUnits = 0;
    let doneUnits = 0;
    let totalQuestions = 0;
    let doneQuestions = 0;

    STEP2_CURRICULUM.blocks.forEach(block => {
      if (block.status !== "ready") return;
      totalUnits += block.units.length;
      block.units.forEach(u => {
        if (this.completedUnits.has(u.id)) doneUnits++;
      });
      if (block.practice && Array.isArray(block.practice.questions)) {
        totalQuestions += block.practice.questions.length;
        block.practice.questions.forEach(q => {
          if (this.completedQuestions.has(q.id)) doneQuestions++;
        });
      }
    });

    const totalItems = totalUnits + totalQuestions;
    const doneItems = doneUnits + doneQuestions;
    const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

    document.getElementById("curr-progress-badge").textContent = `進捗 ${pct}%`;
    document.getElementById("curr-progress-bar").style.width = `${pct}%`;
    document.getElementById("curr-progress-meta").textContent =
      `単元 ${doneUnits} / ${totalUnits} クリア ・ 演習 ${doneQuestions} / ${totalQuestions} クリア`;

    const listEl = document.getElementById("curr-block-list");
    listEl.innerHTML = "";

    const stepGroups = [
      { step: 1, badge: "Step 1", label: "初心者コース" },
      { step: 2, badge: "Step 2", label: "初級者コース" }
    ];

    stepGroups.forEach(group => {
      const groupBlocks = STEP2_CURRICULUM.blocks.filter(b => (b.step || 1) === group.step);
      if (groupBlocks.length === 0) return;

      const readyCount = groupBlocks.filter(b => b.status === "ready").length;
      const groupHead = document.createElement("div");
      groupHead.className = "curr-step-group-head";
      groupHead.innerHTML = `
        <div class="curr-step-group-title">
          <span class="step-badge step-${group.step}">${this.escapeHtml(group.badge)}</span>
          <span>${this.escapeHtml(group.label)}</span>
        </div>
        <span class="curr-step-group-meta">全${groupBlocks.length}ブロック（公開中 ${readyCount}）</span>
      `;
      listEl.appendChild(groupHead);

      groupBlocks.forEach(block => {
        const isReady = block.status === "ready";
        const isOpen = isReady && this.openBlockId === block.id;

        const card = document.createElement("div");
        card.className = "curr-block-card" +
          (isReady ? "" : " is-coming-soon") +
          (isOpen ? " is-open" : "");

        // アコーディオンヘッダー（クリック／タップで排他開閉）
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "curr-block-toggle";
        toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
        if (!isReady) {
          toggleBtn.disabled = true;
        } else {
          toggleBtn.addEventListener("click", () => this.toggleBlock(block.id));
        }

        const toggleMain = document.createElement("div");
        toggleMain.className = "curr-block-toggle-main";
        toggleMain.innerHTML = `
          <span class="curr-block-num">ブロック${block.number}</span>
          <span class="curr-block-title-text">${this.escapeHtml(block.title)}</span>
        `;

        const toggleMeta = document.createElement("div");
        toggleMeta.className = "curr-block-toggle-meta";

        const statusTag = document.createElement("span");
        if (isReady) {
          const bTotalU = block.units.length;
          const bDoneU = block.units.filter(u => this.completedUnits.has(u.id)).length;
          const bTotalQ = block.practice ? block.practice.questions.length : 0;
          const bDoneQ = block.practice
            ? block.practice.questions.filter(q => this.completedQuestions.has(q.id)).length
            : 0;
          const bTotal = bTotalU + bTotalQ;
          const bDone = bDoneU + bDoneQ;
          const allCleared = bTotal > 0 && bDone === bTotal;
          statusTag.className = "curr-status-tag " + (allCleared ? "done" : "ready");
          statusTag.textContent = allCleared
            ? `✓ 完了 ${bDone}/${bTotal}`
            : `完了 ${bDone}/${bTotal}`;
        } else {
          statusTag.className = "curr-status-tag";
          statusTag.textContent = "準備中";
        }
        toggleMeta.appendChild(statusTag);

        if (isReady) {
          const chevron = document.createElement("span");
          chevron.className = "curr-block-chevron";
          chevron.setAttribute("aria-hidden", "true");
          chevron.textContent = isOpen ? "▾" : "▸";
          toggleMeta.appendChild(chevron);
        }

        toggleBtn.appendChild(toggleMain);
        toggleBtn.appendChild(toggleMeta);
        card.appendChild(toggleBtn);

        // 展開コンテンツ（学習可能ブロックのみ）
        if (isReady) {
          const body = document.createElement("div");
          body.className = "curr-block-body";

          const desc = document.createElement("p");
          desc.className = "curr-block-desc";
          desc.textContent = block.description;
          body.appendChild(desc);

          // STEP 1：授業
          const step1 = document.createElement("div");
          step1.className = "curr-step-section";
          step1.innerHTML = `
            <div class="curr-step-head">
              <span class="step-label">STEP 1</span>
              <span class="step-title">授業（単元 ${this.escapeHtml(block.units[0]?.code || "")} 〜 ${this.escapeHtml(block.units[block.units.length - 1]?.code || "")}）</span>
            </div>
          `;

          const unitList = document.createElement("div");
          unitList.className = "curr-unit-list";

          block.units.forEach((unit, idx) => {
            const isDone = this.completedUnits.has(unit.id);
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "curr-unit-item" + (isDone ? " is-done" : "");
            btn.innerHTML = `
              <span class="curr-unit-left">
                <span class="curr-check">${isDone ? "✓" : ""}</span>
                <span class="curr-unit-code">${this.escapeHtml(unit.code)}</span>
                <span class="curr-unit-name">${this.escapeHtml(unit.title)}</span>
              </span>
              <span class="curr-unit-meta">${unit.cards.length}枚 →</span>
            `;
            btn.addEventListener("click", () => this.openUnit(block.id, idx, 0));
            unitList.appendChild(btn);
          });
          step1.appendChild(unitList);
          body.appendChild(step1);

          // STEP 2：簡単な問題
          if (block.practice) {
            const step2 = document.createElement("div");
            step2.className = "curr-step-section";
            step2.innerHTML = `
              <div class="curr-step-head">
                <span class="step-label step-2">STEP 2</span>
                <span class="step-title">簡単な問題</span>
              </div>
            `;

            const qTotal = block.practice.questions.length;
            const qDone = block.practice.questions.filter(q => this.completedQuestions.has(q.id)).length;
            const allDone = qTotal > 0 && qDone === qTotal;
            const pBtn = document.createElement("button");
            pBtn.type = "button";
            pBtn.className = "curr-unit-item is-practice" + (allDone ? " is-done" : "");
            pBtn.innerHTML = `
              <span class="curr-unit-left">
                <span class="curr-check">${allDone ? "✓" : ""}</span>
                <span class="curr-unit-code">演習</span>
                <span class="curr-unit-name">${this.escapeHtml(block.practice.title)}（全${qTotal}問）</span>
              </span>
              <span class="curr-unit-meta">${qDone} / ${qTotal} クリア →</span>
            `;
            pBtn.addEventListener("click", () => this.openPractice(block.id, 0));
            step2.appendChild(pBtn);
            body.appendChild(step2);
          }

          // STEP 3：対戦
          if (block.cpuPractice) {
            const step3 = document.createElement("div");
            step3.className = "curr-step-section";
            step3.innerHTML = `
              <div class="curr-step-head">
                <span class="step-label step-3">STEP 3</span>
                <span class="step-title">対戦</span>
              </div>
            `;

            const cta = document.createElement("div");
            cta.className = "cta-box";

            const ctaText = document.createElement("div");
            ctaText.className = "cta-box-text";
            ctaText.textContent = block.cpuPractice.bannerText;

            const ctaBtn = document.createElement("button");
            ctaBtn.type = "button";
            ctaBtn.className = "btn btn-primary btn-cta";
            ctaBtn.textContent = block.cpuPractice.buttonLabel;
            ctaBtn.addEventListener("click", () => PlayApp.startPracticeSession(block.cpuPractice, block.id));

            cta.appendChild(ctaText);
            cta.appendChild(ctaBtn);
            step3.appendChild(cta);
            body.appendChild(step3);
          }

          card.appendChild(body);
        }

        listEl.appendChild(card);
      });
    });
  },

  /* ---------- ビュー2：スライド式単元画面 ---------- */
  openUnit(blockId, unitIdx, slideIdx = 0) {
    this.activeBlockId = blockId;
    this.openBlockId = blockId;
    this.activeUnitIdx = unitIdx;
    this.activeSlideIdx = slideIdx;
    switchTab("lesson");
    this.setView("unit");
    this.loadUnitSlide(slideIdx, true);
    window.scrollTo({ top: 0, behavior: "auto" });
  },

  getCurrentUnit() {
    const block = this.getBlock(this.activeBlockId);
    return block && block.units[this.activeUnitIdx] ? block.units[this.activeUnitIdx] : null;
  },

  // スライドデータから「初期局面での正解手・推奨手」を抽出（空きマスかつ合法手のみ）
  getSlideAnswerSet(card, board, turn) {
    if (!card || !board || (turn !== BLACK && turn !== WHITE)) return null;
    const rawList = [];
    if (card.highlights && Array.isArray(card.highlights.good)) {
      rawList.push(...card.highlights.good);
    }
    if (Array.isArray(card.goodMoves)) {
      rawList.push(...card.goodMoves);
    }
    if (Array.isArray(card.bestMoves)) {
      rawList.push(...card.bestMoves);
    }
    if (card.correct) {
      if (Array.isArray(card.correct)) rawList.push(...card.correct);
      else rawList.push(card.correct);
    }
    if (rawList.length === 0) return null;

    const set = new Set();
    for (const item of rawList) {
      const coord = Othello.parseCoord(item);
      if (!coord) continue;
      const [r, c] = coord;
      if (board[r][c] !== EMPTY) continue;
      if (Othello.getFlips(board, r, c, turn).length > 0) {
        set.add(`${r},${c}`);
      }
    }
    return set.size > 0 ? set : null;
  },

  // 授業盤面で開放度を表示すべきか（デフォルトOFF、開放度に関する授業のみON）
  shouldShowUnitLiberty(unit, card) {
    if (card && typeof card.showLiberty === "boolean") return card.showLiberty;
    const unitTitle = unit && typeof unit.title === "string" ? unit.title : "";
    const cardHeading = card && typeof card.heading === "string" ? card.heading : "";
    return unitTitle.includes("開放度") || cardHeading.includes("開放度");
  },

  createUnitSnapshot(feedbackText, feedbackType = "") {
    return {
      board: Othello.cloneBoard(this.unitBoard),
      turn: this.unitTurn,
      lastMove: this.unitLastMove ? [...this.unitLastMove] : null,
      feedbackText,
      feedbackType,
      goodMark: this.unitGoodMark ? new Set(this.unitGoodMark) : null,
      badMark: this.unitBadMark ? new Set(this.unitBadMark) : null
    };
  },

  initUnitBoardHistory(card, initialFeedback = null) {
    const answerSet = this.getSlideAnswerSet(card, this.unitBoard, this.unitTurn);
    const defaultMsg = initialFeedback !== null
      ? initialFeedback
      : (answerSet
        ? "盤面の合法手をタップして、良いと思う手を打ってみましょう。"
        : "盤面の合法手をタップして動きを確認できます。");
    this.unitGoodMark = null;
    this.unitBadMark = null;
    this.unitHistory = [this.createUnitSnapshot(defaultMsg, "")];
    this.unitHistoryIdx = 0;
    this.setUnitBoardFeedback(defaultMsg, "");
  },

  applyUnitSnapshot(idx) {
    const snap = this.unitHistory[idx];
    if (!snap) return;
    const unit = this.getCurrentUnit();
    const card = unit ? unit.cards[this.activeSlideIdx] : null;
    this.unitHistoryIdx = idx;
    this.unitBoard = Othello.cloneBoard(snap.board);
    this.unitTurn = snap.turn;
    this.unitLastMove = snap.lastMove ? [...snap.lastMove] : null;
    this.unitGoodMark = snap.goodMark ? new Set(snap.goodMark) : null;
    this.unitBadMark = snap.badMark ? new Set(snap.badMark) : null;
    this.setUnitBoardFeedback(snap.feedbackText, snap.feedbackType);
    this.renderUnitBoard(card);
  },

  stepUnitBack() {
    if (this.unitHistoryIdx <= 0) return;
    this.applyUnitSnapshot(this.unitHistoryIdx - 1);
  },

  stepUnitForward() {
    if (this.unitHistoryIdx >= this.unitHistory.length - 1) return;
    this.applyUnitSnapshot(this.unitHistoryIdx + 1);
  },

  loadUnitSlide(slideIdx, saveActivity = true) {
    GlossaryUI.close();
    const unit = this.getCurrentUnit();
    if (!unit) return;
    this.activeSlideIdx = Math.max(0, Math.min(slideIdx, unit.cards.length - 1));
    const card = unit.cards[this.activeSlideIdx];
    const slideContextKey = `slide:${this.activeBlockId}:${unit.id}:${this.activeSlideIdx}`;

    if (saveActivity) {
      HomeApp.saveLastActivity({
        type: "unit",
        blockId: this.activeBlockId,
        unitId: unit.id,
        slideIndex: this.activeSlideIdx
      });
    }

    // ヘッダー情報
    document.getElementById("unit-code-badge").textContent = unit.code;
    document.getElementById("unit-title").textContent = unit.title;

    // 連動盤面 または テキストのみ（noBoard） または プレースホルダ
    const resolved = Othello.resolveBoardState(card);
    const unitTwoCol = document.getElementById("unit-two-col");
    const unitLeftCol = document.getElementById("unit-left-col");
    const boardWrap = document.getElementById("unit-board-wrap");
    const placeholder = document.getElementById("unit-board-placeholder");

    if (resolved) {
      this.unitBoard = resolved.board;
      this.unitTurn = resolved.turn;
      this.unitLastMove = null;
      if (unitLeftCol) unitLeftCol.style.display = "block";
      if (unitTwoCol) unitTwoCol.classList.remove("single-col");
      boardWrap.style.display = "block";
      placeholder.style.display = "none";
      this.initUnitBoardHistory(card);
      this.renderUnitBoard(card);
    } else if (card.noBoard) {
      this.unitBoard = null;
      this.unitLastMove = null;
      this.unitHistory = [];
      this.unitHistoryIdx = 0;
      this.unitGoodMark = null;
      this.unitBadMark = null;
      if (unitLeftCol) unitLeftCol.style.display = "none";
      if (unitTwoCol) unitTwoCol.classList.add("single-col");
      boardWrap.style.display = "none";
      placeholder.style.display = "none";
    } else {
      this.unitBoard = null;
      this.unitLastMove = null;
      this.unitHistory = [];
      this.unitHistoryIdx = 0;
      this.unitGoodMark = null;
      this.unitBadMark = null;
      if (unitLeftCol) unitLeftCol.style.display = "block";
      if (unitTwoCol) unitTwoCol.classList.remove("single-col");
      boardWrap.style.display = "none";
      placeholder.style.display = "flex";

      const turnEl = document.getElementById("unit-placeholder-turn");
      if (card.turn === BLACK || card.turn === WHITE) {
        turnEl.style.display = "inline-flex";
        turnEl.className = "turn-pill " + (card.turn === BLACK ? "black" : "white");
        turnEl.textContent = card.turn === BLACK ? "黒番" : "白番";
      } else {
        turnEl.style.display = "none";
      }

      const focusEl = document.getElementById("unit-placeholder-focus");
      const focusStr = card.focusText
        ? card.focusText
        : (Array.isArray(card.highlightCoords) && card.highlightCoords.length > 0
          ? `注目: ${card.highlightCoords.join("、")}`
          : "");
      if (focusStr) {
        focusEl.style.display = "block";
        focusEl.textContent = focusStr;
      } else {
        focusEl.style.display = "none";
      }
    }

    // スライド枚数・ドット
    document.getElementById("unit-slide-counter").textContent =
      `カード ${this.activeSlideIdx + 1} / ${unit.cards.length}`;

    const dotsEl = document.getElementById("unit-slide-dots");
    dotsEl.innerHTML = "";
    unit.cards.forEach((c, idx) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "slide-dot" + (idx === this.activeSlideIdx ? " active" : "");
      dot.setAttribute("aria-label", `カード ${idx + 1}`);
      dot.addEventListener("click", () => this.loadUnitSlide(idx, true));
      dotsEl.appendChild(dot);
    });

    // カード本文（collapsible対応・初出1回限定用語ポップアップ対応）
    const headingEl = document.getElementById("unit-card-heading");
    const bodyEl = document.getElementById("unit-card-body");
    headingEl.textContent = card.heading;
    bodyEl.innerHTML = "";

    const contentFragment = this.buildSlideContentElement(card, slideContextKey);
    if (card.collapsible) {
      const details = document.createElement("details");
      details.className = "slide-details";
      const summary = document.createElement("summary");
      summary.textContent = card.collapsibleTitle || `${card.heading}（クリックで開閉）`;
      const inner = document.createElement("div");
      inner.className = "slide-details-body";
      inner.appendChild(contentFragment);
      details.appendChild(summary);
      details.appendChild(inner);
      bodyEl.appendChild(details);
    } else {
      bodyEl.appendChild(contentFragment);
    }

    // ナビボタン状態
    const prevBtn = document.getElementById("btn-slide-prev");
    const nextBtn = document.getElementById("btn-slide-next");
    const compBtn = document.getElementById("btn-unit-complete");
    const isLastSlide = this.activeSlideIdx === unit.cards.length - 1;
    const isDone = this.completedUnits.has(unit.id);

    prevBtn.disabled = this.activeSlideIdx === 0;
    compBtn.textContent = isDone ? "✓ クリア済み" : "クリアにする";
    compBtn.className = isDone ? "btn btn-primary" : "btn";

    const block = this.getBlock(this.activeBlockId);
    const hasNextUnit = this.activeUnitIdx + 1 < block.units.length;

    if (!isLastSlide) {
      nextBtn.textContent = "次へ →";
    } else if (hasNextUnit) {
      nextBtn.textContent = `クリアして ${block.units[this.activeUnitIdx + 1].code} へ →`;
    } else if (block.practice) {
      nextBtn.textContent = "STEP 2：簡単な問題へ進む";
    } else {
      nextBtn.textContent = "クリアして一覧へ";
    }

    // 最終スライドからは直接CPU対戦へ飛ばさず、STEP 2（簡単な問題）へ誘導する
    const footerEl = document.getElementById("unit-footer-actions");
    footerEl.innerHTML = "";
  },

  buildSlideContentElement(card, contextKey) {
    const wrap = document.createElement("div");
    const usedTerms = new Set();
    const hasDialogues = Array.isArray(card.dialogues) && card.dialogues.length > 0;

    if (hasDialogues) {
      const list = document.createElement("div");
      list.className = "dialogue-list";

      card.dialogues.forEach(d => {
        if (!d || typeof d.text !== "string" || !d.text.trim()) return;
        const spKey = d.speaker === "teruaki" ? "teruaki" : (d.speaker === "note" ? "note" : "shota");

        if (spKey === "note") {
          const noteEl = document.createElement("div");
          noteEl.className = "dialogue-note";
          noteEl.appendChild(GlossaryUI.buildRichTextFragment(d.text, contextKey, usedTerms));
          list.appendChild(noteEl);
          return;
        }

        const meta = this.SPEAKERS[spKey] || this.SPEAKERS.shota;
        const row = document.createElement("div");
        row.className = `dialogue-row is-${spKey}`;

        const avatar = document.createElement("span");
        avatar.className = `dialogue-avatar is-${spKey}`;
        avatar.setAttribute("aria-hidden", "true");
        avatar.textContent = meta.short;

        const content = document.createElement("div");
        content.className = "dialogue-content";

        const speaker = document.createElement("div");
        speaker.className = "dialogue-speaker";
        speaker.textContent = meta.name;

        const bubble = document.createElement("div");
        bubble.className = "dialogue-bubble";
        bubble.appendChild(GlossaryUI.buildRichTextFragment(d.text, contextKey, usedTerms));

        content.appendChild(speaker);
        content.appendChild(bubble);
        row.appendChild(avatar);
        row.appendChild(content);
        list.appendChild(row);
      });

      wrap.appendChild(list);
    }

    const hasExtraBody = Boolean(card.body);
    const hasExtraBullets = Array.isArray(card.bullets) && card.bullets.length > 0;
    if (hasExtraBody || hasExtraBullets) {
      const targetParent = hasDialogues ? document.createElement("div") : wrap;
      if (hasDialogues) {
        targetParent.className = "dialogue-extra-wrap";
      }

      if (hasExtraBody) {
        const p = document.createElement("p");
        p.appendChild(GlossaryUI.buildRichTextFragment(card.body, contextKey, usedTerms));
        targetParent.appendChild(p);
      }
      if (hasExtraBullets) {
        const listEl = document.createElement(card.listType === "ol" ? "ol" : "ul");
        listEl.className = "slide-list";
        card.bullets.forEach(item => {
          const li = document.createElement("li");
          li.appendChild(GlossaryUI.buildRichTextFragment(item, contextKey, usedTerms));
          listEl.appendChild(li);
        });
        targetParent.appendChild(listEl);
      }

      if (hasDialogues) {
        wrap.appendChild(targetParent);
      }
    }

    return wrap;
  },

  prevSlide() {
    if (this.activeSlideIdx > 0) {
      this.loadUnitSlide(this.activeSlideIdx - 1, true);
    }
  },

  nextSlide() {
    const unit = this.getCurrentUnit();
    if (!unit) return;
    if (this.activeSlideIdx + 1 < unit.cards.length) {
      this.loadUnitSlide(this.activeSlideIdx + 1, true);
      return;
    }

    // 最終スライド到達時は単元をクリア扱いにして次へ進む
    this.completedUnits.add(unit.id);
    this.saveProgress();

    const block = this.getBlock(this.activeBlockId);
    if (this.activeUnitIdx + 1 < block.units.length) {
      this.openUnit(this.activeBlockId, this.activeUnitIdx + 1, 0);
    } else if (block.practice) {
      this.openPractice(this.activeBlockId, 0);
    } else {
      this.showOverview();
    }
  },

  toggleCurrentUnitComplete() {
    const unit = this.getCurrentUnit();
    if (!unit) return;
    if (this.completedUnits.has(unit.id)) {
      this.completedUnits.delete(unit.id);
    } else {
      this.completedUnits.add(unit.id);
    }
    this.saveProgress();
    this.loadUnitSlide(this.activeSlideIdx, true);
  },

  resetUnitBoard() {
    const unit = this.getCurrentUnit();
    if (!unit) return;
    const card = unit.cards[this.activeSlideIdx];
    const resolved = Othello.resolveBoardState(card);
    if (!resolved) return;
    this.unitBoard = resolved.board;
    this.unitTurn = resolved.turn;
    this.unitLastMove = null;
    this.initUnitBoardHistory(card, "盤面を初期状態に戻しました。");
    this.renderUnitBoard(card);
  },

  setUnitBoardFeedback(text, type = "") {
    const el = document.getElementById("unit-board-feedback");
    if (!el) return;
    el.textContent = text;
    el.className = "status-box" + (type ? " " + type : "");
  },

  handleUnitBoardMove(move) {
    if (!this.unitBoard) return;
    const unit = this.getCurrentUnit();
    const card = unit ? unit.cards[this.activeSlideIdx] : null;
    const showLib = this.shouldShowUnitLiberty(unit, card);
    const lib = Othello.calcLiberty(this.unitBoard, move.r, move.c, move.flips);
    const label = Othello.coordLabel(move.r, move.c);
    const isInitialStep = this.unitHistoryIdx === 0;
    const answerSet = isInitialStep ? this.getSlideAnswerSet(card, this.unitBoard, this.unitTurn) : null;

    // 戻した状態から新しい手を打った場合は、それより先の「進む」履歴を破棄する
    if (this.unitHistoryIdx < this.unitHistory.length - 1) {
      this.unitHistory = this.unitHistory.slice(0, this.unitHistoryIdx + 1);
    }

    SoundManager.playPlace();
    this.unitBoard = Othello.applyMove(this.unitBoard, move.r, move.c, this.unitTurn, move.flips);
    this.unitLastMove = [move.r, move.c];

    const next = Othello.opponent(this.unitTurn);
    const nextMoves = Othello.getValidMoves(this.unitBoard, next);
    const curMoves = Othello.getValidMoves(this.unitBoard, this.unitTurn);
    this.unitTurn = nextMoves.length > 0 ? next : (curMoves.length > 0 ? this.unitTurn : EMPTY);

    const key = `${move.r},${move.c}`;
    const libSuffix = showLib ? ` / 開放度: ${lib}` : "";
    let feedbackText = `${label} に打ちました（返した石: ${move.flips.length}枚${libSuffix}）。←で戻せます。`;
    let feedbackType = "";

    if (answerSet) {
      if (answerSet.has(key)) {
        this.unitGoodMark = new Set([key]);
        this.unitBadMark = null;
        SoundManager.playCorrect(0.06);
        feedbackText = `正解！${label} は狙い通りの好手です（返した石: ${move.flips.length}枚${libSuffix}）。`;
        feedbackType = "ok";
      } else {
        this.unitGoodMark = null;
        this.unitBadMark = new Set([key]);
        SoundManager.playWrong(0.06);
        feedbackText = `ここは違う手です（${label}）。←で戻して別の手を試せます。`;
        feedbackType = "ng";
      }
    } else {
      this.unitGoodMark = null;
      this.unitBadMark = null;
    }

    this.unitHistory.push(this.createUnitSnapshot(feedbackText, feedbackType));
    this.unitHistoryIdx = this.unitHistory.length - 1;

    this.setUnitBoardFeedback(feedbackText, feedbackType);
    this.renderUnitBoard(card);
  },

  resolveSlideTurn(card) {
    // 盤面を試し打ちした後は、現在の手番（BLACK / WHITE）を表示
    if (this.unitLastMove !== null) {
      return (this.unitTurn === BLACK || this.unitTurn === WHITE) ? this.unitTurn : null;
    }
    if (!card) return null;

    // 1. スライドデータに明示されている手番（turn / player）
    if (card.turn === BLACK || card.turn === WHITE) return card.turn;
    if (card.player === BLACK || card.player === WHITE) return card.player;

    // 2. moves から展開された局面の手番（Othello.resolveBoardState）
    if (Array.isArray(card.moves) && card.moves.length > 0) {
      const resolved = Othello.resolveBoardState(card);
      if (resolved && (resolved.turn === BLACK || resolved.turn === WHITE)) {
        return resolved.turn;
      }
    }

    // 3. checks 配列に指定されている player
    if (Array.isArray(card.checks)) {
      for (const chk of card.checks) {
        if (chk && (chk.player === BLACK || chk.player === WHITE)) {
          return chk.player;
        }
      }
    }

    // 4. 判定できない場合は非表示にする
    return null;
  },

  renderUnitTurnBadge(card) {
    const unitBoardWrap = document.getElementById("unit-board-wrap");
    if (!unitBoardWrap) return;

    let barEl = document.getElementById("unit-board-turn-bar");
    if (!barEl) {
      barEl = document.createElement("div");
      barEl.id = "unit-board-turn-bar";
      barEl.className = "board-turn-bar";
      barEl.setAttribute("aria-live", "polite");
      unitBoardWrap.insertBefore(barEl, unitBoardWrap.firstChild);
    }

    const turn = this.resolveSlideTurn(card);
    if (turn !== BLACK && turn !== WHITE) {
      barEl.style.display = "none";
      barEl.innerHTML = "";
      return;
    }

    const isBlack = turn === BLACK;
    barEl.style.display = "flex";
    barEl.innerHTML =
      `<span class="board-turn-badge ${isBlack ? "is-black" : "is-white"}">` +
      `<span class="board-turn-disc ${isBlack ? "black" : "white"}" aria-hidden="true"></span>` +
      `<span>${isBlack ? "黒番" : "白番"}</span>` +
      `</span>`;
  },

  renderUnitBoard(card) {
    if (!this.unitBoard) return;
    const unit = this.getCurrentUnit();
    this.renderUnitTurnBadge(card);

    const unitPrevBtn = document.getElementById("btn-unit-prev");
    const unitNextBtn = document.getElementById("btn-unit-next");
    if (unitPrevBtn) unitPrevBtn.disabled = this.unitHistoryIdx <= 0;
    if (unitNextBtn) unitNextBtn.disabled = this.unitHistoryIdx >= this.unitHistory.length - 1;

    const blackMoves = Othello.getValidMoves(this.unitBoard, BLACK);
    const whiteMoves = Othello.getValidMoves(this.unitBoard, WHITE);
    document.getElementById("unit-mob-text").textContent =
      `置ける場所 黒: ${blackMoves.length} ／ 白: ${whiteMoves.length}`;

    const activeMoves = this.unitTurn === BLACK ? blackMoves : (this.unitTurn === WHITE ? whiteMoves : []);
    const isInitialStep = this.unitHistoryIdx === 0;

    // 事前の正誤色分け（空きマスのgood/bad）は廃止。既に石が置かれた確定石図解のみ維持する
    let goodSet = this.unitGoodMark;
    let badSet = this.unitBadMark;
    if (isInitialStep && card && card.highlights && Array.isArray(card.highlights.good)) {
      const staticMarks = new Set();
      card.highlights.good.forEach(coordStr => {
        const coord = Othello.parseCoord(coordStr);
        if (coord && this.unitBoard[coord[0]][coord[1]] !== EMPTY) {
          staticMarks.add(`${coord[0]},${coord[1]}`);
        }
      });
      if (staticMarks.size > 0) goodSet = staticMarks;
    }

    const threatList = (isInitialStep && card && card.highlights && card.highlights.threat)
      ? (Array.isArray(card.highlights.threat) ? card.highlights.threat : [card.highlights.threat])
      : null;
    const threatSet = threatList ? Othello.toCoordKeySet(threatList) : null;

    renderBoardElement("unit-board", this.unitBoard, {
      moves: activeMoves,
      showLiberty: this.shouldShowUnitLiberty(unit, card),
      showDanger: Boolean(card && card.showDanger),
      lastMove: this.unitLastMove,
      goodSet,
      badSet,
      threatSet,
      onCellClick: m => this.handleUnitBoardMove(m)
    });
    Othello.renderValidationBadge("unit-board", card);
  },

  /* ---------- ビュー3：演習問題画面 ---------- */
  openPractice(blockId, qIdx = 0) {
    this.activeBlockId = blockId;
    this.openBlockId = blockId;
    this.activePracticeIdx = qIdx;
    switchTab("practice");
    this.setPracticeMode("step2");
    this.loadPracticeQuestion(qIdx, true);
    window.scrollTo({ top: 0, behavior: "auto" });
  },

  getCurrentPractice() {
    const block = this.getBlock(this.activeBlockId);
    return block ? block.practice : null;
  },

  getCurrentPracticeContextKey() {
    const practice = this.getCurrentPractice();
    const q = practice && practice.questions ? practice.questions[this.activePracticeIdx] : null;
    return `practice:${this.activeBlockId}:${(q && q.id) ? q.id : this.activePracticeIdx}`;
  },

  getAnswerCoords(question) {
    const list = Array.isArray(question.answers)
      ? question.answers
      : (question.answer ? [question.answer] : []);
    return list.map(a => Othello.parseCoord(a)).filter(Boolean);
  },

  buildPracticeNav() {
    const practice = this.getCurrentPractice();
    if (!practice) return;
    const nav = document.getElementById("practice-nav");
    nav.innerHTML = "";

    let clearedCount = 0;
    practice.questions.forEach((q, idx) => {
      const isDone = this.completedQuestions.has(q.id);
      if (isDone) clearedCount++;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-btn";
      if (idx === this.activePracticeIdx) btn.classList.add("active");
      if (isDone) btn.classList.add("solved");
      btn.textContent = `${q.code}` + (isDone ? " ✓" : "");
      btn.addEventListener("click", () => this.loadPracticeQuestion(idx, true));
      nav.appendChild(btn);
    });

    document.getElementById("practice-progress-badge").textContent =
      `クリア ${clearedCount} / ${practice.questions.length}`;
  },

  loadPracticeQuestion(qIdx, saveActivity = true) {
    GlossaryUI.close();
    const practice = this.getCurrentPractice();
    const block = this.getBlock(this.activeBlockId);
    if (!practice || !practice.questions[qIdx]) return;

    this.activePracticeIdx = qIdx;
    const q = practice.questions[qIdx];

    if (saveActivity) {
      HomeApp.saveLastActivity({
        type: "practice",
        blockId: this.activeBlockId,
        questionId: q.id || "",
        questionIndex: qIdx
      });
    }

    this.practiceAnswered = false;
    this.practiceRevealed = false;
    this.practiceLastMove = q.initialLastMove ? Othello.parseCoord(q.initialLastMove) : null;
    this.practiceGoodSet = null;
    this.practiceBadSet = null;

    document.getElementById("practice-title").textContent = practice.title;

    const ctaTextEl = document.getElementById("practice-cpu-cta-text");
    if (ctaTextEl && block && block.cpuPractice) {
      ctaTextEl.textContent = block.cpuPractice.bannerText;
    }

    // 問題ヘッダー
    document.getElementById("practice-q-title").textContent = q.title;
    const hasTurn = q.turn === BLACK || q.turn === WHITE;
    const turnText = q.turn === BLACK ? "黒番" : "白番";
    const turnClass = "turn-pill " + (q.turn === BLACK ? "black" : "white");

    const qTurnEl = document.getElementById("practice-q-turn");
    if (hasTurn) {
      qTurnEl.style.display = "inline-flex";
      qTurnEl.textContent = turnText;
      qTurnEl.className = turnClass;
    } else {
      qTurnEl.style.display = "none";
    }

    const qNoteEl = document.getElementById("practice-q-note");
    if (q.note) {
      qNoteEl.style.display = "block";
      qNoteEl.textContent = `前提：${q.note}`;
    } else {
      qNoteEl.style.display = "none";
    }

    const twoCol = document.getElementById("practice-two-col");
    const leftCol = document.getElementById("practice-left-col");
    const boardWrap = document.getElementById("practice-board-wrap");
    const placeholder = document.getElementById("practice-board-placeholder");
    const choicesEl = document.getElementById("practice-choices");
    const coordInput = document.getElementById("practice-coord-input");
    const checkBtn = document.getElementById("btn-practice-check");

    coordInput.value = "";
    const resolved = Othello.resolveBoardState(q);
    const isChoice = q.type === "choice";

    // 左カラム（盤面あり / テキストのみ / 未登録プレースホルダ）
    if (resolved) {
      this.practiceBoard = resolved.board;
      this.practiceTurn = resolved.turn;
      if (leftCol) leftCol.style.display = "block";
      if (twoCol) twoCol.classList.remove("single-col");
      boardWrap.style.display = "block";
      placeholder.style.display = "none";
      this.renderPracticeBoard();
    } else if (q.noBoard) {
      this.practiceBoard = null;
      if (leftCol) leftCol.style.display = "none";
      if (twoCol) twoCol.classList.add("single-col");
      boardWrap.style.display = "none";
      placeholder.style.display = "none";
    } else {
      this.practiceBoard = null;
      if (leftCol) leftCol.style.display = "block";
      if (twoCol) twoCol.classList.remove("single-col");
      boardWrap.style.display = "none";
      placeholder.style.display = "flex";

      const phTurn = document.getElementById("practice-placeholder-turn");
      if (hasTurn) {
        phTurn.style.display = "inline-flex";
        phTurn.textContent = turnText;
        phTurn.className = turnClass;
      } else {
        phTurn.style.display = "none";
      }

      const phNote = document.getElementById("practice-placeholder-note");
      if (q.note) {
        phNote.style.display = "block";
        phNote.textContent = `前提：${q.note}`;
      } else {
        phNote.style.display = "none";
      }

      const phFocus = document.getElementById("practice-placeholder-focus");
      phFocus.style.display = "none";
      phFocus.textContent = "";
    }

    // 回答UI（選択式 / 盤面タップ / 座標入力）
    if (isChoice && Array.isArray(q.choices)) {
      choicesEl.style.display = "flex";
      choicesEl.innerHTML = "";
      q.choices.forEach((label, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.textContent = `${idx + 1}. ${label}`;
        btn.addEventListener("click", () => this.handlePracticeChoiceAnswer(idx));
        choicesEl.appendChild(btn);
      });
      coordInput.style.display = "none";
      checkBtn.style.display = "none";
      document.getElementById("practice-q-prompt").textContent = q.question || "正しい選択肢を選んでください。";
      this.setPracticeResult("選択肢をタップして解答するか、「正解・解説を見る」で確認できます。");
    } else {
      choicesEl.style.display = "none";
      choicesEl.innerHTML = "";
      if (resolved) {
        coordInput.style.display = "none";
        checkBtn.style.display = "none";
        document.getElementById("practice-q-prompt").textContent =
          `${turnText}です。最善と思う合法手を盤面でタップしてください。`;
        this.setPracticeResult("盤面の合法手をタップして解答するか、「正解・解説を見る」で確認できます。");
      } else {
        coordInput.style.display = "inline-block";
        checkBtn.style.display = "inline-block";
        document.getElementById("practice-q-prompt").textContent =
          `「${q.title}」について、${turnText}の最善手の座標を入力してください。`;
        this.setPracticeResult("最善手の座標（例：g6）を入力するか、「正解・解説を見る」を押してください。");
      }
    }

    const prevBtn = document.getElementById("btn-practice-prev");
    const nextBtn = document.getElementById("btn-practice-next");
    const isLastQuestion = qIdx >= practice.questions.length - 1;

    prevBtn.disabled = qIdx === 0;
    nextBtn.disabled = false;
    nextBtn.textContent = isLastQuestion ? "STEP 3：CPUと対戦して試す" : "次の問題 →";

    this.updatePracticeClearButton();
    this.buildPracticeNav();
  },

  updatePracticeClearButton() {
    const practice = this.getCurrentPractice();
    if (!practice) return;
    const q = practice.questions[this.activePracticeIdx];
    const isDone = this.completedQuestions.has(q.id);
    const btn = document.getElementById("btn-practice-mark-clear");
    btn.textContent = isDone ? "✓ クリア済み（解除する）" : "クリアとして記録";
    btn.className = isDone ? "btn btn-primary" : "btn";
  },

  showPracticePlaceholderFocus(q) {
    const phFocus = document.getElementById("practice-placeholder-focus");
    if (!phFocus) return;
    if (Array.isArray(q.highlightCoords) && q.highlightCoords.length > 0) {
      phFocus.style.display = "block";
      phFocus.textContent = `解説の注目座標: ${q.highlightCoords.join("・")}`;
    }
  },

  setPracticeResult(text, type = "") {
    GlossaryUI.close();
    const el = document.getElementById("practice-result");
    el.innerHTML = "";
    el.appendChild(GlossaryUI.buildRichTextFragment(text, this.getCurrentPracticeContextKey()));
    el.className = "status-box" + (type ? " " + type : "");
  },

  checkPracticeCoordInput() {
    const practice = this.getCurrentPractice();
    if (!practice) return;
    const q = practice.questions[this.activePracticeIdx];
    const inputEl = document.getElementById("practice-coord-input");
    const parsed = Othello.parseCoord(inputEl.value);

    if (!parsed) {
      this.setPracticeResult("座標は a1〜h8 の2文字（例：g6）で入力してください。", "warn");
      return;
    }

    const picked = Othello.coordLabel(parsed[0], parsed[1]);
    const answers = this.getAnswerCoords(q);
    const answerLabels = answers.map(([r, c]) => Othello.coordLabel(r, c)).join(" / ");
    const isCorrect = answers.some(([r, c]) => r === parsed[0] && c === parsed[1]);

    this.practiceAnswered = true;
    this.practiceRevealed = true;
    this.showPracticePlaceholderFocus(q);

    if (isCorrect) {
      this.completedQuestions.add(q.id);
      this.saveProgress();
      SoundManager.playCorrect();
      this.setPracticeResult(`正解！（${picked}） ${q.explanation}`, "ok");
    } else {
      SoundManager.playWrong();
      this.setPracticeResult(`惜しい！（入力：${picked} ／ 正解：${answerLabels}） ${q.explanation}`, "ng");
    }

    this.updatePracticeClearButton();
    this.buildPracticeNav();
  },

  handlePracticeBoardAnswer(move) {
    if (this.practiceAnswered || !this.practiceBoard) return;
    const practice = this.getCurrentPractice();
    if (!practice) return;
    const q = practice.questions[this.activePracticeIdx];
    const answers = this.getAnswerCoords(q);
    const answerLabels = answers.map(([r, c]) => Othello.coordLabel(r, c)).join(" / ");
    const picked = Othello.coordLabel(move.r, move.c);
    const isCorrect = answers.some(([r, c]) => r === move.r && c === move.c);

    SoundManager.playPlace();

    this.practiceAnswered = true;
    this.practiceRevealed = true;
    this.practiceBoard = Othello.applyMove(this.practiceBoard, move.r, move.c, this.practiceTurn, move.flips);
    this.practiceLastMove = [move.r, move.c];
    this.practiceGoodSet = new Set(answers.map(([r, c]) => `${r},${c}`));

    if (isCorrect) {
      this.completedQuestions.add(q.id);
      this.saveProgress();
      this.practiceBadSet = null;
      SoundManager.playCorrect(0.06);
      this.setPracticeResult(`正解！（${picked}） ${q.explanation}`, "ok");
    } else {
      this.practiceBadSet = new Set([`${move.r},${move.c}`]);
      SoundManager.playWrong(0.06);
      this.setPracticeResult(`惜しい！（選択：${picked} ／ 正解：${answerLabels}） ${q.explanation}`, "ng");
    }

    this.updatePracticeClearButton();
    this.buildPracticeNav();
    this.renderPracticeBoard();
  },

  handlePracticeChoiceAnswer(choiceIdx) {
    if (this.practiceAnswered) return;
    const practice = this.getCurrentPractice();
    if (!practice) return;
    const q = practice.questions[this.activePracticeIdx];
    const isCorrect = choiceIdx === q.answerIndex;

    this.practiceAnswered = true;
    this.practiceRevealed = true;

    const btns = document.querySelectorAll("#practice-choices .choice-btn");
    btns.forEach((b, idx) => {
      b.disabled = true;
      if (idx === q.answerIndex) b.classList.add("is-correct");
      else if (idx === choiceIdx && !isCorrect) b.classList.add("is-wrong");
    });

    if (this.practiceBoard && q.highlights && q.highlights.good) {
      this.practiceGoodSet = Othello.toCoordKeySet(q.highlights.good);
      this.renderPracticeBoard();
    }

    if (isCorrect) {
      this.completedQuestions.add(q.id);
      this.saveProgress();
      SoundManager.playCorrect();
      this.setPracticeResult(`正解！ ${q.explanation}`, "ok");
    } else {
      SoundManager.playWrong();
      const correctText = Array.isArray(q.choices) ? q.choices[q.answerIndex] : "";
      this.setPracticeResult(`惜しい！（正解：${correctText}） ${q.explanation}`, "ng");
    }

    this.updatePracticeClearButton();
    this.buildPracticeNav();
  },

  revealPracticeAnswer() {
    const practice = this.getCurrentPractice();
    if (!practice) return;
    const q = practice.questions[this.activePracticeIdx];

    this.practiceRevealed = true;

    if (q.type === "choice") {
      const correctText = Array.isArray(q.choices) ? q.choices[q.answerIndex] : "";
      document.querySelectorAll("#practice-choices .choice-btn").forEach((b, idx) => {
        if (idx === q.answerIndex) b.classList.add("is-correct");
      });
      if (this.practiceBoard && q.highlights && q.highlights.good) {
        this.practiceGoodSet = Othello.toCoordKeySet(q.highlights.good);
        this.renderPracticeBoard();
      }
      this.setPracticeResult(
        `正解：${correctText} — ${q.explanation}（確認できたら「クリアとして記録」を押せます）`,
        "ok"
      );
      return;
    }

    const answers = this.getAnswerCoords(q);
    const answerLabels = answers.map(([r, c]) => Othello.coordLabel(r, c)).join(" / ");
    this.showPracticePlaceholderFocus(q);

    if (this.practiceBoard) {
      this.practiceGoodSet = new Set(answers.map(([r, c]) => `${r},${c}`));
      this.renderPracticeBoard();
    }

    this.setPracticeResult(
      `正解：${answerLabels} — ${q.explanation}（確認できたら「クリアとして記録」を押せます）`,
      "ok"
    );
  },

  toggleCurrentQuestionClear() {
    const practice = this.getCurrentPractice();
    if (!practice) return;
    const q = practice.questions[this.activePracticeIdx];
    if (this.completedQuestions.has(q.id)) {
      this.completedQuestions.delete(q.id);
    } else {
      this.completedQuestions.add(q.id);
    }
    this.saveProgress();
    this.updatePracticeClearButton();
    this.buildPracticeNav();
  },

  renderPracticeBoard() {
    if (!this.practiceBoard) return;
    const practice = this.getCurrentPractice();
    const q = practice ? practice.questions[this.activePracticeIdx] : null;
    const isChoice = q && q.type === "choice";
    const showDanger = Boolean(q && q.showDanger);
    const threatSet = (q && q.highlights && q.highlights.threat)
      ? Othello.toCoordKeySet(q.highlights.threat)
      : null;
    const moves = (this.practiceAnswered || isChoice) ? [] : Othello.getValidMoves(this.practiceBoard, this.practiceTurn);
    renderBoardElement("practice-board", this.practiceBoard, {
      moves,
      showLiberty: false,
      showDanger,
      lastMove: this.practiceLastMove,
      goodSet: this.practiceGoodSet,
      badSet: this.practiceBadSet,
      threatSet,
      onCellClick: isChoice ? null : (m => this.handlePracticeBoardAnswer(m))
    });
    Othello.renderValidationBadge("practice-board", q);

    // 2盤面比較（boardB がある場合）
    const wrapB = document.getElementById("practice-board-b-wrap");
    const labelA = document.getElementById("practice-board-a-label");
    const labelB = document.getElementById("practice-board-b-label");
    if (q && Array.isArray(q.boardB) && q.boardB.length === 8 && wrapB) {
      const boardB = Othello.parseBoard(q.boardB);
      wrapB.style.display = "block";
      if (labelA) {
        labelA.style.display = "block";
        labelA.textContent = (q.boardLabels && q.boardLabels[0]) ? q.boardLabels[0] : "盤面A";
      }
      if (labelB) {
        labelB.textContent = (q.boardLabels && q.boardLabels[1]) ? q.boardLabels[1] : "盤面B";
      }
      renderBoardElement("practice-board-b", boardB, {
        moves: [],
        showLiberty: false,
        showDanger,
        threatSet
      });
    } else {
      if (wrapB) wrapB.style.display = "none";
      if (labelA) labelA.style.display = "none";
    }
  },

  escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};

/* -------------------- TAB 3: 次の一手ドリルコントローラ -------------------- */
const DrillApp = {
  STORAGE_KEY: "othello_drill_progress_v1",
  currentIdx: 0,
  board: null,
  answered: false,
  solvedIds: new Set(),
  lastMove: null,
  goodSet: null,
  badSet: null,

  init() {
    initBoardLabels("drill-col-labels", "drill-row-labels");
    this.loadProgress();
    document.getElementById("btn-drill-hint").addEventListener("click", () => this.showHint());
    document.getElementById("btn-drill-retry").addEventListener("click", () => this.loadDrill(this.currentIdx));
    document.getElementById("btn-drill-next").addEventListener("click", () => {
      this.loadDrill((this.currentIdx + 1) % DRILLS_DATA.length);
    });
    this.buildNav();
    this.loadDrill(0);
  },

  loadProgress() {
    this.solvedIds = new Set();
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed)
        ? parsed
        : (parsed && Array.isArray(parsed.solvedIds) ? parsed.solvedIds : []);
      list.forEach(id => {
        if (typeof id === "string" && id) this.solvedIds.add(id);
      });
    } catch (e) {
      this.solvedIds = new Set();
    }
  },

  saveProgress() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify({
        version: 1,
        solvedIds: Array.from(this.solvedIds)
      }));
    } catch (e) {
      // 保存不可環境でもメモリ上で継続動作
    }
    if (typeof CloudSync !== "undefined") {
      CloudSync.scheduleSave();
    }
  },

  buildNav() {
    const nav = document.getElementById("drill-nav");
    nav.innerHTML = "";
    DRILLS_DATA.forEach((d, idx) => {
      const btn = document.createElement("button");
      btn.className = "pill-btn";
      if (idx === this.currentIdx) btn.classList.add("active");
      if (this.solvedIds.has(d.id)) btn.classList.add("solved");
      btn.textContent = `Q${idx + 1}` + (this.solvedIds.has(d.id) ? " ✓" : "");
      btn.addEventListener("click", () => this.loadDrill(idx));
      nav.appendChild(btn);
    });
    document.getElementById("drill-progress").textContent =
      `正解 ${this.solvedIds.size} / ${DRILLS_DATA.length}`;
  },

  loadDrill(idx) {
    this.currentIdx = idx;
    const d = DRILLS_DATA[idx];
    this.board = Othello.parseBoard(d.board);
    this.answered = false;
    this.lastMove = null;
    this.goodSet = null;
    this.badSet = null;

    document.getElementById("drill-tag").textContent = d.tag;
    document.getElementById("drill-title").textContent = d.title;
    document.getElementById("drill-question").textContent = d.question;

    this.setResult("盤面の合法手をクリックして解答してください。");
    this.buildNav();
    this.render();
  },

  setResult(text, type = "") {
    const el = document.getElementById("drill-result");
    el.textContent = text;
    el.className = "status-box" + (type ? " " + type : "");
  },

  showHint() {
    const d = DRILLS_DATA[this.currentIdx];
    this.setResult(`ヒント：${d.hint}`, "warn");
  },

  resetProgress() {
    this.solvedIds = new Set();
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (e) {
      // 削除不可環境でもメモリ上の初期化は継続
    }
    this.loadDrill(0);
  },

  handleAnswer(move) {
    if (this.answered) return;
    const d = DRILLS_DATA[this.currentIdx];
    const isCorrect = d.answers.some(([r, c]) => r === move.r && c === move.c);
    const picked = Othello.coordLabel(move.r, move.c);

    SoundManager.playPlace();

    this.answered = true;
    this.board = Othello.applyMove(this.board, move.r, move.c, d.turn, move.flips);
    this.lastMove = [move.r, move.c];
    this.goodSet = new Set(d.answers.map(([r, c]) => `${r},${c}`));

    if (isCorrect) {
      this.solvedIds.add(d.id);
      this.saveProgress();
      this.badSet = null;
      SoundManager.playCorrect(0.06);
      this.setResult(`正解！（${picked}） ${d.explanation}`, "ok");
    } else {
      this.badSet = new Set([`${move.r},${move.c}`]);
      SoundManager.playWrong(0.06);
      this.setResult(`惜しい！（選択：${picked}） ${d.explanation}`, "ng");
    }

    this.buildNav();
    this.render();
  },

  render() {
    const d = DRILLS_DATA[this.currentIdx];
    const moves = this.answered ? [] : Othello.getValidMoves(this.board, d.turn);

    const threatSet = (!this.answered && d && d.highlights && d.highlights.threat)
      ? Othello.toCoordKeySet(d.highlights.threat)
      : null;

    renderBoardElement("drill-board", this.board, {
      moves,
      showLiberty: false,
      showDanger: Boolean(d && d.showDanger),
      lastMove: this.lastMove,
      goodSet: this.goodSet,
      badSet: this.badSet,
      threatSet,
      onCellClick: m => this.handleAnswer(m)
    });
  }
};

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

/* -------------------- 設定画面コントローラ（#tab-settings） -------------------- */
const SettingsApp = {
  STORAGE_KEY: "othello_app_settings_v1",
  THEME_LABELS: {
    light: "ライト",
    dark: "ダーク",
    green: "グリーン"
  },
  state: {
    theme: "light",
    soundEnabled: true,
    soundVolume: 50
  },

  init() {
    this.loadSettings();
    this.applyTheme(this.state.theme);
    this.applySound();
    this.bindEvents();
  },

  // 既存呼び出し互換ラッパー（実体は ProfileApp に統合）
  sanitizePlayerName(raw) {
    return ProfileApp.sanitizeName(raw);
  },

  getPlayerName() {
    return ProfileApp.getName();
  },

  setPlayerNameError(message = "") {
    ProfileApp.setNameError(message);
  },

  hasCurrentNameNgError() {
    return ProfileApp.hasCurrentNameNgError();
  },

  loadSettings() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (parsed.theme === "light" || parsed.theme === "dark" || parsed.theme === "green") {
            this.state.theme = parsed.theme;
          }
          if (typeof parsed.soundEnabled === "boolean") {
            this.state.soundEnabled = parsed.soundEnabled;
          }
          if (typeof parsed.soundVolume === "number" && Number.isFinite(parsed.soundVolume)) {
            this.state.soundVolume = Math.max(0, Math.min(100, Math.round(parsed.soundVolume)));
          }
        }
      }
    } catch (e) {
      // 保存不可環境・旧データ破損でも初期値で動作
    }
  },

  saveSettings() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify({
        theme: this.state.theme,
        soundEnabled: this.state.soundEnabled,
        soundVolume: this.state.soundVolume
      }));
    } catch (e) {
      // 保存不可環境でもメモリ上で動作継続
    }
    if (typeof CloudSync !== "undefined") {
      CloudSync.scheduleSave();
    }
  },

  resetSettings() {
    this.state = {
      theme: "light",
      soundEnabled: true,
      soundVolume: 50
    };
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (e) {
      // 削除不可環境でもメモリ上の初期化は継続
    }
    this.applyTheme(this.state.theme);
    this.applySound();
  },

  applyTheme(theme) {
    const safeTheme = (theme === "dark" || theme === "green") ? theme : "light";
    this.state.theme = safeTheme;
    document.documentElement.setAttribute("data-theme", safeTheme);

    const badge = document.getElementById("settings-theme-current");
    if (badge) badge.textContent = this.THEME_LABELS[safeTheme] || "ライト";

    document.querySelectorAll(".theme-btn").forEach(btn => {
      const isSelected = btn.dataset.themeChoice === safeTheme;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });
  },

  applySound() {
    SoundManager.setEnabled(this.state.soundEnabled);
    SoundManager.setVolume(this.state.soundVolume / 100);

    const toggleEl = document.getElementById("opt-sound-enabled");
    const sliderEl = document.getElementById("opt-sound-volume");
    const valEl = document.getElementById("sound-volume-val");
    const badgeEl = document.getElementById("settings-sound-badge");

    if (toggleEl) toggleEl.checked = this.state.soundEnabled;
    if (sliderEl) sliderEl.value = String(this.state.soundVolume);
    if (valEl) valEl.textContent = `${this.state.soundVolume}%`;
    if (badgeEl) badgeEl.textContent = this.state.soundEnabled ? "ON" : "OFF";
  },

  bindEvents() {
    // マイページを開く（プロフィール設定の移動案内ボタン）
    const openMypageBtn = document.getElementById("btn-settings-open-mypage");
    if (openMypageBtn) {
      openMypageBtn.addEventListener("click", () => {
        DrawerUI.close();
        switchTab("records");
        window.scrollTo({ top: 0, behavior: "auto" });
      });
    }

    // テーマ切替
    document.querySelectorAll(".theme-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        this.applyTheme(btn.dataset.themeChoice);
        this.saveSettings();
      });
    });

    // 効果音 ON / OFF
    const toggleEl = document.getElementById("opt-sound-enabled");
    if (toggleEl) {
      toggleEl.addEventListener("change", () => {
        this.state.soundEnabled = toggleEl.checked;
        this.applySound();
        this.saveSettings();
      });
    }

    // 音量スライダー
    const sliderEl = document.getElementById("opt-sound-volume");
    if (sliderEl) {
      sliderEl.addEventListener("input", () => {
        this.state.soundVolume = Math.max(0, Math.min(100, Number(sliderEl.value) || 0));
        this.applySound();
        this.saveSettings();
      });
    }

    // 試聴テストボタン
    const btnPlace = document.getElementById("btn-test-place");
    const btnCorrect = document.getElementById("btn-test-correct");
    const btnWrong = document.getElementById("btn-test-wrong");
    if (btnPlace) btnPlace.addEventListener("click", () => SoundManager.playPlace(true));
    if (btnCorrect) btnCorrect.addEventListener("click", () => SoundManager.playCorrect(0, true));
    if (btnWrong) btnWrong.addEventListener("click", () => SoundManager.playWrong(0, true));

    // 2分割リセットボタン
    const resetStudyBtn = document.getElementById("btn-reset-study");
    const resetAllBtn = document.getElementById("btn-reset-all");
    if (resetStudyBtn) {
      resetStudyBtn.addEventListener("click", () => this.resetStudyRecords());
    }
    if (resetAllBtn) {
      resetAllBtn.addEventListener("click", () => this.resetAllRecords());
    }
  },

  setResetMessage(text, type = "ok") {
    const msgEl = document.getElementById("settings-reset-msg");
    if (!msgEl) return;
    msgEl.style.display = "block";
    msgEl.className = "status-box" + (type ? " " + type : "");
    msgEl.textContent = text;
  },

  // ボタン①：学習記録のみリセット（CPU戦績・プロフィール・設定・Book・アカウントは保持）
  async resetStudyRecords() {
    const ok = window.confirm(
      "授業・演習・次の一手ドリル・直近の学習履歴のみを初期化します。\n" +
      "※CPU対戦の戦績・プロフィール・設定・Bookデータ・アカウントは残ります。\n実行してもよろしいですか？"
    );
    if (!ok) return;

    LessonApp.resetProgress();
    DrillApp.resetProgress();
    HomeApp.clearLastActivity();
    RecordsApp.render();

    if (typeof CloudSync !== "undefined" && CloudSync.isLoggedIn()) {
      await CloudSync.saveStudyResetNow();
    }

    this.setResetMessage(
      "学習記録（授業・演習・ドリル・直近の学習履歴）を初期化しました（CPU対戦の戦績・プロフィール・テーマ／音声設定・Bookデータ・アカウントは保持されています）。",
      "ok"
    );
  },

  // ボタン②：すべての記録をリセット（2段階確認・ログイン状態とフレンドコードのみ保持）
  async resetAllRecords() {
    const ok1 = window.confirm(
      "学習記録・CPU対戦の戦績・プロフィール（名前／アイコン／ひとこと）・テーマ／音声設定・保存済みBookデータをすべて初期化します。\n" +
      "※ログイン状態・アカウント・フレンドコードは保持されます。\n本当に初期化しますか？"
    );
    if (!ok1) return;

    const ok2 = window.confirm("最終確認：この操作は元に戻せません。本当にすべての記録を初期化してもよろしいですか？");
    if (!ok2) return;

    LessonApp.resetProgress();
    DrillApp.resetProgress();
    RecordsApp.resetPlayRecords();
    HomeApp.clearLastActivity();
    ProfileApp.resetProfile();
    this.resetSettings();

    if (typeof BookPanelUI !== "undefined" && typeof BookPanelUI.clearBook === "function") {
      try {
        await BookPanelUI.clearBook();
      } catch (e) {
        // Book未読込環境でも継続
      }
    }

    if (typeof CloudSync !== "undefined" && CloudSync.isLoggedIn()) {
      await CloudSync.saveFullResetNow();
    }

    this.setResetMessage(
      "すべての記録（学習記録・CPU戦績・プロフィール・テーマ／音声設定・Bookデータ）を初期化しました（ログイン状態・フレンドコードは保持されています）。",
      "ok"
    );
  }
};

/* -------------------- ナビゲーション初期化 -------------------- */
const brandHomeBtn = document.getElementById("btn-brand-home");
if (brandHomeBtn) {
  brandHomeBtn.addEventListener("click", () => {
    DrawerUI.close();
    switchTab("home");
    window.scrollTo({ top: 0, behavior: "auto" });
  });
}

const headerProfileBtn = document.getElementById("btn-header-profile");
if (headerProfileBtn) {
  headerProfileBtn.addEventListener("click", () => {
    DrawerUI.close();
    switchTab("records");
    window.scrollTo({ top: 0, behavior: "auto" });
  });
}

document.querySelectorAll("[data-subpage-close]").forEach(btn => {
  btn.addEventListener("click", () => closeSubpage());
});

GlossaryUI.init();
GlossaryPageApp.init();
RecordsApp.init();
DrawerUI.init();
ProfileApp.init();
SettingsApp.init();
PlayApp.init();
OnlineMatch.init();
LessonApp.init();
DrillApp.init();
HomeApp.init();
BookPanelUI.init();
if (typeof CloudSync !== "undefined") {
  CloudSync.init();
}
switchTab("home");