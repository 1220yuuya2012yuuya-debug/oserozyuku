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

  /* ---------- 実績・称号・スキン変更時の自動クラウド保存フック ---------- */
  bindAchievementsSyncHooks() {
    if (typeof AchievementsApp === "undefined" || AchievementsApp.__cloudSyncHooked) return;
    AchievementsApp.__cloudSyncHooked = true;

    if (typeof AchievementsApp.unlock === "function") {
      const origUnlock = AchievementsApp.unlock.bind(AchievementsApp);
      AchievementsApp.unlock = (...args) => {
        const unlockedNow = origUnlock(...args);
        if (unlockedNow) {
          this.scheduleSave();
        }
        return unlockedNow;
      };
    }

    if (typeof AchievementsApp.equipTitle === "function") {
      const origEquip = AchievementsApp.equipTitle.bind(AchievementsApp);
      AchievementsApp.equipTitle = (...args) => {
        const prevTitle = AchievementsApp.state ? AchievementsApp.state.equippedTitle : "";
        const res = origEquip(...args);
        const nextTitle = AchievementsApp.state ? AchievementsApp.state.equippedTitle : "";
        if (prevTitle !== nextTitle) {
          this.scheduleSave();
          if (typeof OnlineMatch !== "undefined" && typeof OnlineMatch.isPlaying === "function" && OnlineMatch.isPlaying()) {
            OnlineMatch.sendHello();
          }
        }
        return res;
      };
    }

    if (typeof AchievementsApp.selectSkin === "function") {
      const origSelectSkin = AchievementsApp.selectSkin.bind(AchievementsApp);
      AchievementsApp.selectSkin = (...args) => {
        const prevSkin = AchievementsApp.state ? AchievementsApp.state.selectedSkin : "";
        const res = origSelectSkin(...args);
        const nextSkin = AchievementsApp.state ? AchievementsApp.state.selectedSkin : "";
        if (prevSkin !== nextSkin) {
          this.scheduleSave();
        }
        return res;
      };
    }
  },

  /* ---------- 初期化 ---------- */
  init() {
    if (this.initialized) return;
    this.initialized = true;

    this.bindUIEvents();
    this.bindAchievementsSyncHooks();

    window.addEventListener("online", () => {
      if (!this.sdkReady && !this.isFileProtocol() && this.hasFirebaseSdk()) {
        this.initFirebaseSdk();
      }
      if (this.user && this.isAvailable()) {
        this.setSyncState("syncing");
        this.syncOnSignIn(this.user).then(() => {
          if (typeof FriendService !== "undefined") FriendService.onAuthReady(this.user);
        });
      } else {
        this.renderUI();
        if (typeof FriendService !== "undefined") FriendService.renderAll();
      }
    });

    window.addEventListener("offline", () => {
      this.clearSaveTimer();
      this.setSyncState("offline");
      this.renderUI();
      if (typeof FriendService !== "undefined") {
        FriendService.stopListeners();
        FriendService.renderAll();
      }
    });

    if (typeof FriendService !== "undefined") {
      FriendService.init();
    }
    if (typeof FriendChatApp !== "undefined") {
      FriendChatApp.init();
    }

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
      if (typeof FriendChatApp !== "undefined") {
        await FriendChatApp.markOffline();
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
      if (typeof FriendService !== "undefined") {
        FriendService.onAuthReady(null);
      }
      return;
    }

    if (!this.isAvailable()) {
      this.setSyncState("offline");
      this.renderUI();
      if (typeof FriendService !== "undefined") {
        FriendService.onAuthReady(null);
      }
      return;
    }

    await this.syncOnSignIn(user);
    if (typeof FriendService !== "undefined") {
      FriendService.onAuthReady(user);
    }
  },

  /* ---------- ローカルデータの収集 ---------- */
  collectLocalData() {
    const profile = (typeof ProfileApp !== "undefined")
      ? {
          name: (typeof ProfileApp.getRawName === "function")
            ? ProfileApp.getRawName()
            : ProfileApp.sanitizeName(ProfileApp.state.name),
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

    let achievements = {
      unlocked: [],
      equippedTitle: "",
      selectedSkin: "classic",
      streakCount: 1,
      lastLoginDate: ""
    };
    if (typeof AchievementsApp !== "undefined" && AchievementsApp.state) {
      const st = AchievementsApp.state;
      const unlockedIds = (st.unlocked && typeof st.unlocked === "object" && !Array.isArray(st.unlocked))
        ? Object.keys(st.unlocked).filter(id => Boolean(st.unlocked[id]))
        : this.sanitizeStringArray(st.unlocked);
      const streak = Number(st.streakCount);
      achievements = {
        unlocked: unlockedIds,
        equippedTitle: typeof st.equippedTitle === "string" ? st.equippedTitle : "",
        selectedSkin: typeof st.selectedSkin === "string" ? st.selectedSkin : "classic",
        streakCount: Number.isFinite(streak) && streak >= 1 ? Math.floor(streak) : 1,
        lastLoginDate: (typeof st.lastLoginDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(st.lastLoginDate))
          ? st.lastLoginDate
          : ""
      };
    }

    return {
      profile,
      progress,
      records: { levels },
      settings,
      achievements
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

  mergeAchievements(cloudAch, localAch) {
    const extractIds = raw => {
      if (!raw) return [];
      if (Array.isArray(raw)) return this.sanitizeStringArray(raw);
      if (typeof raw === "object") {
        return this.sanitizeStringArray(Object.keys(raw).filter(k => Boolean(raw[k])));
      }
      return [];
    };

    const cloudIds = cloudAch && typeof cloudAch === "object" ? extractIds(cloudAch.unlocked) : [];
    const localIds = localAch && typeof localAch === "object" ? extractIds(localAch.unlocked) : [];
    const unlockedSet = new Set();
    [...cloudIds, ...localIds].forEach(id => {
      if (typeof AchievementsApp === "undefined" || typeof AchievementsApp.getAchievementDef !== "function" || AchievementsApp.getAchievementDef(id)) {
        unlockedSet.add(id);
      }
    });
    const unlocked = Array.from(unlockedSet);

    const cloudTitle = (cloudAch && typeof cloudAch.equippedTitle === "string" && unlockedSet.has(cloudAch.equippedTitle))
      ? cloudAch.equippedTitle
      : "";
    const localTitle = (localAch && typeof localAch.equippedTitle === "string" && unlockedSet.has(localAch.equippedTitle))
      ? localAch.equippedTitle
      : "";
    const equippedTitle = cloudTitle || localTitle || "";

    const isSkinUsable = skinId => {
      if (typeof skinId !== "string" || !skinId) return false;
      if (typeof AchievementsApp !== "undefined" && typeof AchievementsApp.getSkinDef === "function") {
        const def = AchievementsApp.getSkinDef(skinId);
        return Boolean(def && unlocked.length >= def.requiredCount);
      }
      return true;
    };
    const cloudSkin = (cloudAch && isSkinUsable(cloudAch.selectedSkin)) ? cloudAch.selectedSkin : "";
    const localSkin = (localAch && isSkinUsable(localAch.selectedSkin)) ? localAch.selectedSkin : "";
    let selectedSkin = "classic";
    if (cloudSkin && cloudSkin !== "classic") {
      selectedSkin = cloudSkin;
    } else if (localSkin && localSkin !== "classic") {
      selectedSkin = localSkin;
    } else if (cloudSkin) {
      selectedSkin = cloudSkin;
    } else if (localSkin) {
      selectedSkin = localSkin;
    }

    const normStreak = v => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
    };
    const streakCount = Math.max(
      normStreak(cloudAch && cloudAch.streakCount),
      normStreak(localAch && localAch.streakCount)
    );

    const normDate = v => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? v : "";
    const cloudDate = normDate(cloudAch && cloudAch.lastLoginDate);
    const localDate = normDate(localAch && localAch.lastLoginDate);
    let lastLoginDate = "";
    if (cloudDate && localDate) {
      lastLoginDate = cloudDate >= localDate ? cloudDate : localDate;
    } else {
      lastLoginDate = cloudDate || localDate || "";
    }

    return {
      unlocked,
      equippedTitle,
      selectedSkin,
      streakCount,
      lastLoginDate
    };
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
    const mergedAchievements = this.mergeAchievements(cloudDoc ? cloudDoc.achievements : null, localData.achievements);

    const friendCode = (cloudDoc && this.isValidFriendCode(cloudDoc.friendCode))
      ? cloudDoc.friendCode
      : (this.isValidFriendCode(this.friendCode) ? this.friendCode : this.generateFriendCode());

    return {
      friendCode,
      profile: mergedProfile,
      progress: mergedProgress,
      records: mergedRecords,
      settings: mergedSettings,
      achievements: mergedAchievements,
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

      // 7. 実績・称号・盤面スキン
      if (typeof AchievementsApp !== "undefined" && merged.achievements) {
        const ach = merged.achievements;
        const prevUnlocked = (AchievementsApp.state && AchievementsApp.state.unlocked && typeof AchievementsApp.state.unlocked === "object")
          ? AchievementsApp.state.unlocked
          : {};
        const nextUnlocked = {};
        const now = Date.now();
        this.sanitizeStringArray(ach.unlocked).forEach(id => {
          if (typeof AchievementsApp.getAchievementDef !== "function" || AchievementsApp.getAchievementDef(id)) {
            const existingTs = Number(prevUnlocked[id]);
            nextUnlocked[id] = Number.isFinite(existingTs) && existingTs > 0 ? existingTs : now;
          }
        });

        AchievementsApp.state.unlocked = nextUnlocked;
        AchievementsApp.state.equippedTitle = (typeof ach.equippedTitle === "string" && nextUnlocked[ach.equippedTitle])
          ? ach.equippedTitle
          : "";
        AchievementsApp.state.selectedSkin = (typeof ach.selectedSkin === "string")
          ? ach.selectedSkin
          : "classic";
        const streak = Number(ach.streakCount);
        AchievementsApp.state.streakCount = Number.isFinite(streak) && streak >= 1 ? Math.floor(streak) : 1;
        AchievementsApp.state.lastLoginDate = (typeof ach.lastLoginDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(ach.lastLoginDate))
          ? ach.lastLoginDate
          : "";

        if (typeof AchievementsApp.checkRetroactive === "function") {
          AchievementsApp.checkRetroactive(true);
        }
        if (typeof AchievementsApp.ensureValidSkin === "function") {
          AchievementsApp.ensureValidSkin();
        }
        if (typeof AchievementsApp.applyBoardSkin === "function") {
          AchievementsApp.applyBoardSkin(AchievementsApp.state.selectedSkin);
        }
        if (typeof AchievementsApp.saveState === "function") {
          AchievementsApp.saveState();
        }
        if (typeof AchievementsApp.renderAll === "function") {
          AchievementsApp.renderAll();
        }
      }

      // 8. 対戦画面HUDの更新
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
          achievements: localData.achievements,
          updatedAt: Date.now()
        };
        await ref.set(payload, { merge: true });
      } else {
        const cloudDoc = snap.data() || {};
        payload = this.mergeCloudAndLocal(cloudDoc, localData);
        this.friendCode = payload.friendCode;
        this.applyMergedDataToLocal(payload);
        payload.achievements = this.collectLocalData().achievements;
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
        achievements: localData.achievements,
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

  // ボタン②「すべての記録をリセット」：friendCode は維持し、progress/records/profile/settings/achievements を初期化状態で即時上書き
  async saveFullResetNow() {
    this.clearSaveTimer();

    // ローカルの実績・称号・盤面スキンも確実に初期化（保存フックの誤発火を防ぐためガード付き）
    if (typeof AchievementsApp !== "undefined" && typeof AchievementsApp.resetAll === "function") {
      const prevApplying = this.isApplyingCloud;
      this.isApplyingCloud = true;
      try {
        AchievementsApp.resetAll();
      } finally {
        this.isApplyingCloud = prevApplying;
      }
    }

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
        achievements: localData.achievements,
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

/* ============================================================================
7. FRIEND & DIRECT MATCH INVITE SERVICE（フレンド管理・戦績閲覧・直接招待）
   ============================================================================ */

const FriendService = {
  INVITE_EXPIRE_MS: 10 * 60 * 1000, // 招待の有効期限：10分

  initialized: false,
  busy: false,
  friendsMap: new Map(), // uid -> friendObj
  incomingRequests: [],
  incomingInvites: [],
  outgoingInvite: null,  // { id, toUid, toName, roomCode }
  expandedFriendUid: null,

  unsubFriends: null,
  unsubRequests: null,
  unsubIncomingInvites: null,
  unsubOutgoingInvite: null,

  init() {
    if (this.initialized) return;
    this.initialized = true;

    const sendBtn = document.getElementById("btn-friend-send");
    const codeInput = document.getElementById("friend-code-input");
    const acceptBtn = document.getElementById("btn-invite-banner-accept");
    const declineBtn = document.getElementById("btn-invite-banner-decline");

    if (sendBtn) sendBtn.addEventListener("click", () => this.sendFriendRequest());
    if (codeInput) {
      codeInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.sendFriendRequest();
        }
      });
    }
    if (acceptBtn) {
      acceptBtn.addEventListener("click", () => {
        const inv = this.getActiveIncomingInvite();
        if (inv) this.acceptIncomingInvite(inv);
      });
    }
    if (declineBtn) {
      declineBtn.addEventListener("click", () => {
        const inv = this.getActiveIncomingInvite();
        if (inv) this.declineIncomingInvite(inv);
      });
    }

    this.renderAll();
  },

  isAvailable() {
    return typeof CloudSync !== "undefined" && CloudSync.isLoggedIn();
  },

  stopListeners() {
    if (typeof this.unsubFriends === "function") {
      try { this.unsubFriends(); } catch (e) {}
      this.unsubFriends = null;
    }
    if (typeof this.unsubRequests === "function") {
      try { this.unsubRequests(); } catch (e) {}
      this.unsubRequests = null;
    }
    if (typeof this.unsubIncomingInvites === "function") {
      try { this.unsubIncomingInvites(); } catch (e) {}
      this.unsubIncomingInvites = null;
    }
    if (typeof this.unsubOutgoingInvite === "function") {
      try { this.unsubOutgoingInvite(); } catch (e) {}
      this.unsubOutgoingInvite = null;
    }
    if (typeof FriendChatApp !== "undefined") {
      FriendChatApp.stopAllFriendWatchers();
    }
  },

  resetState() {
    this.friendsMap = new Map();
    this.incomingRequests = [];
    this.incomingInvites = [];
    this.outgoingInvite = null;
    this.expandedFriendUid = null;
  },

  onAuthReady(user) {
    this.stopListeners();
    if (!user || !this.isAvailable()) {
      this.resetState();
      if (typeof FriendChatApp !== "undefined") {
        FriendChatApp.onAuthChanged(null);
      }
      this.renderAll();
      return;
    }

    if (typeof FriendChatApp !== "undefined") {
      FriendChatApp.onAuthChanged(user);
    }
    this.startFriendsListener(user.uid);
    this.startRequestsListener(user.uid);
    this.startIncomingInvitesListener(user.uid);
    this.renderAll();
  },

  /* ---------- リアルタイム購読 ---------- */
  startFriendsListener(uid) {
    try {
      this.unsubFriends = CloudSync.db
        .collection("users")
        .doc(uid)
        .collection("friends")
        .onSnapshot(async snap => {
          const uids = [];
          snap.forEach(doc => uids.push(doc.id));

          // 削除されたフレンドを除去
          const uidSet = new Set(uids);
          Array.from(this.friendsMap.keys()).forEach(k => {
            if (!uidSet.has(k)) this.friendsMap.delete(k);
          });
          if (this.expandedFriendUid && !uidSet.has(this.expandedFriendUid)) {
            this.expandedFriendUid = null;
          }

          await Promise.all(uids.map(fid => this.fetchFriendProfile(fid)));
          if (typeof FriendChatApp !== "undefined") {
            FriendChatApp.syncFriendWatchers(uids);
          }
          this.renderFriendList();
        }, () => {
          // 購読エラー時は既存表示を維持
        });
    } catch (e) {
      // 初期化失敗時は静かに継続
    }
  },

  formatOtherName(rawName) {
    if (typeof ProfileApp !== "undefined" && typeof ProfileApp.formatOtherPlayerName === "function") {
      return ProfileApp.formatOtherPlayerName(rawName);
    }
    const cleaned = (typeof ProfileApp !== "undefined" && typeof ProfileApp.sanitizeName === "function")
      ? ProfileApp.sanitizeName(rawName)
      : String(rawName || "").trim().slice(0, 12);
    if (!cleaned || cleaned === "あなた" || (typeof isNgPlayerName === "function" && isNgPlayerName(cleaned))) {
      return "相手";
    }
    return cleaned;
  },

  async fetchFriendProfile(friendUid) {
    if (!this.isAvailable() || !friendUid) return;
    try {
      const snap = await CloudSync.db.collection("users").doc(friendUid).get();
      if (!snap.exists) {
        this.friendsMap.set(friendUid, {
          uid: friendUid,
          friendCode: "",
          name: "相手",
          bio: "",
          avatar: ProfileApp.DEFAULT_PEER_AVATAR,
          progress: { completedUnits: [], completedQuestions: [] },
          records: { levels: CloudSync.normalizeRecordLevels(null) },
          isOnline: false,
          lastSeen: 0,
          updatedAt: 0
        });
        return;
      }

      const d = snap.data() || {};
      const prof = d.profile && typeof d.profile === "object" ? d.profile : {};
      const safeName = this.formatOtherName(prof.name);
      const rawBio = ProfileApp.sanitizeBio(prof.bio, true);
      const safeBio = (rawBio && !isNgPlayerName(rawBio)) ? rawBio : "";
      const safeAvatar = ProfileApp.sanitizeRemoteAvatar(prof.avatar);

      this.friendsMap.set(friendUid, {
        uid: friendUid,
        friendCode: typeof d.friendCode === "string" ? d.friendCode : "",
        name: safeName,
        bio: safeBio,
        avatar: safeAvatar,
        progress: {
          completedUnits: CloudSync.sanitizeStringArray(d.progress && d.progress.completedUnits),
          completedQuestions: CloudSync.sanitizeStringArray(d.progress && d.progress.completedQuestions)
        },
        records: {
          levels: CloudSync.normalizeRecordLevels(d.records && d.records.levels)
        },
        isOnline: Boolean(d.isOnline),
        lastSeen: Number(d.lastSeen) || 0,
        updatedAt: Number(d.updatedAt) || 0
      });
    } catch (e) {
      // 個別取得失敗時は無視
    }
  },

  startRequestsListener(uid) {
    try {
      this.unsubRequests = CloudSync.db
        .collection("friendRequests")
        .where("toUid", "==", uid)
        .onSnapshot(snap => {
          const list = [];
          snap.forEach(doc => {
            const d = doc.data() || {};
            if (d.status !== "pending") return;
            list.push({
              id: doc.id,
              fromUid: d.fromUid || "",
              toUid: d.toUid || uid,
              fromProfile: d.fromProfile && typeof d.fromProfile === "object" ? d.fromProfile : {},
              createdAt: Number(d.createdAt) || 0
            });
          });
          list.sort((a, b) => b.createdAt - a.createdAt);
          this.incomingRequests = list;
          this.renderRequests();
        }, () => {
          // 購読エラー時は静かに継続
        });
    } catch (e) {}
  },

  startIncomingInvitesListener(uid) {
    try {
      this.unsubIncomingInvites = CloudSync.db
        .collection("matchInvites")
        .where("toUid", "==", uid)
        .onSnapshot(snap => {
          const now = Date.now();
          const list = [];
          snap.forEach(doc => {
            const d = doc.data() || {};
            if (d.status !== "pending") return;
            const createdAt = Number(d.createdAt) || 0;
            if (createdAt > 0 && (now - createdAt) > this.INVITE_EXPIRE_MS) return;
            list.push({
              id: doc.id,
              fromUid: d.fromUid || "",
              toUid: d.toUid || uid,
              fromName: typeof d.fromName === "string" ? d.fromName : "フレンド",
              fromAvatar: d.fromAvatar || null,
              roomCode: typeof d.roomCode === "string" ? d.roomCode : "",
              createdAt
            });
          });
          list.sort((a, b) => b.createdAt - a.createdAt);
          this.incomingInvites = list;
          this.renderInviteBanner();
        }, () => {});
    } catch (e) {}
  },

  /* ---------- フレンドコード検索＆申請 ---------- */
  normalizeCodeInput(raw) {
    return String(raw || "")
      .replace(/[Ａ-Ｚａ-ｚ０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/[^A-Za-z0-9]/g, "")
      .toUpperCase()
      .slice(0, 8);
  },

  setMessage(text = "", type = "") {
    const el = document.getElementById("friend-message");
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

  async sendFriendRequest() {
    if (!this.isAvailable() || this.busy) return;
    const inputEl = document.getElementById("friend-code-input");
    const code = this.normalizeCodeInput(inputEl ? inputEl.value : "");
    if (inputEl) inputEl.value = code;

    if (!CloudSync.isValidFriendCode(code)) {
      this.setMessage("フレンドコードは8桁の英数字で入力してください。", "warn");
      return;
    }
    if (code === CloudSync.friendCode) {
      this.setMessage("自分のフレンドコードには申請できません。", "warn");
      return;
    }

    this.busy = true;
    this.setMessage("フレンドコードを検索しています…", "");
    try {
      const myUid = CloudSync.user.uid;
      const snap = await CloudSync.db
        .collection("users")
        .where("friendCode", "==", code)
        .limit(1)
        .get();

      if (snap.empty) {
        this.setMessage(`コード「${code}」のユーザーが見つかりませんでした。`, "ng");
        return;
      }

      const targetDoc = snap.docs[0];
      const targetUid = targetDoc.id;
      const targetData = targetDoc.data() || {};
      const targetName = this.formatOtherName(targetData.profile && targetData.profile.name);

      if (targetUid === myUid) {
        this.setMessage("自分のフレンドコードには申請できません。", "warn");
        return;
      }
      if (this.friendsMap.has(targetUid)) {
        this.setMessage(`${targetName}さんはすでにフレンド登録済みです。`, "warn");
        return;
      }

      const reqId = `${myUid}_${targetUid}`;
      const existing = await CloudSync.db.collection("friendRequests").doc(reqId).get();
      if (existing.exists && (existing.data() || {}).status === "pending") {
        this.setMessage(`${targetName}さんへはすでにフレンド申請を送信済みです。`, "warn");
        return;
      }

      await CloudSync.db.collection("friendRequests").doc(reqId).set({
        fromUid: myUid,
        toUid: targetUid,
        fromProfile: {
          name: (typeof ProfileApp.getRawName === "function")
            ? ProfileApp.getRawName()
            : ProfileApp.sanitizeName(ProfileApp.state.name),
          bio: ProfileApp.getBio(),
          avatar: ProfileApp.getOutgoingAvatar(),
          friendCode: CloudSync.friendCode || ""
        },
        status: "pending",
        createdAt: Date.now()
      });

      if (inputEl) inputEl.value = "";
      this.setMessage(`${targetName}さんへフレンド申請を送りました！`, "ok");
    } catch (err) {
      this.setMessage("フレンド申請の送信に失敗しました。通信環境を確認してください。", "ng");
    } finally {
      this.busy = false;
    }
  },

  async acceptRequest(req) {
    if (!this.isAvailable() || !req || this.busy) return;
    this.busy = true;
    try {
      const myUid = CloudSync.user.uid;
      const otherUid = req.fromUid;
      const now = Date.now();

      await CloudSync.db.collection("users").doc(myUid).collection("friends").doc(otherUid).set({
        uid: otherUid,
        addedAt: now
      }, { merge: true });

      try {
        await CloudSync.db.collection("users").doc(otherUid).collection("friends").doc(myUid).set({
          uid: myUid,
          addedAt: now
        }, { merge: true });
      } catch (e) {
        // 相手側書き込みが制限されていても自分側登録は維持
      }

      await CloudSync.db.collection("friendRequests").doc(req.id).delete();
      this.setMessage("フレンド申請を承認しました！", "ok");
    } catch (err) {
      this.setMessage("申請の承認に失敗しました。もう一度お試しください。", "ng");
    } finally {
      this.busy = false;
    }
  },

  async declineRequest(req) {
    if (!this.isAvailable() || !req || this.busy) return;
    this.busy = true;
    try {
      await CloudSync.db.collection("friendRequests").doc(req.id).delete();
      this.setMessage("フレンド申請を拒否しました。", "");
    } catch (err) {
      this.setMessage("申請の拒否に失敗しました。", "ng");
    } finally {
      this.busy = false;
    }
  },

  async removeFriend(friendUid, friendName) {
    if (!this.isAvailable() || !friendUid || this.busy) return;
    const ok = window.confirm(`${friendName}さんをフレンド一覧から削除しますか？`);
    if (!ok) return;

    this.busy = true;
    try {
      const myUid = CloudSync.user.uid;
      await CloudSync.db.collection("users").doc(myUid).collection("friends").doc(friendUid).delete();
      try {
        await CloudSync.db.collection("users").doc(friendUid).collection("friends").doc(myUid).delete();
      } catch (e) {
        // 相手側削除がルール上不可でも自分側は確実に削除済み
      }
      this.setMessage(`${friendName}さんをフレンドから削除しました。`, "");
    } catch (err) {
      this.setMessage("フレンドの削除に失敗しました。", "ng");
    } finally {
      this.busy = false;
    }
  },

  /* ---------- 部屋コード不要の直接対戦招待 ---------- */
  async sendMatchInvite(friend) {
    if (!this.isAvailable() || !friend) return;
    if (typeof OnlineMatch === "undefined" || !OnlineMatch.isAvailable()) {
      this.setMessage("オンライン対戦はオンライン公開環境（GitHub Pages等）で利用できます。", "warn");
      return;
    }
    if (typeof SettingsApp !== "undefined" && SettingsApp.hasCurrentNameNgError()) {
      SettingsApp.setPlayerNameError("この名前は使用できません");
      this.setMessage("この名前は使用できません。別の名前に変更してから招待してください。", "ng");
      return;
    }

    await this.cancelOutgoingInvite(false);

    // 対戦画面（友達と対戦モード）へ切り替え
    DrawerUI.close();
    switchTab("play");
    PlayApp.openOnlineMode();
    window.scrollTo({ top: 0, behavior: "auto" });

    OnlineMatch.createRoomForInvite(friend.name, async roomCode => {
      if (!this.isAvailable() || !roomCode) return;
      try {
        const myUid = CloudSync.user.uid;
        const docRef = await CloudSync.db.collection("matchInvites").add({
          fromUid: myUid,
          toUid: friend.uid,
          fromName: (typeof ProfileApp.getRawName === "function")
            ? ProfileApp.getRawName()
            : ProfileApp.sanitizeName(ProfileApp.state.name),
          fromAvatar: ProfileApp.getOutgoingAvatar(),
          roomCode,
          status: "pending",
          createdAt: Date.now()
        });

        this.outgoingInvite = {
          id: docRef.id,
          toUid: friend.uid,
          toName: friend.name,
          roomCode
        };

        this.watchOutgoingInvite(docRef.id, friend.name);
      } catch (err) {
        OnlineMatch.disconnect(false, true, "対戦招待の送信に失敗しました。もう一度お試しください。", "ng");
      }
    });
  },

  watchOutgoingInvite(inviteId, targetName) {
    if (typeof this.unsubOutgoingInvite === "function") {
      try { this.unsubOutgoingInvite(); } catch (e) {}
      this.unsubOutgoingInvite = null;
    }
    try {
      this.unsubOutgoingInvite = CloudSync.db
        .collection("matchInvites")
        .doc(inviteId)
        .onSnapshot(snap => {
          if (!snap.exists) return;
          const d = snap.data() || {};
          if (d.status === "accepted") {
            this.cleanupOutgoingInviteDoc(inviteId);
            if (typeof PlayApp !== "undefined") {
              PlayApp.setStatus(`${targetName}さんが招待を承諾しました！接続しています…`, "ok");
            }
          } else if (d.status === "declined") {
            this.cleanupOutgoingInviteDoc(inviteId);
            if (typeof OnlineMatch !== "undefined" && OnlineMatch.state === "waiting") {
              OnlineMatch.disconnect(false, true, `${targetName}さんが対戦招待を辞退しました。`, "warn");
            }
          }
        }, () => {});
    } catch (e) {}
  },

  cleanupOutgoingInviteDoc(inviteId) {
    if (typeof this.unsubOutgoingInvite === "function") {
      try { this.unsubOutgoingInvite(); } catch (e) {}
      this.unsubOutgoingInvite = null;
    }
    this.outgoingInvite = null;
    if (inviteId && this.isAvailable()) {
      CloudSync.db.collection("matchInvites").doc(inviteId).delete().catch(() => {});
    }
  },

  async cancelOutgoingInvite(shouldDisconnect = false) {
    const inv = this.outgoingInvite;
    if (typeof this.unsubOutgoingInvite === "function") {
      try { this.unsubOutgoingInvite(); } catch (e) {}
      this.unsubOutgoingInvite = null;
    }
    this.outgoingInvite = null;

    if (inv && inv.id && this.isAvailable()) {
      try {
        await CloudSync.db.collection("matchInvites").doc(inv.id).delete();
      } catch (e) {}
    }
    if (shouldDisconnect && typeof OnlineMatch !== "undefined" && OnlineMatch.state !== "idle") {
      OnlineMatch.disconnect(true, true, "対戦招待をキャンセルしました。");
    }
  },

  getActiveIncomingInvite() {
    const now = Date.now();
    return this.incomingInvites.find(inv => !inv.createdAt || (now - inv.createdAt) <= this.INVITE_EXPIRE_MS) || null;
  },

  async acceptIncomingInvite(inv) {
    if (!inv || !this.isAvailable()) return;
    if (inv.createdAt && (Date.now() - inv.createdAt) > this.INVITE_EXPIRE_MS) {
      this.incomingInvites = this.incomingInvites.filter(item => item.id !== inv.id);
      this.renderInviteBanner();
      return;
    }

    try {
      await CloudSync.db.collection("matchInvites").doc(inv.id).set({
        status: "accepted"
      }, { merge: true });
    } catch (e) {}

    this.incomingInvites = this.incomingInvites.filter(item => item.id !== inv.id);
    this.renderInviteBanner();

    DrawerUI.close();
    switchTab("play");
    PlayApp.openOnlineMode();
    window.scrollTo({ top: 0, behavior: "auto" });

    if (typeof OnlineMatch !== "undefined" && typeof OnlineMatch.joinWithCode === "function") {
      OnlineMatch.joinWithCode(inv.roomCode);
    }
  },

  async declineIncomingInvite(inv) {
    if (!inv || !this.isAvailable()) return;
    try {
      await CloudSync.db.collection("matchInvites").doc(inv.id).set({
        status: "declined"
      }, { merge: true });
    } catch (e) {}

    this.incomingInvites = this.incomingInvites.filter(item => item.id !== inv.id);
    this.renderInviteBanner();
  },

  /* ---------- 進捗・戦績集計ヘルパー ---------- */
  calcProgressSummary(progress) {
    const blocks = (typeof STEP2_CURRICULUM !== "undefined" && Array.isArray(STEP2_CURRICULUM.blocks))
      ? STEP2_CURRICULUM.blocks
      : [];
    let totalUnits = 0;
    let totalQuestions = 0;
    const doneUnitsSet = new Set(progress && Array.isArray(progress.completedUnits) ? progress.completedUnits : []);
    const doneQuestionsSet = new Set(progress && Array.isArray(progress.completedQuestions) ? progress.completedQuestions : []);
    let doneUnits = 0;
    let doneQuestions = 0;

    blocks.forEach(b => {
      if (b.status !== "ready") return;
      if (Array.isArray(b.units)) {
        totalUnits += b.units.length;
        b.units.forEach(u => { if (doneUnitsSet.has(u.id)) doneUnits++; });
      }
      if (b.practice && Array.isArray(b.practice.questions)) {
        totalQuestions += b.practice.questions.length;
        b.practice.questions.forEach(q => { if (doneQuestionsSet.has(q.id)) doneQuestions++; });
      }
    });

    const total = totalUnits + totalQuestions;
    const done = doneUnits + doneQuestions;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { totalUnits, doneUnits, totalQuestions, doneQuestions, pct };
  },

  calcRecordsSummary(records) {
    const levels = CloudSync.normalizeRecordLevels(records && records.levels);
    let win = 0, loss = 0, draw = 0;
    ["1", "2", "3"].forEach(lv => {
      win += levels[lv].win;
      loss += levels[lv].loss;
      draw += levels[lv].draw;
    });
    const games = win + loss + draw;
    const rate = games > 0 ? `${Math.round((win / games) * 100)}%` : "—";
    return { levels, win, loss, draw, games, rate };
  },

  /* ---------- UI描画 ---------- */
  renderAll() {
    const available = this.isAvailable();
    const unavailEl = document.getElementById("friend-unavailable-note");
    const bodyEl = document.getElementById("friend-section-body");
    const countBadge = document.getElementById("friend-count-badge");

    if (unavailEl) {
      unavailEl.style.display = available ? "none" : "block";
    }
    if (bodyEl) {
      bodyEl.style.display = available ? "block" : "none";
    }
    if (countBadge) {
      countBadge.textContent = available ? `${this.friendsMap.size}人` : "未ログイン";
    }

    if (available) {
      this.renderRequests();
      this.renderFriendList();
    }
    this.renderInviteBanner();
  },

  renderRequests() {
    const wrap = document.getElementById("friend-requests-wrap");
    const listEl = document.getElementById("friend-requests-list");
    const badge = document.getElementById("friend-requests-count");
    if (!wrap || !listEl) return;

    const count = this.incomingRequests.length;
    wrap.style.display = count > 0 ? "block" : "none";
    if (badge) badge.textContent = `${count}件`;
    if (count === 0) {
      listEl.innerHTML = "";
      return;
    }

    listEl.innerHTML = "";
    this.incomingRequests.forEach(req => {
      const prof = req.fromProfile || {};
      const name = this.formatOtherName(prof.name);
      const avatar = ProfileApp.sanitizeRemoteAvatar(prof.avatar);

      const row = document.createElement("div");
      row.className = "friend-request-row";

      const left = document.createElement("div");
      left.className = "friend-request-left";

      const avEl = document.createElement("span");
      avEl.className = "avatar-circle avatar-peer";
      ProfileApp.renderAvatarElement(avEl, avatar);

      const info = document.createElement("div");
      info.className = "friend-request-info";
      const nameEl = document.createElement("div");
      nameEl.className = "friend-name";
      nameEl.textContent = name;
      const subEl = document.createElement("div");
      subEl.className = "friend-sub";
      subEl.textContent = "フレンド申請が届いています";
      info.appendChild(nameEl);
      info.appendChild(subEl);

      left.appendChild(avEl);
      left.appendChild(info);

      const actions = document.createElement("div");
      actions.className = "friend-request-actions";

      const okBtn = document.createElement("button");
      okBtn.type = "button";
      okBtn.className = "btn btn-primary btn-sm";
      okBtn.textContent = "承認";
      okBtn.addEventListener("click", () => this.acceptRequest(req));

      const ngBtn = document.createElement("button");
      ngBtn.type = "button";
      ngBtn.className = "btn btn-sm";
      ngBtn.textContent = "拒否";
      ngBtn.addEventListener("click", () => this.declineRequest(req));

      actions.appendChild(okBtn);
      actions.appendChild(ngBtn);

      row.appendChild(left);
      row.appendChild(actions);
      listEl.appendChild(row);
    });
  },

  renderFriendList() {
    const listEl = document.getElementById("friend-list");
    const emptyEl = document.getElementById("friend-list-empty");
    const countBadge = document.getElementById("friend-count-badge");
    if (!listEl) return;

    const friends = Array.from(this.friendsMap.values());
    if (countBadge) {
      countBadge.textContent = this.isAvailable() ? `${friends.length}人` : "未ログイン";
    }

    listEl.innerHTML = "";
    if (friends.length === 0) {
      if (emptyEl) emptyEl.style.display = "block";
      return;
    }
    if (emptyEl) emptyEl.style.display = "none";

    friends.forEach(f => {
      const prog = this.calcProgressSummary(f.progress);
      const rec = this.calcRecordsSummary(f.records);
      const isExpanded = this.expandedFriendUid === f.uid;
      const presence = (typeof FriendChatApp !== "undefined" && typeof FriendChatApp.getPresenceInfo === "function")
        ? FriendChatApp.getPresenceInfo(f.uid)
        : { online: false, label: "オフライン", lastSeen: 0 };
      const hasUnread = (typeof FriendChatApp !== "undefined" && typeof FriendChatApp.hasUnread === "function")
        ? FriendChatApp.hasUnread(f.uid)
        : false;

      const card = document.createElement("div");
      card.className = "friend-card" + (isExpanded ? " is-expanded" : "");
      card.dataset.friendUid = f.uid;

      const top = document.createElement("div");
      top.className = "friend-card-top";

      const main = document.createElement("div");
      main.className = "friend-card-main";

      const avWrap = document.createElement("div");
      avWrap.className = "friend-avatar-wrap";

      const avEl = document.createElement("span");
      avEl.className = "avatar-circle avatar-peer";
      ProfileApp.renderAvatarElement(avEl, f.avatar);

      const dotEl = document.createElement("span");
      dotEl.className = "presence-dot " + (presence.online ? "is-online" : "is-offline");
      dotEl.setAttribute("data-friend-presence-dot", "");
      dotEl.setAttribute("title", presence.label);
      dotEl.setAttribute("aria-hidden", "true");

      avWrap.appendChild(avEl);
      avWrap.appendChild(dotEl);

      const textWrap = document.createElement("div");
      textWrap.className = "friend-card-text";

      const nameRow = document.createElement("div");
      nameRow.className = "friend-name-row";

      const nameEl = document.createElement("span");
      nameEl.className = "friend-name";
      nameEl.textContent = f.name;

      const statusEl = document.createElement("span");
      statusEl.className = "friend-presence-label " + (presence.online ? "is-online" : "is-offline");
      statusEl.setAttribute("data-friend-presence-label", "");
      statusEl.textContent = presence.label;

      nameRow.appendChild(nameEl);
      nameRow.appendChild(statusEl);

      const bioEl = document.createElement("div");
      bioEl.className = "friend-bio" + (f.bio ? "" : " is-empty");
      bioEl.textContent = f.bio || "ひとこと未設定";

      const statsRow = document.createElement("div");
      statsRow.className = "friend-stats-chips";
      statsRow.innerHTML =
        `<span class="friend-chip">学習 ${prog.pct}%（${prog.doneUnits}/${prog.totalUnits}単元）</span>` +
        `<span class="friend-chip">CPU戦 ${rec.win}勝${rec.loss}敗${rec.draw}分（勝率 ${rec.rate}）</span>`;

      textWrap.appendChild(nameRow);
      textWrap.appendChild(bioEl);
      textWrap.appendChild(statsRow);

      main.appendChild(avWrap);
      main.appendChild(textWrap);

      const actions = document.createElement("div");
      actions.className = "friend-card-actions";

      const inviteBtn = document.createElement("button");
      inviteBtn.type = "button";
      inviteBtn.className = "btn btn-primary btn-sm";
      inviteBtn.textContent = "対戦に招待";
      inviteBtn.addEventListener("click", () => this.sendMatchInvite(f));

      const chatBtn = document.createElement("button");
      chatBtn.type = "button";
      chatBtn.className = "btn btn-sm friend-chat-btn";
      const chatLabel = document.createElement("span");
      chatLabel.textContent = "チャット";
      const unreadBadge = document.createElement("span");
      unreadBadge.className = "friend-unread-badge";
      unreadBadge.setAttribute("data-friend-unread-badge", "");
      unreadBadge.setAttribute("aria-label", "未読メッセージあり");
      unreadBadge.textContent = "NEW";
      unreadBadge.style.display = hasUnread ? "inline-flex" : "none";
      chatBtn.appendChild(chatLabel);
      chatBtn.appendChild(unreadBadge);
      chatBtn.addEventListener("click", () => {
        if (typeof FriendChatApp !== "undefined") {
          FriendChatApp.openChat(f);
        }
      });

      const detailBtn = document.createElement("button");
      detailBtn.type = "button";
      detailBtn.className = "btn btn-sm";
      detailBtn.textContent = isExpanded ? "閉じる" : "詳細";
      detailBtn.addEventListener("click", () => {
        this.expandedFriendUid = isExpanded ? null : f.uid;
        this.renderFriendList();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger btn-sm";
      delBtn.textContent = "削除";
      delBtn.addEventListener("click", () => this.removeFriend(f.uid, f.name));

      actions.appendChild(inviteBtn);
      actions.appendChild(chatBtn);
      actions.appendChild(detailBtn);
      actions.appendChild(delBtn);

      top.appendChild(main);
      top.appendChild(actions);
      card.appendChild(top);

      if (isExpanded) {
        const detail = document.createElement("div");
        detail.className = "friend-detail-panel";

        const bioFull = document.createElement("div");
        bioFull.className = "friend-detail-bio";
        bioFull.textContent = f.bio ? `ひとこと：${f.bio}` : "ひとこと：未設定";
        detail.appendChild(bioFull);

        const progLine = document.createElement("div");
        progLine.className = "friend-detail-meta";
        progLine.textContent = `学習進捗：単元 ${prog.doneUnits}/${prog.totalUnits} ・ 演習 ${prog.doneQuestions}/${prog.totalQuestions}（達成率 ${prog.pct}%）`;
        detail.appendChild(progLine);

        const lvList = document.createElement("div");
        lvList.className = "friend-detail-levels";
        const metaList = [
          { key: "1", label: "CPU Lv1" },
          { key: "2", label: "CPU Lv2" },
          { key: "3", label: "CPU Lv3" }
        ];
        metaList.forEach(m => {
          const r = rec.levels[m.key];
          const g = r.win + r.loss + r.draw;
          const rt = g > 0 ? `${Math.round((r.win / g) * 100)}%` : "—";
          const item = document.createElement("div");
          item.className = "friend-detail-lv-row";
          item.innerHTML =
            `<span>${m.label}</span>` +
            `<span>${r.win}勝 ${r.loss}敗 ${r.draw}分（勝率 ${rt}）</span>`;
          lvList.appendChild(item);
        });
        detail.appendChild(lvList);
        card.appendChild(detail);
      }

      listEl.appendChild(card);
    });
  },

  renderInviteBanner() {
    const banner = document.getElementById("match-invite-banner");
    const avatarEl = document.getElementById("invite-banner-avatar");
    const textEl = document.getElementById("invite-banner-text");
    if (!banner) return;

    const inv = this.getActiveIncomingInvite();
    const isPlayingOnline = typeof OnlineMatch !== "undefined" && OnlineMatch.isPlaying();
    if (!inv || !this.isAvailable() || isPlayingOnline) {
      banner.style.display = "none";
      return;
    }

    const safeName = this.formatOtherName(inv.fromName);
    if (avatarEl) {
      ProfileApp.renderAvatarElement(avatarEl, ProfileApp.sanitizeRemoteAvatar(inv.fromAvatar));
    }
    if (textEl) {
      textEl.textContent = `${safeName}さんから対戦招待が届いています`;
    }
    banner.style.display = "flex";
  }
};