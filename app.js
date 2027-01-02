/* ============================================================================
APP CONTROLLER LAYER（ホーム・ドロワー・マイページ・戦績・対戦・設定・起動処理）
   ============================================================================ */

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

/* -------------------- タブ・サブページ遷移制御 -------------------- */
const MAIN_TABS = new Set(["home", "lesson", "practice", "play"]);
const SUB_TABS = new Set(["glossary", "records", "friends", "settings", "help", "lab", "admin"]);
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
  let safeTarget = (MAIN_TABS.has(target) || SUB_TABS.has(target)) ? target : "home";
  if (safeTarget === "admin") {
    const canOpenAdmin = typeof AdminApp !== "undefined" && typeof AdminApp.isAdmin === "function" && AdminApp.isAdmin();
    if (!canOpenAdmin) {
      if (typeof AdminApp !== "undefined" && typeof AdminApp.refreshAccess === "function") {
        AdminApp.refreshAccess();
      }
      safeTarget = "home";
    }
  }
  if (currentActiveTab === "lab" && safeTarget !== "lab" && typeof LabApp !== "undefined") {
    LabApp.stopAutoPlay();
  }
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
    ProfileApp.renderAll();
    RecordsApp.render();
    if (typeof AchievementsApp !== "undefined") {
      AchievementsApp.renderAll();
    }
  } else if (safeTarget === "friends") {
    if (typeof FriendService !== "undefined") {
      FriendService.renderAll();
    }
    if (typeof FriendChatApp !== "undefined") {
      FriendChatApp.refreshAllPresenceDisplays();
      FriendChatApp.updateDrawerFriendBadge();
    }
  } else if (safeTarget === "lab") {
    if (typeof LabApp !== "undefined") {
      LabApp.onTabShown();
    }
    if (typeof TutorialApp !== "undefined" && typeof TutorialApp.startFeatureGuide === "function") {
      requestAnimationFrame(() => {
        TutorialApp.startFeatureGuide("lab", false);
      });
    }
  } else if (safeTarget === "admin") {
    if (typeof AdminApp !== "undefined" && typeof AdminApp.onOpen === "function") {
      AdminApp.onOpen();
    }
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

/* -------------------- TAB 1: 実戦コントローラ -------------------- */
const PlayApp = {
  board: Othello.createInitialBoard(),
  turn: BLACK,
  humanColor: BLACK,
  cpuLevel: 2,
  playMode: "free", // "free" | "step3" | "online"
  freeRuleMode: "standard",
  onlineRuleMode: "standard",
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
  kifuMoves: [],
  kifuSaved: false,
  customStart: false,
  cpuTimer: null,

  getActiveRuleMode() {
    if (this.playMode === "step3") return "standard";
    if (this.playMode === "online") return Othello.normalizeRuleMode(this.onlineRuleMode);
    return Othello.normalizeRuleMode(this.freeRuleMode);
  },

  syncRuleSelectorUI() {
    const selectEl = document.getElementById("play-rule-select");
    const descEl = document.getElementById("play-rule-desc");
    const info = Othello.getRuleModeInfo(this.freeRuleMode);
    if (selectEl && selectEl.value !== info.id) {
      selectEl.value = info.id;
    }
    if (descEl) {
      descEl.textContent = info.description;
    }
  },

  syncRuleBadgeUI() {
    const barEl = document.getElementById("play-rule-badge-bar");
    const badgeEl = document.getElementById("play-rule-badge");
    if (!barEl || !badgeEl) return;

    const activeRuleMode = this.getActiveRuleMode();
    const isOnlineWaiting = this.playMode === "online" && (typeof OnlineMatch === "undefined" || !OnlineMatch.isPlaying());
    if (activeRuleMode === "standard" || isOnlineWaiting) {
      barEl.style.display = "none";
      badgeEl.textContent = "";
      badgeEl.classList.remove("is-reverse");
      return;
    }

    const info = Othello.getRuleModeInfo(activeRuleMode);
    barEl.style.display = "flex";
    badgeEl.textContent = info.badge || info.name;
    badgeEl.classList.toggle("is-reverse", activeRuleMode === "reverse");
  },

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

    const ruleSelect = document.getElementById("play-rule-select");
    if (ruleSelect) {
      ruleSelect.addEventListener("change", e => {
        this.freeRuleMode = Othello.normalizeRuleMode(e.target.value);
        this.syncRuleSelectorUI();
        if (this.playMode === "free") {
          this.reset();
        }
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

    const nextBlockBtn = document.getElementById("btn-step3-next-block");
    if (nextBlockBtn) {
      nextBlockBtn.addEventListener("click", () => this.handleStep3NextBlock());
    }

    const prevBtn = document.getElementById("btn-play-prev");
    const nextBtn = document.getElementById("btn-play-next");
    if (prevBtn) prevBtn.addEventListener("click", () => this.stepBack());
    if (nextBtn) nextBtn.addEventListener("click", () => this.stepForward());

    const dismissBtn = document.getElementById("btn-dismiss-goal");
    if (dismissBtn) {
      dismissBtn.addEventListener("click", () => this.hideGoalBanner());
    }

    const copyKifuBtn = document.getElementById("btn-play-copy-kifu");
    const openLabBtn = document.getElementById("btn-play-open-lab");
    if (copyKifuBtn) {
      copyKifuBtn.addEventListener("click", () => this.copyFinishedKifu());
    }
    if (openLabBtn) {
      openLabBtn.addEventListener("click", () => this.openFinishedKifuInLab());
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

  getNextReadyLessonBlock() {
    if (!STEP2_CURRICULUM || !Array.isArray(STEP2_CURRICULUM.blocks)) return null;
    const blocks = STEP2_CURRICULUM.blocks;
    const curBlock = this.getStep3Block();
    if (!curBlock) return null;
    const curIdx = blocks.findIndex(b => b.id === curBlock.id);
    if (curIdx < 0) return null;
    for (let i = curIdx + 1; i < blocks.length; i++) {
      const b = blocks[i];
      if (b && b.status === "ready" && Array.isArray(b.units) && b.units.length > 0) {
        return b;
      }
    }
    return null;
  },

  syncStep3PostgameUI() {
    const box = document.getElementById("step3-postgame-box");
    const noteEl = document.getElementById("step3-postgame-note");
    const btn = document.getElementById("btn-step3-next-block");
    if (!box || !noteEl || !btn) return;

    const shouldShow = this.playMode === "step3" && this.gameOver;
    if (!shouldShow) {
      box.style.display = "none";
      return;
    }

    const nextBlock = this.getNextReadyLessonBlock();
    box.style.display = "block";
    if (nextBlock) {
      noteEl.textContent = "お疲れさまでした！続けて次のブロックの授業へ進めます。";
      btn.textContent = `次のブロックの授業へ（ブロック${nextBlock.number}：${nextBlock.title}）→`;
    } else {
      noteEl.textContent = "お疲れさまでした！公開中ブロックの練習試合まで完了しました。";
      btn.textContent = "授業一覧へ戻る";
    }
  },

  handleStep3NextBlock() {
    this.clearTimer();
    const nextBlock = this.getNextReadyLessonBlock();
    if (nextBlock && typeof LessonApp !== "undefined" && typeof LessonApp.openUnit === "function") {
      LessonApp.openUnit(nextBlock.id, 0, 0);
    } else if (typeof LessonApp !== "undefined" && typeof LessonApp.showOverview === "function") {
      LessonApp.showOverview();
      window.scrollTo({ top: 0, behavior: "auto" });
    }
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
      const block = this.getStep3Block();
      const fromData = block && block.cpuPractice && typeof block.cpuPractice.opponentName === "string"
        ? block.cpuPractice.opponentName.trim()
        : "";
      if (fromData) return fromData;
      const profile = OthelloAI.getStep3CpuProfile(this.step3BlockId);
      return (profile && profile.name) ? profile.name : "球児";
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

    const rulePicker = document.getElementById("play-rule-picker");
    if (rulePicker) rulePicker.style.display = isFree ? "flex" : "none";
    if (cpuLevelSelect) cpuLevelSelect.style.display = isFree ? "" : "none";
    if (cpuCard) cpuCard.style.display = isStep3 ? "block" : "none";
    this.syncRuleSelectorUI();
    this.syncRuleBadgeUI();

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
      if (cpuNameEl) cpuNameEl.textContent = this.getCpuDisplayName();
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
      kifuMoves: this.kifuMoves.slice(),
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
    this.kifuMoves = Array.isArray(snap.kifuMoves) ? snap.kifuMoves.slice() : [];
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
    this.onlineRuleMode = (typeof OnlineMatch !== "undefined" && typeof OnlineMatch.getSelectedRuleMode === "function")
      ? OnlineMatch.getSelectedRuleMode()
      : "standard";
    this.board = Othello.createInitialBoard(this.onlineRuleMode);
    this.turn = BLACK;
    this.history = [];
    this.historyIdx = 0;
    this.lastMove = null;
    this.hintCoord = null;
    this.gameOver = false;
    this.resultRecorded = false;
    this.kifuMoves = [];
    this.kifuSaved = false;
    this.customStart = false;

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
  startOnlineMatch(myColor, isRematch = false, ruleMode = null) {
    this.clearTimer();
    if (ruleMode !== null) {
      this.onlineRuleMode = Othello.normalizeRuleMode(ruleMode);
    }
    const activeRuleMode = this.getActiveRuleMode();
    const ruleInfo = Othello.getRuleModeInfo(activeRuleMode);
    this.board = Othello.createInitialBoard(activeRuleMode);
    this.turn = BLACK;
    this.humanColor = myColor === WHITE ? WHITE : BLACK;
    this.history = [];
    this.historyIdx = 0;
    this.lastMove = null;
    this.hintCoord = null;
    this.gameOver = false;
    this.resultRecorded = false;
    this.kifuMoves = [];
    this.kifuSaved = false;
    this.customStart = false;
    if (typeof AchievementsApp !== "undefined") {
      AchievementsApp.resetMatchTracking();
    }

    this.syncModeUI();
    const myName = this.getMyDisplayName();
    const oppName = this.getOnlinePeerDisplayName();
    const colorText = this.humanColor === BLACK ? "黒（先手）" : "白（後手）";
    const rulePrefix = activeRuleMode !== "standard" ? `【${ruleInfo.name}】` : "";
    const prefix = isRematch ? "先後交代で再戦スタート！" : "友達と接続しました！";
    const turnNote = this.turn === this.humanColor
      ? `${myName}の手番です。盤面の合法手をタップしてください。`
      : `${oppName}（黒）の手番を待っています…`;
    this.setStatus(`${rulePrefix}${prefix} ${myName}は ${colorText} です。${turnNote}`, "ok");
    this.render();
  },

  reset() {
    if (this.playMode === "online") {
      this.resetOnlineBoardState();
      return;
    }

    this.clearTimer();
    const activeRuleMode = this.getActiveRuleMode();
    const ruleInfo = Othello.getRuleModeInfo(activeRuleMode);
    this.board = Othello.createInitialBoard(activeRuleMode);
    this.turn = BLACK;
    this.history = [];
    this.historyIdx = 0;
    this.lastMove = null;
    this.hintCoord = null;
    this.gameOver = false;
    this.resultRecorded = false;
    this.kifuMoves = [];
    this.kifuSaved = false;
    this.customStart = false;
    if (typeof AchievementsApp !== "undefined") {
      AchievementsApp.resetMatchTracking();
    }

    const myName = this.getMyDisplayName();
    const cpuName = this.getCpuDisplayName();
    document.getElementById("label-black").textContent = this.humanColor === BLACK ? `黒（${myName}）` : `黒（${cpuName}）`;
    document.getElementById("label-white").textContent = this.humanColor === WHITE ? `白（${myName}）` : `白（${cpuName}）`;

    const rulePrefix = activeRuleMode !== "standard" ? `【${ruleInfo.name}】` : "";
    if (this.turn === this.humanColor) {
      const initMsg = this.playMode === "step3"
        ? `練習試合スタート（対戦相手：${cpuName}）。${myName}の手番です。`
        : `${rulePrefix}${myName}の手番です。盤面の合法手をクリックしてください。`;
      this.history = [this.createSnapshot(initMsg, "")];
      this.historyIdx = 0;
      this.setStatus(initMsg);
      this.render();
    } else {
      const initMsg = `${rulePrefix}${cpuName}（黒）が考えています…`;
      this.history = [this.createSnapshot(initMsg, "")];
      this.historyIdx = 0;
      this.setStatus(initMsg);
      this.render();
      this.scheduleCpu();
    }
  },

  // 自由検討盤の任意局面＋手番からフリー対戦（CPU戦）を即開始
  startFromCustomBoard(board, turn) {
    if (!Array.isArray(board) || board.length !== 8) return;
    this.clearTimer();
    if (this.playMode !== "free") {
      this.setPlayMode("free", { shouldReset: false });
    }

    const startTurn = turn === WHITE ? WHITE : BLACK;
    this.board = Othello.cloneBoard(board);
    this.turn = startTurn;
    this.humanColor = startTurn;
    const humanSelect = document.getElementById("human-color");
    if (humanSelect) humanSelect.value = String(startTurn);

    this.history = [];
    this.historyIdx = 0;
    this.lastMove = null;
    this.hintCoord = null;
    this.gameOver = false;
    this.resultRecorded = true; // 途中局面からの対戦は通常CPU戦績に混ぜない
    this.kifuMoves = [];
    this.kifuSaved = false;
    this.customStart = true;
    if (typeof AchievementsApp !== "undefined") {
      AchievementsApp.resetMatchTracking();
    }

    const myName = this.getMyDisplayName();
    const colorLabel = startTurn === BLACK ? "黒" : "白";
    const initMsg = `自由検討盤の局面からCPU対戦を開始しました（${myName}：${colorLabel}番）。合法手をタップしてください。`;
    this.history = [this.createSnapshot(initMsg, "ok")];
    this.historyIdx = 0;
    this.setStatus(initMsg, "ok");
    this.syncModeUI();
    switchTab("play");
    this.render();
    window.scrollTo({ top: 0, behavior: "auto" });
  },

  saveFinishedKifu() {
    if (this.kifuSaved || this.customStart || this.kifuMoves.length === 0) return;
    if (typeof KifuStore === "undefined") return;

    this.kifuSaved = true;
    const activeRuleMode = this.getActiveRuleMode();
    const ruleInfo = Othello.getRuleModeInfo(activeRuleMode);
    const judged = Othello.judgeWinner(this.board, activeRuleMode);
    const { black, white, winner } = judged;

    let modeLabel = "フリー";
    let oppLabel = `CPU Lv${this.cpuLevel}`;
    if (this.playMode === "step3") {
      modeLabel = "STEP 3";
      const block = this.getStep3Block();
      oppLabel = block ? `${this.getCpuDisplayName()}（ブロック${block.number}）` : this.getCpuDisplayName();
    } else if (this.playMode === "online") {
      modeLabel = "オンライン";
      oppLabel = this.getOnlinePeerDisplayName();
    }

    if (activeRuleMode !== "standard" && this.playMode !== "step3") {
      modeLabel = `${modeLabel}（${ruleInfo.shortName}）`;
    }

    const outcomeLabel = winner === this.humanColor ? "勝ち" : (winner !== EMPTY ? "負け" : "引分");
    const resultText = `${outcomeLabel}（黒 ${black} - ${white} 白）`;

    KifuStore.addRecord({
      mode: modeLabel,
      opponent: oppLabel,
      result: resultText,
      kifu: this.kifuMoves.join(""),
      ruleMode: activeRuleMode
    });
  },

  syncPostgameKifuUI() {
    const box = document.getElementById("play-kifu-actions");
    const msgEl = document.getElementById("play-kifu-copy-msg");
    if (!box) return;
    const canShow = this.gameOver && !this.customStart && this.kifuMoves.length > 0;
    box.style.display = canShow ? "flex" : "none";
    if (!canShow && msgEl) {
      msgEl.textContent = "";
    }
  },

  async copyFinishedKifu() {
    if (this.customStart || this.kifuMoves.length === 0) return;
    if (typeof KifuStore === "undefined") return;
    const ok = await KifuStore.copyText(this.kifuMoves.join(""));
    const msgEl = document.getElementById("play-kifu-copy-msg");
    if (!msgEl) return;
    msgEl.textContent = ok ? "棋譜をコピーしました" : "コピーに失敗しました";
    setTimeout(() => {
      if (msgEl) msgEl.textContent = "";
    }, 2000);
  },

  openFinishedKifuInLab() {
    if (this.customStart || this.kifuMoves.length === 0) return;
    if (typeof LabApp === "undefined" || typeof LabApp.openKifuInLab !== "function") return;
    const label = this.playMode === "online"
      ? `オンライン vs ${this.getOnlinePeerDisplayName()}`
      : (this.playMode === "step3" ? `STEP 3 vs ${this.getCpuDisplayName()}` : `フリー vs CPU Lv${this.cpuLevel}`);
    LabApp.openKifuInLab(this.kifuMoves.join(""), label);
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
    this.kifuMoves.push(Othello.coordLabel(r, c));
    if (typeof AchievementsApp !== "undefined" && mover === this.humanColor) {
      AchievementsApp.onPlayerMove(r, c);
    }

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
      const activeRuleMode = this.getActiveRuleMode();
      const judged = Othello.judgeWinner(this.board, activeRuleMode);
      const { black, white, winner, isReverse } = judged;
      const blackName = this.humanColor === BLACK ? myName : oppName;
      const whiteName = this.humanColor === WHITE ? myName : oppName;
      const ruleSuffix = isReverse ? "（逆転オセロ：石が少ない方の勝ち！）" : "";
      let msg = `終局！${ruleSuffix} ● ${blackName} ${black} − ${white} ${whiteName} ○：`;
      let type = "";
      let outcome = "draw";
      if (winner === this.humanColor) {
        msg += `${myName}の勝ちです！`;
        type = "ok";
        outcome = "win";
      } else if (winner !== EMPTY) {
        msg += `${oppName}の勝ちです。`;
        type = "ng";
        outcome = "loss";
      } else {
        msg += "引き分けです！";
        type = "warn";
        outcome = "draw";
      }
      // オンライン対戦の勝敗はCPU戦績（Lv1〜Lv3）には混ぜない
      if (typeof AchievementsApp !== "undefined") {
        AchievementsApp.onMatchFinished({
          mode: "online",
          outcome,
          cpuLevel: 0,
          customStart: false
        });
      }
      this.saveFinishedKifu();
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
    this.kifuMoves.push(Othello.coordLabel(move.r, move.c));
    if (typeof AchievementsApp !== "undefined" && mover === this.humanColor) {
      AchievementsApp.onPlayerMove(move.r, move.c);
    }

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
      const activeRuleMode = this.getActiveRuleMode();
      const judged = Othello.judgeWinner(this.board, activeRuleMode);
      const { black, white, winner, isReverse } = judged;
      const blackName = this.humanColor === BLACK ? myName : cpuName;
      const whiteName = this.humanColor === WHITE ? myName : cpuName;
      const ruleSuffix = isReverse ? "（逆転オセロ：石が少ない方の勝ち！）" : "";
      let msg = `終局！${ruleSuffix} ● ${blackName} ${black} − ${white} ${whiteName} ○：`;
      let type = "";
      let outcome = "draw";
      if (winner === this.humanColor) {
        msg += `${myName}の勝ちです！`;
        type = "ok";
        outcome = "win";
      } else if (winner !== EMPTY) {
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

      if (typeof AchievementsApp !== "undefined") {
        AchievementsApp.onMatchFinished({
          mode: this.playMode,
          outcome,
          cpuLevel: this.cpuLevel,
          customStart: this.customStart
        });
      }

      this.saveFinishedKifu();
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
        : OthelloAI.chooseMove(this.board, this.turn, this.cpuLevel, this.getActiveRuleMode());
      if (move) this.executeMove(move);
    }, 380);
  },

  showHint() {
    if (this.playMode === "online") return;
    if (this.gameOver || this.turn !== this.humanColor) return;
    const hint = OthelloAI.getHint(this.board, this.humanColor, this.getActiveRuleMode());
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
    this.syncRuleBadgeUI();
    this.syncStep3PostgameUI();
    this.syncPostgameKifuUI();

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

    const activeRuleMode = this.getActiveRuleMode();
    const isStandardRule = activeRuleMode === "standard";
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

    // Book評価値の照合（カスタムルール時は自動スキップ）
    const bookText = document.getElementById("play-book-text");
    let bookEval = null;

    if (!isStandardRule) {
      bookBox.className = "info-strip book-miss";
      bookText.textContent = "カスタムルールのためBook無効";
    } else if (!EdaxBookEngine.valid) {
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
      const missingMoves = activeMoves.filter(m => !(showBook && isStandardRule && bookEval && bookEval.movesMap[`${m.r},${m.c}`]));
      if (missingMoves.length > 0) {
        aiRefMap = OthelloAI.getReferenceScores(this.board, this.turn, missingMoves, activeRuleMode);
      }
    }

    renderBoardElement("play-board", this.board, {
      moves: activeMoves,
      showLiberty: showLib,
      showDanger: showDanger,
      showBook: showBook && isStandardRule && EdaxBookEngine.valid,
      bookEval: isHumanTurn ? bookEval : null,
      showAiRef,
      aiRefMap,
      lastMove: this.lastMove,
      hintCoord: this.hintCoord,
      onCellClick: m => this.handleHumanMove(m)
    });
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
  FONT_SIZE_LABELS: {
    sm: "小",
    md: "標準",
    lg: "大"
  },
  state: {
    theme: "light",
    soundEnabled: true,
    soundVolume: 50,
    fontSize: "md",
    reduceMotion: false
  },

  init() {
    this.loadSettings();
    this.applyTheme(this.state.theme);
    this.applySound();
    this.applyFontSize(this.state.fontSize);
    this.applyReduceMotion(this.state.reduceMotion);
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
          if (parsed.fontSize === "sm" || parsed.fontSize === "md" || parsed.fontSize === "lg") {
            this.state.fontSize = parsed.fontSize;
          }
          if (typeof parsed.reduceMotion === "boolean") {
            this.state.reduceMotion = parsed.reduceMotion;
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
        soundVolume: this.state.soundVolume,
        fontSize: this.state.fontSize,
        reduceMotion: this.state.reduceMotion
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
      soundVolume: 50,
      fontSize: "md",
      reduceMotion: false
    };
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (e) {
      // 削除不可環境でもメモリ上の初期化は継続
    }
    this.applyTheme(this.state.theme);
    this.applySound();
    this.applyFontSize(this.state.fontSize);
    this.applyReduceMotion(this.state.reduceMotion);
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

  applyFontSize(size) {
    const safeSize = (size === "sm" || size === "lg") ? size : "md";
    this.state.fontSize = safeSize;
    document.documentElement.dataset.fontSize = safeSize;

    const badge = document.getElementById("settings-fontsize-badge");
    if (badge) badge.textContent = this.FONT_SIZE_LABELS[safeSize] || "標準";

    document.querySelectorAll(".font-size-btn").forEach(btn => {
      const isSelected = btn.dataset.fontSizeChoice === safeSize;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });
  },

  applyReduceMotion(enabled) {
    const flag = Boolean(enabled);
    this.state.reduceMotion = flag;
    if (flag) {
      document.documentElement.dataset.reduceMotion = "true";
    } else {
      delete document.documentElement.dataset.reduceMotion;
    }

    const toggleEl = document.getElementById("opt-reduce-motion");
    if (toggleEl) toggleEl.checked = flag;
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

    // 文字サイズ切替
    document.querySelectorAll(".font-size-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        this.applyFontSize(btn.dataset.fontSizeChoice);
        this.saveSettings();
      });
    });

    // アニメーションOFF切替
    const reduceMotionEl = document.getElementById("opt-reduce-motion");
    if (reduceMotionEl) {
      reduceMotionEl.addEventListener("change", () => {
        this.applyReduceMotion(reduceMotionEl.checked);
        this.saveSettings();
      });
    }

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
    if (typeof AchievementsApp !== "undefined") {
      AchievementsApp.resetAll();
    }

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

/* -------------------- アプリ化（ホーム画面に追加）チュートリアル制御 -------------------- */
const PwaGuideUI = {
  isOpen: false,
  deferredPrompt: null,
  modalEl: null,
  drawerBtn: null,
  drawerDivider: null,
  installWrapEl: null,
  installBtn: null,

  init() {
    this.modalEl = document.getElementById("pwa-guide-modal");
    this.drawerBtn = document.getElementById("btn-drawer-pwa-guide");
    this.drawerDivider = document.getElementById("drawer-pwa-divider");
    this.installWrapEl = document.getElementById("pwa-install-now-wrap");
    this.installBtn = document.getElementById("btn-pwa-install-now");

    if (this.isStandalone()) {
      this.hideDrawerEntry();
    }

    if (this.drawerBtn) {
      this.drawerBtn.addEventListener("click", () => {
        DrawerUI.close();
        this.open();
      });
    }

    const closeBtn = document.getElementById("btn-pwa-guide-close");
    const closeFooterBtn = document.getElementById("btn-pwa-guide-close-footer");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.close());
    }
    if (closeFooterBtn) {
      closeFooterBtn.addEventListener("click", () => this.close());
    }

    if (this.modalEl) {
      this.modalEl.addEventListener("click", e => {
        if (e.target === this.modalEl) {
          this.close();
        }
      });
    }

    document.querySelectorAll("[data-pwa-os]").forEach(tabBtn => {
      tabBtn.addEventListener("click", () => {
        this.selectTab(tabBtn.dataset.pwaOs);
      });
    });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && this.isOpen) {
        this.close();
      }
    });

    window.addEventListener("beforeinstallprompt", e => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.updateInstallButton();
    });

    window.addEventListener("appinstalled", () => {
      this.deferredPrompt = null;
      this.updateInstallButton();
      this.hideDrawerEntry();
    });

    if (this.installBtn) {
      this.installBtn.addEventListener("click", async () => {
        if (!this.deferredPrompt) return;
        const promptEvent = this.deferredPrompt;
        this.deferredPrompt = null;
        this.updateInstallButton();
        try {
          await promptEvent.prompt();
          await promptEvent.userChoice;
        } catch (err) {
          // ユーザーキャンセル・未対応環境でも安全に継続
        }
      });
    }

    this.updateInstallButton();
  },

  isStandalone() {
    return Boolean(
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true
    );
  },

  hideDrawerEntry() {
    if (this.drawerDivider) this.drawerDivider.style.display = "none";
    if (this.drawerBtn) this.drawerBtn.style.display = "none";
  },

  detectDefaultOs() {
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
    if (/Android/i.test(ua)) return "android";
    return "ios";
  },

  selectTab(os) {
    const targetOs = os === "android" ? "android" : "ios";
    const iosTab = document.getElementById("pwa-tab-ios");
    const androidTab = document.getElementById("pwa-tab-android");
    const iosPanel = document.getElementById("pwa-panel-ios");
    const androidPanel = document.getElementById("pwa-panel-android");

    if (iosTab) {
      const isIos = targetOs === "ios";
      iosTab.classList.toggle("active", isIos);
      iosTab.setAttribute("aria-selected", isIos ? "true" : "false");
    }
    if (androidTab) {
      const isAndroid = targetOs === "android";
      androidTab.classList.toggle("active", isAndroid);
      androidTab.setAttribute("aria-selected", isAndroid ? "true" : "false");
    }
    if (iosPanel) iosPanel.classList.toggle("active", targetOs === "ios");
    if (androidPanel) androidPanel.classList.toggle("active", targetOs === "android");
  },

  updateInstallButton() {
    if (!this.installWrapEl) return;
    this.installWrapEl.style.display = this.deferredPrompt ? "flex" : "none";
  },

  open() {
    if (!this.modalEl) return;
    if (typeof GlossaryUI !== "undefined") GlossaryUI.close();
    this.selectTab(this.detectDefaultOs());
    this.updateInstallButton();
    this.isOpen = true;
    this.modalEl.classList.add("is-open");
    this.modalEl.setAttribute("aria-hidden", "false");
    document.body.classList.add("pwa-modal-open");
  },

  close() {
    if (!this.modalEl) return;
    this.isOpen = false;
    this.modalEl.classList.remove("is-open");
    this.modalEl.setAttribute("aria-hidden", "true");
    document.body.classList.remove("pwa-modal-open");
  }
};

