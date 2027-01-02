/* ============================================================================
TUTORIAL & HELP CONTROLLER（初回チュートリアル・コーチマークツアー・ヘルプ導線）
   ============================================================================ */

const TutorialApp = {
  STORAGE_KEY: "othello_tutorial_done_v1",
  currentStep: 1, // 1: プロローグ, 2: 名前設定, 3: ログイン選択
  tourIndex: 0,
  isModalOpen: false,
  isTourActive: false,
  activeTourSteps: null,
  activeFeatureKey: null,
  repositionRaf: null,
  scrollTimer: null,

  FEATURE_GUIDES: {
    lab: {
      storageKey: "othello_feature_guide_lab_v1",
      tab: "lab",
      steps: [
        {
          selector: "#btn-lab-mode-kifu",
          title: "棋譜再生・保存タブ",
          body: "ようこそ検討室へ！ここでは対局の振り返りと局面研究ができます。まずは『棋譜再生・保存』モードから見てみましょう。",
          scrollTop: true,
          beforeShow() {
            if (typeof LabApp !== "undefined" && typeof LabApp.setLabMode === "function") {
              LabApp.setLabMode("kifu");
            }
          }
        },
        {
          selector: "#lab-kifu-io-area",
          title: "棋譜一覧・読み込み／コピー欄",
          body: "CPU戦や友達対戦が終わると棋譜が自動でここに保存されます。『f5d6c3...』形式の文字列をコピーして友達に送ったり、貼り付けて読み込むこともできます！",
          beforeShow() {
            if (typeof LabApp !== "undefined" && typeof LabApp.setLabMode === "function") {
              LabApp.setLabMode("kifu");
            }
          }
        },
        {
          selector: ".kifu-playback-card",
          title: "再生コントロール",
          body: "1手ずつ戻したり自動再生で振り返れます。気になる局面があったら『この局面を自由検討盤で開く』でそのまま研究に移れます！",
          beforeShow() {
            if (typeof LabApp !== "undefined" && typeof LabApp.setLabMode === "function") {
              LabApp.setLabMode("kifu");
            }
          }
        },
        {
          selector: "#btn-lab-mode-editor",
          title: "自由検討盤タブ",
          body: "続いて『自由検討盤』モードです！好きな石の配置を作って、いろんな局面を自由に研究できます。",
          scrollTop: true,
          beforeShow() {
            if (typeof LabApp !== "undefined" && typeof LabApp.setLabMode === "function") {
              LabApp.setLabMode("editor");
            }
          }
        },
        {
          selector: "#editor-edit-controls",
          title: "編集パレット",
          body: "編集モードで盤面をタップして石を自由に並べられます。『打って試す』に切り替えると、そこから実際に合法手を打って手順を確認できます！",
          beforeShow() {
            if (typeof LabApp !== "undefined") {
              if (typeof LabApp.setLabMode === "function") LabApp.setLabMode("editor");
              if (typeof LabApp.setEditorSubMode === "function") LabApp.setEditorSubMode("edit");
            }
          }
        },
        {
          selector: "#lab-editor-ai-card",
          title: "最善手チェック＆CPU対戦",
          body: "『最善手を調べる』でAIやBookの候補手を確認したり、『この局面からCPUと対戦』で苦手な終盤だけを練習することもできます！ぜひ活用してみてください！",
          beforeShow() {
            if (typeof LabApp !== "undefined" && typeof LabApp.setLabMode === "function") {
              LabApp.setLabMode("editor");
            }
          }
        }
      ]
    },
    achievements: {
      storageKey: "othello_feature_guide_achievements_v1",
      tab: "records",
      steps: [
        {
          selector: ".profile-hero-card",
          title: "プロフィールカードの称号＆連続日数",
          body: "実績を解除すると称号を装備でき、オンライン対戦で相手にも表示されます！",
          scrollTop: true
        },
        {
          selector: "#skin-selector-panel",
          title: "盤面＆石の着せ替えスキン",
          body: "木目調やサイバーネオンなど、盤面の見た目をいつでも着せ替えできます。実績を集めると限定スキンも解放されます！"
        },
        {
          selector: "#achievements-panel",
          title: "実績・バッジ一覧",
          body: "学習や対局を進めるだけで自動でトロフィーが貯まります。コンプリートを目指してみよう！"
        }
      ]
    },
    friend_chat: {
      storageKey: "othello_feature_guide_friend_chat_v1",
      steps: [
        {
          selector: "#friend-chat-messages",
          title: "フレンドチャット",
          body: "フレンドとリアルタイムでチャットできます！対戦の約束や感想戦に使ってみよう。"
        },
        {
          selector: "#friend-chat-head",
          title: "オンライン表示",
          body: "フレンド一覧の緑マークはオンライン中（今アプリを開いている）の合図です！"
        }
      ]
    }
  },

  TOUR_STEPS: [
    {
      selector: '[data-home-nav="lesson"]',
      title: "授業（STEP 1）",
      body: "まずはここから！翔太と輝明の会話と動かせる盤面で基本を学びます。"
    },
    {
      selector: '[data-home-nav="practice"]',
      title: "問題（STEP 2）",
      body: "授業で覚えた手筋を、実践問題や次の一手ドリルで定着させます。"
    },
    {
      selector: '[data-home-nav="play"]',
      title: "対戦（STEP 3）",
      body: "学んだことを球児との練習試合やCPU・友達対戦で試せます。"
    },
    {
      selector: ".home-resume-grid",
      title: "続きから再開カード",
      body: "次回からはここをタップするだけで、前回の続きからすぐ再開できます。"
    },
    {
      selector: "#btn-menu",
      title: "メニューボタン（左上 ☰）",
      body: "用語集・マイページ・設定・ヘルプはいつでもここから開けます！",
      scrollTop: true
    }
  ],

  init() {
    this.bindModalEvents();
    this.bindTourEvents();
    this.bindHelpEvents();
    this.bindFeatureAutoTriggers();

    if (!this.isDone()) {
      this.startFull();
    }
  },

  bindFeatureAutoTriggers() {
    const recordsTab = document.getElementById("tab-records");
    if (!recordsTab || recordsTab.__achGuideObserved) return;
    recordsTab.__achGuideObserved = true;

    const triggerIfActive = () => {
      if (!recordsTab.classList.contains("active")) return;
      if (this.isFeatureGuideDone("achievements")) return;
      setTimeout(() => {
        if (recordsTab.classList.contains("active")) {
          this.startFeatureGuide("achievements", false);
        }
      }, 120);
    };

    if (typeof MutationObserver !== "undefined") {
      const observer = new MutationObserver(() => {
        triggerIfActive();
      });
      observer.observe(recordsTab, { attributes: true, attributeFilter: ["class"] });
    }

    triggerIfActive();
  },

  /* ---------- 完了フラグ管理 ---------- */
  isDone() {
    try {
      return localStorage.getItem(this.STORAGE_KEY) === "1";
    } catch (e) {
      return false;
    }
  },

  markDone() {
    try {
      localStorage.setItem(this.STORAGE_KEY, "1");
    } catch (e) {
      // 保存不可環境でもそのまま継続
    }
  },

  /* ---------- 起動エントリ ---------- */
  startFull() {
    this.stopTour(false);
    if (typeof DrawerUI !== "undefined") DrawerUI.close();
    if (typeof GlossaryUI !== "undefined") GlossaryUI.close();

    this.currentStep = 1;
    this.openModal();
    this.renderModalStep();
  },

  getActiveTourSteps() {
    return Array.isArray(this.activeTourSteps) && this.activeTourSteps.length > 0
      ? this.activeTourSteps
      : this.TOUR_STEPS;
  },

  isFeatureGuideDone(featureKey) {
    const guide = this.FEATURE_GUIDES[featureKey];
    if (!guide || !guide.storageKey) return true;
    try {
      return localStorage.getItem(guide.storageKey) === "1";
    } catch (e) {
      return false;
    }
  },

  markFeatureGuideDone(featureKey) {
    const guide = this.FEATURE_GUIDES[featureKey];
    if (!guide || !guide.storageKey) return;
    try {
      localStorage.setItem(guide.storageKey, "1");
    } catch (e) {
      // 保存不可環境でもそのまま継続
    }
  },

  openTourUI(steps, featureKey = null) {
    if (!Array.isArray(steps) || steps.length === 0) return;
    this.closeModal();
    if (typeof DrawerUI !== "undefined") DrawerUI.close();
    if (typeof GlossaryUI !== "undefined") GlossaryUI.close();

    this.activeTourSteps = steps;
    this.activeFeatureKey = featureKey;
    this.isTourActive = true;
    this.tourIndex = 0;

    const backdrop = document.getElementById("tutorial-tour-backdrop");
    const spotlight = document.getElementById("tutorial-spotlight");
    const popover = document.getElementById("tutorial-popover");
    if (backdrop) {
      backdrop.classList.add("is-open");
      backdrop.setAttribute("aria-hidden", "false");
    }
    if (spotlight) {
      spotlight.classList.add("is-open");
      spotlight.setAttribute("aria-hidden", "false");
    }
    if (popover) {
      popover.classList.add("is-open");
      popover.setAttribute("aria-hidden", "false");
    }

    this.showTourStep(0);
  },

  startTour() {
    if (typeof switchTab === "function") {
      switchTab("home");
    }
    this.openTourUI(this.TOUR_STEPS, null);
  },

  // 新機能ごとの初回訪問ミニガイド（force=true でヘルプ等から再表示）
  startFeatureGuide(featureKey, force = false) {
    const guide = this.FEATURE_GUIDES[featureKey];
    if (!guide || !Array.isArray(guide.steps) || guide.steps.length === 0) return;
    if (!force && this.isFeatureGuideDone(featureKey)) return;
    if (!force && (this.isModalOpen || this.isTourActive)) return;

    if (guide.tab && typeof switchTab === "function") {
      const isAlreadyOnTab = typeof currentActiveTab !== "undefined" && currentActiveTab === guide.tab;
      if (!isAlreadyOnTab) {
        switchTab(guide.tab);
      }
    }

    this.openTourUI(guide.steps, featureKey);
  },

  finishActiveTour() {
    if (this.activeFeatureKey) {
      this.stopTour(true);
    } else {
      this.finishAll();
    }
  },

  finishAll() {
    this.markDone();
    this.closeModal();
    this.stopTour(false);
  },

  /* ---------- モーダル制御（ステップ1〜3） ---------- */
  openModal() {
    const overlay = document.getElementById("tutorial-modal");
    if (!overlay) return;
    this.isModalOpen = true;
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("tutorial-modal-open");
  },

  closeModal() {
    const overlay = document.getElementById("tutorial-modal");
    if (!overlay) return;
    this.isModalOpen = false;
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("tutorial-modal-open");
  },

  bindModalEvents() {
    const skipBtn = document.getElementById("btn-tutorial-skip");
    const prevBtn = document.getElementById("btn-tutorial-prev");
    const nextBtn = document.getElementById("btn-tutorial-next");
    const nameInput = document.getElementById("tutorial-name-input");
    const googleBtn = document.getElementById("btn-tutorial-google");
    const guestBtn = document.getElementById("btn-tutorial-guest");
    const localBtn = document.getElementById("btn-tutorial-local");

    if (skipBtn) {
      skipBtn.addEventListener("click", () => this.finishAll());
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (this.currentStep > 1) {
          this.currentStep -= 1;
          this.renderModalStep();
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => this.handleModalNext());
    }

    if (nameInput) {
      nameInput.addEventListener("input", () => this.handleTutorialNameInput());
      nameInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.handleModalNext();
        }
      });
    }

    if (googleBtn) {
      googleBtn.addEventListener("click", () => this.handleGoogleLogin());
    }

    if (guestBtn) {
      guestBtn.addEventListener("click", () => this.handleGuestLogin());
    }

    if (localBtn) {
      localBtn.addEventListener("click", () => {
        this.startTour();
      });
    }

    document.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        if (this.isTourActive) {
          this.finishActiveTour();
        } else if (this.isModalOpen) {
          this.finishAll();
        }
      }
    });
  },

  renderModalStep() {
    const stepBadge = document.getElementById("tutorial-step-badge");
    const titleEl = document.getElementById("tutorial-modal-title");
    const prevBtn = document.getElementById("btn-tutorial-prev");
    const nextBtn = document.getElementById("btn-tutorial-next");

    const titles = {
      1: "ようこそ！オセロ塾へ",
      2: "プレイヤー名を決めよう",
      3: "データの保存・引き継ぎ"
    };

    if (stepBadge) stepBadge.textContent = `STEP ${this.currentStep} / 4`;
    if (titleEl) titleEl.textContent = titles[this.currentStep] || "はじめてのガイド";

    [1, 2, 3].forEach(num => {
      const pane = document.getElementById(`tutorial-step-${num}`);
      if (pane) pane.style.display = this.currentStep === num ? "block" : "none";
    });

    if (prevBtn) {
      prevBtn.style.visibility = this.currentStep > 1 ? "visible" : "hidden";
    }

    if (this.currentStep === 2) {
      this.syncTutorialNameField();
    } else if (this.currentStep === 3) {
      this.renderAuthStep();
    }

    if (nextBtn) {
      if (this.currentStep === 1) {
        nextBtn.style.display = "inline-flex";
        nextBtn.textContent = "次へ →";
        nextBtn.disabled = false;
      } else if (this.currentStep === 2) {
        nextBtn.style.display = "inline-flex";
        nextBtn.textContent = "次へ →";
        this.updateNameNextButtonState();
      } else if (this.currentStep === 3) {
        const isLoggedIn = typeof CloudSync !== "undefined" && CloudSync.isLoggedIn();
        const isAvailable = typeof CloudSync !== "undefined" && CloudSync.isAvailable();
        nextBtn.style.display = "inline-flex";
        nextBtn.textContent = (isLoggedIn || !isAvailable) ? "使い方ツアーへ →" : "スキップしてツアーへ →";
        nextBtn.disabled = false;
      }
    }

    const bodyEl = document.getElementById("tutorial-modal-body");
    if (bodyEl) bodyEl.scrollTop = 0;
  },

  handleModalNext() {
    if (this.currentStep === 1) {
      this.currentStep = 2;
      this.renderModalStep();
      return;
    }

    if (this.currentStep === 2) {
      if (!this.validateAndSaveTutorialName()) return;
      this.currentStep = 3;
      this.renderModalStep();
      return;
    }

    if (this.currentStep === 3) {
      this.startTour();
    }
  },

  /* ---------- ステップ2：名前設定（ProfileApp連動） ---------- */
  syncTutorialNameField() {
    const inputEl = document.getElementById("tutorial-name-input");
    const countEl = document.getElementById("tutorial-name-count");
    const errEl = document.getElementById("tutorial-name-error");
    if (!inputEl) return;

    const currentRaw = (typeof ProfileApp !== "undefined" && typeof ProfileApp.getRawName === "function")
      ? ProfileApp.getRawName()
      : "";
    inputEl.value = currentRaw;
    inputEl.classList.remove("is-error");
    if (countEl) countEl.textContent = `${currentRaw.length} / 12文字`;
    if (errEl) {
      errEl.textContent = "";
      errEl.style.display = "none";
    }
    this.updateNameNextButtonState();
  },

  handleTutorialNameInput() {
    const inputEl = document.getElementById("tutorial-name-input");
    const countEl = document.getElementById("tutorial-name-count");
    const errEl = document.getElementById("tutorial-name-error");
    if (!inputEl) return;

    const sanitized = (typeof ProfileApp !== "undefined" && typeof ProfileApp.sanitizeName === "function")
      ? ProfileApp.sanitizeName(inputEl.value)
      : String(inputEl.value || "").trim().slice(0, 12);

    if (countEl) countEl.textContent = `${sanitized.length} / 12文字`;

    const isNg = typeof isNgPlayerName === "function" && isNgPlayerName(sanitized);
    if (isNg) {
      inputEl.classList.add("is-error");
      if (errEl) {
        errEl.textContent = "この名前は使用できません";
        errEl.style.display = "block";
      }
    } else {
      inputEl.classList.remove("is-error");
      if (errEl) {
        errEl.textContent = "";
        errEl.style.display = "none";
      }
      if (typeof ProfileApp !== "undefined" && typeof ProfileApp.handleNameInput === "function") {
        ProfileApp.handleNameInput(sanitized, null);
      }
    }

    this.updateNameNextButtonState();
  },

  updateNameNextButtonState() {
    const nextBtn = document.getElementById("btn-tutorial-next");
    const inputEl = document.getElementById("tutorial-name-input");
    if (!nextBtn || !inputEl) return;
    const isNg = typeof isNgPlayerName === "function" && isNgPlayerName(inputEl.value);
    nextBtn.disabled = isNg;
  },

  validateAndSaveTutorialName() {
    const inputEl = document.getElementById("tutorial-name-input");
    const errEl = document.getElementById("tutorial-name-error");
    if (!inputEl) return true;

    const sanitized = (typeof ProfileApp !== "undefined" && typeof ProfileApp.sanitizeName === "function")
      ? ProfileApp.sanitizeName(inputEl.value)
      : String(inputEl.value || "").trim().slice(0, 12);

    if (typeof isNgPlayerName === "function" && isNgPlayerName(sanitized)) {
      inputEl.classList.add("is-error");
      if (errEl) {
        errEl.textContent = "この名前は使用できません";
        errEl.style.display = "block";
      }
      return false;
    }

    if (typeof ProfileApp !== "undefined" && typeof ProfileApp.handleNameInput === "function") {
      ProfileApp.handleNameInput(sanitized, null);
    }
    return true;
  },

  /* ---------- ステップ3：ログイン／ゲスト選択 ---------- */
  setAuthMessage(text = "", type = "") {
    const msgEl = document.getElementById("tutorial-auth-msg");
    if (!msgEl) return;
    if (!text) {
      msgEl.style.display = "none";
      msgEl.textContent = "";
      msgEl.className = "status-box";
      return;
    }
    msgEl.style.display = "block";
    msgEl.textContent = text;
    msgEl.className = "status-box" + (type ? " " + type : "");
  },

  renderAuthStep() {
    const actionsBox = document.getElementById("tutorial-auth-actions");
    const statusBox = document.getElementById("tutorial-auth-status");
    const googleBtn = document.getElementById("btn-tutorial-google");
    const guestBtn = document.getElementById("btn-tutorial-guest");
    const localBtn = document.getElementById("btn-tutorial-local");

    this.setAuthMessage("");

    const hasCloud = typeof CloudSync !== "undefined";
    const isAvailable = hasCloud && CloudSync.isAvailable();
    const isLoggedIn = hasCloud && CloudSync.isLoggedIn();

    if (isLoggedIn) {
      const info = typeof CloudSync.getProviderInfo === "function"
        ? CloudSync.getProviderInfo(CloudSync.user)
        : { label: "ログイン済み", meta: "クラウド同期が有効です" };
      if (actionsBox) actionsBox.style.display = "none";
      if (statusBox) {
        statusBox.style.display = "block";
        statusBox.className = "status-box ok";
        statusBox.textContent = `すでにログイン済みです（${info.label}）。学習データはこのアカウントに自動同期されます。「使い方ツアーへ →」を押して進みましょう。`;
      }
      return;
    }

    if (!isAvailable) {
      if (actionsBox) actionsBox.style.display = "none";
      if (statusBox) {
        statusBox.style.display = "block";
        statusBox.className = "status-box warn";
        statusBox.textContent = "現在はオフラインまたはローカル環境のため、データはこの端末に自動保存されます。オンライン環境（GitHub Pages等）ならあとからマイページでクラウド同期できます。";
      }
      return;
    }

    if (statusBox) statusBox.style.display = "none";
    if (actionsBox) actionsBox.style.display = "flex";
    const busy = Boolean(CloudSync.isBusy);
    if (googleBtn) googleBtn.disabled = busy;
    if (guestBtn) guestBtn.disabled = busy;
    if (localBtn) localBtn.disabled = busy;
  },

  async handleGoogleLogin() {
    if (typeof CloudSync === "undefined" || !CloudSync.isAvailable()) {
      this.renderAuthStep();
      return;
    }
    this.setAuthMessage("Googleアカウントでログインしています…", "");
    this.setAuthButtonsDisabled(true);
    try {
      await CloudSync.loginWithGoogle();
      if (CloudSync.isLoggedIn()) {
        this.setAuthMessage("Googleアカウントでログインしました！使い方ツアーへ進みます。", "ok");
        setTimeout(() => {
          if (this.isModalOpen && this.currentStep === 3) {
            this.startTour();
          }
        }, 550);
      } else {
        this.setAuthMessage("ログインが完了しませんでした。もう一度試すか、ゲスト・ローカル保存で進めます。", "warn");
        this.setAuthButtonsDisabled(false);
      }
    } catch (e) {
      this.setAuthMessage("ログインに失敗しました。ゲストまたはローカル保存で進めます。", "ng");
      this.setAuthButtonsDisabled(false);
    }
  },

  async handleGuestLogin() {
    if (typeof CloudSync === "undefined" || !CloudSync.isAvailable()) {
      this.startTour();
      return;
    }
    this.setAuthMessage("ゲストとして開始しています…", "");
    this.setAuthButtonsDisabled(true);
    try {
      await CloudSync.loginAsGuest();
      if (CloudSync.isLoggedIn()) {
        this.setAuthMessage("ゲストとして開始しました！あとからマイページでGoogleやメールへ引き継げます。", "ok");
        setTimeout(() => {
          if (this.isModalOpen && this.currentStep === 3) {
            this.startTour();
          }
        }, 550);
      } else {
        this.setAuthMessage("ゲストログインに失敗しました。ローカル保存のまま進むこともできます。", "warn");
        this.setAuthButtonsDisabled(false);
      }
    } catch (e) {
      this.setAuthMessage("ゲストログインに失敗しました。ローカル保存のまま進むこともできます。", "ng");
      this.setAuthButtonsDisabled(false);
    }
  },

  setAuthButtonsDisabled(disabled) {
    ["btn-tutorial-google", "btn-tutorial-guest", "btn-tutorial-local"].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.disabled = Boolean(disabled);
    });
  },

  /* ---------- ステップ4：ちっちゃなポップアップツアー（コーチマーク） ---------- */
  bindTourEvents() {
    const prevBtn = document.getElementById("btn-tour-prev");
    const nextBtn = document.getElementById("btn-tour-next");
    const skipBtn = document.getElementById("btn-tour-skip");
    const backdrop = document.getElementById("tutorial-tour-backdrop");

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (this.tourIndex > 0) {
          this.showTourStep(this.tourIndex - 1);
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        const steps = this.getActiveTourSteps();
        if (this.tourIndex < steps.length - 1) {
          this.showTourStep(this.tourIndex + 1);
        } else {
          this.finishActiveTour();
        }
      });
    }

    if (skipBtn) {
      skipBtn.addEventListener("click", () => this.finishActiveTour());
    }

    if (backdrop) {
      backdrop.addEventListener("click", () => {
        // 背景タップで誤終了しないよう、位置だけ再調整
        this.scheduleReposition();
      });
    }

    window.addEventListener("resize", () => {
      if (this.isTourActive) this.scheduleReposition();
    });
    window.addEventListener("scroll", () => {
      if (this.isTourActive) this.scheduleReposition();
    }, { passive: true });
  },

  stopTour(saveFlag = true) {
    const finishedFeatureKey = this.activeFeatureKey;
    this.isTourActive = false;
    this.activeTourSteps = null;
    this.activeFeatureKey = null;
    if (this.repositionRaf) {
      cancelAnimationFrame(this.repositionRaf);
      this.repositionRaf = null;
    }
    if (this.scrollTimer) {
      clearTimeout(this.scrollTimer);
      this.scrollTimer = null;
    }

    const backdrop = document.getElementById("tutorial-tour-backdrop");
    const spotlight = document.getElementById("tutorial-spotlight");
    const popover = document.getElementById("tutorial-popover");
    if (backdrop) {
      backdrop.classList.remove("is-open");
      backdrop.setAttribute("aria-hidden", "true");
    }
    if (spotlight) {
      spotlight.classList.remove("is-open");
      spotlight.setAttribute("aria-hidden", "true");
    }
    if (popover) {
      popover.classList.remove("is-open");
      popover.setAttribute("aria-hidden", "true");
    }
    if (saveFlag) {
      if (finishedFeatureKey) {
        this.markFeatureGuideDone(finishedFeatureKey);
      } else {
        this.markDone();
      }
    }
  },

  showTourStep(index) {
    if (!this.isTourActive) return;
    const steps = this.getActiveTourSteps();
    if (steps.length === 0) return;
    const clamped = Math.max(0, Math.min(index, steps.length - 1));
    this.tourIndex = clamped;
    const step = steps[clamped];
    if (!step) return;

    if (typeof step.beforeShow === "function") {
      step.beforeShow();
    }

    const countEl = document.getElementById("tour-step-count");
    const titleEl = document.getElementById("tour-title");
    const bodyEl = document.getElementById("tour-body");
    const prevBtn = document.getElementById("btn-tour-prev");
    const nextBtn = document.getElementById("btn-tour-next");

    if (countEl) countEl.textContent = `${clamped + 1} / ${steps.length}`;
    if (titleEl) titleEl.textContent = step.title;
    if (bodyEl) bodyEl.textContent = step.body;
    if (prevBtn) prevBtn.disabled = clamped === 0;
    if (nextBtn) nextBtn.textContent = clamped === steps.length - 1 ? "終了" : "次へ →";

    const target = document.querySelector(step.selector);
    if (target) {
      if (step.scrollTop) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        try {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
        } catch (e) {
          target.scrollIntoView();
        }
      }
    }

    // スクロール直後と完了後の両方で位置合わせ
    this.positionTourElements();
    if (this.scrollTimer) clearTimeout(this.scrollTimer);
    this.scrollTimer = setTimeout(() => {
      this.positionTourElements();
    }, 320);
  },

  scheduleReposition() {
    if (this.repositionRaf) cancelAnimationFrame(this.repositionRaf);
    this.repositionRaf = requestAnimationFrame(() => {
      this.repositionRaf = null;
      this.positionTourElements();
    });
  },

  positionTourElements() {
    if (!this.isTourActive) return;
    const steps = this.getActiveTourSteps();
    const step = steps[this.tourIndex];
    const target = step ? document.querySelector(step.selector) : null;
    const spotlight = document.getElementById("tutorial-spotlight");
    const popover = document.getElementById("tutorial-popover");
    const arrow = document.getElementById("tutorial-popover-arrow");
    if (!spotlight || !popover) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 6;
    const margin = 12;

    if (!target) {
      spotlight.style.width = "0px";
      spotlight.style.height = "0px";
      popover.style.left = `${Math.max(margin, (vw - popover.offsetWidth) / 2)}px`;
      popover.style.top = `${Math.max(margin, (vh - popover.offsetHeight) / 2)}px`;
      popover.classList.remove("is-above", "is-below");
      return;
    }

    const rect = target.getBoundingClientRect();
    const spotLeft = Math.max(4, rect.left - pad);
    const spotTop = Math.max(4, rect.top - pad);
    const spotWidth = Math.min(vw - spotLeft - 4, rect.width + pad * 2);
    const spotHeight = Math.min(vh - spotTop - 4, rect.height + pad * 2);

    spotlight.style.left = `${spotLeft}px`;
    spotlight.style.top = `${spotTop}px`;
    spotlight.style.width = `${Math.max(0, spotWidth)}px`;
    spotlight.style.height = `${Math.max(0, spotHeight)}px`;

    // ポップアップサイズ計測
    const popW = popover.offsetWidth || Math.min(320, vw - margin * 2);
    const popH = popover.offsetHeight || 150;
    const gap = 12;

    const spaceBelow = vh - (rect.bottom + gap);
    const spaceAbove = rect.top - gap;
    let placeBelow = spaceBelow >= popH || spaceBelow >= spaceAbove;

    let topPos = placeBelow ? (rect.bottom + gap) : (rect.top - popH - gap);
    if (topPos + popH > vh - margin) {
      topPos = vh - popH - margin;
    }
    if (topPos < margin) {
      topPos = margin;
    }

    const targetCenterX = rect.left + rect.width / 2;
    let leftPos = targetCenterX - popW / 2;
    if (leftPos < margin) leftPos = margin;
    if (leftPos + popW > vw - margin) leftPos = vw - popW - margin;

    popover.style.left = `${Math.round(leftPos)}px`;
    popover.style.top = `${Math.round(topPos)}px`;
    popover.classList.toggle("is-below", placeBelow);
    popover.classList.toggle("is-above", !placeBelow);

    if (arrow) {
      const arrowLeft = Math.max(18, Math.min(popW - 18, targetCenterX - leftPos));
      arrow.style.left = `${Math.round(arrowLeft)}px`;
    }
  },

  /* ---------- ヘルプ画面ボタン連動 ---------- */
  bindHelpEvents() {
    const replayFullBtn = document.getElementById("btn-help-replay-full");
    const replayTourBtn = document.getElementById("btn-help-replay-tour");
    const pwaBtn = document.getElementById("btn-help-pwa-guide");
    const labGuideBtn = document.getElementById("btn-help-lab-guide");
    const achGuideBtn = document.getElementById("btn-help-achievements-guide");

    if (replayFullBtn) {
      replayFullBtn.addEventListener("click", () => this.startFull());
    }
    if (replayTourBtn) {
      replayTourBtn.addEventListener("click", () => this.startTour());
    }
    if (pwaBtn) {
      pwaBtn.addEventListener("click", () => {
        if (typeof PwaGuideUI !== "undefined" && typeof PwaGuideUI.open === "function") {
          PwaGuideUI.open();
        }
      });
    }
    if (labGuideBtn) {
      labGuideBtn.addEventListener("click", () => {
        this.startFeatureGuide("lab", true);
      });
    }
    if (achGuideBtn) {
      achGuideBtn.addEventListener("click", () => {
        this.startFeatureGuide("achievements", true);
      });
    }
  }
};