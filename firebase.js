/* ============================================================================
6. FIREBASE AUTH & CLOUD SYNC LAYER（オフライン完全互換・3方式認証・自動同期）
   ============================================================================ */

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAaayScvr4TQtHTuUkhcbBlXLqhxvPoeG8",
  authDomain: "othello-study-app.firebaseapp.com",
  projectId: "othello-study-app",
  storageBucket: "othello-study-app.firebasestorage.app",
  messagingSenderId: "1066689600993",
  appId: "1:1066689600993:web:7eb795e297190affaac6a0"
};

const CloudSync = {
  FRIEND_CODE_CHARS: "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
  FRIEND_CODE_LEN: 8,
  DEBOUNCE_MS: 800,

  app: null,
  auth: null,
  db: null,
  user: null,
  friendCode: "",
  initialized: false,
  sdkReady: false,
  isBusy: false,
  isApplyingCloud: false,
  syncState: "offline", // "offline" | "idle" | "syncing" | "saving" | "synced" | "error"
  saveTimer: null,
  copyMsgTimer: null,

  /* ---------- 環境・オンライン判定 ---------- */
  isFileProtocol() {
    try {
      return typeof window !== "undefined" && window.location && window.location.protocol === "file:";
    } catch (e) {
      return true;
    }
  },

  isOnline() {
    try {
      return typeof navigator === "undefined" || navigator.onLine !== false;
    } catch (e) {
      return false;
    }
  },

  hasFirebaseSdk() {
    try {
      return (
        typeof firebase !== "undefined" &&
        firebase &&
        typeof firebase.initializeApp === "function" &&
        typeof firebase.auth === "function" &&
        typeof firebase.firestore === "function"
      );
    } catch (e) {
      return false;
    }
  },

  isAvailable() {
    return !this.isFileProtocol() && this.isOnline() && this.sdkReady && Boolean(this.auth && this.db);
  },

  isLoggedIn() {
    return Boolean(this.user && this.isAvailable());
  },

  /* ---------- 初期化 ---------- */
  init() {
    if (this.initialized) return;
    this.initialized = true;

    this.bindUIEvents();

    window.addEventListener("online", () => {
      if (!this.sdkReady && !this.isFileProtocol() && this.hasFirebaseSdk()) {
        this.initFirebaseSdk();
      }
      if (this.user && this.isAvailable()) {
        this.setSyncState("syncing");
        this.syncOnSignIn(this.user);
      } else {
        this.renderUI();
      }
    });

    window.addEventListener("offline", () => {
      this.clearSaveTimer();
      this.setSyncState("offline");
      this.renderUI();
    });

    if (this.isFileProtocol() || !this.hasFirebaseSdk()) {
      this.sdkReady = false;
      this.setSyncState("offline");
      this.renderUI();
      return;
    }

    this.initFirebaseSdk();
    this.renderUI();
  },

  initFirebaseSdk() {
    if (this.sdkReady) return true;
    if (this.isFileProtocol() || !this.hasFirebaseSdk()) return false;

    try {
      if (Array.isArray(firebase.apps) && firebase.apps.length > 0) {
        this.app = firebase.app();
      } else {
        this.app = firebase.initializeApp(FIREBASE_CONFIG);
      }
      this.auth = firebase.auth();
      this.db = firebase.firestore();
      this.sdkReady = true;

      // リダイレクトログイン後の結果・エラー回収（失敗しても握りつぶさず案内）
      try {
        this.auth.getRedirectResult().catch(err => {
          if (err) {
            this.setMessage(this.formatAuthError(err), "ng");
          }
        });
      } catch (e) {
        // 非対応環境では無視
      }

      this.auth.onAuthStateChanged(user => {
        this.handleAuthStateChanged(user);
      });

      return true;
    } catch (err) {
      this.sdkReady = false;
      this.app = null;
      this.auth = null;
      this.db = null;
      this.setSyncState("offline");
      return false;
    }
  },

  /* ---------- UIイベント登録 ---------- */
  bindUIEvents() {
    const btnGoogle = document.getElementById("btn-cloud-google");
    const btnEmailLogin = document.getElementById("btn-cloud-email-login");
    const btnEmailRegister = document.getElementById("btn-cloud-email-register");
    const btnGuest = document.getElementById("btn-cloud-guest");
    const btnLogout = document.getElementById("btn-cloud-logout");
    const btnCopyCode = document.getElementById("btn-cloud-copy-code");
    const btnLinkGoogle = document.getElementById("btn-cloud-link-google");
    const btnLinkEmail = document.getElementById("btn-cloud-link-email");
    const pwInput = document.getElementById("cloud-password-input");
    const linkPwInput = document.getElementById("cloud-link-password");

    if (btnGoogle) btnGoogle.addEventListener("click", () => this.loginWithGoogle());
    if (btnEmailLogin) btnEmailLogin.addEventListener("click", () => this.loginWithEmail());
    if (btnEmailRegister) btnEmailRegister.addEventListener("click", () => this.registerWithEmail());
    if (btnGuest) btnGuest.addEventListener("click", () => this.loginAsGuest());
    if (btnLogout) btnLogout.addEventListener("click", () => this.logout());
    if (btnCopyCode) btnCopyCode.addEventListener("click", () => this.copyFriendCode());
    if (btnLinkGoogle) btnLinkGoogle.addEventListener("click", () => this.linkGuestWithGoogle());
    if (btnLinkEmail) btnLinkEmail.addEventListener("click", () => this.linkGuestWithEmail());

    if (pwInput) {
      pwInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.loginWithEmail();
        }
      });
    }
    if (linkPwInput) {
      linkPwInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.linkGuestWithEmail();
        }
      });
    }
  },

  /* ---------- フレンドコード生成・検証 ---------- */
  generateFriendCode() {
    const chars = this.FRIEND_CODE_CHARS;
    const len = this.FRIEND_CODE_LEN;
    let code = "";
    try {
      if (typeof crypto !== "undefined" && crypto && typeof crypto.getRandomValues === "function") {
        const buf = new Uint32Array(len);
        crypto.getRandomValues(buf);
        for (let i = 0; i < len; i++) {
          code += chars[buf[i] % chars.length];
        }
        return code;
      }
    } catch (e) {
      // Math.random へフォールバック
    }
    for (let i = 0; i < len; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  },

  isValidFriendCode(code) {
    return typeof code === "string" && /^[A-HJ-NP-Z2-9]{8}$/.test(code);
  },

  /* ---------- 認証アクション ---------- */
  async loginWithGoogle() {
    if (!this.isAvailable() || this.isBusy) return;
    this.setBusy(true);
    this.setMessage("Googleアカウントでログインしています…", "");

    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      await this.auth.signInWithPopup(provider);
      this.setMessage("Googleアカウントでログインしました。", "ok");
    } catch (err) {
      const code = err && err.code ? err.code : "";
      if (
        code === "auth/popup-blocked" ||
        code === "auth/operation-not-supported-in-this-environment" ||
        code === "auth/cancelled-popup-request"
      ) {
        try {
          const provider = new firebase.auth.GoogleAuthProvider();
          this.setMessage("リダイレクト方式でGoogleログイン画面へ移動します…", "");
          await this.auth.signInWithRedirect(provider);
          return;
        } catch (redirErr) {
          this.setMessage(this.formatAuthError(redirErr), "ng");
        }
      } else {
        this.setMessage(this.formatAuthError(err), "ng");
      }
    } finally {
      this.setBusy(false);
    }
  },

  validateEmailPassword(email, password) {
    const trimmedEmail = String(email || "").trim();
    const rawPw = String(password || "");
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return { ok: false, message: "正しいメールアドレスを入力してください。" };
    }
    if (rawPw.length < 6) {
      return { ok: false, message: "パスワードは6文字以上で入力してください。" };
    }
    return { ok: true, email: trimmedEmail, password: rawPw };
  },

  async loginWithEmail() {
    if (!this.isAvailable() || this.isBusy) return;
    const emailEl = document.getElementById("cloud-email-input");
    const pwEl = document.getElementById("cloud-password-input");
    const check = this.validateEmailPassword(emailEl ? emailEl.value : "", pwEl ? pwEl.value : "");
    if (!check.ok) {
      this.setMessage(check.message, "warn");
      return;
    }

    this.setBusy(true);
    this.setMessage("メールアドレスでログインしています…", "");
    try {
      await this.auth.signInWithEmailAndPassword(check.email, check.password);
      if (pwEl) pwEl.value = "";
      this.setMessage("ログインしました。", "ok");
    } catch (err) {
      this.setMessage(this.formatAuthError(err), "ng");
    } finally {
      this.setBusy(false);
    }
  },

  async registerWithEmail() {
    if (!this.isAvailable() || this.isBusy) return;
    const emailEl = document.getElementById("cloud-email-input");
    const pwEl = document.getElementById("cloud-password-input");
    const check = this.validateEmailPassword(emailEl ? emailEl.value : "", pwEl ? pwEl.value : "");
    if (!check.ok) {
      this.setMessage(check.message, "warn");
      return;
    }

    this.setBusy(true);
    this.setMessage("アカウントを新規登録しています…", "");
    try {
      await this.auth.createUserWithEmailAndPassword(check.email, check.password);
      if (pwEl) pwEl.value = "";
      this.setMessage("アカウントを新規登録してログインしました。", "ok");
    } catch (err) {
      this.setMessage(this.formatAuthError(err), "ng");
    } finally {
      this.setBusy(false);
    }
  },

  async loginAsGuest() {
    if (!this.isAvailable() || this.isBusy) return;
    this.setBusy(true);
    this.setMessage("ゲストとしてクラウド同期を開始しています…", "");
    try {
      await this.auth.signInAnonymously();
      this.setMessage("ゲストとしてログインしました。後からGoogleやメールへ引き継げます。", "ok");
    } catch (err) {
      this.setMessage(this.formatAuthError(err), "ng");
    } finally {
      this.setBusy(false);
    }
  },

  async linkGuestWithGoogle() {
    if (!this.isAvailable() || !this.user || !this.user.isAnonymous || this.isBusy) return;
    this.setBusy(true);
    this.setMessage("Googleアカウントへ連携しています…", "");

    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      await this.user.linkWithPopup(provider);
      this.user = this.auth.currentUser;
      this.setMessage("Googleアカウントへの引き継ぎ連携が完了しました！", "ok");
      this.renderUI();
    } catch (err) {
      const code = err && err.code ? err.code : "";
      if (
        code === "auth/popup-blocked" ||
        code === "auth/operation-not-supported-in-this-environment" ||
        code === "auth/cancelled-popup-request"
      ) {
        try {
          const provider = new firebase.auth.GoogleAuthProvider();
          this.setMessage("リダイレクト方式でGoogle連携画面へ移動します…", "");
          await this.user.linkWithRedirect(provider);
          return;
        } catch (redirErr) {
          this.setMessage(this.formatAuthError(redirErr), "ng");
        }
      } else {
        this.setMessage(this.formatAuthError(err), "ng");
      }
    } finally {
      this.setBusy(false);
    }
  },

  async linkGuestWithEmail() {
    if (!this.isAvailable() || !this.user || !this.user.isAnonymous || this.isBusy) return;
    const emailEl = document.getElementById("cloud-link-email");
    const pwEl = document.getElementById("cloud-link-password");
    const check = this.validateEmailPassword(emailEl ? emailEl.value : "", pwEl ? pwEl.value : "");
    if (!check.ok) {
      this.setMessage(check.message, "warn");
      return;
    }

    this.setBusy(true);
    this.setMessage("メールアドレスへ連携しています…", "");
    try {
      const cred = firebase.auth.EmailAuthProvider.credential(check.email, check.password);
      await this.user.linkWithCredential(cred);
      this.user = this.auth.currentUser;
      if (pwEl) pwEl.value = "";
      this.setMessage("メールアドレスへの引き継ぎ連携が完了しました！", "ok");
      this.renderUI();
    } catch (err) {
      this.setMessage(this.formatAuthError(err), "ng");
    } finally {
      this.setBusy(false);
    }
  },

  async logout() {
    if (!this.auth || !this.user || this.isBusy) return;
    this.setBusy(true);
    try {
      // 未送信の変更があればログアウト前に保存を試みる
      if (this.saveTimer && this.isAvailable()) {
        this.clearSaveTimer();
        await this.saveNow();
      }
      await this.auth.signOut();
      this.friendCode = "";
      this.setMessage("ログアウトしました（ローカルのデータは端末に残っています）。", "");
    } catch (err) {
      this.setMessage(this.formatAuthError(err), "ng");
    } finally {
      this.setBusy(false);
    }
  },

  /* ---------- 認証状態変化ハンドラ ---------- */
  async handleAuthStateChanged(user) {
    this.clearSaveTimer();
    this.user = user || null;

    if (!user) {
      this.friendCode = "";
      this.setSyncState(this.isAvailable() ? "idle" : "offline");
      this.renderUI();
      return;
    }

    if (!this.isAvailable()) {
      this.setSyncState("offline");
      this.renderUI();
      return;
    }

    await this.syncOnSignIn(user);
  },

  /* ---------- ローカルデータの収集 ---------- */
  collectLocalData() {
    const profile = (typeof ProfileApp !== "undefined")
      ? {
          name: ProfileApp.sanitizeName(ProfileApp.state.name),
          bio: ProfileApp.sanitizeBio(ProfileApp.state.bio, true),
          avatar: ProfileApp.getOutgoingAvatar()
        }
      : { name: "", bio: "", avatar: { type: "preset", iconId: "othello", bg: "#0f8a5f" } };

    const progress = {
      completedUnits: (typeof LessonApp !== "undefined" && LessonApp.completedUnits)
        ? Array.from(LessonApp.completedUnits)
        : [],
      completedQuestions: (typeof LessonApp !== "undefined" && LessonApp.completedQuestions)
        ? Array.from(LessonApp.completedQuestions)
        : [],
      solvedDrills: (typeof DrillApp !== "undefined" && DrillApp.solvedIds)
        ? Array.from(DrillApp.solvedIds)
        : [],
      lastActivity: (typeof HomeApp !== "undefined" && HomeApp.lastActivity)
        ? { ...HomeApp.lastActivity }
        : null
    };

    const levels = {
      "1": { win: 0, loss: 0, draw: 0 },
      "2": { win: 0, loss: 0, draw: 0 },
      "3": { win: 0, loss: 0, draw: 0 }
    };
    if (typeof RecordsApp !== "undefined" && RecordsApp.playRecords && RecordsApp.playRecords.levels) {
      ["1", "2", "3"].forEach(lv => {
        const entry = RecordsApp.playRecords.levels[lv];
        if (entry && typeof entry === "object") {
          levels[lv] = {
            win: RecordsApp.normalizeCount(entry.win),
            loss: RecordsApp.normalizeCount(entry.loss),
            draw: RecordsApp.normalizeCount(entry.draw)
          };
        }
      });
    }

    const settings = (typeof SettingsApp !== "undefined" && SettingsApp.state)
      ? {
          theme: SettingsApp.state.theme,
          soundEnabled: Boolean(SettingsApp.state.soundEnabled),
          soundVolume: Math.max(0, Math.min(100, Math.round(Number(SettingsApp.state.soundVolume) || 0)))
        }
      : { theme: "light", soundEnabled: true, soundVolume: 50 };

    return {
      profile,
      progress,
      records: { levels },
      settings
    };
  },

  /* ---------- 安全なマージ処理（進捗・戦績を消さない） ---------- */
  sanitizeStringArray(arr) {
    if (!Array.isArray(arr)) return [];
    const set = new Set();
    arr.forEach(item => {
      if (typeof item === "string" && item.trim()) set.add(item);
    });
    return Array.from(set);
  },

  sanitizeLastActivity(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (raw.type === "unit" && typeof raw.blockId === "string" && typeof raw.unitId === "string") {
      const slideIdx = Number.isFinite(Number(raw.slideIndex)) ? Math.max(0, Math.floor(Number(raw.slideIndex))) : 0;
      return {
        type: "unit",
        blockId: raw.blockId,
        unitId: raw.unitId,
        slideIndex: slideIdx
      };
    }
    if (raw.type === "practice" && typeof raw.blockId === "string") {
      const qIdx = Number.isFinite(Number(raw.questionIndex)) ? Math.max(0, Math.floor(Number(raw.questionIndex))) : 0;
      return {
        type: "practice",
        blockId: raw.blockId,
        questionId: typeof raw.questionId === "string" ? raw.questionId : "",
        questionIndex: qIdx
      };
    }
    return null;
  },

  normalizeRecordLevels(rawLevels) {
    const out = {
      "1": { win: 0, loss: 0, draw: 0 },
      "2": { win: 0, loss: 0, draw: 0 },
      "3": { win: 0, loss: 0, draw: 0 }
    };
    if (!rawLevels || typeof rawLevels !== "object") return out;
    const norm = v => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
    };
    ["1", "2", "3"].forEach(lv => {
      const e = rawLevels[lv];
      if (e && typeof e === "object") {
        out[lv] = {
          win: norm(e.win),
          loss: norm(e.loss),
          draw: norm(e.draw)
        };
      }
    });
    return out;
  },

  countTotalGames(levels) {
    let total = 0;
    ["1", "2", "3"].forEach(lv => {
      const e = levels[lv];
      if (e) total += (e.win || 0) + (e.loss || 0) + (e.draw || 0);
    });
    return total;
  },

  mergeRecords(cloudRaw, localRaw) {
    const cloudLevels = this.normalizeRecordLevels(cloudRaw && cloudRaw.levels);
    const localLevels = this.normalizeRecordLevels(localRaw && localRaw.levels);
    const localTotal = this.countTotalGames(localLevels);
    const cloudTotal = this.countTotalGames(cloudLevels);

    if (localTotal === 0) {
      return { levels: cloudLevels };
    }
    if (cloudTotal === 0) {
      return { levels: localLevels };
    }

    // どちらにも対局記録がある場合は、各レベル・各結果の大きい方を採用して未保存対局の消失を防ぐ
    const merged = {
      "1": { win: 0, loss: 0, draw: 0 },
      "2": { win: 0, loss: 0, draw: 0 },
      "3": { win: 0, loss: 0, draw: 0 }
    };
    ["1", "2", "3"].forEach(lv => {
      merged[lv] = {
        win: Math.max(cloudLevels[lv].win, localLevels[lv].win),
        loss: Math.max(cloudLevels[lv].loss, localLevels[lv].loss),
        draw: Math.max(cloudLevels[lv].draw, localLevels[lv].draw)
      };
    });
    return { levels: merged };
  },

  mergeProfile(cloudProfile, localProfile) {
    if (!cloudProfile || typeof cloudProfile !== "object") {
      return localProfile;
    }

    let name = localProfile.name;
    if (typeof cloudProfile.name === "string") {
      const cleanName = (typeof ProfileApp !== "undefined")
        ? ProfileApp.sanitizeName(cloudProfile.name)
        : cloudProfile.name.trim().slice(0, 12);
      name = (cleanName && !isNgPlayerName(cleanName)) ? cleanName : "";
    }

    let bio = localProfile.bio;
    if (typeof cloudProfile.bio === "string") {
      const cleanBio = (typeof ProfileApp !== "undefined")
        ? ProfileApp.sanitizeBio(cloudProfile.bio, true)
        : cloudProfile.bio.replace(/[\r\n]+/g, " ").trim().slice(0, 40);
      bio = (cleanBio && !isNgPlayerName(cleanBio)) ? cleanBio : "";
    }

    let avatar = localProfile.avatar;
    if (cloudProfile.avatar && typeof cloudProfile.avatar === "object" && typeof ProfileApp !== "undefined") {
      const av = cloudProfile.avatar;
      if (av.type === "custom" && ProfileApp.isValidCustomDataUrl(av.dataUrl)) {
        avatar = { type: "custom", dataUrl: av.dataUrl };
      } else if (av.type === "preset" && ProfileApp.isValidIconId(av.iconId) && ProfileApp.isValidBgColor(av.bg)) {
        avatar = { type: "preset", iconId: av.iconId, bg: av.bg };
      }
    }

    return { name, bio, avatar };
  },

  mergeSettings(cloudSettings, localSettings) {
    if (!cloudSettings || typeof cloudSettings !== "object") {
      return localSettings;
    }
    const theme = (cloudSettings.theme === "light" || cloudSettings.theme === "dark" || cloudSettings.theme === "green")
      ? cloudSettings.theme
      : localSettings.theme;
    const soundEnabled = typeof cloudSettings.soundEnabled === "boolean"
      ? cloudSettings.soundEnabled
      : localSettings.soundEnabled;
    const soundVolume = (typeof cloudSettings.soundVolume === "number" && Number.isFinite(cloudSettings.soundVolume))
      ? Math.max(0, Math.min(100, Math.round(cloudSettings.soundVolume)))
      : localSettings.soundVolume;

    return { theme, soundEnabled, soundVolume };
  },

  mergeCloudAndLocal(cloudDoc, localData) {
    const cloudProgress = (cloudDoc && cloudDoc.progress && typeof cloudDoc.progress === "object")
      ? cloudDoc.progress
      : {};

    const unionStrings = (a, b) => Array.from(new Set([...this.sanitizeStringArray(a), ...this.sanitizeStringArray(b)]));

    const cloudLast = this.sanitizeLastActivity(cloudProgress.lastActivity);
    const localLast = this.sanitizeLastActivity(localData.progress.lastActivity);

    const mergedProgress = {
      completedUnits: unionStrings(cloudProgress.completedUnits, localData.progress.completedUnits),
      completedQuestions: unionStrings(cloudProgress.completedQuestions, localData.progress.completedQuestions),
      solvedDrills: unionStrings(cloudProgress.solvedDrills, localData.progress.solvedDrills),
      lastActivity: cloudLast || localLast || null
    };

    const mergedRecords = this.mergeRecords(cloudDoc ? cloudDoc.records : null, localData.records);
    const mergedProfile = this.mergeProfile(cloudDoc ? cloudDoc.profile : null, localData.profile);
    const mergedSettings = this.mergeSettings(cloudDoc ? cloudDoc.settings : null, localData.settings);

    const friendCode = (cloudDoc && this.isValidFriendCode(cloudDoc.friendCode))
      ? cloudDoc.friendCode
      : (this.isValidFriendCode(this.friendCode) ? this.friendCode : this.generateFriendCode());

    return {
      friendCode,
      profile: mergedProfile,
      progress: mergedProgress,
      records: mergedRecords,
      settings: mergedSettings,
      updatedAt: Date.now()
    };
  },

  /* ---------- マージ結果をローカル状態＆UIへ反映 ---------- */
  applyMergedDataToLocal(merged) {
    this.isApplyingCloud = true;
    try {
      // 1. 授業・演習進捗
      if (typeof LessonApp !== "undefined") {
        LessonApp.completedUnits = new Set(merged.progress.completedUnits);
        LessonApp.completedQuestions = new Set(merged.progress.completedQuestions);
        LessonApp.saveProgress();
        LessonApp.renderOverview();
        if (LessonApp.view === "unit") {
          LessonApp.loadUnitSlide(LessonApp.activeSlideIdx, false);
        }
        LessonApp.loadPracticeQuestion(LessonApp.activePracticeIdx, false);
      }

      // 2. 次の一手ドリル進捗
      if (typeof DrillApp !== "undefined") {
        DrillApp.solvedIds = new Set(merged.progress.solvedDrills);
        if (typeof DrillApp.saveProgress === "function") {
          DrillApp.saveProgress();
        }
        DrillApp.buildNav();
      }

      // 3. 直近の学習履歴
      if (typeof HomeApp !== "undefined") {
        if (merged.progress.lastActivity) {
          HomeApp.saveLastActivity(merged.progress.lastActivity);
        } else {
          HomeApp.clearLastActivity();
        }
        HomeApp.render();
      }

      // 4. CPU対戦の戦績
      if (typeof RecordsApp !== "undefined") {
        RecordsApp.playRecords = {
          version: 1,
          levels: this.normalizeRecordLevels(merged.records.levels)
        };
        RecordsApp.savePlayRecords();
        RecordsApp.render();
      }

      // 5. プロフィール
      if (typeof ProfileApp !== "undefined") {
        ProfileApp.state.name = merged.profile.name;
        ProfileApp.state.bio = merged.profile.bio;
        const av = merged.profile.avatar;
        if (av && av.type === "custom" && ProfileApp.isValidCustomDataUrl(av.dataUrl)) {
          ProfileApp.state.avatar = {
            ...ProfileApp.state.avatar,
            type: "custom",
            dataUrl: av.dataUrl
          };
        } else if (av && av.type === "preset" && ProfileApp.isValidIconId(av.iconId) && ProfileApp.isValidBgColor(av.bg)) {
          ProfileApp.state.avatar = {
            type: "preset",
            iconId: av.iconId,
            bg: av.bg,
            dataUrl: ""
          };
        }
        ProfileApp.saveProfile();
        ProfileApp.renderAll();
      }

      // 6. テーマ・音声設定
      if (typeof SettingsApp !== "undefined") {
        SettingsApp.state.theme = merged.settings.theme;
        SettingsApp.state.soundEnabled = merged.settings.soundEnabled;
        SettingsApp.state.soundVolume = merged.settings.soundVolume;
        SettingsApp.applyTheme(SettingsApp.state.theme);
        SettingsApp.applySound();
        SettingsApp.saveSettings();
      }

      // 7. 対戦画面HUDの更新
      if (typeof PlayApp !== "undefined") {
        PlayApp.render();
      }
      if (typeof OnlineMatch !== "undefined") {
        if (OnlineMatch.isPlaying()) {
          OnlineMatch.sendHello();
        }
        OnlineMatch.updateTurnUI();
      }
    } finally {
      this.isApplyingCloud = false;
    }
  },

  /* ---------- ログイン時同期 ---------- */
  async syncOnSignIn(user) {
    if (!user || !this.isAvailable()) {
      this.setSyncState("offline");
      this.renderUI();
      return;
    }

    this.setSyncState("syncing");
    this.renderUI();

    try {
      const ref = this.db.collection("users").doc(user.uid);
      const snap = await ref.get();
      const localData = this.collectLocalData();

      let payload;
      if (!snap.exists) {
        const newCode = this.generateFriendCode();
        this.friendCode = newCode;
        payload = {
          friendCode: newCode,
          profile: localData.profile,
          progress: localData.progress,
          records: localData.records,
          settings: localData.settings,
          updatedAt: Date.now()
        };
        await ref.set(payload, { merge: true });
      } else {
        const cloudDoc = snap.data() || {};
        payload = this.mergeCloudAndLocal(cloudDoc, localData);
        this.friendCode = payload.friendCode;
        this.applyMergedDataToLocal(payload);
        await ref.set(payload, { merge: true });
      }

      this.setSyncState("synced");
      this.renderUI();
    } catch (err) {
      this.setSyncState("error");
      this.setMessage("クラウド同期に失敗しました。通信環境を確認のうえ、再度お試しください。", "warn");
      this.renderUI();
    }
  },

  /* ---------- デバウンス自動保存 ---------- */
  clearSaveTimer() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
  },

  scheduleSave() {
    if (this.isApplyingCloud || !this.user) return;
    if (!this.isAvailable()) {
      this.setSyncState("offline");
      this.renderUI();
      return;
    }
    this.clearSaveTimer();
    this.setSyncState("saving");
    this.renderUI();
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.saveNow();
    }, this.DEBOUNCE_MS);
  },

  async saveNow() {
    if (!this.user || !this.isAvailable()) {
      if (this.user) this.setSyncState("offline");
      this.renderUI();
      return { ok: false, skipped: true };
    }

    this.setSyncState("saving");
    this.renderUI();

    try {
      const localData = this.collectLocalData();
      if (!this.isValidFriendCode(this.friendCode)) {
        this.friendCode = this.generateFriendCode();
      }
      const payload = {
        friendCode: this.friendCode,
        profile: localData.profile,
        progress: localData.progress,
        records: localData.records,
        settings: localData.settings,
        updatedAt: Date.now()
      };
      await this.db.collection("users").doc(this.user.uid).set(payload, { merge: true });
      this.setSyncState("synced");
      this.renderUI();
      return { ok: true };
    } catch (err) {
      this.setSyncState("error");
      this.renderUI();
      return { ok: false, error: err };
    }
  },

  /* ---------- リセット専用：即時クラウド上書き ---------- */
  // ボタン①「学習記録をリセット」：progress のみ空にして即時上書き
  async saveStudyResetNow() {
    this.clearSaveTimer();
    if (!this.user || !this.isAvailable()) {
      return { ok: false, skipped: true };
    }

    this.setSyncState("saving");
    this.renderUI();

    try {
      const payload = {
        progress: {
          completedUnits: [],
          completedQuestions: [],
          solvedDrills: [],
          lastActivity: null
        },
        updatedAt: Date.now()
      };
      await this.db.collection("users").doc(this.user.uid).set(payload, { merge: true });
      this.setSyncState("synced");
      this.renderUI();
      return { ok: true };
    } catch (err) {
      this.setSyncState("error");
      this.renderUI();
      return { ok: false, error: err };
    }
  },

  // ボタン②「すべての記録をリセット」：friendCode は維持し、progress/records/profile/settings を初期化状態で即時上書き
  async saveFullResetNow() {
    this.clearSaveTimer();
    if (!this.user || !this.isAvailable()) {
      return { ok: false, skipped: true };
    }

    this.setSyncState("saving");
    this.renderUI();

    try {
      const localData = this.collectLocalData();
      if (!this.isValidFriendCode(this.friendCode)) {
        this.friendCode = this.generateFriendCode();
      }
      const payload = {
        friendCode: this.friendCode,
        profile: localData.profile,
        progress: {
          completedUnits: [],
          completedQuestions: [],
          solvedDrills: [],
          lastActivity: null
        },
        records: {
          levels: {
            "1": { win: 0, loss: 0, draw: 0 },
            "2": { win: 0, loss: 0, draw: 0 },
            "3": { win: 0, loss: 0, draw: 0 }
          }
        },
        settings: localData.settings,
        updatedAt: Date.now()
      };
      await this.db.collection("users").doc(this.user.uid).set(payload, { merge: true });
      this.setSyncState("synced");
      this.renderUI();
      return { ok: true };
    } catch (err) {
      this.setSyncState("error");
      this.renderUI();
      return { ok: false, error: err };
    }
  },

  /* ---------- フレンドコードコピー ---------- */
  copyFriendCode() {
    if (!this.friendCode) return;
    const msgEl = document.getElementById("cloud-copy-msg");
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
        navigator.clipboard.writeText(this.friendCode).then(showCopied).catch(() => {
          this.fallbackCopyText(this.friendCode, showCopied);
        });
      } else {
        this.fallbackCopyText(this.friendCode, showCopied);
      }
    } catch (e) {
      this.fallbackCopyText(this.friendCode, showCopied);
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

  /* ---------- ステータス・エラーメッセージ・UI描画 ---------- */
  setSyncState(state) {
    this.syncState = state;
  },

  setBusy(flag) {
    this.isBusy = Boolean(flag);
    this.renderUI();
  },

  setMessage(text = "", type = "") {
    const el = document.getElementById("cloud-message");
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

  formatAuthError(err) {
    const code = err && err.code ? err.code : "";
    switch (code) {
      case "auth/email-already-in-use":
        return "このメールアドレスはすでに登録されています。「ログイン」をお試しください。";
      case "auth/credential-already-in-use":
        return "このアカウントはすでに別のアカウントとして登録されています。一度ログアウトして、そのアカウントでログインしてください。";
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return "メールアドレスまたはパスワードが正しくありません。";
      case "auth/invalid-email":
        return "メールアドレスの形式が正しくありません。";
      case "auth/weak-password":
        return "パスワードは6文字以上で入力してください。";
      case "auth/too-many-requests":
        return "試行回数が多すぎます。しばらく時間をおいてから再度お試しください。";
      case "auth/network-request-failed":
        return "ネットワークに接続できませんでした。通信環境を確認してください。";
      case "auth/popup-closed-by-user":
        return "ログイン画面が途中で閉じられました。もう一度お試しください。";
      case "auth/provider-already-linked":
        return "このログイン方法はすでにアカウントに連携されています。";
      case "auth/requires-recent-login":
        return "セキュリティのため、一度ログアウトして再ログイン後にお試しください。";
      case "auth/operation-not-allowed":
        return "このログイン方法は現在有効になっていません。別のログイン方法をお試しください。";
      default:
        return "認証処理でエラーが発生しました。通信環境や入力内容を確認して再度お試しください。";
    }
  },

  getProviderInfo(user) {
    if (!user) return { label: "未ログイン", meta: "" };
    if (user.isAnonymous) {
      return {
        label: "ゲスト",
        meta: "匿名ゲストとして利用中（下のボタンからGoogleやメールへ引き継げます）"
      };
    }
    const providers = Array.isArray(user.providerData) ? user.providerData : [];
    const hasGoogle = providers.some(p => p && p.providerId === "google.com");
    const hasPassword = providers.some(p => p && p.providerId === "password");
    const emailText = user.email ? `（${user.email}）` : "";

    if (hasGoogle && hasPassword) {
      return { label: "Google / メール", meta: `ログイン中${emailText}` };
    }
    if (hasGoogle) {
      return { label: "Google", meta: `Googleアカウントでログイン中${emailText}` };
    }
    return { label: "メール", meta: `メールアドレスでログイン中${emailText}` };
  },

  renderUI() {
    const statusBadge = document.getElementById("cloud-status-badge");
    const unavailableNote = document.getElementById("cloud-unavailable-note");
    const loggedOutBox = document.getElementById("cloud-logged-out");
    const loggedInBox = document.getElementById("cloud-logged-in");
    const providerBadge = document.getElementById("cloud-provider-badge");
    const userMeta = document.getElementById("cloud-user-meta");
    const friendCodeEl = document.getElementById("cloud-friend-code");
    const copyBtn = document.getElementById("btn-cloud-copy-code");
    const guestUpgradeBox = document.getElementById("cloud-guest-upgrade");

    const available = this.isAvailable();
    const isFile = this.isFileProtocol();

    if (unavailableNote) {
      if (isFile || !this.sdkReady) {
        unavailableNote.style.display = "block";
        unavailableNote.textContent = "オンライン公開環境（GitHub Pages等）で利用できます。ローカル環境でも学習・CPU対戦のデータはこの端末に自動保存されます。";
      } else if (!this.isOnline()) {
        unavailableNote.style.display = "block";
        unavailableNote.textContent = "現在オフラインです。オンラインに復帰するとクラウド同期が再開されます。";
      } else {
        unavailableNote.style.display = "none";
      }
    }

    if (statusBadge) {
      statusBadge.className = "cloud-sync-badge";
      if (!available) {
        statusBadge.textContent = "オフライン";
        statusBadge.classList.add("is-offline");
      } else if (!this.user) {
        statusBadge.textContent = "未ログイン";
        statusBadge.classList.add("is-idle");
      } else if (this.syncState === "syncing") {
        statusBadge.textContent = "同期中…";
        statusBadge.classList.add("is-working");
      } else if (this.syncState === "saving") {
        statusBadge.textContent = "保存中…";
        statusBadge.classList.add("is-working");
      } else if (this.syncState === "error") {
        statusBadge.textContent = "同期エラー";
        statusBadge.classList.add("is-error");
      } else {
        statusBadge.textContent = "同期済み";
        statusBadge.classList.add("is-synced");
      }
    }

    const showLoggedIn = Boolean(this.user);
    if (loggedOutBox) {
      loggedOutBox.style.display = showLoggedIn ? "none" : "flex";
    }
    if (loggedInBox) {
      loggedInBox.style.display = showLoggedIn ? "flex" : "none";
    }

    // 未ログイン時の入力・ボタン無効化制御
    const disableAuthControls = !available || this.isBusy;
    [
      "btn-cloud-google",
      "cloud-email-input",
      "cloud-password-input",
      "btn-cloud-email-login",
      "btn-cloud-email-register",
      "btn-cloud-guest"
    ].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.disabled = disableAuthControls;
    });

    if (showLoggedIn) {
      const info = this.getProviderInfo(this.user);
      if (providerBadge) {
        providerBadge.textContent = info.label;
        providerBadge.className = "cloud-provider-badge" + (this.user.isAnonymous ? " is-guest" : "");
      }
      if (userMeta) {
        userMeta.textContent = info.meta;
      }
      if (friendCodeEl) {
        friendCodeEl.textContent = this.friendCode || "取得中…";
      }
      if (copyBtn) {
        copyBtn.disabled = !this.friendCode;
      }
      if (guestUpgradeBox) {
        guestUpgradeBox.style.display = this.user.isAnonymous ? "block" : "none";
      }

      const disableLoggedInActions = !available || this.isBusy;
      [
        "btn-cloud-link-google",
        "cloud-link-email",
        "cloud-link-password",
        "btn-cloud-link-email"
      ].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = disableLoggedInActions;
      });
      const logoutBtn = document.getElementById("btn-cloud-logout");
      if (logoutBtn) logoutBtn.disabled = this.isBusy;
    }
  }
};