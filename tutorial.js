/* ============================================================================
TUTORIAL & HELP CONTROLLER（初回チュートリアル・コーチマークツアー・ヘルプ導線）
   ============================================================================ */

const TutorialApp = {
  STORAGE_KEY: "othello_tutorial_done_v1",
  currentStep: 1, // 1: プロローグ, 2: 名前設定, 3: ログイン選択
  tourIndex: 0,
  isModalOpen: false,
  isTourActive: false,
  repositionRaf: null,
  scrollTimer: null,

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

    if (!this.isDone()) {
      this.startFull();
    }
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

  startTour() {
    this.closeModal();
    if (typeof DrawerUI !== "undefined") DrawerUI.close();
    if (typeof GlossaryUI !== "undefined") GlossaryUI.close();

    if (typeof switchTab === "function") {
      switchTab("home");
    }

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
        if (this.isModalOpen || this.isTourActive) {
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
        if (this.tourIndex < this.TOUR_STEPS.length - 1) {
          this.showTourStep(this.tourIndex + 1);
        } else {
          this.finishAll();
        }
      });
    }

    if (skipBtn) {
      skipBtn.addEventListener("click", () => this.finishAll());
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
    this.isTourActive = false;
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
      this.markDone();
    }
  },

  showTourStep(index) {
    if (!this.isTourActive) return;
    const clamped = Math.max(0, Math.min(index, this.TOUR_STEPS.length - 1));
    this.tourIndex = clamped;
    const step = this.TOUR_STEPS[clamped];
    if (!step) return;

    const countEl = document.getElementById("tour-step-count");
    const titleEl = document.getElementById("tour-title");
    const bodyEl = document.getElementById("tour-body");
    const prevBtn = document.getElementById("btn-tour-prev");
    const nextBtn = document.getElementById("btn-tour-next");

    if (countEl) countEl.textContent = `${clamped + 1} / ${this.TOUR_STEPS.length}`;
    if (titleEl) titleEl.textContent = step.title;
    if (bodyEl) bodyEl.textContent = step.body;
    if (prevBtn) prevBtn.disabled = clamped === 0;
    if (nextBtn) nextBtn.textContent = clamped === this.TOUR_STEPS.length - 1 ? "終了" : "次へ →";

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
    const step = this.TOUR_STEPS[this.tourIndex];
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
  }
};