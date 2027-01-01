/* ============================================================================
LESSON & PRACTICE UI LAYER（用語ポップアップ・用語集・授業・演習・ドリル）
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

/* -------------------- TAB 2: 授業コントローラ（Step 1〜Step 2 カリキュラム） -------------------- */
const LessonApp = {
  // 会話キャラ定義（翔太：タメ口で輝明を「テルさん」呼び ／ 輝明：ライトな関西弁）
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
  unitMoveSeq: [],
  unitHistory: [],
  unitHistoryIdx: 0,
  unitGoodMark: null,
  unitBadMark: null,
  unitAutoReplyTimer: null,
  unitBoardLocked: false,
  unitTabObserver: null,

  // 演習問題の回答状態
  practiceBoard: null,
  practiceTurn: BLACK,
  practiceAnswered: false,
  practiceRevealed: false,
  practiceLastMove: null,
  practiceGoodSet: null,
  practiceBadSet: null,
  practiceShuffledChoices: null,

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
    this.cancelUnitAutoReply();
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

    this.setupUnitTabObserver();
  },

  setView(viewName) {
    GlossaryUI.close();
    if (viewName !== "unit") {
      this.cancelUnitAutoReply();
    }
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

  setUnitBoardLocked(locked) {
    this.unitBoardLocked = Boolean(locked);
    const boardWrap = document.getElementById("unit-board-wrap");
    if (boardWrap) {
      boardWrap.classList.toggle("is-auto-replying", this.unitBoardLocked);
    }
  },

  cancelUnitAutoReply() {
    if (this.unitAutoReplyTimer !== null) {
      clearTimeout(this.unitAutoReplyTimer);
      this.unitAutoReplyTimer = null;
    }
    this.setUnitBoardLocked(false);
  },

  setupUnitTabObserver() {
    if (this.unitTabObserver) return;
    window.addEventListener("pagehide", () => this.cancelUnitAutoReply());
    if (typeof MutationObserver === "undefined") return;
    const lessonTab = document.getElementById("tab-lesson");
    if (!lessonTab) return;
    this.unitTabObserver = new MutationObserver(() => {
      if (!lessonTab.classList.contains("active")) {
        this.cancelUnitAutoReply();
      }
    });
    this.unitTabObserver.observe(lessonTab, { attributes: true, attributeFilter: ["class"] });
  },

  // スライドデータから「初期局面での正解手・推奨手」を抽出（空きマスかつ合法手のみ）
  getSlideAnswerSet(card, board, turn) {
    if (!card || !board || (turn !== BLACK && turn !== WHITE)) return null;
    const rawList = [];
    if (card.recommendedMoves) {
      if (Array.isArray(card.recommendedMoves)) rawList.push(...card.recommendedMoves);
      else rawList.push(card.recommendedMoves);
    }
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

    const collectValid = list => {
      const set = new Set();
      for (const item of list) {
        const coord = Othello.parseCoord(item);
        if (!coord) continue;
        const [r, c] = coord;
        if (board[r][c] !== EMPTY) continue;
        if (Othello.getFlips(board, r, c, turn).length > 0) {
          set.add(`${r},${c}`);
        }
      }
      return set;
    };

    const explicitSet = collectValid(rawList);
    if (explicitSet.size > 0) return explicitSet;

    // 明示プロパティがない場合は highlightCoords から推奨手候補を推測する
    if (Array.isArray(card.highlightCoords) && card.highlightCoords.length > 0) {
      const inferred = [];
      for (const entry of card.highlightCoords) {
        if (typeof entry !== "string") continue;
        if (/悪手|NG|ダメ|悪い|危険|×/i.test(entry)) continue;
        const normalized = entry
          .replace(/[Ａ-Ｚａ-ｚ０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
          .toLowerCase();
        const regex = /(?:^|[^a-z0-9])([a-h][1-8])(?![a-z0-9])/g;
        let match;
        while ((match = regex.exec(normalized)) !== null) {
          inferred.push(match[1]);
        }
      }
      const inferredSet = collectValid(inferred);
      if (inferredSet.size > 0) return inferredSet;
    }

    return null;
  },

  // スライドデータから「初期局面での悪手指定」を抽出（空きマスかつ合法手のみ）
  getSlideBadSet(card, board, turn) {
    if (!card || !board || (turn !== BLACK && turn !== WHITE)) return null;
    if (!card.highlights || !Array.isArray(card.highlights.bad)) return null;
    const set = new Set();
    for (const item of card.highlights.bad) {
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

  createUnitSnapshot(feedbackText, feedbackType = "", extra = {}) {
    return {
      board: Othello.cloneBoard(this.unitBoard),
      turn: this.unitTurn,
      lastMove: this.unitLastMove ? [...this.unitLastMove] : null,
      moveSeq: Array.isArray(this.unitMoveSeq) ? this.unitMoveSeq.slice() : [],
      feedbackText,
      feedbackType,
      feedbackSubText: typeof extra.feedbackSubText === "string" ? extra.feedbackSubText : "",
      isAutoReply: Boolean(extra.isAutoReply),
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
    this.unitMoveSeq = [];
    this.unitHistory = [this.createUnitSnapshot(defaultMsg, "")];
    this.unitHistoryIdx = 0;
    this.setUnitBoardFeedback(defaultMsg, "", "", "");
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
    this.unitMoveSeq = Array.isArray(snap.moveSeq) ? snap.moveSeq.slice() : [];
    this.unitGoodMark = snap.goodMark ? new Set(snap.goodMark) : null;
    this.unitBadMark = snap.badMark ? new Set(snap.badMark) : null;
    this.setUnitBoardFeedback(snap.feedbackText, snap.feedbackType, snap.feedbackSubText || "", "");
    this.renderUnitBoard(card);
  },

  stepUnitBack() {
    this.cancelUnitAutoReply();
    if (this.unitHistoryIdx <= 0) return;
    const currentSnap = this.unitHistory[this.unitHistoryIdx];
    const step = (currentSnap && currentSnap.isAutoReply && this.unitHistoryIdx >= 2) ? 2 : 1;
    this.applyUnitSnapshot(this.unitHistoryIdx - step);
  },

  stepUnitForward() {
    this.cancelUnitAutoReply();
    if (this.unitHistoryIdx >= this.unitHistory.length - 1) return;
    const afterNext = this.unitHistory[this.unitHistoryIdx + 2];
    const step = (afterNext && afterNext.isAutoReply) ? 2 : 1;
    this.applyUnitSnapshot(Math.min(this.unitHistory.length - 1, this.unitHistoryIdx + step));
  },

  loadUnitSlide(slideIdx, saveActivity = true) {
    GlossaryUI.close();
    this.cancelUnitAutoReply();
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
      this.unitMoveSeq = [];
      if (unitLeftCol) unitLeftCol.style.display = "block";
      if (unitTwoCol) unitTwoCol.classList.remove("single-col");
      boardWrap.style.display = "block";
      placeholder.style.display = "none";
      this.initUnitBoardHistory(card);
      this.renderUnitBoard(card);
    } else if (card.noBoard) {
      this.unitBoard = null;
      this.unitLastMove = null;
      this.unitMoveSeq = [];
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
      this.unitMoveSeq = [];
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

    const dialogueList = bodyEl.querySelector(".dialogue-list");
    if (dialogueList) {
      dialogueList.scrollTop = 0;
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
    this.cancelUnitAutoReply();
    const unit = this.getCurrentUnit();
    if (!unit) return;
    const card = unit.cards[this.activeSlideIdx];
    const resolved = Othello.resolveBoardState(card);
    if (!resolved) return;
    this.unitBoard = resolved.board;
    this.unitTurn = resolved.turn;
    this.unitLastMove = null;
    this.unitMoveSeq = [];
    this.initUnitBoardHistory(card, "盤面を初期状態に戻しました。");
    this.renderUnitBoard(card);
  },

  normalizeFeedbackType(type) {
    if (typeof type !== "string") return "";
    const t = type.trim().toLowerCase();
    if (t === "good" || t === "ok") return "good";
    if (t === "bad" || t === "ng") return "bad";
    if (t === "hint" || t === "warn") return "hint";
    if (t === "info") return "info";
    return "";
  },

  normalizeMoveSeqKey(rawKey) {
    if (typeof rawKey !== "string") return "";
    return rawKey
      .trim()
      .replace(/[Ａ-Ｚａ-ｚ０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .toLowerCase()
      .replace(/\s*>\s*/g, ">")
      .replace(/\s+/g, "");
  },

  lookupMoveKeyEntry(mapObj, moveSeq, coordLabel) {
    if (!mapObj || typeof mapObj !== "object") return null;
    const seqKey = Array.isArray(moveSeq) && moveSeq.length > 0
      ? this.normalizeMoveSeqKey(moveSeq.join(">"))
      : "";
    const singleKey = this.normalizeMoveSeqKey(coordLabel);
    let singleMatch = null;

    for (const [rawKey, val] of Object.entries(mapObj)) {
      if (rawKey === "_default" || val === null || val === undefined) continue;
      const normKey = this.normalizeMoveSeqKey(rawKey);
      if (!normKey) continue;
      if (seqKey && normKey === seqKey) {
        return { key: rawKey, value: val, matchedBy: "sequence" };
      }
      if (singleKey && normKey === singleKey && !singleMatch) {
        singleMatch = { key: rawKey, value: val, matchedBy: "coord" };
      }
    }
    return singleMatch;
  },

  normalizeMoveFeedbackEntry(entry) {
    if (!entry) return null;
    if (typeof entry === "string") {
      return { type: "info", text: entry };
    }
    if (typeof entry === "object" && typeof entry.text === "string" && entry.text.trim()) {
      return {
        type: this.normalizeFeedbackType(entry.type) || "info",
        text: entry.text.trim()
      };
    }
    return null;
  },

  normalizeAutoReplyEntry(entry) {
    if (!entry) return null;
    if (typeof entry === "string") {
      return { move: entry, text: "", type: "" };
    }
    if (typeof entry === "object" && entry.move) {
      return {
        move: entry.move,
        text: typeof entry.text === "string" ? entry.text.trim() : "",
        type: this.normalizeFeedbackType(entry.type)
      };
    }
    return null;
  },

  formatCoordSetLabels(coordSet) {
    if (!coordSet || coordSet.size === 0) return "";
    const labels = [];
    coordSet.forEach(key => {
      const parts = key.split(",");
      if (parts.length === 2) {
        labels.push(Othello.coordLabel(Number(parts[0]), Number(parts[1])));
      }
    });
    return labels.join("・");
  },

  analyzeUnitMove(beforeBoard, afterBoard, move, mover, answerSet, defaultFb) {
    const label = Othello.coordLabel(move.r, move.c);
    const key = `${move.r},${move.c}`;
    const hasAnswerSet = Boolean(answerSet && answerSet.size > 0);

    // 2. 正解（ねらいの手）を打った場合
    if (hasAnswerSet && answerSet.has(key)) {
      return {
        type: "good",
        text: `ナイス！ねらい通りの手（${label}）やで。`,
        markKind: "good"
      };
    }

    // 3. 明確な間違い（空き隅のX打ち／空き隅のC打ち／大きな壁・大量取り）のみ自動指摘
    const dangerMap = Othello.getDangerMap(beforeBoard);
    const dangerTag = dangerMap[key] || null;

    if (dangerTag === "X") {
      return {
        type: "bad",
        text: "そこは空き隅のナナメ隣（X打ち）やで！相手に隅を取られる大チャンスを渡しちゃうから避けよう。",
        markKind: "bad"
      };
    }

    if (dangerTag === "C") {
      return {
        type: "bad",
        text: "そこは空き隅のすぐ隣（C打ち）やで。相手に隅を取られやすい危ない手やから別の手を探してみよう。",
        markKind: "bad"
      };
    }

    const opp = Othello.opponent(mover);
    const beforeOppMob = Othello.getValidMoves(beforeBoard, opp).length;
    const afterOppMob = Othello.getValidMoves(afterBoard, opp).length;
    const oppMobDelta = afterOppMob - beforeOppMob;
    const flipCount = move.flips.length;

    if (flipCount >= 4) {
      return {
        type: "bad",
        text: `おっと、一気に${flipCount}枚返して外側に大きな壁ができちゃったで。相手の打てる場所が増えすぎるから別の手を試してみよう。`,
        markKind: "bad"
      };
    }

    if (oppMobDelta >= 3) {
      return {
        type: "bad",
        text: `おっと、外側に大きな壁ができて相手の打てる場所が一気に${oppMobDelta}箇所も増えちゃったで。別の手を試してみよう。`,
        markKind: "bad"
      };
    }

    // 4. それ以外の手（_default があれば優先、なければシンプルに案内）
    if (defaultFb) {
      return {
        type: defaultFb.type,
        text: defaultFb.text,
        markKind: defaultFb.type === "good" ? "good" : (defaultFb.type === "bad" ? "bad" : null)
      };
    }

    if (hasAnswerSet) {
      const recLabels = this.formatCoordSetLabels(answerSet);
      return {
        type: "hint",
        text: `今回はそこじゃないよ！まずは ${recLabels} をタップして変化を見てみよう。`,
        markKind: null
      };
    }

    return {
      type: "info",
      text: `${label} に打って${flipCount}枚返したよ。他の場所とも打ち比べてみよう。`,
      markKind: null
    };
  },

  setUnitBoardFeedback(text, type = "", subText = "", pendingText = "") {
    const el = document.getElementById("unit-board-feedback");
    if (!el) return;
    const normType = this.normalizeFeedbackType(type);
    el.className = "status-box unit-feedback-box" + (normType ? ` fb-${normType}` : "");
    el.innerHTML = "";

    if (subText) {
      const subEl = document.createElement("div");
      subEl.className = "fb-sub";
      subEl.textContent = subText;
      el.appendChild(subEl);
    }

    if (text) {
      const mainEl = document.createElement("div");
      mainEl.className = "fb-main";
      mainEl.textContent = text;
      el.appendChild(mainEl);
    }

    if (pendingText) {
      const pendEl = document.createElement("div");
      pendEl.className = "fb-pending";
      pendEl.textContent = pendingText;
      el.appendChild(pendEl);
    }
  },

  handleUnitBoardMove(move) {
    if (!this.unitBoard || this.unitBoardLocked) return;
    const unit = this.getCurrentUnit();
    const card = unit ? unit.cards[this.activeSlideIdx] : null;
    const beforeBoard = Othello.cloneBoard(this.unitBoard);
    const mover = this.unitTurn;
    const label = Othello.coordLabel(move.r, move.c);
    const key = `${move.r},${move.c}`;
    const isInitialStep = this.unitHistoryIdx === 0;
    const answerSet = isInitialStep ? this.getSlideAnswerSet(card, beforeBoard, mover) : null;

    // 戻した状態から新しい手を打った場合は、それより先の「進む」履歴を破棄する
    if (this.unitHistoryIdx < this.unitHistory.length - 1) {
      this.unitHistory = this.unitHistory.slice(0, this.unitHistoryIdx + 1);
    }

    SoundManager.playPlace();
    this.unitBoard = Othello.applyMove(beforeBoard, move.r, move.c, mover, move.flips);
    this.unitLastMove = [move.r, move.c];
    this.unitMoveSeq = [...this.unitMoveSeq, label];

    const next = Othello.opponent(mover);
    const nextMoves = Othello.getValidMoves(this.unitBoard, next);
    const curMoves = Othello.getValidMoves(this.unitBoard, mover);
    this.unitTurn = nextMoves.length > 0 ? next : (curMoves.length > 0 ? mover : EMPTY);

    // 1. フィードバック生成（個別 moveFeedback → ねらいの手 → 明確なNG → _default / シンプル案内）
    const explicitHit = card && card.moveFeedback
      ? this.lookupMoveKeyEntry(card.moveFeedback, this.unitMoveSeq, label)
      : null;
    const explicitFb = explicitHit ? this.normalizeMoveFeedbackEntry(explicitHit.value) : null;
    const defaultFb = (card && card.moveFeedback && card.moveFeedback._default)
      ? this.normalizeMoveFeedbackEntry(card.moveFeedback._default)
      : null;

    let feedbackText = "";
    let feedbackSubText = "";
    let feedbackType = "info";
    let markKind = null;

    if (explicitFb) {
      feedbackText = explicitFb.text;
      feedbackType = explicitFb.type;
      markKind = feedbackType === "good" ? "good" : (feedbackType === "bad" ? "bad" : null);
    } else {
      const autoRes = this.analyzeUnitMove(
        beforeBoard, this.unitBoard, move, mover, answerSet, defaultFb
      );
      feedbackText = autoRes.text;
      feedbackType = autoRes.type;
      markKind = autoRes.markKind;
    }

    if (markKind === "good") {
      this.unitGoodMark = new Set([key]);
      this.unitBadMark = null;
    } else if (markKind === "bad") {
      this.unitGoodMark = null;
      this.unitBadMark = new Set([key]);
    } else {
      this.unitGoodMark = null;
      this.unitBadMark = null;
    }

    this.unitHistory.push(this.createUnitSnapshot(feedbackText, feedbackType, {
      feedbackSubText,
      isAutoReply: false
    }));
    this.unitHistoryIdx = this.unitHistory.length - 1;

    // 2. 相手の自動打ち返し（autoReplies）チェック
    const replyHit = card && card.autoReplies
      ? this.lookupMoveKeyEntry(card.autoReplies, this.unitMoveSeq, label)
      : null;
    const replyEntry = replyHit ? this.normalizeAutoReplyEntry(replyHit.value) : null;

    if (replyEntry) {
      this.scheduleUnitAutoReply(card, replyEntry, {
        playerLabel: label,
        playerMover: mover,
        playerFeedbackText: feedbackText,
        playerFeedbackSubText: feedbackSubText,
        playerFeedbackType: feedbackType,
        hasExplicitPlayerFb: Boolean(explicitFb)
      });
      return;
    }

    if (feedbackType === "good") {
      SoundManager.playCorrect(0.06);
    } else if (feedbackType === "bad" || (feedbackType === "hint" && markKind === "bad")) {
      SoundManager.playWrong(0.06);
    }

    this.setUnitBoardFeedback(feedbackText, feedbackType, feedbackSubText, "");
    this.renderUnitBoard(card);
  },

  scheduleUnitAutoReply(card, replyEntry, meta) {
    this.cancelUnitAutoReply();
    this.setUnitBoardLocked(true);

    const expectedBlockId = this.activeBlockId;
    const expectedUnitIdx = this.activeUnitIdx;
    const expectedSlideIdx = this.activeSlideIdx;
    const expectedHistoryIdx = this.unitHistoryIdx;

    this.setUnitBoardFeedback(
      meta.playerFeedbackText,
      meta.playerFeedbackType,
      meta.playerFeedbackSubText,
      "相手が応手を打っています…"
    );
    this.renderUnitBoard(card);

    this.unitAutoReplyTimer = setTimeout(() => {
      this.unitAutoReplyTimer = null;

      const lessonTab = document.getElementById("tab-lesson");
      const isLessonActive = !lessonTab || lessonTab.classList.contains("active");
      if (
        !isLessonActive ||
        this.view !== "unit" ||
        !this.unitBoard ||
        this.activeBlockId !== expectedBlockId ||
        this.activeUnitIdx !== expectedUnitIdx ||
        this.activeSlideIdx !== expectedSlideIdx ||
        this.unitHistoryIdx !== expectedHistoryIdx
      ) {
        this.setUnitBoardLocked(false);
        return;
      }

      const replyCoord = Othello.parseCoord(replyEntry.move);
      const replyPlayer = Othello.opponent(meta.playerMover);
      const flips = replyCoord
        ? Othello.getFlips(this.unitBoard, replyCoord[0], replyCoord[1], replyPlayer)
        : [];

      if (!replyCoord || flips.length === 0) {
        console.warn("[LessonApp] autoReplies の指定手が非合法のためスキップしました:", {
          move: replyEntry.move,
          blockId: this.activeBlockId,
          cardId: card ? card.id : null
        });
        this.setUnitBoardLocked(false);
        this.setUnitBoardFeedback(
          meta.playerFeedbackText,
          meta.playerFeedbackType,
          meta.playerFeedbackSubText,
          ""
        );
        this.renderUnitBoard(card);
        return;
      }

      const [rr, rc] = replyCoord;
      const replyLabel = Othello.coordLabel(rr, rc);
      const replyColorName = replyPlayer === BLACK ? "黒" : "白";

      SoundManager.playPlace();
      this.unitBoard = Othello.applyMove(this.unitBoard, rr, rc, replyPlayer, flips);
      this.unitLastMove = [rr, rc];
      this.unitMoveSeq = [...this.unitMoveSeq, replyLabel];
      this.unitGoodMark = null;
      this.unitBadMark = null;

      const nextAfterReply = Othello.opponent(replyPlayer);
      const nextAfterMoves = Othello.getValidMoves(this.unitBoard, nextAfterReply);
      const replyPlayerMoves = Othello.getValidMoves(this.unitBoard, replyPlayer);
      this.unitTurn = nextAfterMoves.length > 0
        ? nextAfterReply
        : (replyPlayerMoves.length > 0 ? replyPlayer : EMPTY);

      const finalType = replyEntry.type || meta.playerFeedbackType || "info";
      const replyMainText = replyEntry.text
        ? replyEntry.text
        : `${replyColorName}が ${replyLabel} に打ち返しました。`;
      const replySubText = meta.hasExplicitPlayerFb
        ? `【${meta.playerLabel}】${meta.playerFeedbackText}`
        : `あなたの手（${meta.playerLabel}） → ${replyColorName}の応手（${replyLabel}）`;

      if (finalType === "good") {
        SoundManager.playCorrect(0.06);
      } else if (finalType === "bad") {
        SoundManager.playWrong(0.06);
      }

      this.unitHistory.push(this.createUnitSnapshot(replyMainText, finalType, {
        feedbackSubText: replySubText,
        isAutoReply: true
      }));
      this.unitHistoryIdx = this.unitHistory.length - 1;

      this.setUnitBoardLocked(false);
      this.setUnitBoardFeedback(replyMainText, finalType, replySubText, "");
      this.renderUnitBoard(card);
    }, 550);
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

    const boardWrap = document.getElementById("unit-board-wrap");
    if (boardWrap) {
      boardWrap.classList.toggle("is-auto-replying", this.unitBoardLocked);
    }

    const unitPrevBtn = document.getElementById("btn-unit-prev");
    const unitNextBtn = document.getElementById("btn-unit-next");
    if (unitPrevBtn) unitPrevBtn.disabled = this.unitHistoryIdx <= 0;
    if (unitNextBtn) {
      unitNextBtn.disabled = this.unitBoardLocked || this.unitHistoryIdx >= this.unitHistory.length - 1;
    }

    const blackMoves = Othello.getValidMoves(this.unitBoard, BLACK);
    const whiteMoves = Othello.getValidMoves(this.unitBoard, WHITE);
    const counts = Othello.countDiscs(this.unitBoard);
    document.getElementById("unit-mob-text").textContent =
      `置ける場所 黒: ${blackMoves.length} ／ 白: ${whiteMoves.length} ｜ 石数 黒: ${counts.black} ／ 白: ${counts.white}`;

    const activeMoves = this.unitBoardLocked
      ? []
      : (this.unitTurn === BLACK ? blackMoves : (this.unitTurn === WHITE ? whiteMoves : []));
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
      onCellClick: this.unitBoardLocked ? null : (m => this.handleUnitBoardMove(m))
    });
    Othello.renderValidationBadge("unit-board", card);
  },

  /* ---------- ビュー3：演習問題画面 ---------- */
  openPractice(blockId, qIdx = 0) {
    this.cancelUnitAutoReply();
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

  shuffleChoices(choices, answerIndex) {
    const list = choices.map((label, originalIndex) => ({
      label,
      originalIndex,
      isCorrect: originalIndex === answerIndex
    }));
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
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
      const shuffledChoices = this.shuffleChoices(q.choices, q.answerIndex);
      this.practiceShuffledChoices = shuffledChoices;
      choicesEl.style.display = "flex";
      choicesEl.innerHTML = "";
      shuffledChoices.forEach((item, displayIdx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.dataset.originalIndex = String(item.originalIndex);
        btn.textContent = `${displayIdx + 1}. ${item.label}`;
        btn.addEventListener("click", () => this.handlePracticeChoiceAnswer(displayIdx));
        choicesEl.appendChild(btn);
      });
      coordInput.style.display = "none";
      checkBtn.style.display = "none";
      document.getElementById("practice-q-prompt").textContent = q.question || "正しい選択肢を選んでください。";
      this.setPracticeResult("選択肢をタップして解答するか、「正解・解説を見る」で確認できます。");
    } else {
      this.practiceShuffledChoices = null;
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
    nextBtn.textContent = isLastQuestion ? "STEP 3：球児と対戦して試す" : "次の問題 →";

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

  handlePracticeChoiceAnswer(displayIdx) {
    if (this.practiceAnswered) return;
    const practice = this.getCurrentPractice();
    if (!practice) return;
    const q = practice.questions[this.activePracticeIdx];
    const shuffled = Array.isArray(this.practiceShuffledChoices) ? this.practiceShuffledChoices : [];
    const selectedItem = shuffled[displayIdx];
    const isCorrect = Boolean(selectedItem && selectedItem.isCorrect);

    this.practiceAnswered = true;
    this.practiceRevealed = true;

    const btns = document.querySelectorAll("#practice-choices .choice-btn");
    btns.forEach((b, idx) => {
      b.disabled = true;
      const item = shuffled[idx];
      if (item && item.isCorrect) b.classList.add("is-correct");
      else if (idx === displayIdx && !isCorrect) b.classList.add("is-wrong");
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
      const shuffled = Array.isArray(this.practiceShuffledChoices) ? this.practiceShuffledChoices : [];
      const correctText = Array.isArray(q.choices) ? q.choices[q.answerIndex] : "";
      document.querySelectorAll("#practice-choices .choice-btn").forEach((b, idx) => {
        const item = shuffled[idx];
        if (item && item.isCorrect) b.classList.add("is-correct");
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