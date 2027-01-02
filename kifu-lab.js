/* ============================================================================
   KIFU & LAB LAYER（棋譜の保存・再生・コピー ／ 自由検討盤・局面エディタ）
   ============================================================================ */

/* -------------------- 棋譜パーサ・履歴ストレージ -------------------- */
const KifuStore = {
  STORAGE_KEY: "othello_kifu_history_v1",
  MAX_ITEMS: 30,

  normalizeKifuString(raw) {
    if (typeof raw !== "string") return "";
    return raw
      .replace(/[Ａ-Ｚａ-ｚ０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/[\s\u3000\r\n]+/g, "")
      .toLowerCase();
  },

  // 棋譜文字列（f5d6c3...）を初期局面から全手検証・展開
  parseKifu(raw) {
    const normalized = this.normalizeKifuString(raw);
    const initBoard = Othello.createInitialBoard();
    const states = [
      {
        board: Othello.cloneBoard(initBoard),
        turn: BLACK,
        lastMove: null,
        moveCoord: null,
        mover: null,
        passedBefore: false
      }
    ];

    if (normalized.length === 0) {
      return {
        ok: true,
        kifu: "",
        moves: [],
        states
      };
    }

    if (normalized.length % 2 !== 0) {
      const moveNum = Math.floor(normalized.length / 2) + 1;
      return {
        ok: false,
        errorMoveIndex: moveNum,
        errorCoord: normalized.slice(-1),
        errorMessage: `${moveNum}手目の座標が不完全です（2文字1組の「a1〜h8」形式で入力してください）。`
      };
    }

    const totalMoves = normalized.length / 2;
    const moves = [];
    let board = Othello.cloneBoard(initBoard);
    let cur = BLACK;

    for (let i = 0; i < totalMoves; i++) {
      const moveNum = i + 1;
      const coordStr = normalized.slice(i * 2, i * 2 + 2);
      const parsed = Othello.parseCoord(coordStr);
      if (!parsed) {
        return {
          ok: false,
          errorMoveIndex: moveNum,
          errorCoord: coordStr,
          errorMessage: `${moveNum}手目（${coordStr}）の座標形式が不正です（a1〜h8で指定してください）。`
        };
      }

      const [r, c] = parsed;
      let passedBefore = false;

      if (cur === EMPTY) {
        return {
          ok: false,
          errorMoveIndex: moveNum,
          errorCoord: coordStr,
          errorMessage: `${moveNum}手目（${coordStr}）は終局後の着手のため非合法です。`
        };
      }

      let flips = Othello.getFlips(board, r, c, cur);
      if (flips.length === 0) {
        // 現在手番に合法手が1つもなければパス扱いとして相手手番で再判定
        const curMoves = Othello.getValidMoves(board, cur);
        if (curMoves.length === 0) {
          const opp = Othello.opponent(cur);
          const oppFlips = Othello.getFlips(board, r, c, opp);
          if (oppFlips.length > 0) {
            cur = opp;
            flips = oppFlips;
            passedBefore = true;
          }
        }
      }

      if (flips.length === 0) {
        const turnName = cur === BLACK ? "黒番" : "白番";
        return {
          ok: false,
          errorMoveIndex: moveNum,
          errorCoord: coordStr,
          errorMessage: `${moveNum}手目（${coordStr}）は${turnName}として非合法手です。`
        };
      }

      const mover = cur;
      board = Othello.applyMove(board, r, c, mover, flips);
      moves.push(coordStr);

      const nextPlayer = Othello.opponent(mover);
      const nextMoves = Othello.getValidMoves(board, nextPlayer);
      if (nextMoves.length > 0) {
        cur = nextPlayer;
      } else {
        const againMoves = Othello.getValidMoves(board, mover);
        cur = againMoves.length > 0 ? mover : EMPTY;
      }

      states.push({
        board: Othello.cloneBoard(board),
        turn: cur,
        lastMove: [r, c],
        moveCoord: coordStr,
        mover,
        passedBefore
      });
    }

    return {
      ok: true,
      kifu: moves.join(""),
      moves,
      states
    };
  },

  formatDateNow() {
    const d = new Date();
    const pad = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  },

  loadHistory() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(item => item && typeof item === "object" && typeof item.kifu === "string")
        .slice(0, this.MAX_ITEMS);
    } catch (e) {
      return [];
    }
  },

  saveHistory(list) {
    try {
      const safeList = Array.isArray(list) ? list.slice(0, this.MAX_ITEMS) : [];
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(safeList));
      return true;
    } catch (e) {
      return false;
    }
  },

  addRecord({ mode, opponent, result, kifu }) {
    const cleanKifu = this.normalizeKifuString(kifu);
    if (!cleanKifu) return null;

    const record = {
      id: `kifu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      date: this.formatDateNow(),
      mode: typeof mode === "string" && mode ? mode : "フリー",
      opponent: typeof opponent === "string" && opponent ? opponent : "CPU",
      result: typeof result === "string" && result ? result : "",
      kifu: cleanKifu
    };

    const list = this.loadHistory();
    list.unshift(record);
    this.saveHistory(list.slice(0, this.MAX_ITEMS));

    if (typeof LabApp !== "undefined" && typeof LabApp.renderKifuHistory === "function") {
      LabApp.renderKifuHistory();
    }
    return record;
  },

  deleteRecord(id) {
    if (!id) return;
    const list = this.loadHistory().filter(item => item.id !== id);
    this.saveHistory(list);
  },

  async copyText(text) {
    if (typeof text !== "string") return false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      // file:// 等で失敗した場合はフォールバックへ
    }

    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (e) {
      return false;
    }
  }
};

/* -------------------- 検討室コントローラ（#tab-lab） -------------------- */
const LabApp = {
  labMode: "kifu", // "kifu" | "editor"

  // モードA：棋譜ビューア状態
  kifuStates: [],
  kifuMoves: [],
  kifuStr: "",
  kifuIdx: 0,
  kifuActiveId: null,
  kifuMetaLabel: "",
  autoPlayTimer: null,

  // モードB：自由検討盤状態
  editorSubMode: "edit", // "edit" | "try"
  editorTool: BLACK,     // BLACK | WHITE | EMPTY
  editorBoard: null,
  editorTurn: BLACK,
  tryBoard: null,
  tryTurn: BLACK,
  tryHistory: [],
  tryHistoryIdx: 0,
  analysisResults: null,

  init() {
    initBoardLabels("lab-kifu-col-labels", "lab-kifu-row-labels");
    initBoardLabels("lab-editor-col-labels", "lab-editor-row-labels");

    this.editorBoard = Othello.createInitialBoard();
    this.editorTurn = BLACK;
    this.resetTryFromEditor();

    const parsedInit = KifuStore.parseKifu("");
    this.kifuStates = parsedInit.states;
    this.kifuMoves = parsedInit.moves;
    this.kifuStr = "";
    this.kifuIdx = 0;

    this.bindEvents();
    this.syncLabModeUI();
    this.renderKifuView();
    this.renderKifuHistory();
    this.renderEditorView();
  },

  escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  bindEvents() {
    // 上部モード切替ピル
    const btnModeKifu = document.getElementById("btn-lab-mode-kifu");
    const btnModeEditor = document.getElementById("btn-lab-mode-editor");
    if (btnModeKifu) {
      btnModeKifu.addEventListener("click", () => this.setLabMode("kifu"));
    }
    if (btnModeEditor) {
      btnModeEditor.addEventListener("click", () => this.setLabMode("editor"));
    }

    // モードA：再生コントロール
    const btnFirst = document.getElementById("btn-kifu-first");
    const btnPrev = document.getElementById("btn-kifu-prev");
    const btnAuto = document.getElementById("btn-kifu-autoplay");
    const btnNext = document.getElementById("btn-kifu-next");
    const btnLast = document.getElementById("btn-kifu-last");
    const slider = document.getElementById("kifu-step-slider");

    if (btnFirst) btnFirst.addEventListener("click", () => { this.stopAutoPlay(); this.setKifuStep(0); });
    if (btnPrev) btnPrev.addEventListener("click", () => { this.stopAutoPlay(); this.setKifuStep(this.kifuIdx - 1); });
    if (btnAuto) btnAuto.addEventListener("click", () => this.toggleAutoPlay());
    if (btnNext) btnNext.addEventListener("click", () => { this.stopAutoPlay(); this.setKifuStep(this.kifuIdx + 1); });
    if (btnLast) btnLast.addEventListener("click", () => { this.stopAutoPlay(); this.setKifuStep(this.kifuStates.length - 1); });
    if (slider) {
      slider.addEventListener("input", () => {
        this.stopAutoPlay();
        this.setKifuStep(Number(slider.value) || 0);
      });
    }

    // モードA：棋譜読み込み・コピー・自由検討盤へ送る
    const btnLoad = document.getElementById("btn-kifu-load");
    const btnCopy = document.getElementById("btn-kifu-copy");
    const btnToEditor = document.getElementById("btn-kifu-to-editor");
    if (btnLoad) {
      btnLoad.addEventListener("click", () => {
        const inputEl = document.getElementById("kifu-text-input");
        const raw = inputEl ? inputEl.value : "";
        this.loadKifuString(raw, { goToEnd: false, activeId: null, metaLabel: "入力棋譜" });
      });
    }
    if (btnCopy) {
      btnCopy.addEventListener("click", () => this.copyCurrentKifu());
    }
    if (btnToEditor) {
      btnToEditor.addEventListener("click", () => this.sendCurrentKifuStateToEditor());
    }

    // モードB：編集／検討切替
    const btnSubEdit = document.getElementById("btn-editor-sub-edit");
    const btnSubTry = document.getElementById("btn-editor-sub-try");
    if (btnSubEdit) btnSubEdit.addEventListener("click", () => this.setEditorSubMode("edit"));
    if (btnSubTry) btnSubTry.addEventListener("click", () => this.setEditorSubMode("try"));

    // モードB：編集ツールパレット
    document.querySelectorAll("[data-editor-tool]").forEach(btn => {
      btn.addEventListener("click", () => {
        const val = Number(btn.dataset.editorTool);
        if (val === BLACK || val === WHITE || val === EMPTY) {
          this.editorTool = val;
          this.renderEditorToolState();
        }
      });
    });

    const btnInitial = document.getElementById("btn-editor-initial");
    const btnClear = document.getElementById("btn-editor-clear");
    const btnTurnBlack = document.getElementById("btn-editor-turn-black");
    const btnTurnWhite = document.getElementById("btn-editor-turn-white");
    if (btnInitial) {
      btnInitial.addEventListener("click", () => {
        this.editorBoard = Othello.createInitialBoard();
        this.editorTurn = BLACK;
        this.analysisResults = null;
        this.resetTryFromEditor();
        this.setEditorStatus("初期配置に戻しました。", "");
        this.renderEditorView();
      });
    }
    if (btnClear) {
      btnClear.addEventListener("click", () => {
        this.editorBoard = Array.from({ length: 8 }, () => Array(8).fill(EMPTY));
        this.analysisResults = null;
        this.resetTryFromEditor();
        this.setEditorStatus("盤面をクリアしました。石を配置してください。", "");
        this.renderEditorView();
      });
    }
    if (btnTurnBlack) {
      btnTurnBlack.addEventListener("click", () => this.setEditorTurn(BLACK));
    }
    if (btnTurnWhite) {
      btnTurnWhite.addEventListener("click", () => this.setEditorTurn(WHITE));
    }

    // モードB：検討操作
    const btnUndo = document.getElementById("btn-editor-undo");
    const btnResetTry = document.getElementById("btn-editor-reset-try");
    if (btnUndo) btnUndo.addEventListener("click", () => this.undoTryMove());
    if (btnResetTry) {
      btnResetTry.addEventListener("click", () => {
        this.resetTryFromEditor();
        this.analysisResults = null;
        this.setEditorStatus("編集した局面に戻しました。", "");
        this.renderEditorView();
      });
    }

    // モードB：最善手チェック＆CPU対戦
    const btnAnalyze = document.getElementById("btn-editor-analyze");
    const btnPlayCpu = document.getElementById("btn-editor-play-cpu");
    if (btnAnalyze) btnAnalyze.addEventListener("click", () => this.analyzeCurrentPosition());
    if (btnPlayCpu) btnPlayCpu.addEventListener("click", () => this.startCpuFromCurrentPosition());
  },

  onTabShown() {
    this.renderKifuHistory();
    this.renderKifuView();
    this.renderEditorView();
  },

  refreshBookDependentUI() {
    this.renderKifuView();
    this.renderEditorView();
  },

  setLabMode(mode) {
    const next = mode === "editor" ? "editor" : "kifu";
    if (next !== "kifu") {
      this.stopAutoPlay();
    }
    this.labMode = next;
    this.syncLabModeUI();
    if (next === "kifu") {
      this.renderKifuView();
      this.renderKifuHistory();
    } else {
      this.renderEditorView();
    }
  },

  syncLabModeUI() {
    const isKifu = this.labMode === "kifu";
    const btnKifu = document.getElementById("btn-lab-mode-kifu");
    const btnEditor = document.getElementById("btn-lab-mode-editor");
    const viewKifu = document.getElementById("lab-view-kifu");
    const viewEditor = document.getElementById("lab-view-editor");

    if (btnKifu) {
      btnKifu.classList.toggle("active", isKifu);
      btnKifu.setAttribute("aria-selected", isKifu ? "true" : "false");
    }
    if (btnEditor) {
      btnEditor.classList.toggle("active", !isKifu);
      btnEditor.setAttribute("aria-selected", !isKifu ? "true" : "false");
    }
    if (viewKifu) viewKifu.style.display = isKifu ? "block" : "none";
    if (viewEditor) viewEditor.style.display = isKifu ? "none" : "block";
  },

  /* ==================== モードA：棋譜ビューア ==================== */
  setKifuInputMessage(text = "", type = "") {
    const el = document.getElementById("kifu-input-msg");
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

  loadKifuString(raw, options = {}) {
    this.stopAutoPlay();
    const res = KifuStore.parseKifu(raw);
    if (!res.ok) {
      this.setKifuInputMessage(`読み込みエラー：${res.errorMessage}`, "ng");
      return false;
    }

    this.kifuStates = res.states;
    this.kifuMoves = res.moves;
    this.kifuStr = res.kifu;
    this.kifuActiveId = options.activeId || null;
    this.kifuMetaLabel = options.metaLabel || "";
    this.kifuIdx = options.goToEnd ? res.states.length - 1 : 0;

    const inputEl = document.getElementById("kifu-text-input");
    if (inputEl) inputEl.value = res.kifu;

    if (res.moves.length === 0) {
      this.setKifuInputMessage("初期局面（0手）を表示しています。", "");
    } else {
      const labelPrefix = this.kifuMetaLabel ? `【${this.kifuMetaLabel}】` : "";
      this.setKifuInputMessage(`${labelPrefix}棋譜を読み込みました（全 ${res.moves.length} 手）。`, "ok");
    }

    this.renderKifuView();
    this.renderKifuHistory();
    return true;
  },

  openKifuInLab(kifuStr, metaLabel = "直前の対局") {
    this.setLabMode("kifu");
    this.loadKifuString(kifuStr, { goToEnd: false, activeId: null, metaLabel });
    if (typeof switchTab === "function") {
      switchTab("lab");
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  },

  setKifuStep(idx) {
    const maxIdx = Math.max(0, this.kifuStates.length - 1);
    const nextIdx = Math.max(0, Math.min(maxIdx, Math.floor(idx)));
    this.kifuIdx = nextIdx;
    this.renderKifuView();
  },

  toggleAutoPlay() {
    if (this.autoPlayTimer) {
      this.stopAutoPlay();
      return;
    }
    const maxIdx = this.kifuStates.length - 1;
    if (maxIdx <= 0) return;

    if (this.kifuIdx >= maxIdx) {
      this.kifuIdx = 0;
      this.renderKifuView();
    }

    this.autoPlayTimer = setInterval(() => {
      if (this.kifuIdx >= this.kifuStates.length - 1) {
        this.stopAutoPlay();
        return;
      }
      this.kifuIdx += 1;
      if (typeof SoundManager !== "undefined") SoundManager.playPlace();
      this.renderKifuView();
    }, 750);

    this.updateAutoPlayButton();
  },

  stopAutoPlay() {
    if (this.autoPlayTimer) {
      clearInterval(this.autoPlayTimer);
      this.autoPlayTimer = null;
    }
    this.updateAutoPlayButton();
  },

  updateAutoPlayButton() {
    const btn = document.getElementById("btn-kifu-autoplay");
    if (!btn) return;
    const isPlaying = Boolean(this.autoPlayTimer);
    btn.textContent = isPlaying ? "■ 停止" : "▶ 自動再生";
    btn.classList.toggle("btn-primary", isPlaying);
    btn.disabled = this.kifuStates.length <= 1;
  },

  async copyCurrentKifu() {
    const text = this.kifuStr;
    if (!text) {
      this.setKifuInputMessage("コピーできる棋譜がありません（0手）。", "warn");
      return;
    }
    const ok = await KifuStore.copyText(text);
    if (ok) {
      this.setKifuInputMessage(`棋譜（${this.kifuMoves.length}手）をクリップボードにコピーしました。`, "ok");
    } else {
      this.setKifuInputMessage("コピーに失敗しました。テキスト欄から手動で選択してコピーしてください。", "ng");
    }
  },

  sendCurrentKifuStateToEditor() {
    const snap = this.kifuStates[this.kifuIdx] || this.kifuStates[0];
    if (!snap) return;
    this.stopAutoPlay();
    this.editorBoard = Othello.cloneBoard(snap.board);
    this.editorTurn = snap.turn === WHITE ? WHITE : BLACK;
    this.analysisResults = null;
    this.resetTryFromEditor();
    this.editorSubMode = "try";
    this.setLabMode("editor");
    this.setEditorStatus(
      `棋譜の ${this.kifuIdx} 手目の局面を自由検討盤に読み込みました。このまま打って試す・編集・最善手チェックができます。`,
      "ok"
    );
    this.renderEditorView();
    window.scrollTo({ top: 0, behavior: "auto" });
  },

  renderKifuView() {
    const snap = this.kifuStates[this.kifuIdx] || this.kifuStates[0];
    if (!snap) return;

    const total = Math.max(0, this.kifuStates.length - 1);
    const { black, white } = Othello.countDiscs(snap.board);
    const blackMoves = Othello.getValidMoves(snap.board, BLACK);
    const whiteMoves = Othello.getValidMoves(snap.board, WHITE);
    const activeMoves = snap.turn === BLACK ? blackMoves : (snap.turn === WHITE ? whiteMoves : []);

    const scoreBlackEl = document.getElementById("kifu-score-black");
    const scoreWhiteEl = document.getElementById("kifu-score-white");
    const boxBlackEl = document.getElementById("kifu-box-black");
    const boxWhiteEl = document.getElementById("kifu-box-white");
    const turnLabelEl = document.getElementById("kifu-turn-label");
    const mobBlackEl = document.getElementById("kifu-mob-black");
    const mobWhiteEl = document.getElementById("kifu-mob-white");
    const stepLabelEl = document.getElementById("kifu-step-label");
    const sliderEl = document.getElementById("kifu-step-slider");
    const statusEl = document.getElementById("kifu-status");

    if (scoreBlackEl) scoreBlackEl.textContent = black;
    if (scoreWhiteEl) scoreWhiteEl.textContent = white;
    if (boxBlackEl) boxBlackEl.classList.toggle("active-turn", snap.turn === BLACK);
    if (boxWhiteEl) boxWhiteEl.classList.toggle("active-turn", snap.turn === WHITE);
    if (turnLabelEl) {
      turnLabelEl.textContent = snap.turn === BLACK ? "黒番" : (snap.turn === WHITE ? "白番" : "終局");
    }
    if (mobBlackEl) mobBlackEl.textContent = blackMoves.length;
    if (mobWhiteEl) mobWhiteEl.textContent = whiteMoves.length;
    if (stepLabelEl) stepLabelEl.textContent = `${this.kifuIdx} / ${total} 手`;
    if (sliderEl) {
      sliderEl.max = String(total);
      sliderEl.value = String(this.kifuIdx);
      sliderEl.disabled = total === 0;
    }

    const btnFirst = document.getElementById("btn-kifu-first");
    const btnPrev = document.getElementById("btn-kifu-prev");
    const btnNext = document.getElementById("btn-kifu-next");
    const btnLast = document.getElementById("btn-kifu-last");
    if (btnFirst) btnFirst.disabled = this.kifuIdx <= 0;
    if (btnPrev) btnPrev.disabled = this.kifuIdx <= 0;
    if (btnNext) btnNext.disabled = this.kifuIdx >= total;
    if (btnLast) btnLast.disabled = this.kifuIdx >= total;
    this.updateAutoPlayButton();

    // Book照合
    const bookBox = document.getElementById("kifu-book-box");
    const bookText = document.getElementById("kifu-book-text");
    let bookEval = null;

    if (bookBox && bookText) {
      if (!EdaxBookEngine.valid) {
        bookBox.className = "info-strip book-miss";
        bookText.textContent = "Book未読込";
      } else if (snap.turn === EMPTY) {
        bookBox.className = "info-strip book-miss";
        bookText.textContent = "終局";
      } else {
        bookEval = EdaxBookEngine.evaluateLegalMoves(snap.board, snap.turn, activeMoves);
        if (bookEval.hasAny) {
          const hitKeys = Object.keys(bookEval.movesMap);
          const bestCoords = activeMoves
            .filter(m => bookEval.movesMap[`${m.r},${m.c}`]?.score === bookEval.bestScore)
            .map(m => Othello.coordLabel(m.r, m.c))
            .join("/");
          const curLv = bookEval.currentHit && bookEval.currentHit.level > 0 ? ` / 局面Lv${bookEval.currentHit.level}` : "";
          bookBox.className = "info-strip book-hit";
          bookText.textContent = `登録あり（${hitKeys.length}/${activeMoves.length}手・最善 ${bestCoords}: ${formatSigned(bookEval.bestScore)}${curLv}）`;
        } else {
          bookBox.className = "info-strip book-miss";
          bookText.textContent = "Book未登録（この局面の登録手なし）";
        }
      }
    }

    // ステータス文言
    if (statusEl) {
      if (this.kifuIdx === 0) {
        statusEl.textContent = total > 0
          ? `初期局面（全 ${total} 手）。再生ボタンやスライダーで手順を確認できます。`
          : "保存済み棋譜を選ぶか、棋譜文字列（例：f5d6c3...）を貼り付けて読み込んでください。";
      } else {
        const moverLabel = snap.mover === BLACK ? "黒" : "白";
        const passNote = snap.passedBefore ? "（直前パス）" : "";
        const nextNote = snap.turn === EMPTY
          ? ` 終局（黒 ${black} − ${white} 白）`
          : ` 次は${snap.turn === BLACK ? "黒番" : "白番"}です。`;
        statusEl.textContent = `${this.kifuIdx}手目：${moverLabel} ${snap.moveCoord}${passNote}。${nextNote}`;
      }
    }

    renderBoardElement("lab-kifu-board", snap.board, {
      moves: activeMoves,
      showLiberty: false,
      showDanger: false,
      showBook: Boolean(EdaxBookEngine.valid && bookEval && bookEval.hasAny),
      bookEval: bookEval,
      showAiRef: false,
      aiRefMap: null,
      lastMove: snap.lastMove,
      hintCoord: null,
      onCellClick: null
    });
  },

  renderKifuHistory() {
    const listEl = document.getElementById("kifu-history-list");
    const emptyEl = document.getElementById("kifu-history-empty");
    const countEl = document.getElementById("kifu-history-count");
    if (!listEl) return;

    const history = KifuStore.loadHistory();
    if (countEl) countEl.textContent = `${history.length} / ${KifuStore.MAX_ITEMS} 件`;

    listEl.innerHTML = "";
    if (history.length === 0) {
      if (emptyEl) emptyEl.style.display = "block";
      return;
    }
    if (emptyEl) emptyEl.style.display = "none";

    history.forEach(item => {
      const row = document.createElement("div");
      row.className = "kifu-history-item" + (this.kifuActiveId === item.id ? " is-active" : "");

      const mainBtn = document.createElement("button");
      mainBtn.type = "button";
      mainBtn.className = "kifu-history-main";
      const moveCount = Math.floor((item.kifu || "").length / 2);
      mainBtn.innerHTML = `
        <div class="kifu-history-top">
          <span class="kifu-mode-badge">${this.escapeHtml(item.mode)}</span>
          <strong class="kifu-history-opp">vs ${this.escapeHtml(item.opponent)}</strong>
          <span class="kifu-history-date">${this.escapeHtml(item.date)}</span>
        </div>
        <div class="kifu-history-bottom">
          <span class="kifu-history-result">${this.escapeHtml(item.result)}</span>
          <span class="kifu-history-moves">${moveCount}手</span>
        </div>
      `;
      mainBtn.addEventListener("click", () => {
        this.loadKifuString(item.kifu, {
          goToEnd: false,
          activeId: item.id,
          metaLabel: `${item.mode} vs ${item.opponent}`
        });
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-sm btn-danger kifu-history-del";
      delBtn.setAttribute("aria-label", "この棋譜を削除");
      delBtn.textContent = "削除";
      delBtn.addEventListener("click", e => {
        e.stopPropagation();
        KifuStore.deleteRecord(item.id);
        if (this.kifuActiveId === item.id) {
          this.kifuActiveId = null;
        }
        this.renderKifuHistory();
      });

      row.appendChild(mainBtn);
      row.appendChild(delBtn);
      listEl.appendChild(row);
    });
  },

  /* ==================== モードB：自由検討盤（局面エディタ） ==================== */
  resetTryFromEditor() {
    this.tryBoard = Othello.cloneBoard(this.editorBoard);
    this.tryTurn = this.editorTurn;
    this.tryHistory = [
      {
        board: Othello.cloneBoard(this.tryBoard),
        turn: this.tryTurn,
        lastMove: null,
        note: "編集局面から検討を開始できます。"
      }
    ];
    this.tryHistoryIdx = 0;
  },

  getActiveEditorState() {
    if (this.editorSubMode === "try") {
      return {
        board: this.tryBoard,
        turn: this.tryTurn,
        lastMove: this.tryHistory[this.tryHistoryIdx]?.lastMove || null
      };
    }
    return {
      board: this.editorBoard,
      turn: this.editorTurn,
      lastMove: null
    };
  },

  setEditorSubMode(subMode) {
    const next = subMode === "try" ? "try" : "edit";
    if (next === "try" && this.editorSubMode !== "try") {
      this.resetTryFromEditor();
    }
    this.editorSubMode = next;
    this.analysisResults = null;
    if (next === "edit") {
      this.setEditorStatus("編集モード：ツールを選んで盤面をタップすると自由に石を配置できます。", "");
    } else {
      this.setEditorStatus("検討モード：盤面の合法手をタップして手順を試せます。", "");
    }
    this.renderEditorView();
  },

  setEditorTurn(color) {
    const nextColor = color === WHITE ? WHITE : BLACK;
    this.editorTurn = nextColor;
    if (this.editorSubMode === "try") {
      this.resetTryFromEditor();
    }
    this.analysisResults = null;
    this.setEditorStatus(`手番を${nextColor === BLACK ? "黒番" : "白番"}に切り替えました。`, "");
    this.renderEditorView();
  },

  handleEditorCellClick(r, c) {
    if (this.editorSubMode !== "edit") return;
    this.editorBoard[r][c] = this.editorTool;
    this.analysisResults = null;
    this.resetTryFromEditor();
    this.renderEditorView();
  },

  handleTryMove(move) {
    if (this.editorSubMode !== "try") return;
    const mover = this.tryTurn;
    if (mover !== BLACK && mover !== WHITE) return;

    if (typeof SoundManager !== "undefined") SoundManager.playPlace();
    this.tryBoard = Othello.applyMove(this.tryBoard, move.r, move.c, mover, move.flips);
    const coord = Othello.coordLabel(move.r, move.c);
    const moverName = mover === BLACK ? "黒" : "白";

    const nextPlayer = Othello.opponent(mover);
    const nextMoves = Othello.getValidMoves(this.tryBoard, nextPlayer);
    const curMoves = Othello.getValidMoves(this.tryBoard, mover);

    let note = "";
    let statusType = "";
    if (nextMoves.length > 0) {
      this.tryTurn = nextPlayer;
      note = `${moverName}が ${coord} に打ちました。次は${this.tryTurn === BLACK ? "黒番" : "白番"}です。`;
    } else if (curMoves.length > 0) {
      this.tryTurn = mover;
      const passedName = nextPlayer === BLACK ? "黒" : "白";
      note = `${moverName}が ${coord} に打ちました。${passedName}は打てる場所がないためパス！引き続き${moverName}番です。`;
      statusType = "warn";
    } else {
      this.tryTurn = EMPTY;
      const { black, white } = Othello.countDiscs(this.tryBoard);
      note = `終局しました！（黒 ${black} − ${white} 白）「1手戻る」または「編集局面に戻す」でやり直せます。`;
      statusType = "ok";
    }

    this.tryHistory = this.tryHistory.slice(0, this.tryHistoryIdx + 1);
    this.tryHistory.push({
      board: Othello.cloneBoard(this.tryBoard),
      turn: this.tryTurn,
      lastMove: [move.r, move.c],
      note
    });
    this.tryHistoryIdx = this.tryHistory.length - 1;
    this.analysisResults = null;

    this.setEditorStatus(note, statusType);
    this.renderEditorView();
  },

  undoTryMove() {
    if (this.editorSubMode !== "try" || this.tryHistoryIdx <= 0) return;
    this.tryHistoryIdx -= 1;
    const snap = this.tryHistory[this.tryHistoryIdx];
    this.tryBoard = Othello.cloneBoard(snap.board);
    this.tryTurn = snap.turn;
    this.analysisResults = null;
    this.setEditorStatus(`1手戻しました（${this.tryHistoryIdx}手目）。`, "");
    this.renderEditorView();
  },

  setEditorStatus(text, type = "") {
    const el = document.getElementById("lab-editor-status");
    if (!el) return;
    el.textContent = text;
    el.className = "status-box" + (type ? " " + type : "");
  },

  // 最善手チェック（Book優先＋内蔵AI評価で上位最大3手を抽出）
  analyzeCurrentPosition() {
    const { board, turn } = this.getActiveEditorState();
    if (turn !== BLACK && turn !== WHITE) {
      this.analysisResults = null;
      this.setEditorStatus("終局局面のため分析できる合法手がありません。", "warn");
      this.renderEditorView();
      return;
    }

    const moves = Othello.getValidMoves(board, turn);
    if (moves.length === 0) {
      this.analysisResults = null;
      const opp = Othello.opponent(turn);
      const oppMoves = Othello.getValidMoves(board, opp);
      const hint = oppMoves.length > 0
        ? "現在の手番では打てる場所がありません。手番を切り替えてください。"
        : "黒・白ともに打てる場所がありません。盤面を編集してください。";
      this.setEditorStatus(hint, "warn");
      this.renderEditorView();
      return;
    }

    const counts = Othello.countDiscs(board);
    const opp = Othello.opponent(turn);
    const bookEval = EdaxBookEngine.valid
      ? EdaxBookEngine.evaluateLegalMoves(board, turn, moves)
      : { hasAny: false, movesMap: {} };

    const bookCandidates = [];
    const aiCandidates = [];
    const aiDepth = counts.empty <= 10 ? 4 : 3;

    for (const m of moves) {
      const key = `${m.r},${m.c}`;
      const coord = Othello.coordLabel(m.r, m.c);
      const lib = Othello.calcLiberty(board, m.r, m.c, m.flips);
      const bookEntry = bookEval.hasAny ? bookEval.movesMap[key] : null;

      if (bookEntry) {
        const lvTag = bookEntry.level > 0 ? ` / Lv${bookEntry.level}` : "";
        bookCandidates.push({
          r: m.r,
          c: m.c,
          coord,
          source: "book",
          sortVal: bookEntry.score,
          scoreText: `📖 Book ${formatSigned(bookEntry.score)}石差${lvTag}`,
          detail: `開放度 ${lib}・返り石 ${m.flips.length}`
        });
      } else {
        const next = Othello.applyMove(board, m.r, m.c, turn, m.flips);
        const raw = OthelloAI.alphaBeta(next, aiDepth - 1, -Infinity, Infinity, opp, turn);
        const totalScore = raw - lib * 0.8;
        const scaled = Math.max(-99, Math.min(99, Math.round(raw / 15)));
        aiCandidates.push({
          r: m.r,
          c: m.c,
          coord,
          source: "ai",
          sortVal: totalScore,
          scoreText: `🤖 簡易AI ${formatSigned(scaled)}`,
          detail: `開放度 ${lib}・返り石 ${m.flips.length}`
        });
      }
    }

    bookCandidates.sort((a, b) => b.sortVal - a.sortVal);
    aiCandidates.sort((a, b) => b.sortVal - a.sortVal);

    const combined = [...bookCandidates, ...aiCandidates].slice(0, 3).map((item, idx) => ({
      ...item,
      rank: idx + 1
    }));

    const hasBook = combined.some(c => c.source === "book");
    const hasAi = combined.some(c => c.source === "ai");
    const sourceLabel = hasBook && hasAi
      ? "Book＋簡易AI（先読み）"
      : (hasBook ? "Book照合結果" : "内蔵簡易AI（先読み）");

    this.analysisResults = {
      sourceLabel,
      candidates: combined
    };

    const top = combined[0];
    this.setEditorStatus(
      `最善手候補：1位 ${top.coord}（${top.scoreText}）。上位${combined.length}手を盤面にハイライトしました。`,
      "ok"
    );
    this.renderEditorView();
  },

  startCpuFromCurrentPosition() {
    const { board, turn } = this.getActiveEditorState();
    const blackMoves = Othello.getValidMoves(board, BLACK);
    const whiteMoves = Othello.getValidMoves(board, WHITE);

    if (blackMoves.length === 0 && whiteMoves.length === 0) {
      this.setEditorStatus("黒・白ともに合法手がないため対局を開始できません。盤面を調整してください。", "warn");
      return;
    }

    let startTurn = turn === WHITE ? WHITE : BLACK;
    if (startTurn === BLACK && blackMoves.length === 0) {
      startTurn = WHITE;
    } else if (startTurn === WHITE && whiteMoves.length === 0) {
      startTurn = BLACK;
    }

    if (typeof PlayApp !== "undefined" && typeof PlayApp.startFromCustomBoard === "function") {
      PlayApp.startFromCustomBoard(Othello.cloneBoard(board), startTurn);
    }
  },

  renderEditorToolState() {
    document.querySelectorAll("[data-editor-tool]").forEach(btn => {
      const isSelected = Number(btn.dataset.editorTool) === this.editorTool;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });
  },

  renderEditorBoard(board, moves) {
    const container = document.getElementById("lab-editor-board");
    if (!container) return;

    const candMap = {};
    if (this.analysisResults && Array.isArray(this.analysisResults.candidates)) {
      this.analysisResults.candidates.forEach(c => {
        candMap[`${c.r},${c.c}`] = c;
      });
    }

    if (this.editorSubMode === "edit") {
      // 編集モード：全64マスをタップ可能にして石配置・削除を行う
      container.innerHTML = "";
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const key = `${r},${c}`;
          const cell = document.createElement("div");
          cell.className = "cell is-editable";
          cell.addEventListener("click", () => this.handleEditorCellClick(r, c));

          if (board[r][c] !== EMPTY) {
            const disc = document.createElement("div");
            disc.className = "disc " + (board[r][c] === BLACK ? "black" : "white");
            cell.appendChild(disc);
          } else if (candMap[key]) {
            const cand = candMap[key];
            cell.classList.add(`lab-cand-${cand.rank}`);
            const badge = document.createElement("span");
            badge.className = `lab-cand-badge rank-${cand.rank}`;
            badge.textContent = String(cand.rank);
            cell.appendChild(badge);
          }
          container.appendChild(cell);
        }
      }
      return;
    }

    // 検討モード：既存の共通盤面描画＋候補手オーバーレイ
    const { lastMove } = this.getActiveEditorState();
    renderBoardElement("lab-editor-board", board, {
      moves,
      showLiberty: false,
      showDanger: false,
      showBook: false,
      bookEval: null,
      showAiRef: false,
      aiRefMap: null,
      lastMove,
      hintCoord: null,
      onCellClick: m => this.handleTryMove(m)
    });

    if (this.analysisResults && Array.isArray(this.analysisResults.candidates)) {
      this.analysisResults.candidates.forEach(cand => {
        const cell = container.children[cand.r * 8 + cand.c];
        if (!cell) return;
        cell.classList.add(`lab-cand-${cand.rank}`);
        const badge = document.createElement("span");
        badge.className = `lab-cand-badge rank-${cand.rank}`;
        badge.textContent = String(cand.rank);
        cell.appendChild(badge);
      });
    }
  },

  renderEditorAnalysisBox() {
    const box = document.getElementById("editor-analysis-box");
    const listEl = document.getElementById("editor-analysis-list");
    const srcEl = document.getElementById("editor-analysis-source");
    if (!box || !listEl || !srcEl) return;

    if (!this.analysisResults || this.analysisResults.candidates.length === 0) {
      box.style.display = "none";
      listEl.innerHTML = "";
      return;
    }

    box.style.display = "block";
    srcEl.textContent = this.analysisResults.sourceLabel;
    listEl.innerHTML = "";

    this.analysisResults.candidates.forEach(cand => {
      const row = document.createElement("div");
      row.className = `lab-analysis-row rank-${cand.rank}`;
      row.innerHTML = `
        <span class="lab-analysis-rank rank-${cand.rank}">${cand.rank}位</span>
        <strong class="lab-analysis-coord">${this.escapeHtml(cand.coord)}</strong>
        <span class="lab-analysis-score">${this.escapeHtml(cand.scoreText)}</span>
        <span class="lab-analysis-detail">${this.escapeHtml(cand.detail)}</span>
      `;
      listEl.appendChild(row);
    });
  },

  renderEditorView() {
    const isEdit = this.editorSubMode === "edit";
    const { board, turn } = this.getActiveEditorState();
    const { black, white } = Othello.countDiscs(board);
    const blackMoves = Othello.getValidMoves(board, BLACK);
    const whiteMoves = Othello.getValidMoves(board, WHITE);
    const activeMoves = turn === BLACK ? blackMoves : (turn === WHITE ? whiteMoves : []);

    const btnEdit = document.getElementById("btn-editor-sub-edit");
    const btnTry = document.getElementById("btn-editor-sub-try");
    const editControls = document.getElementById("editor-edit-controls");
    const tryControls = document.getElementById("editor-try-controls");

    if (btnEdit) {
      btnEdit.classList.toggle("active", isEdit);
      btnEdit.setAttribute("aria-selected", isEdit ? "true" : "false");
    }
    if (btnTry) {
      btnTry.classList.toggle("active", !isEdit);
      btnTry.setAttribute("aria-selected", !isEdit ? "true" : "false");
    }
    if (editControls) editControls.style.display = isEdit ? "block" : "none";
    if (tryControls) tryControls.style.display = isEdit ? "none" : "block";

    const scoreBlackEl = document.getElementById("editor-score-black");
    const scoreWhiteEl = document.getElementById("editor-score-white");
    const boxBlackEl = document.getElementById("editor-box-black");
    const boxWhiteEl = document.getElementById("editor-box-white");
    const turnLabelEl = document.getElementById("editor-turn-label");
    const mobBlackEl = document.getElementById("editor-mob-black");
    const mobWhiteEl = document.getElementById("editor-mob-white");

    if (scoreBlackEl) scoreBlackEl.textContent = black;
    if (scoreWhiteEl) scoreWhiteEl.textContent = white;
    if (boxBlackEl) boxBlackEl.classList.toggle("active-turn", turn === BLACK);
    if (boxWhiteEl) boxWhiteEl.classList.toggle("active-turn", turn === WHITE);
    if (turnLabelEl) {
      turnLabelEl.textContent = turn === BLACK ? "黒番" : (turn === WHITE ? "白番" : "終局");
    }
    if (mobBlackEl) mobBlackEl.textContent = blackMoves.length;
    if (mobWhiteEl) mobWhiteEl.textContent = whiteMoves.length;

    const btnTurnBlack = document.getElementById("btn-editor-turn-black");
    const btnTurnWhite = document.getElementById("btn-editor-turn-white");
    if (btnTurnBlack) btnTurnBlack.classList.toggle("active", this.editorTurn === BLACK);
    if (btnTurnWhite) btnTurnWhite.classList.toggle("active", this.editorTurn === WHITE);

    const btnUndo = document.getElementById("btn-editor-undo");
    const btnResetTry = document.getElementById("btn-editor-reset-try");
    const tryStepBadge = document.getElementById("editor-try-step-badge");
    if (btnUndo) btnUndo.disabled = this.tryHistoryIdx <= 0;
    if (btnResetTry) btnResetTry.disabled = this.tryHistoryIdx <= 0;
    if (tryStepBadge) tryStepBadge.textContent = `+${this.tryHistoryIdx} 手`;

    this.renderEditorToolState();
    this.renderEditorBoard(board, activeMoves);
    this.renderEditorAnalysisBox();
  }
};