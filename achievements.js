/* ============================================================================
   ACHIEVEMENTS & BOARD SKIN LAYER（実績・バッジ＆称号・盤面着せ替えスキン）
   ============================================================================ */

const AchievementsApp = {
  STORAGE_KEY: "othello_achievements_v1",
  TOAST_DURATION_MS: 3500,
  TOAST_GAP_MS: 320,

  ACHIEVEMENTS: [
    // 学習系
    {
      id: "first_unit",
      category: "study",
      categoryLabel: "学習",
      icon: "🌱",
      name: "はじめの一歩",
      desc: "単元を1つクリアする",
      title: "オセロ見習い"
    },
    {
      id: "block1_clear",
      category: "study",
      categoryLabel: "学習",
      icon: "🧠",
      name: "石を取りすぎない心",
      desc: "ブロック1の全単元をクリアする",
      title: "脱・大量取り"
    },
    {
      id: "all_blocks_clear",
      category: "study",
      categoryLabel: "学習",
      icon: "🎓",
      name: "中割りマスター",
      desc: "実装済み全ブロックの単元をクリアする",
      title: "中割りマスター"
    },
    {
      id: "practice_10",
      category: "study",
      categoryLabel: "学習",
      icon: "📝",
      name: "問題ハンター",
      desc: "演習問題を累計10問クリアする",
      title: "手筋研究家"
    },

    // 対局系
    {
      id: "first_corner",
      category: "battle",
      categoryLabel: "対局",
      icon: "🏰",
      name: "隅の支配者",
      desc: "対局中に初めて隅（a1 / a8 / h1 / h8）を取る",
      title: "隅の支配者"
    },
    {
      id: "first_win",
      category: "battle",
      categoryLabel: "対局",
      icon: "🏆",
      name: "初勝利！",
      desc: "CPU戦または練習試合で初勝利する",
      title: "初勝利"
    },
    {
      id: "no_x_win",
      category: "battle",
      categoryLabel: "対局",
      icon: "🛡️",
      name: "冷静な一手",
      desc: "対局中にX打ちを1回もせずに勝利する",
      title: "鉄壁の守り"
    },
    {
      id: "cpu_lv2_win",
      category: "battle",
      categoryLabel: "対局",
      icon: "⚔️",
      name: "中級者への扉",
      desc: "CPU Lv2に勝利する",
      title: "中級チャレンジャー"
    },
    {
      id: "cpu_lv3_win",
      category: "battle",
      categoryLabel: "対局",
      icon: "👑",
      name: "盤上の戦略家",
      desc: "CPU Lv3に勝利する",
      title: "盤上の戦略家"
    },
    {
      id: "online_match",
      category: "battle",
      categoryLabel: "対局",
      icon: "🤝",
      name: "友達と真剣勝負",
      desc: "友達とオンライン対戦を終局までプレイする",
      title: "オンライン決闘者"
    },

    // 継続・研究系
    {
      id: "streak_3",
      category: "habit",
      categoryLabel: "継続・研究",
      icon: "🔥",
      name: "3日坊主突破！",
      desc: "3日連続でアプリにアクセスする",
      title: "コツコツ派"
    },
    {
      id: "streak_7",
      category: "habit",
      categoryLabel: "継続・研究",
      icon: "💎",
      name: "オセロ漬けの1週間",
      desc: "7日連続でアプリにアクセスする",
      title: "オセロの求道者"
    },
    {
      id: "kifu_lab",
      category: "habit",
      categoryLabel: "継続・研究",
      icon: "🔬",
      name: "研究者の目",
      desc: "検討室で棋譜再生または最善手チェックを実行する",
      title: "盤面アナリスト"
    }
  ],

  CATEGORY_GROUPS: [
    { id: "study", label: "学習系" },
    { id: "battle", label: "対局系" },
    { id: "habit", label: "継続・研究系" }
  ],

  SKINS: [
    {
      id: "classic",
      name: "クラシック緑",
      desc: "標準の緑盤面＋黒白石",
      requiredCount: 0
    },
    {
      id: "wood",
      name: "木目調（和モダン）",
      desc: "温かみのある木目カラー盤面＋碁石風ツヤあり黒白石",
      requiredCount: 0
    },
    {
      id: "pastel",
      name: "パステルミント",
      desc: "やわらかいパステルグリーン盤面＋丸みのある淡色コントラスト石",
      requiredCount: 2
    },
    {
      id: "cyber",
      name: "サイバーネオン",
      desc: "ダークネイビー盤面＋ネオングリッド線＋発光リング付き石",
      requiredCount: 5
    },
    {
      id: "royal",
      name: "ロイヤルゴールド",
      desc: "深いエメラルド＆ゴールド枠線＋高級感ある光沢石",
      requiredCount: 8
    }
  ],

  state: {
    version: 1,
    unlocked: {},
    equippedTitle: "",
    selectedSkin: "classic",
    streakCount: 1,
    lastLoginDate: ""
  },

  matchTrack: {
    usedX: false
  },

  toastQueue: [],
  isToastShowing: false,
  toastTimer: null,
  toastGapTimer: null,
  hooksBound: false,
  initialized: false,

  init() {
    this.loadState();
    this.ensureToastContainer();
    this.bindUIEvents();
    this.bindAutoHooks();

    // 既存のクリア済み単元・演習・CPU戦績から達成済み実績を遡及チェック（初回一括時は静かに反映）
    this.checkRetroactive(true);

    // 連続ログイン日数を更新し、条件達成なら解除判定
    this.updateLoginStreak();

    // 選択中スキンの整合性を確認して適用
    this.ensureValidSkin();
    this.applyBoardSkin(this.state.selectedSkin);

    this.saveState();
    this.renderAll();
    this.initialized = true;
  },

  createDefaultState() {
    return {
      version: 1,
      unlocked: {},
      equippedTitle: "",
      selectedSkin: "classic",
      streakCount: 1,
      lastLoginDate: ""
    };
  },

  loadState() {
    const base = this.createDefaultState();
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (parsed.unlocked && typeof parsed.unlocked === "object" && !Array.isArray(parsed.unlocked)) {
            Object.keys(parsed.unlocked).forEach(id => {
              if (this.getAchievementDef(id) && parsed.unlocked[id]) {
                const ts = Number(parsed.unlocked[id]);
                base.unlocked[id] = Number.isFinite(ts) && ts > 0 ? ts : Date.now();
              }
            });
          } else if (Array.isArray(parsed.unlocked)) {
            parsed.unlocked.forEach(id => {
              if (this.getAchievementDef(id)) {
                base.unlocked[id] = Date.now();
              }
            });
          }

          if (typeof parsed.equippedTitle === "string" && base.unlocked[parsed.equippedTitle]) {
            base.equippedTitle = parsed.equippedTitle;
          }

          if (typeof parsed.selectedSkin === "string" && this.getSkinDef(parsed.selectedSkin)) {
            base.selectedSkin = parsed.selectedSkin;
          }

          const streak = Number(parsed.streakCount);
          if (Number.isFinite(streak) && streak >= 1) {
            base.streakCount = Math.floor(streak);
          }

          if (typeof parsed.lastLoginDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastLoginDate)) {
            base.lastLoginDate = parsed.lastLoginDate;
          }
        }
      }
    } catch (e) {
      // 保存不可環境・データ破損でも初期値で動作
    }
    this.state = base;
  },

  saveState() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify({
        version: 1,
        unlocked: this.state.unlocked,
        equippedTitle: this.state.equippedTitle,
        selectedSkin: this.state.selectedSkin,
        streakCount: this.state.streakCount,
        lastLoginDate: this.state.lastLoginDate
      }));
    } catch (e) {
      // 保存不可環境でもメモリ上で継続動作
    }
  },

  resetAll() {
    this.state = this.createDefaultState();
    this.matchTrack.usedX = false;
    this.toastQueue = [];
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    if (this.toastGapTimer) {
      clearTimeout(this.toastGapTimer);
      this.toastGapTimer = null;
    }
    this.isToastShowing = false;
    const container = document.getElementById("achievement-toast-host");
    if (container) container.innerHTML = "";

    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (e) {
      // 削除不可環境でも継続
    }

    this.updateLoginStreak();
    this.applyBoardSkin("classic");
    this.saveState();
    this.renderAll();
  },

  getAchievementDef(id) {
    return this.ACHIEVEMENTS.find(a => a.id === id) || null;
  },

  getSkinDef(id) {
    return this.SKINS.find(s => s.id === id) || null;
  },

  isUnlocked(id) {
    return Boolean(this.state.unlocked && this.state.unlocked[id]);
  },

  getUnlockedCount() {
    return Object.keys(this.state.unlocked || {}).length;
  },

  getTotalCount() {
    return this.ACHIEVEMENTS.length;
  },

  isSkinUnlocked(skinId) {
    const def = this.getSkinDef(skinId);
    if (!def) return false;
    return this.getUnlockedCount() >= def.requiredCount;
  },

  ensureValidSkin() {
    if (!this.getSkinDef(this.state.selectedSkin) || !this.isSkinUnlocked(this.state.selectedSkin)) {
      this.state.selectedSkin = "classic";
    }
  },

  getEquippedTitleText() {
    if (!this.state.equippedTitle || !this.isUnlocked(this.state.equippedTitle)) {
      return "";
    }
    const def = this.getAchievementDef(this.state.equippedTitle);
    return def ? def.title : "";
  },

  /* -------------------- 日付・連続ログイン管理 -------------------- */
  getLocalDateString(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  },

  diffDateDays(fromStr, toStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fromStr) || !/^\d{4}-\d{2}-\d{2}$/.test(toStr)) {
      return NaN;
    }
    const f = fromStr.split("-").map(Number);
    const t = toStr.split("-").map(Number);
    const fromUtc = Date.UTC(f[0], f[1] - 1, f[2]);
    const toUtc = Date.UTC(t[0], t[1] - 1, t[2]);
    return Math.round((toUtc - fromUtc) / 86400000);
  },

  updateLoginStreak() {
    const today = this.getLocalDateString();
    const prev = this.state.lastLoginDate;

    if (!prev) {
      this.state.streakCount = 1;
      this.state.lastLoginDate = today;
    } else if (prev === today) {
      if (!Number.isFinite(this.state.streakCount) || this.state.streakCount < 1) {
        this.state.streakCount = 1;
      }
    } else {
      const diff = this.diffDateDays(prev, today);
      if (diff === 1) {
        this.state.streakCount = Math.max(1, this.state.streakCount) + 1;
        this.state.lastLoginDate = today;
      } else if (diff > 1) {
        this.state.streakCount = 1;
        this.state.lastLoginDate = today;
      }
    }

    if (this.state.streakCount >= 3) {
      this.unlock("streak_3", { silent: false });
    }
    if (this.state.streakCount >= 7) {
      this.unlock("streak_7", { silent: false });
    }
  },

  /* -------------------- 実績解除コア処理 -------------------- */
  unlock(id, options = {}) {
    const def = this.getAchievementDef(id);
    if (!def) return false;
    if (this.isUnlocked(id)) return false;

    const prevUnlockedCount = this.getUnlockedCount();
    this.state.unlocked[id] = Date.now();
    const nextUnlockedCount = this.getUnlockedCount();
    this.saveState();

    // 新たに解放されたスキンがあるか確認
    const newlyUnlockedSkins = this.SKINS.filter(
      s => s.requiredCount > prevUnlockedCount && s.requiredCount <= nextUnlockedCount
    );

    if (!options.silent) {
      this.enqueueToast({
        icon: def.icon,
        badge: "実績解除！",
        title: def.name,
        sub: `称号「${def.title}」を獲得`
      });

      newlyUnlockedSkins.forEach(skin => {
        this.enqueueToast({
          icon: "🎨",
          badge: "新スキン解放！",
          title: skin.name,
          sub: "マイページから盤面を着せ替えできます"
        });
      });
    }

    this.renderAll();
    return true;
  },

  equipTitle(achievementId) {
    if (!achievementId) {
      this.state.equippedTitle = "";
      this.saveState();
      this.renderAll();
      return;
    }
    if (!this.isUnlocked(achievementId)) return;
    this.state.equippedTitle = achievementId;
    this.saveState();
    this.renderAll();
  },

  selectSkin(skinId) {
    if (!this.isSkinUnlocked(skinId)) return;
    this.state.selectedSkin = skinId;
    this.applyBoardSkin(skinId);
    this.saveState();
    this.renderSkinPanel();
  },

  applyBoardSkin(skinId) {
    const safeId = this.getSkinDef(skinId) ? skinId : "classic";
    document.documentElement.dataset.boardSkin = safeId;
  },

  /* -------------------- 実績判定フック群 -------------------- */
  checkRetroactive(silent = true) {
    this.checkStudyAchievements(silent);
    this.checkRecordsAchievements(silent);
  },

  checkStudyAchievements(silent = false) {
    if (typeof LessonApp === "undefined" || typeof STEP2_CURRICULUM === "undefined") return;
    const blocks = Array.isArray(STEP2_CURRICULUM.blocks) ? STEP2_CURRICULUM.blocks : [];
    const doneUnits = LessonApp.completedUnits instanceof Set ? LessonApp.completedUnits : new Set();
    const doneQuestions = LessonApp.completedQuestions instanceof Set ? LessonApp.completedQuestions : new Set();

    // 1. 単元を1つクリア
    if (doneUnits.size >= 1) {
      this.unlock("first_unit", { silent });
    }

    // 2. ブロック1の全単元クリア
    const block1 = blocks.find(b => b.id === "block-1" || b.number === 1);
    if (block1 && block1.status === "ready" && Array.isArray(block1.units) && block1.units.length > 0) {
      const allBlock1Done = block1.units.every(u => doneUnits.has(u.id));
      if (allBlock1Done) {
        this.unlock("block1_clear", { silent });
      }
    }

    // 3. 実装済み全ブロックの単元クリア
    const readyBlocks = blocks.filter(b => b.status === "ready" && Array.isArray(b.units) && b.units.length > 0);
    if (readyBlocks.length > 0) {
      const allReadyDone = readyBlocks.every(b => b.units.every(u => doneUnits.has(u.id)));
      if (allReadyDone) {
        this.unlock("all_blocks_clear", { silent });
      }
    }

    // 4. 演習問題を累計10問クリア
    if (doneQuestions.size >= 10) {
      this.unlock("practice_10", { silent });
    }
  },

  checkRecordsAchievements(silent = false) {
    if (typeof RecordsApp === "undefined" || !RecordsApp.playRecords || !RecordsApp.playRecords.levels) return;
    const levels = RecordsApp.playRecords.levels;
    const lv1Win = levels["1"] ? Number(levels["1"].win) || 0 : 0;
    const lv2Win = levels["2"] ? Number(levels["2"].win) || 0 : 0;
    const lv3Win = levels["3"] ? Number(levels["3"].win) || 0 : 0;

    if (lv1Win + lv2Win + lv3Win >= 1) {
      this.unlock("first_win", { silent });
    }
    if (lv2Win >= 1) {
      this.unlock("cpu_lv2_win", { silent });
    }
    if (lv3Win >= 1) {
      this.unlock("cpu_lv3_win", { silent });
    }
  },

  onStudyProgressChanged() {
    this.checkStudyAchievements(false);
  },

  resetMatchTracking() {
    this.matchTrack.usedX = false;
  },

  onPlayerMove(r, c) {
    const isCorner = (r === 0 || r === 7) && (c === 0 || c === 7);
    if (isCorner) {
      this.unlock("first_corner", { silent: false });
    }

    const isXSquare = (r === 1 || r === 6) && (c === 1 || c === 6);
    if (isXSquare) {
      this.matchTrack.usedX = true;
    }
  },

  onMatchFinished(info) {
    if (!info || typeof info !== "object") return;
    const mode = info.mode;
    const outcome = info.outcome;
    const cpuLevel = Number(info.cpuLevel);
    const customStart = Boolean(info.customStart);

    if (mode === "online") {
      this.unlock("online_match", { silent: false });
      if (outcome === "win" && !this.matchTrack.usedX) {
        this.unlock("no_x_win", { silent: false });
      }
      return;
    }

    if (customStart) return;

    if (outcome === "win") {
      if (mode === "free" || mode === "step3") {
        this.unlock("first_win", { silent: false });
      }
      if (!this.matchTrack.usedX) {
        this.unlock("no_x_win", { silent: false });
      }
      if (mode === "free" && cpuLevel === 2) {
        this.unlock("cpu_lv2_win", { silent: false });
      }
      if (mode === "free" && cpuLevel === 3) {
        this.unlock("cpu_lv3_win", { silent: false });
      }
    }
  },

  onLabUsed() {
    this.unlock("kifu_lab", { silent: false });
  },

  /* -------------------- 既存モジュールへの安全フック -------------------- */
  bindAutoHooks() {
    if (this.hooksBound) return;
    this.hooksBound = true;

    // LessonApp.completedUnits / completedQuestions の追加を自動検知
    this.wrapLessonProgressSets();

    // LessonApp.resetProgress で Set が再生成された場合に備えて再ラップ
    if (typeof LessonApp !== "undefined" && typeof LessonApp.resetProgress === "function") {
      const origReset = LessonApp.resetProgress.bind(LessonApp);
      LessonApp.resetProgress = (...args) => {
        const res = origReset(...args);
        this.wrapLessonProgressSets();
        return res;
      };
    }

    // 授業・演習の主要ボタン操作後にも念のため進捗チェック
    const studyTriggerIds = [
      "btn-unit-complete",
      "btn-slide-next",
      "btn-practice-check",
      "btn-practice-mark-clear",
      "practice-choices",
      "practice-board"
    ];
    studyTriggerIds.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("click", () => {
        setTimeout(() => this.onStudyProgressChanged(), 80);
      });
    });

    // 検討室（棋譜再生・最善手チェック）の利用を自動検知
    const labClickIds = [
      "btn-kifu-load",
      "btn-kifu-first",
      "btn-kifu-prev",
      "btn-kifu-autoplay",
      "btn-kifu-next",
      "btn-kifu-last",
      "kifu-history-list",
      "btn-editor-analyze"
    ];
    labClickIds.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("click", () => {
        this.onLabUsed();
      });
    });

    const sliderEl = document.getElementById("kifu-step-slider");
    if (sliderEl) {
      sliderEl.addEventListener("input", () => this.onLabUsed());
    }

    if (typeof LabApp !== "undefined" && typeof LabApp.openKifuInLab === "function") {
      const origOpen = LabApp.openKifuInLab.bind(LabApp);
      LabApp.openKifuInLab = (...args) => {
        const res = origOpen(...args);
        this.onLabUsed();
        return res;
      };
    }
  },

  wrapLessonProgressSets() {
    if (typeof LessonApp === "undefined") return;

    if (LessonApp.completedUnits instanceof Set && !LessonApp.completedUnits.__achWrapped) {
      const origAdd = LessonApp.completedUnits.add.bind(LessonApp.completedUnits);
      LessonApp.completedUnits.add = value => {
        const res = origAdd(value);
        this.onStudyProgressChanged();
        return res;
      };
      LessonApp.completedUnits.__achWrapped = true;
    }

    if (LessonApp.completedQuestions instanceof Set && !LessonApp.completedQuestions.__achWrapped) {
      const origAdd = LessonApp.completedQuestions.add.bind(LessonApp.completedQuestions);
      LessonApp.completedQuestions.add = value => {
        const res = origAdd(value);
        this.onStudyProgressChanged();
        return res;
      };
      LessonApp.completedQuestions.__achWrapped = true;
    }
  },

  /* -------------------- トースト通知キュー -------------------- */
  ensureToastContainer() {
    if (document.getElementById("achievement-toast-host")) return;
    const host = document.createElement("div");
    host.id = "achievement-toast-host";
    host.className = "achievement-toast-host";
    host.setAttribute("aria-live", "polite");
    host.setAttribute("aria-atomic", "true");
    document.body.appendChild(host);
  },

  enqueueToast(item) {
    this.toastQueue.push(item);
    if (!this.isToastShowing) {
      this.showNextToast();
    }
  },

  showNextToast() {
    if (this.toastQueue.length === 0) {
      this.isToastShowing = false;
      return;
    }

    this.ensureToastContainer();
    const host = document.getElementById("achievement-toast-host");
    if (!host) return;

    this.isToastShowing = true;
    const item = this.toastQueue.shift();

    const toast = document.createElement("div");
    toast.className = "achievement-toast";
    toast.setAttribute("role", "status");
    toast.innerHTML = `
      <span class="achievement-toast-icon" aria-hidden="true">${this.escapeHtml(item.icon || "🏆")}</span>
      <div class="achievement-toast-body">
        <div class="achievement-toast-badge">${this.escapeHtml(item.badge || "実績解除！")}</div>
        <div class="achievement-toast-title">${this.escapeHtml(item.title || "")}</div>
        <div class="achievement-toast-sub">${this.escapeHtml(item.sub || "")}</div>
      </div>
    `;

    host.innerHTML = "";
    host.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add("is-visible");
    });

    this.toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
      this.toastGapTimer = setTimeout(() => {
        if (toast.parentNode === host) {
          host.removeChild(toast);
        }
        this.showNextToast();
      }, this.TOAST_GAP_MS);
    }, this.TOAST_DURATION_MS);
  },

  /* -------------------- UIイベント＆レンダリング -------------------- */
  bindUIEvents() {
    const unequipBtn = document.getElementById("btn-unequip-title");
    if (unequipBtn) {
      unequipBtn.addEventListener("click", () => {
        this.equipTitle("");
      });
    }
  },

  escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  renderAll() {
    this.renderProfileBadges();
    this.renderSkinPanel();
    this.renderAchievementsPanel();
  },

  renderProfileBadges() {
    const titleEl = document.getElementById("profile-preview-title");
    const streakEl = document.getElementById("profile-streak-badge");

    if (titleEl) {
      const titleText = this.getEquippedTitleText();
      if (titleText) {
        titleEl.textContent = `🏅 ${titleText}`;
        titleEl.style.display = "inline-flex";
      } else {
        titleEl.textContent = "";
        titleEl.style.display = "none";
      }
    }

    if (streakEl) {
      const days = Math.max(1, Number(this.state.streakCount) || 1);
      streakEl.textContent = `🔥 連続ログイン ${days}日`;
    }
  },

  renderSkinPanel() {
    const grid = document.getElementById("skin-selector-grid");
    const badge = document.getElementById("skin-current-badge");
    const currentDef = this.getSkinDef(this.state.selectedSkin) || this.SKINS[0];

    if (badge && currentDef) {
      badge.textContent = `使用中：${currentDef.name}`;
    }
    if (!grid) return;

    const unlockedCount = this.getUnlockedCount();
    grid.innerHTML = "";

    this.SKINS.forEach(skin => {
      const unlocked = unlockedCount >= skin.requiredCount;
      const isSelected = unlocked && this.state.selectedSkin === skin.id;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "skin-card"
        + (isSelected ? " is-selected" : "")
        + (unlocked ? "" : " is-locked");
      btn.disabled = !unlocked;
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");

      const statusHtml = isSelected
        ? `<span class="skin-status-pill is-active">使用中 ✓</span>`
        : (unlocked
          ? `<span class="skin-status-pill">選択する</span>`
          : `<span class="skin-status-pill is-locked">🔒 実績${skin.requiredCount}個解除で解放（現在 ${unlockedCount}/${skin.requiredCount}）</span>`);

      btn.innerHTML = `
        <div class="skin-preview skin-preview-${this.escapeHtml(skin.id)}" aria-hidden="true">
          <div class="skin-preview-board">
            <span class="skin-preview-cell"><span class="skin-preview-disc is-white"></span></span>
            <span class="skin-preview-cell"><span class="skin-preview-disc is-black"></span></span>
            <span class="skin-preview-cell"><span class="skin-preview-disc is-black"></span></span>
            <span class="skin-preview-cell"><span class="skin-preview-disc is-white"></span></span>
          </div>
          ${unlocked ? "" : '<span class="skin-preview-lock">🔒</span>'}
        </div>
        <div class="skin-card-info">
          <div class="skin-card-name">${this.escapeHtml(skin.name)}</div>
          <div class="skin-card-desc">${this.escapeHtml(skin.desc)}</div>
          <div class="skin-card-foot">${statusHtml}</div>
        </div>
      `;

      if (unlocked) {
        btn.addEventListener("click", () => {
          this.selectSkin(skin.id);
        });
      }

      grid.appendChild(btn);
    });
  },

  renderAchievementsPanel() {
    const countBadge = document.getElementById("achievements-count-badge");
    const equippedLabel = document.getElementById("achievements-equipped-label");
    const unequipBtn = document.getElementById("btn-unequip-title");
    const grid = document.getElementById("achievements-grid");

    const unlockedCount = this.getUnlockedCount();
    const totalCount = this.getTotalCount();

    if (countBadge) {
      countBadge.textContent = `${unlockedCount} / ${totalCount}`;
    }

    const equippedText = this.getEquippedTitleText();
    if (equippedLabel) {
      equippedLabel.textContent = equippedText ? `🏅 ${equippedText}` : "称号なし";
    }
    if (unequipBtn) {
      unequipBtn.disabled = !equippedText;
    }

    if (!grid) return;
    grid.innerHTML = "";

    this.CATEGORY_GROUPS.forEach(group => {
      const items = this.ACHIEVEMENTS.filter(a => a.category === group.id);
      if (items.length === 0) return;

      const groupWrap = document.createElement("div");
      groupWrap.className = "ach-category-group";

      const groupDone = items.filter(a => this.isUnlocked(a.id)).length;
      const head = document.createElement("div");
      head.className = "ach-category-head";
      head.innerHTML = `
        <span>${this.escapeHtml(group.label)}</span>
        <span class="ach-category-count">${groupDone} / ${items.length}</span>
      `;
      groupWrap.appendChild(head);

      const list = document.createElement("div");
      list.className = "ach-cards-grid";

      items.forEach(ach => {
        const unlocked = this.isUnlocked(ach.id);
        const isEquipped = unlocked && this.state.equippedTitle === ach.id;

        const card = document.createElement("div");
        card.className = "ach-card"
          + (unlocked ? " is-unlocked" : " is-locked")
          + (isEquipped ? " is-equipped" : "");

        card.innerHTML = `
          <div class="ach-card-top">
            <span class="ach-icon" aria-hidden="true">${unlocked ? this.escapeHtml(ach.icon) : "🔒"}</span>
            <div class="ach-card-head-text">
              <div class="ach-name">${this.escapeHtml(ach.name)}</div>
              <div class="ach-title-tag">称号：「${this.escapeHtml(ach.title)}」</div>
            </div>
          </div>
          <div class="ach-desc">${this.escapeHtml(ach.desc)}</div>
          <div class="ach-card-foot"></div>
        `;

        const foot = card.querySelector(".ach-card-foot");
        if (unlocked) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = isEquipped ? "btn btn-sm btn-primary ach-equip-btn" : "btn btn-sm ach-equip-btn";
          btn.textContent = isEquipped ? "装備中 ✓" : "この称号を装備";
          btn.disabled = isEquipped;
          btn.addEventListener("click", () => {
            this.equipTitle(ach.id);
          });
          foot.appendChild(btn);
        } else {
          const lockLabel = document.createElement("span");
          lockLabel.className = "ach-lock-label";
          lockLabel.textContent = "未解除";
          foot.appendChild(lockLabel);
        }

        list.appendChild(card);
      });

      groupWrap.appendChild(list);
      grid.appendChild(groupWrap);
    });
  }
};