/* -------------------- ナビゲーション＆アプリ起動初期化 -------------------- */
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

const recordsOpenFriendsBtn = document.getElementById("btn-records-open-friends");
if (recordsOpenFriendsBtn) {
  recordsOpenFriendsBtn.addEventListener("click", () => {
    DrawerUI.close();
    switchTab("friends");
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
if (typeof LabApp !== "undefined") {
  LabApp.init();
}
OnlineMatch.init();
LessonApp.init();
DrillApp.init();
HomeApp.init();
if (typeof AchievementsApp !== "undefined") {
  AchievementsApp.init();
}
BookPanelUI.init();
if (typeof AdminApp !== "undefined") {
  AdminApp.init();
}
if (typeof CloudSync !== "undefined") {
  CloudSync.init();
}
if (typeof AdminApp !== "undefined") {
  AdminApp.refreshAccess();
}
switchTab("home");
if (typeof TutorialApp !== "undefined") {
  TutorialApp.init();
}
if (typeof NotificationCenter !== "undefined") {
  NotificationCenter.init();
}
if (typeof FeedbackModal !== "undefined") {
  FeedbackModal.init();
}
if (typeof WhatsNewModal !== "undefined") {
  WhatsNewModal.init();
}

if (window.location.protocol !== "file:" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(err => {
      console.warn("Service Worker registration failed:", err);
    });
  });
}