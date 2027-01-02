/* ============================================================================
   DEVELOPER ADMIN DASHBOARD LAYER（開発者ダッシュボード：#tab-admin）
   - 管理者（UID / 任意メール）のみ表示・アクセス可能
   - 要望・バグ管理 / ユーザー状況 / 軽量CSS統計グラフ / 全体お知らせ配信
   - 純粋なJS（ES Modules不使用・file://オフライン互換）
   ============================================================================ */

// 管理者設定（公開リポジトリでも個人メールを晒さないよう UID 判定がデフォルト）
const ADMIN_UIDS = ["3Upa8oaPGxQwPvrhWKpbNOfbWRi1"];
const ADMIN_EMAILS = []; // 必要なら小文字メールを追加（user.emailVerified === true と併用判定）

const AdminApp = {
  ONLINE_THRESHOLD_MS: 150 * 1000,      // friend-chat.js と同じ基準（2分30秒）
  DAY_MS: 24 * 60 * 60 * 1000,
  WEEK_MS: 7 * 24 * 60 * 60 * 1000,
  ANN_TITLE_MAX: 60,
  ANN_BODY_MAX: 200,

  SKIN_LABELS: {
    classic: "クラシック緑",
    wood: "木目調（和モダン）",
    pastel: "パステルミント",
    cyber: "サイバーネオン",
    royal: "ロイヤルゴールド"
  },

  ACTION_TAB_LABELS: {
    "": "遷移なし",
    home: "ホーム",
    lesson: "授業",
    practice: "問題",
    play: "対戦",
    lab: "検討室",
    friends: "フレンド",
    glossary: "用語集",
    records: "マイページ",
    settings: "設定",
    help: "ヘルプ"
  },

  initialized: false,
  activeSubtab: "feedback", // "feedback" | "users" | "stats" | "announcements"
  isLoading: false,
  hasLoadedOnce: false,
  lastLoadedAt: 0,

  // 取得キャッシュ
  usersList: [],
  feedbackList: [],
  announcementsList: [],

  // フィルタ状態
  fbCategoryFilter: "all",
  fbStatusFilter: "all",
  userSearchQuery: "",

  /* ---------- 初期化 ---------- */
  init() {
    if (this.initialized) return;
    this.initialized = true;

    this.bindEvents();
    this.hookCloudSyncAuth();
    this.refreshAccess();
  },

  /* CloudSync.handleAuthStateChanged に非侵襲フック（firebase.js を変更しない） */
  hookCloudSyncAuth() {
    if (typeof CloudSync === "undefined" || CloudSync.__adminAuthHooked) return;
    CloudSync.__adminAuthHooked = true;

    if (typeof CloudSync.handleAuthStateChanged === "function") {
      const origHandler = CloudSync.handleAuthStateChanged.bind(CloudSync);
      CloudSync.handleAuthStateChanged = async user => {
        const res = await origHandler(user);
        this.refreshAccess();
        return res;
      };
    }
  },

  /* ---------- 管理者判定・アクセス制御 ---------- */
  getCurrentUser() {
    if (typeof CloudSync !== "undefined" && CloudSync.user) {
      return CloudSync.user;
    }
    try {
      if (typeof CloudSync !== "undefined" && CloudSync.auth && CloudSync.auth.currentUser) {
        return CloudSync.auth.currentUser;
      }
    } catch (e) {}
    return null;
  },

  isFirestoreReady() {
    return typeof CloudSync !== "undefined" && CloudSync.isAvailable() && Boolean(CloudSync.db);
  },

  isAdminUser(user) {
    if (!user || typeof user !== "object") return false;

    const uid = typeof user.uid === "string" ? user.uid.trim() : "";
    if (uid && Array.isArray(ADMIN_UIDS)) {
      const matchedUid = ADMIN_UIDS.some(entry => {
        if (typeof entry !== "string") return false;
        const clean = entry.trim();
        if (!clean || clean === "ここに自分のFirebaseのUIDを貼る") return false;
        return clean === uid;
      });
      if (matchedUid) return true;
    }

    if (Array.isArray(ADMIN_EMAILS) && ADMIN_EMAILS.length > 0) {
      const email = typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
      if (email && user.emailVerified === true) {
        const matchedEmail = ADMIN_EMAILS.some(entry => {
          return typeof entry === "string" && entry.trim().toLowerCase() === email;
        });
        if (matchedEmail) return true;
      }
    }

    return false;
  },

  isAdmin() {
    return this.isAdminUser(this.getCurrentUser());
  },

  refreshAccess() {
    const allowed = this.isAdmin();
    const drawerBtn = document.getElementById("btn-drawer-admin");
    if (drawerBtn) {
      drawerBtn.hidden = !allowed;
    }

    // 非管理者が #tab-admin を表示中だった場合は即座にホームへ戻す
    if (!allowed) {
      const adminTabEl = document.getElementById("tab-admin");
      const isShowingAdmin = Boolean(
        (typeof currentActiveTab !== "undefined" && currentActiveTab === "admin") ||
        (adminTabEl && adminTabEl.classList.contains("active"))
      );
      if (isShowingAdmin && typeof switchTab === "function") {
        switchTab("home");
      }
    }
    return allowed;
  },

  /* タブが開かれたときに app.js から呼ばれる */
  onOpen() {
    if (!this.isAdmin()) {
      this.refreshAccess();
      if (typeof switchTab === "function") {
        switchTab("home");
      }
      return false;
    }

    this.selectSubtab(this.activeSubtab);
    this.updateAnnCharCounts();

    if (!this.isFirestoreReady()) {
      this.setStatus("オフライン環境またはFirebase未接続のため、データを取得できません。", "warn");
      return true;
    }

    if (!this.hasLoadedOnce) {
      this.loadAllData();
    } else {
      this.renderAll();
    }
    return true;
  },

  /* ---------- UIイベント登録 ---------- */
  bindEvents() {
    const refreshBtn = document.getElementById("btn-admin-refresh");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", () => this.loadAllData());
    }

    // サブタブ切替
    document.querySelectorAll("[data-admin-subtab]").forEach(btn => {
      btn.addEventListener("click", () => {
        this.selectSubtab(btn.dataset.adminSubtab);
      });
    });

    // フィードバック絞り込み
    const fbCatSelect = document.getElementById("admin-fb-filter-cat");
    const fbStatusSelect = document.getElementById("admin-fb-filter-status");
    if (fbCatSelect) {
      fbCatSelect.addEventListener("change", () => {
        this.fbCategoryFilter = fbCatSelect.value || "all";
        this.renderFeedbackTab();
      });
    }
    if (fbStatusSelect) {
      fbStatusSelect.addEventListener("change", () => {
        this.fbStatusFilter = fbStatusSelect.value || "all";
        this.renderFeedbackTab();
      });
    }

    // エクスポートボタン
    const exportJsonBtn = document.getElementById("btn-admin-export-json");
    const exportCsvBtn = document.getElementById("btn-admin-export-csv");
    if (exportJsonBtn) {
      exportJsonBtn.addEventListener("click", () => this.exportFeedbackJson());
    }
    if (exportCsvBtn) {
      exportCsvBtn.addEventListener("click", () => this.exportFeedbackCsv());
    }

    // ユーザー検索
    const userSearchInput = document.getElementById("admin-user-search");
    if (userSearchInput) {
      userSearchInput.addEventListener("input", () => {
        this.userSearchQuery = String(userSearchInput.value || "").trim().toLowerCase();
        this.renderUsersTab();
      });
    }

    // お知らせ配信フォーム
    const annTitleInput = document.getElementById("admin-ann-title");
    const annBodyInput = document.getElementById("admin-ann-body");
    const annSendBtn = document.getElementById("btn-admin-ann-send");
    if (annTitleInput) {
      annTitleInput.addEventListener("input", () => this.updateAnnCharCounts());
    }
    if (annBodyInput) {
      annBodyInput.addEventListener("input", () => this.updateAnnCharCounts());
    }
    if (annSendBtn) {
      annSendBtn.addEventListener("click", () => this.publishAnnouncement());
    }
  },

  selectSubtab(subtab) {
    const valid = ["feedback", "users", "stats", "announcements"];
    const target = valid.includes(subtab) ? subtab : "feedback";
    this.activeSubtab = target;

    document.querySelectorAll("[data-admin-subtab]").forEach(btn => {
      const isSelected = btn.dataset.adminSubtab === target;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-selected", isSelected ? "true" : "false");
    });

    valid.forEach(name => {
      const panel = document.getElementById(`admin-panel-${name}`);
      if (panel) {
        panel.style.display = name === target ? "block" : "none";
      }
    });
  },

  setStatus(text = "", type = "") {
    const el = document.getElementById("admin-status-box");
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

  setAnnStatus(text = "", type = "") {
    const el = document.getElementById("admin-ann-status");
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

  /* ---------- Firestore 一括データ読み込み ---------- */
  async loadAllData() {
    if (!this.isAdmin()) {
      this.refreshAccess();
      return;
    }
    if (!this.isFirestoreReady()) {
      this.setStatus("オフライン環境またはFirebase未接続のため、データを取得できません。", "warn");
      return;
    }
    if (this.isLoading) return;

    this.isLoading = true;
    const refreshBtn = document.getElementById("btn-admin-refresh");
    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = "読み込み中…";
    }
    this.setStatus("Firestore から最新データを読み込んでいます…", "");

    const errors = [];
    const db = CloudSync.db;

    const loadUsers = async () => {
      try {
        const snap = await db.collection("users").get();
        const list = [];
        snap.forEach(doc => {
          list.push(this.normalizeUserDoc(doc.id, doc.data() || {}));
        });
        this.usersList = list;
      } catch (err) {
        errors.push("users");
      }
    };

    const loadFeedback = async () => {
      try {
        const snap = await db.collection("feedback").get();
        const list = [];
        snap.forEach(doc => {
          list.push(this.normalizeFeedbackDoc(doc.id, doc.data() || {}));
        });
        list.sort((a, b) => b.createdAt - a.createdAt);
        this.feedbackList = list;
      } catch (err) {
        errors.push("feedback");
      }
    };

    const loadAnnouncements = async () => {
      try {
        const snap = await db.collection("announcements").get();
        const list = [];
        snap.forEach(doc => {
          list.push(this.normalizeAnnouncementDoc(doc.id, doc.data() || {}));
        });
        list.sort((a, b) => b.createdAt - a.createdAt);
        this.announcementsList = list;
      } catch (err) {
        errors.push("announcements");
      }
    };

    try {
      await Promise.all([loadUsers(), loadFeedback(), loadAnnouncements()]);
      this.hasLoadedOnce = true;
      this.lastLoadedAt = Date.now();
      this.renderAll();

      const timeStr = this.formatDateTime(this.lastLoadedAt);
      if (errors.length === 0) {
        this.setStatus(`最新データを取得しました（最終更新：${timeStr}）`, "ok");
      } else {
        this.setStatus(`一部コレクションの取得に失敗しました（${errors.join(", ")}）。Firestore ルールや通信環境を確認してください。`, "warn");
      }
    } finally {
      this.isLoading = false;
      if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.textContent = "更新";
      }
    }
  },

  /* ---------- ドキュメント正規化（欠損フィールド対策） ---------- */
  normalizeUserDoc(uid, raw) {
    const profile = (raw.profile && typeof raw.profile === "object") ? raw.profile : {};
    const progress = (raw.progress && typeof raw.progress === "object") ? raw.progress : {};
    const records = (raw.records && typeof raw.records === "object") ? raw.records : {};
    const levels = (records.levels && typeof records.levels === "object") ? records.levels : {};
    const achievements = (raw.achievements && typeof raw.achievements === "object") ? raw.achievements : {};

    const rawName = typeof profile.name === "string" ? profile.name.trim() : "";
    const name = rawName || "（名前未設定）";

    const completedUnits = Array.isArray(progress.completedUnits)
      ? progress.completedUnits.filter(id => typeof id === "string" && id)
      : [];
    const completedQuestions = Array.isArray(progress.completedQuestions)
      ? progress.completedQuestions.filter(id => typeof id === "string" && id)
      : [];

    let win = 0, loss = 0, draw = 0;
    ["1", "2", "3"].forEach(lv => {
      const entry = levels[lv];
      if (entry && typeof entry === "object") {
        win += Math.max(0, Math.floor(Number(entry.win) || 0));
        loss += Math.max(0, Math.floor(Number(entry.loss) || 0));
        draw += Math.max(0, Math.floor(Number(entry.draw) || 0));
      }
    });

    let unlockedCount = 0;
    if (Array.isArray(achievements.unlocked)) {
      unlockedCount = achievements.unlocked.length;
    } else if (achievements.unlocked && typeof achievements.unlocked === "object") {
      unlockedCount = Object.keys(achievements.unlocked).filter(k => Boolean(achievements.unlocked[k])).length;
    }

    const equippedTitleId = typeof achievements.equippedTitle === "string" ? achievements.equippedTitle : "";
    const selectedSkinId = typeof achievements.selectedSkin === "string" ? achievements.selectedSkin : "";

    let accountType = "unknown"; // "registered" | "guest" | "unknown"
    if (typeof raw.isAnonymous === "boolean") {
      accountType = raw.isAnonymous ? "guest" : "registered";
    } else if (typeof raw.email === "string" && raw.email.trim()) {
      accountType = "registered";
    } else {
      const curUser = this.getCurrentUser();
      if (curUser && curUser.uid === uid) {
        accountType = curUser.isAnonymous ? "guest" : "registered";
      }
    }

    return {
      uid: String(uid || ""),
      friendCode: typeof raw.friendCode === "string" ? raw.friendCode : "",
      name,
      isOnline: Boolean(raw.isOnline),
      lastSeen: Number(raw.lastSeen) || 0,
      updatedAt: Number(raw.updatedAt) || 0,
      completedUnits,
      completedQuestions,
      win,
      loss,
      draw,
      games: win + loss + draw,
      unlockedCount,
      equippedTitleId,
      selectedSkinId,
      accountType
    };
  },

  normalizeFeedbackDoc(id, raw) {
    const rawCat = typeof raw.category === "string" ? raw.category : "other";
    const category = (rawCat === "bug" || rawCat === "feature" || rawCat === "other") ? rawCat : "other";
    const rawStatus = typeof raw.status === "string" ? raw.status : "open";
    const status = (rawStatus === "in_progress" || rawStatus === "done") ? rawStatus : "open";

    return {
      id: String(id || ""),
      fromUid: typeof raw.fromUid === "string" ? raw.fromUid : "",
      fromName: typeof raw.fromName === "string" && raw.fromName.trim() ? raw.fromName.trim() : "匿名ユーザー",
      category,
      status,
      message: typeof raw.message === "string" ? raw.message : "",
      appVersion: typeof raw.appVersion === "string" ? raw.appVersion : "",
      userAgent: typeof raw.userAgent === "string" ? raw.userAgent : "",
      createdAt: Number(raw.createdAt) || 0
    };
  },

  normalizeAnnouncementDoc(id, raw) {
    return {
      id: String(id || ""),
      title: typeof raw.title === "string" ? raw.title : "",
      body: typeof raw.body === "string" ? raw.body : "",
      actionTab: typeof raw.actionTab === "string" ? raw.actionTab : "",
      createdAt: Number(raw.createdAt) || 0
    };
  },

  /* ---------- 共通ヘルパー ---------- */
  isUserOnline(u, now = Date.now()) {
    return Boolean(u && u.isOnline === true && u.lastSeen > 0 && (now - u.lastSeen) <= this.ONLINE_THRESHOLD_MS);
  },

  getUserActivityTs(u) {
    if (!u) return 0;
    return u.lastSeen > 0 ? u.lastSeen : (u.updatedAt > 0 ? u.updatedAt : 0);
  },

  getTotalReadyUnits() {
    if (typeof STEP2_CURRICULUM === "undefined" || !Array.isArray(STEP2_CURRICULUM.blocks)) {
      return 0;
    }
    let total = 0;
    STEP2_CURRICULUM.blocks.forEach(b => {
      if (b && b.status === "ready" && Array.isArray(b.units)) {
        total += b.units.length;
      }
    });
    return total;
  },

  resolveTitleLabel(titleId) {
    if (!titleId) return "";
    if (typeof AchievementsApp !== "undefined" && typeof AchievementsApp.getAchievementDef === "function") {
      const def = AchievementsApp.getAchievementDef(titleId);
      if (def && def.title) return def.title;
      if (def && def.name) return def.name;
    }
    return titleId;
  },

  resolveSkinLabel(skinId) {
    if (!skinId) return "";
    if (typeof AchievementsApp !== "undefined" && typeof AchievementsApp.getSkinDef === "function") {
      const def = AchievementsApp.getSkinDef(skinId);
      if (def && def.name) return def.name;
    }
    return this.SKIN_LABELS[skinId] || skinId;
  },

  getCategoryLabel(cat) {
    if (cat === "bug") return "バグ報告";
    if (cat === "feature") return "新機能要望";
    return "その他";
  },

  getStatusLabel(status) {
    if (status === "in_progress") return "対応中";
    if (status === "done") return "完了";
    return "未対応";
  },

  formatRelativeTime(ts, now = Date.now()) {
    const t = Number(ts) || 0;
    if (t <= 0) return "記録なし";
    const diff = Math.max(0, now - t);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "たった今";
    if (mins < 60) return `${mins}分前`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}時間前`;
    const days = Math.floor(hours / 24);
    return `${days}日前`;
  },

  formatDateTime(ts) {
    const t = Number(ts) || 0;
    if (t <= 0) return "不明";
    const d = new Date(t);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${y}/${m}/${day} ${hh}:${mm}`;
  },

  /* ---------- 全体描画 ---------- */
  renderAll() {
    this.renderSummaryCards();
    this.renderFeedbackTab();
    this.renderUsersTab();
    this.renderStatsTab();
    this.renderAnnouncementsTab();
  },

  /* ---------- A. サマリーカード（4枚） ---------- */
  renderSummaryCards() {
    const now = Date.now();
    const users = this.usersList;
    const totalUsers = users.length;

    let onlineCount = 0;
    let active24hCount = 0;
    let registeredCount = 0;
    let guestCount = 0;
    let sumUnits = 0;
    let sumUnlocked = 0;
    let sumGames = 0;

    users.forEach(u => {
      if (this.isUserOnline(u, now)) onlineCount++;
      const ts = this.getUserActivityTs(u);
      if (ts > 0 && (now - ts) <= this.DAY_MS) active24hCount++;

      if (u.accountType === "registered") registeredCount++;
      else if (u.accountType === "guest") guestCount++;

      sumUnits += u.completedUnits.length;
      sumUnlocked += u.unlockedCount;
      sumGames += u.games;
    });

    const openFbCount = this.feedbackList.filter(f => f.status === "open").length;
    const totalReadyUnits = this.getTotalReadyUnits();
    const avgUnits = totalUsers > 0 ? (sumUnits / totalUsers) : 0;
    const avgPct = (totalReadyUnits > 0 && totalUsers > 0)
      ? Math.round((avgUnits / totalReadyUnits) * 100)
      : 0;

    const onlineEl = document.getElementById("admin-stat-online");
    const onlineSubEl = document.getElementById("admin-stat-online-sub");
    if (onlineEl) onlineEl.textContent = `${onlineCount}人`;
    if (onlineSubEl) onlineSubEl.textContent = `直近24時間：${active24hCount}人`;

    const usersEl = document.getElementById("admin-stat-users");
    const usersSubEl = document.getElementById("admin-stat-users-sub");
    if (usersEl) usersEl.textContent = `${totalUsers}件`;
    if (usersSubEl) {
      const unknownCount = totalUsers - registeredCount - guestCount;
      if (registeredCount > 0 || guestCount > 0) {
        const parts = [`ログイン済 ${registeredCount}`, `ゲスト ${guestCount}`];
        if (unknownCount > 0) parts.push(`不明 ${unknownCount}`);
        usersSubEl.textContent = parts.join(" / ");
      } else {
        usersSubEl.textContent = totalUsers > 0 ? "内訳：種別未記録" : "データなし";
      }
    }

    const openFbEl = document.getElementById("admin-stat-open-fb");
    const openFbSubEl = document.getElementById("admin-stat-open-fb-sub");
    if (openFbEl) openFbEl.textContent = `${openFbCount}件`;
    if (openFbSubEl) openFbSubEl.textContent = `全報告：${this.feedbackList.length}件`;

    const progEl = document.getElementById("admin-stat-progress");
    const progSubEl = document.getElementById("admin-stat-progress-sub");
    if (progEl) {
      progEl.textContent = totalReadyUnits > 0
        ? `${avgPct}%`
        : `${avgUnits.toFixed(1)}単元`;
    }
    if (progSubEl) {
      progSubEl.textContent = `平均 ${avgUnits.toFixed(1)}単元 / 累計実績 ${sumUnlocked} / 対局 ${sumGames}`;
    }

    // サブタブの未対応バッジ更新
    const fbTabBadge = document.getElementById("admin-tab-fb-badge");
    if (fbTabBadge) {
      if (openFbCount > 0) {
        fbTabBadge.textContent = String(openFbCount);
        fbTabBadge.style.display = "inline-flex";
      } else {
        fbTabBadge.textContent = "";
        fbTabBadge.style.display = "none";
      }
    }
  },

  /* ---------- B. サブタブ1：バグ報告・新機能要望 ---------- */
  renderFeedbackTab() {
    const listEl = document.getElementById("admin-fb-list");
    const emptyEl = document.getElementById("admin-fb-empty");
    const countEl = document.getElementById("admin-fb-count");
    if (!listEl) return;

    const filtered = this.feedbackList.filter(item => {
      if (this.fbCategoryFilter !== "all" && item.category !== this.fbCategoryFilter) {
        return false;
      }
      if (this.fbStatusFilter !== "all" && item.status !== this.fbStatusFilter) {
        return false;
      }
      return true;
    });

    if (countEl) {
      countEl.textContent = `${filtered.length} / ${this.feedbackList.length}件`;
    }

    listEl.innerHTML = "";
    if (filtered.length === 0) {
      if (emptyEl) emptyEl.style.display = "block";
      return;
    }
    if (emptyEl) emptyEl.style.display = "none";

    filtered.forEach(item => {
      const card = document.createElement("div");
      card.className = "admin-fb-card is-status-" + item.status;

      // ヘッダ行（送信者・カテゴリ・ステータス・日時）
      const head = document.createElement("div");
      head.className = "admin-fb-head";

      const headLeft = document.createElement("div");
      headLeft.className = "admin-fb-head-left";

      const catBadge = document.createElement("span");
      catBadge.className = "admin-badge admin-badge-cat-" + item.category;
      catBadge.textContent = this.getCategoryLabel(item.category);

      const statusBadge = document.createElement("span");
      statusBadge.className = "admin-badge admin-badge-status-" + item.status;
      statusBadge.textContent = this.getStatusLabel(item.status);

      const senderEl = document.createElement("strong");
      senderEl.className = "admin-fb-sender";
      senderEl.textContent = item.fromName;

      headLeft.appendChild(catBadge);
      headLeft.appendChild(statusBadge);
      headLeft.appendChild(senderEl);

      const dateEl = document.createElement("span");
      dateEl.className = "admin-fb-date";
      dateEl.textContent = this.formatDateTime(item.createdAt);

      head.appendChild(headLeft);
      head.appendChild(dateEl);
      card.appendChild(head);

      // 本文（必ず textContent で描画）
      const bodyEl = document.createElement("div");
      bodyEl.className = "admin-fb-body";
      bodyEl.textContent = item.message || "（本文なし）";
      card.appendChild(bodyEl);

      // メタ情報（バージョン・UID・UserAgent）
      const metaEl = document.createElement("div");
      metaEl.className = "admin-fb-meta";

      const verSpan = document.createElement("span");
      verSpan.className = "admin-meta-chip";
      verSpan.textContent = `Ver: ${item.appVersion || "不明"}`;
      metaEl.appendChild(verSpan);

      if (item.fromUid) {
        const uidSpan = document.createElement("span");
        uidSpan.className = "admin-meta-chip";
        uidSpan.textContent = `UID: ${item.fromUid.slice(0, 8)}…`;
        uidSpan.title = item.fromUid;
        metaEl.appendChild(uidSpan);
      }

      if (item.userAgent) {
        const uaSpan = document.createElement("div");
        uaSpan.className = "admin-fb-ua";
        uaSpan.textContent = `UA: ${item.userAgent}`;
        metaEl.appendChild(uaSpan);
      }
      card.appendChild(metaEl);

      // 操作ボタン行（ステータス変更・削除）
      const actions = document.createElement("div");
      actions.className = "admin-fb-actions";

      const statusDefs = [
        { value: "open", label: "未対応" },
        { value: "in_progress", label: "対応中" },
        { value: "done", label: "完了" }
      ];

      statusDefs.forEach(st => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-sm admin-status-btn" + (item.status === st.value ? " active" : "");
        btn.textContent = st.label;
        btn.disabled = item.status === st.value;
        btn.addEventListener("click", () => this.updateFeedbackStatus(item.id, st.value));
        actions.appendChild(btn);
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-sm btn-danger admin-fb-del-btn";
      delBtn.textContent = "削除";
      delBtn.addEventListener("click", () => this.deleteFeedback(item));
      actions.appendChild(delBtn);

      card.appendChild(actions);
      listEl.appendChild(card);
    });
  },

  async updateFeedbackStatus(docId, nextStatus) {
    if (!this.isAdmin() || !this.isFirestoreReady() || !docId) return;
    try {
      await CloudSync.db.collection("feedback").doc(docId).update({
        status: nextStatus
      });
      const target = this.feedbackList.find(f => f.id === docId);
      if (target) target.status = nextStatus;
      this.renderSummaryCards();
      this.renderFeedbackTab();
      this.renderStatsTab();
      this.setStatus(`報告ステータスを「${this.getStatusLabel(nextStatus)}」に更新しました。`, "ok");
    } catch (err) {
      this.setStatus("ステータスの更新に失敗しました。Firestore ルールまたは通信環境を確認してください。", "ng");
    }
  },

  async deleteFeedback(item) {
    if (!this.isAdmin() || !this.isFirestoreReady() || !item || !item.id) return;
    const preview = (item.message || "").slice(0, 40);
    const ok = window.confirm(`この報告を削除しますか？\n送信者：${item.fromName}\n内容：${preview}`);
    if (!ok) return;

    try {
      await CloudSync.db.collection("feedback").doc(item.id).delete();
      this.feedbackList = this.feedbackList.filter(f => f.id !== item.id);
      this.renderSummaryCards();
      this.renderFeedbackTab();
      this.renderStatsTab();
      this.setStatus("報告を削除しました。", "ok");
    } catch (err) {
      this.setStatus("報告の削除に失敗しました。Firestore ルールまたは通信環境を確認してください。", "ng");
    }
  },

  triggerFileDownload(filename, content, mimeType) {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (e) {
      this.setStatus("ファイルのダウンロードに失敗しました。", "ng");
    }
  },

  exportFeedbackJson() {
    if (!this.isAdmin()) return;
    const stamp = new Date().toISOString().slice(0, 10);
    const json = JSON.stringify(this.feedbackList, null, 2);
    this.triggerFileDownload(`othello-feedback-${stamp}.json`, json, "application/json;charset=utf-8");
  },

  escapeCsvCell(val) {
    const str = String(val === null || val === undefined ? "" : val);
    return '"' + str.replace(/"/g, '""') + '"';
  },

  exportFeedbackCsv() {
    if (!this.isAdmin()) return;
    const headers = ["id", "createdAt", "dateText", "category", "status", "fromName", "fromUid", "appVersion", "message", "userAgent"];
    const rows = [headers.map(h => this.escapeCsvCell(h)).join(",")];

    this.feedbackList.forEach(item => {
      const cols = [
        item.id,
        item.createdAt,
        this.formatDateTime(item.createdAt),
        item.category,
        item.status,
        item.fromName,
        item.fromUid,
        item.appVersion,
        item.message,
        item.userAgent
      ];
      rows.push(cols.map(c => this.escapeCsvCell(c)).join(","));
    });

    const stamp = new Date().toISOString().slice(0, 10);
    const bom = "\uFEFF";
    this.triggerFileDownload(`othello-feedback-${stamp}.csv`, bom + rows.join("\r\n"), "text/csv;charset=utf-8");
  },

  /* ---------- C. サブタブ2：ユーザー状況 ---------- */
  renderUsersTab() {
    const listEl = document.getElementById("admin-users-list");
    const emptyEl = document.getElementById("admin-users-empty");
    const countEl = document.getElementById("admin-users-count");
    if (!listEl) return;

    const now = Date.now();
    const q = this.userSearchQuery;

    const sorted = this.usersList
      .filter(u => {
        if (!q) return true;
        return (
          u.name.toLowerCase().includes(q) ||
          u.friendCode.toLowerCase().includes(q) ||
          u.uid.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aOn = this.isUserOnline(a, now) ? 1 : 0;
        const bOn = this.isUserOnline(b, now) ? 1 : 0;
        if (aOn !== bOn) return bOn - aOn;
        return this.getUserActivityTs(b) - this.getUserActivityTs(a);
      });

    if (countEl) {
      countEl.textContent = `${sorted.length} / ${this.usersList.length}人`;
    }

    listEl.innerHTML = "";
    if (sorted.length === 0) {
      if (emptyEl) emptyEl.style.display = "block";
      return;
    }
    if (emptyEl) emptyEl.style.display = "none";

    const totalReadyUnits = this.getTotalReadyUnits();

    sorted.forEach(u => {
      const online = this.isUserOnline(u, now);
      const actTs = this.getUserActivityTs(u);
      const titleLabel = this.resolveTitleLabel(u.equippedTitleId);

      const row = document.createElement("div");
      row.className = "admin-user-row" + (online ? " is-online" : "");

      const main = document.createElement("div");
      main.className = "admin-user-main";

      const dot = document.createElement("span");
      dot.className = "admin-online-dot " + (online ? "is-online" : "is-offline");
      dot.setAttribute("aria-hidden", "true");

      const nameWrap = document.createElement("div");
      nameWrap.className = "admin-user-name-wrap";

      const nameLine = document.createElement("div");
      nameLine.className = "admin-user-name-line";

      const nameEl = document.createElement("strong");
      nameEl.className = "admin-user-name";
      nameEl.textContent = u.name;
      nameLine.appendChild(nameEl);

      if (titleLabel) {
        const titleEl = document.createElement("span");
        titleEl.className = "profile-title-badge admin-user-title";
        titleEl.textContent = titleLabel;
        nameLine.appendChild(titleEl);
      }

      const subLine = document.createElement("div");
      subLine.className = "admin-user-sub";
      const accessText = online
        ? "オンライン中"
        : (actTs > 0 ? `最終アクセス：${this.formatRelativeTime(actTs, now)}` : "最終アクセス：記録なし");
      const codeText = u.friendCode ? ` / コード：${u.friendCode}` : "";
      subLine.textContent = accessText + codeText;

      nameWrap.appendChild(nameLine);
      nameWrap.appendChild(subLine);

      main.appendChild(dot);
      main.appendChild(nameWrap);

      const metrics = document.createElement("div");
      metrics.className = "admin-user-metrics";

      const unitChip = document.createElement("span");
      unitChip.className = "admin-meta-chip";
      unitChip.textContent = totalReadyUnits > 0
        ? `単元 ${u.completedUnits.length}/${totalReadyUnits}`
        : `単元 ${u.completedUnits.length}`;
      metrics.appendChild(unitChip);

      const recChip = document.createElement("span");
      recChip.className = "admin-meta-chip";
      recChip.textContent = `CPU戦 ${u.win}勝${u.loss}敗${u.draw}分`;
      metrics.appendChild(recChip);

      if (u.unlockedCount > 0) {
        const achChip = document.createElement("span");
        achChip.className = "admin-meta-chip";
        achChip.textContent = `実績 ${u.unlockedCount}`;
        metrics.appendChild(achChip);
      }

      row.appendChild(main);
      row.appendChild(metrics);
      listEl.appendChild(row);
    });
  },

  /* ---------- D. サブタブ3：アプリ統計（軽量CSS横棒グラフ） ---------- */
  renderBarGroup(containerId, rows, maxValOverride = null) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = "";

    if (!Array.isArray(rows) || rows.length === 0) {
      const empty = document.createElement("div");
      empty.className = "admin-bar-empty";
      empty.textContent = "集計対象のデータがありません。";
      el.appendChild(empty);
      return;
    }

    const maxVal = maxValOverride !== null
      ? Math.max(1, maxValOverride)
      : Math.max(1, ...rows.map(r => Number(r.count) || 0));

    rows.forEach(item => {
      const count = Math.max(0, Number(item.count) || 0);
      const pct = Math.min(100, Math.round((count / maxVal) * 100));

      const row = document.createElement("div");
      row.className = "admin-bar-row";

      const head = document.createElement("div");
      head.className = "admin-bar-head";

      const labelEl = document.createElement("span");
      labelEl.className = "admin-bar-label";
      labelEl.textContent = item.label;

      const valEl = document.createElement("span");
      valEl.className = "admin-bar-val";
      valEl.textContent = item.valueText || `${count}`;

      head.appendChild(labelEl);
      head.appendChild(valEl);

      const track = document.createElement("div");
      track.className = "admin-bar-track";

      const fill = document.createElement("div");
      fill.className = "admin-bar-fill" + (item.tone ? " is-" + item.tone : "");
      fill.style.width = `${pct}%`;

      track.appendChild(fill);
      row.appendChild(head);
      row.appendChild(track);
      el.appendChild(row);
    });
  },

  renderStatsTab() {
    const now = Date.now();
    const totalFb = this.feedbackList.length;
    const totalUsers = this.usersList.length;

    // 1. フィードバックカテゴリ内訳
    const fbCatCounts = { bug: 0, feature: 0, other: 0 };
    const fbStatusCounts = { open: 0, in_progress: 0, done: 0 };
    this.feedbackList.forEach(f => {
      fbCatCounts[f.category] = (fbCatCounts[f.category] || 0) + 1;
      fbStatusCounts[f.status] = (fbStatusCounts[f.status] || 0) + 1;
    });

    this.renderBarGroup("admin-chart-fb-cat", [
      { label: "バグ報告", count: fbCatCounts.bug, valueText: `${fbCatCounts.bug}件`, tone: "danger" },
      { label: "新機能要望", count: fbCatCounts.feature, valueText: `${fbCatCounts.feature}件`, tone: "info" },
      { label: "その他", count: fbCatCounts.other, valueText: `${fbCatCounts.other}件`, tone: "neutral" }
    ], Math.max(1, totalFb));

    // 2. フィードバック対応状況内訳
    this.renderBarGroup("admin-chart-fb-status", [
      { label: "未対応", count: fbStatusCounts.open, valueText: `${fbStatusCounts.open}件`, tone: "warn" },
      { label: "対応中", count: fbStatusCounts.in_progress, valueText: `${fbStatusCounts.in_progress}件`, tone: "info" },
      { label: "完了", count: fbStatusCounts.done, valueText: `${fbStatusCounts.done}件`, tone: "ok" }
    ], Math.max(1, totalFb));

    // 3. アクティブ率の分布
    let cOnline = 0, c24h = 0, c7d = 0, cOlder = 0;
    this.usersList.forEach(u => {
      if (this.isUserOnline(u, now)) {
        cOnline++;
      } else {
        const ts = this.getUserActivityTs(u);
        if (ts > 0 && (now - ts) <= this.DAY_MS) c24h++;
        else if (ts > 0 && (now - ts) <= this.WEEK_MS) c7d++;
        else cOlder++;
      }
    });

    const pctStr = n => totalUsers > 0 ? `${n}人 (${Math.round((n / totalUsers) * 100)}%)` : "0人";
    this.renderBarGroup("admin-chart-active", [
      { label: "現在オンライン", count: cOnline, valueText: pctStr(cOnline), tone: "ok" },
      { label: "24時間以内（オフライン）", count: c24h, valueText: pctStr(c24h), tone: "info" },
      { label: "7日以内", count: c7d, valueText: pctStr(c7d), tone: "warn" },
      { label: "それ以前 / 未記録", count: cOlder, valueText: pctStr(cOlder), tone: "neutral" }
    ], Math.max(1, totalUsers));

    // 4. ブロック別クリア人数分布（そのブロックの全単元を完了した人数）
    const blockRows = [];
    if (typeof STEP2_CURRICULUM !== "undefined" && Array.isArray(STEP2_CURRICULUM.blocks)) {
      STEP2_CURRICULUM.blocks.forEach(block => {
        if (!block || block.status !== "ready" || !Array.isArray(block.units) || block.units.length === 0) return;
        const unitIds = block.units.map(u => u.id);
        let clearedUsers = 0;
        this.usersList.forEach(u => {
          const set = new Set(u.completedUnits);
          if (unitIds.every(id => set.has(id))) clearedUsers++;
        });
        blockRows.push({
          label: `ブロック${block.number}：${block.title}`,
          count: clearedUsers,
          valueText: pctStr(clearedUsers),
          tone: "accent"
        });
      });
    }
    this.renderBarGroup("admin-chart-blocks", blockRows, Math.max(1, totalUsers));

    // 5. よく装備されている称号ランキング（上位6件）
    const titleCounts = new Map();
    this.usersList.forEach(u => {
      if (!u.equippedTitleId) return;
      titleCounts.set(u.equippedTitleId, (titleCounts.get(u.equippedTitleId) || 0) + 1);
    });
    const titleRows = Array.from(titleCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id, cnt]) => ({
        label: this.resolveTitleLabel(id),
        count: cnt,
        valueText: `${cnt}人`,
        tone: "warn"
      }));
    this.renderBarGroup("admin-chart-titles", titleRows);

    // 6. よく選ばれている盤面スキンランキング
    const skinCounts = new Map();
    this.usersList.forEach(u => {
      if (!u.selectedSkinId) return;
      skinCounts.set(u.selectedSkinId, (skinCounts.get(u.selectedSkinId) || 0) + 1);
    });
    const skinRows = Array.from(skinCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([id, cnt]) => ({
        label: this.resolveSkinLabel(id),
        count: cnt,
        valueText: `${cnt}人`,
        tone: "accent"
      }));
    this.renderBarGroup("admin-chart-skins", skinRows);
  },

  /* ---------- E. サブタブ4：全体お知らせ配信 ---------- */
  updateAnnCharCounts() {
    const titleEl = document.getElementById("admin-ann-title");
    const bodyEl = document.getElementById("admin-ann-body");
    const titleCountEl = document.getElementById("admin-ann-title-count");
    const bodyCountEl = document.getElementById("admin-ann-body-count");

    if (titleEl && titleCountEl) {
      if (titleEl.value.length > this.ANN_TITLE_MAX) {
        titleEl.value = titleEl.value.slice(0, this.ANN_TITLE_MAX);
      }
      titleCountEl.textContent = `${titleEl.value.length} / ${this.ANN_TITLE_MAX}文字`;
    }
    if (bodyEl && bodyCountEl) {
      if (bodyEl.value.length > this.ANN_BODY_MAX) {
        bodyEl.value = bodyEl.value.slice(0, this.ANN_BODY_MAX);
      }
      bodyCountEl.textContent = `${bodyEl.value.length} / ${this.ANN_BODY_MAX}文字`;
    }
  },

  async publishAnnouncement() {
    if (!this.isAdmin()) return;
    if (!this.isFirestoreReady()) {
      this.setAnnStatus("オフライン環境では配信できません。", "warn");
      return;
    }

    const titleEl = document.getElementById("admin-ann-title");
    const bodyEl = document.getElementById("admin-ann-body");
    const tabEl = document.getElementById("admin-ann-tab");
    const sendBtn = document.getElementById("btn-admin-ann-send");

    const title = titleEl ? titleEl.value.trim().slice(0, this.ANN_TITLE_MAX) : "";
    const body = bodyEl ? bodyEl.value.trim().slice(0, this.ANN_BODY_MAX) : "";
    const actionTab = tabEl ? String(tabEl.value || "") : "";

    if (!title) {
      this.setAnnStatus("タイトルを入力してください。", "warn");
      if (titleEl) titleEl.focus();
      return;
    }
    if (!body) {
      this.setAnnStatus("本文を入力してください。", "warn");
      if (bodyEl) bodyEl.focus();
      return;
    }

    if (sendBtn) {
      sendBtn.disabled = true;
      sendBtn.textContent = "配信中…";
    }
    this.setAnnStatus("お知らせを配信しています…", "");

    try {
      const createdAt = Date.now();
      const docRef = await CloudSync.db.collection("announcements").add({
        title,
        body,
        actionTab,
        createdAt
      });

      this.announcementsList.unshift({
        id: docRef.id,
        title,
        body,
        actionTab,
        createdAt
      });

      if (titleEl) titleEl.value = "";
      if (bodyEl) bodyEl.value = "";
      if (tabEl) tabEl.value = "";
      this.updateAnnCharCounts();
      this.renderAnnouncementsTab();
      this.setAnnStatus("全体お知らせを配信しました！", "ok");
    } catch (err) {
      this.setAnnStatus("お知らせの配信に失敗しました。Firestore ルールまたは通信環境を確認してください。", "ng");
    } finally {
      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.textContent = "配信する";
      }
    }
  },

  async deleteAnnouncement(item) {
    if (!this.isAdmin() || !this.isFirestoreReady() || !item || !item.id) return;
    const ok = window.confirm(`このお知らせを削除しますか？\nタイトル：${item.title}`);
    if (!ok) return;

    try {
      await CloudSync.db.collection("announcements").doc(item.id).delete();
      this.announcementsList = this.announcementsList.filter(a => a.id !== item.id);
      this.renderAnnouncementsTab();
      this.setAnnStatus("お知らせを削除しました。", "ok");
    } catch (err) {
      this.setAnnStatus("お知らせの削除に失敗しました。", "ng");
    }
  },

  renderAnnouncementsTab() {
    const listEl = document.getElementById("admin-ann-list");
    const emptyEl = document.getElementById("admin-ann-empty");
    const countEl = document.getElementById("admin-ann-count");
    if (!listEl) return;

    if (countEl) {
      countEl.textContent = `${this.announcementsList.length}件`;
    }

    listEl.innerHTML = "";
    if (this.announcementsList.length === 0) {
      if (emptyEl) emptyEl.style.display = "block";
      return;
    }
    if (emptyEl) emptyEl.style.display = "none";

    this.announcementsList.forEach(item => {
      const card = document.createElement("div");
      card.className = "admin-ann-card";

      const head = document.createElement("div");
      head.className = "admin-ann-head";

      const titleEl = document.createElement("strong");
      titleEl.className = "admin-ann-title";
      titleEl.textContent = item.title || "（無題）";

      const dateEl = document.createElement("span");
      dateEl.className = "admin-fb-date";
      dateEl.textContent = this.formatDateTime(item.createdAt);

      head.appendChild(titleEl);
      head.appendChild(dateEl);
      card.appendChild(head);

      const bodyEl = document.createElement("div");
      bodyEl.className = "admin-ann-body";
      bodyEl.textContent = item.body || "";
      card.appendChild(bodyEl);

      const foot = document.createElement("div");
      foot.className = "admin-ann-foot";

      const tabChip = document.createElement("span");
      tabChip.className = "admin-meta-chip";
      const tabLabel = this.ACTION_TAB_LABELS[item.actionTab] || item.actionTab || "遷移なし";
      tabChip.textContent = `遷移先：${tabLabel}`;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-sm btn-danger";
      delBtn.textContent = "削除";
      delBtn.addEventListener("click", () => this.deleteAnnouncement(item));

      foot.appendChild(tabChip);
      foot.appendChild(delBtn);
      card.appendChild(foot);

      listEl.appendChild(card);
    });
  }
};