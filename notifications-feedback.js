/* ============================================================================
   NOTIFICATIONS, WHAT'S NEW & FEEDBACK LAYER
   - 通知センター（実績解除・フレンド申請・対戦招待・運営お知らせ）
   - 更新履歴（What's New）モーダル（新バージョン初回自動表示）
   - バグ報告＆新機能の要望送信フォーム（Firestore feedback コレクション）
   ============================================================================ */

const APP_VERSION = "v1.7";

const ANNOUNCEMENTS = [
  {
    id: "ann-v1-6-release",
    type: "announcement",
    title: "v1.6 アップデートのお知らせ",
    body: "通知センター・更新履歴（What's New）・要望／バグ報告フォーム・文字サイズ＆アニメーションOFF設定を追加しました！",
    actionTab: "settings",
    createdAt: Date.now()
  },
  {
    id: "ann-v1-5-features",
    type: "announcement",
    title: "新機能：チャット・検討室・実績機能を追加しました！",
    body: "フレンドとのリアルタイムチャット、棋譜再生＆自由検討盤、実績＆盤面スキン着せ替えが使えるようになりました。",
    actionTab: "records",
    createdAt: Date.now() - 60000
  }
];

const CHANGELOG = [
  {
    version: "v1.7",
    date: "2027-01",
    title: "新着チャットポップアップ通知・通知センター連携",
    items: [
      "フレンドからチャットが届いたときのポップアップ通知を追加",
      "通知をタップして該当フレンドのチャットを直接開けるように対応",
      "新着チャットの通知センター（🔔）履歴への自動連携に対応"
    ]
  },
  {
    version: "v1.6",
    date: "2027-01",
    title: "通知センター・フィードバック・アクセシビリティ対応",
    items: [
      "ヘッダー右上に「通知センター」を追加（実績解除・フレンド申請・対戦招待・お知らせをまとめて確認）",
      "アップデート内容をいつでも見返せる「更新履歴（What's New）」モーダルを追加",
      "バグ報告や新機能の要望をアプリ内から直接送れる「要望・バグ報告」フォームを追加",
      "設定画面に「文字サイズ（小・標準・大）」と「アニメーションOFF」のアクセシビリティ設定を追加"
    ]
  },
  {
    version: "v1.5",
    date: "2026-12",
    title: "フレンドチャット・検討室・実績＆盤面スキン",
    items: [
      "フレンドのオンライン表示とリアルタイムチャット機能（未読バッジ・既読表示・入力中表示）を追加",
      "棋譜の自動保存・再生・自由検討盤が使える「検討室」を追加",
      "学習や対局で解除される「実績・称号」と5種類の「盤面＆石スキン」を追加"
    ]
  },
  {
    version: "v1.4",
    date: "2026-11",
    title: "初回チュートリアル・スマホ最適化・PWA対応",
    items: [
      "初回起動時のプロローグ＆使い方ガイドツアーと、いつでも見返せるヘルプ画面を追加",
      "スマホの縦持ち・横持ちに合わせた授業画面レイアウト最適化とアプリ化（PWA）ガイドを追加"
    ]
  }
];

/* -------------------- 1. 通知センター（NotificationCenter） -------------------- */
const NotificationCenter = {
  STORAGE_KEY: "othello_notifications_v1",
  SEEN_ANN_KEY: "othello_seen_announcements_v1",
  MAX_ITEMS: 30,

  items: [],
  seenAnnIds: new Set(),
  seenRequestIds: new Set(),
  seenInviteIds: new Set(),
  isOpen: false,
  initialized: false,

  init() {
    if (this.initialized) return;
    this.initialized = true;

    this.load();
    this.injectAnnouncements();
    this.bindEvents();
    this.bindIntegrationHooks();
    this.renderBadge();
    this.renderList();
    this.fetchRemoteAnnouncements();
  },

  load() {
    this.items = [];
    this.seenAnnIds = new Set();

    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.items = parsed
            .filter(item => item && typeof item === "object" && typeof item.title === "string")
            .slice(0, this.MAX_ITEMS)
            .map(item => ({
              id: typeof item.id === "string" ? item.id : this.createId(),
              type: typeof item.type === "string" ? item.type : "info",
              title: String(item.title),
              body: typeof item.body === "string" ? item.body : "",
              actionTab: typeof item.actionTab === "string" ? item.actionTab : "",
              friendUid: typeof item.friendUid === "string" ? item.friendUid : "",
              read: Boolean(item.read),
              createdAt: Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : Date.now()
            }));
        }
      }
    } catch (e) {
      this.items = [];
    }

    try {
      const rawSeen = localStorage.getItem(this.SEEN_ANN_KEY);
      if (rawSeen) {
        const parsed = JSON.parse(rawSeen);
        if (Array.isArray(parsed)) {
          parsed.forEach(id => {
            if (typeof id === "string" && id) this.seenAnnIds.add(id);
          });
        }
      }
    } catch (e) {
      this.seenAnnIds = new Set();
    }
  },

  save() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.items.slice(0, this.MAX_ITEMS)));
    } catch (e) {
      // 保存不可環境でもメモリ上で継続動作
    }
    try {
      localStorage.setItem(this.SEEN_ANN_KEY, JSON.stringify(Array.from(this.seenAnnIds)));
    } catch (e) {
      // 保存不可環境でも継続動作
    }
  },

  createId() {
    return "n_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  },

  injectAnnouncements() {
    if (!Array.isArray(ANNOUNCEMENTS) || ANNOUNCEMENTS.length === 0) return;
    let added = false;

    // 新しいものが上に来るように逆順で追加チェック
    for (let i = ANNOUNCEMENTS.length - 1; i >= 0; i--) {
      const ann = ANNOUNCEMENTS[i];
      if (!ann || !ann.id || this.seenAnnIds.has(ann.id)) continue;

      this.seenAnnIds.add(ann.id);
      this.items.unshift({
        id: ann.id,
        type: ann.type || "announcement",
        title: ann.title || "お知らせ",
        body: ann.body || "",
        actionTab: ann.actionTab || "",
        read: false,
        createdAt: Number.isFinite(Number(ann.createdAt)) ? Number(ann.createdAt) : Date.now()
      });
      added = true;
    }

    if (added) {
      this.items = this.items.slice(0, this.MAX_ITEMS);
      this.save();
    }
  },

  /* オンライン時：Firestore announcements の最新10件を未取り込み分のみ自動取り込み */
  async fetchRemoteAnnouncements() {
    try {
      if (typeof CloudSync === "undefined" || !CloudSync.isAvailable() || !CloudSync.db) {
        return;
      }

      const snap = await CloudSync.db
        .collection("announcements")
        .orderBy("createdAt", "desc")
        .limit(10)
        .get();

      if (!snap || snap.empty) return;

      const fetched = [];
      snap.forEach(doc => {
        const d = doc.data() || {};
        const title = typeof d.title === "string" ? d.title.trim() : "";
        if (!title) return;
        fetched.push({
          key: "remote_ann_" + doc.id,
          title,
          body: typeof d.body === "string" ? d.body.trim() : "",
          actionTab: typeof d.actionTab === "string" ? d.actionTab : ""
        });
      });

      // 新しいお知らせが一番上に来るよう古い順で push する
      for (let i = fetched.length - 1; i >= 0; i--) {
        const ann = fetched[i];
        if (this.seenAnnIds.has(ann.key)) continue;
        this.seenAnnIds.add(ann.key);
        this.push({
          type: "announcement",
          title: ann.title,
          body: ann.body,
          actionTab: ann.actionTab
        });
      }
    } catch (e) {
      // オフライン・権限エラー・通信失敗時は静かにスキップ
    }
  },

  /* 公開API：他ファイルから通知を追加 */
  push({ type = "info", title = "", body = "", actionTab = "", friendUid = "" } = {}) {
    const safeTitle = String(title || "").trim();
    if (!safeTitle) return null;

    const entry = {
      id: this.createId(),
      type: String(type || "info"),
      title: safeTitle,
      body: String(body || "").trim(),
      actionTab: typeof actionTab === "string" ? actionTab : "",
      friendUid: typeof friendUid === "string" ? friendUid : "",
      read: false,
      createdAt: Date.now()
    };

    this.items.unshift(entry);
    if (this.items.length > this.MAX_ITEMS) {
      this.items = this.items.slice(0, this.MAX_ITEMS);
    }

    this.save();
    this.renderBadge();
    if (this.isOpen) {
      this.renderList();
    }
    return entry;
  },

  markAsRead(id) {
    const target = this.items.find(item => item.id === id);
    if (!target || target.read) return;
    target.read = true;
    this.save();
    this.renderBadge();
    if (this.isOpen) {
      this.renderList();
    }
  },

  markAllRead() {
    let changed = false;
    this.items.forEach(item => {
      if (!item.read) {
        item.read = true;
        changed = true;
      }
    });
    if (changed) {
      this.save();
      this.renderBadge();
      this.renderList();
    }
  },

  clearAll() {
    if (this.items.length === 0) return;
    this.items = [];
    this.save();
    this.renderBadge();
    this.renderList();
  },

  getUnreadCount() {
    return this.items.reduce((acc, item) => acc + (item.read ? 0 : 1), 0);
  },

  bindEvents() {
    const btn = document.getElementById("btn-notifications");
    const modal = document.getElementById("notif-modal");
    const closeBtn = document.getElementById("btn-notif-close");
    const readAllBtn = document.getElementById("btn-notif-read-all");
    const clearBtn = document.getElementById("btn-notif-clear");

    if (btn) {
      btn.addEventListener("click", () => this.toggle());
    }
    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.close());
    }
    if (readAllBtn) {
      readAllBtn.addEventListener("click", () => this.markAllRead());
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", () => this.clearAll());
    }
    if (modal) {
      modal.addEventListener("click", e => {
        if (e.target === modal) this.close();
      });
    }

    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && this.isOpen) {
        this.close();
      }
    });
  },

  /* AchievementsApp / FriendService への非侵襲フック */
  bindIntegrationHooks() {
    // 1. 実績解除の自動通知
    if (typeof AchievementsApp !== "undefined" && !AchievementsApp.__notifCenterHooked) {
      AchievementsApp.__notifCenterHooked = true;
      if (typeof AchievementsApp.unlock === "function") {
        const origUnlock = AchievementsApp.unlock.bind(AchievementsApp);
        AchievementsApp.unlock = (id, silent = false) => {
          const unlockedNow = origUnlock(id, silent);
          if (unlockedNow && !silent) {
            const def = typeof AchievementsApp.getAchievementDef === "function"
              ? AchievementsApp.getAchievementDef(id)
              : null;
            const title = def ? `実績解除：${def.name}` : "新しい実績を解除しました！";
            const body = def
              ? `称号「${def.title}」を獲得しました。マイページで確認できます。`
              : "マイページの実績一覧を確認しましょう。";
            this.push({
              type: "achievement",
              title,
              body,
              actionTab: "records"
            });
          }
          return unlockedNow;
        };
      }
    }

    // 2. フレンド申請・対戦招待の自動通知
    if (typeof FriendService !== "undefined" && !FriendService.__notifCenterHooked) {
      FriendService.__notifCenterHooked = true;

      if (typeof FriendService.renderRequests === "function") {
        const origRenderRequests = FriendService.renderRequests.bind(FriendService);
        FriendService.renderRequests = () => {
          origRenderRequests();
          const reqs = Array.isArray(FriendService.incomingRequests) ? FriendService.incomingRequests : [];
          reqs.forEach(req => {
            if (!req || !req.id || this.seenRequestIds.has(req.id)) return;
            this.seenRequestIds.add(req.id);
            const name = FriendService.formatOtherName(req.fromProfile && req.fromProfile.name);
            this.push({
              type: "friend",
              title: "フレンド申請が届きました",
              body: `${name}さんからフレンド申請が届いています。フレンド画面から承認・拒否できます。`,
              actionTab: "friends"
            });
          });
        };
      }

      if (typeof FriendService.renderInviteBanner === "function") {
        const origRenderInviteBanner = FriendService.renderInviteBanner.bind(FriendService);
        FriendService.renderInviteBanner = () => {
          origRenderInviteBanner();
          const invites = Array.isArray(FriendService.incomingInvites) ? FriendService.incomingInvites : [];
          invites.forEach(inv => {
            if (!inv || !inv.id || this.seenInviteIds.has(inv.id)) return;
            this.seenInviteIds.add(inv.id);
            const name = FriendService.formatOtherName(inv.fromName);
            this.push({
              type: "invite",
              title: "対戦招待が届きました",
              body: `${name}さんからオンライン対戦の招待が届いています。`,
              actionTab: "play"
            });
          });
        };
      }
    }
  },

  open() {
    const modal = document.getElementById("notif-modal");
    if (!modal) return;
    if (typeof DrawerUI !== "undefined") DrawerUI.close();
    if (typeof GlossaryUI !== "undefined") GlossaryUI.close();
    this.isOpen = true;
    this.renderList();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("notif-modal-open");
    const btn = document.getElementById("btn-notifications");
    if (btn) btn.setAttribute("aria-expanded", "true");
  },

  close() {
    const modal = document.getElementById("notif-modal");
    if (!modal) return;
    this.isOpen = false;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("notif-modal-open");
    const btn = document.getElementById("btn-notifications");
    if (btn) btn.setAttribute("aria-expanded", "false");
  },

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  },

  getTypeMeta(type) {
    switch (type) {
      case "achievement":
        return { icon: "🏆", label: "実績" };
      case "friend":
        return { icon: "🤝", label: "フレンド" };
      case "invite":
        return { icon: "⚔️", label: "対戦招待" };
      case "chat":
        return { icon: "💬", label: "チャット" };
      case "announcement":
        return { icon: "📢", label: "お知らせ" };
      default:
        return { icon: "🔔", label: "通知" };
    }
  },

  formatTime(ts) {
    const d = new Date(Number(ts) || Date.now());
    const diff = Date.now() - d.getTime();
    if (diff < 60 * 1000) return "たった今";
    if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)}分前`;
    if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)}時間前`;
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${m}/${day} ${hh}:${mm}`;
  },

  renderBadge() {
    const badge = document.getElementById("notif-badge");
    if (!badge) return;
    const unread = this.getUnreadCount();
    if (unread > 0) {
      badge.textContent = unread > 99 ? "99+" : String(unread);
      badge.style.display = "inline-flex";
    } else {
      badge.textContent = "";
      badge.style.display = "none";
    }
  },

  renderList() {
    const listEl = document.getElementById("notif-list");
    const emptyEl = document.getElementById("notif-empty");
    const readAllBtn = document.getElementById("btn-notif-read-all");
    const clearBtn = document.getElementById("btn-notif-clear");
    if (!listEl) return;

    const unreadCount = this.getUnreadCount();
    if (readAllBtn) readAllBtn.disabled = unreadCount === 0;
    if (clearBtn) clearBtn.disabled = this.items.length === 0;

    listEl.innerHTML = "";
    if (this.items.length === 0) {
      if (emptyEl) emptyEl.style.display = "block";
      return;
    }
    if (emptyEl) emptyEl.style.display = "none";

    this.items.forEach(item => {
      const meta = this.getTypeMeta(item.type);
      const row = document.createElement("button");
      row.type = "button";
      row.className = "notif-item" + (item.read ? " is-read" : " is-unread");

      const iconEl = document.createElement("span");
      iconEl.className = "notif-item-icon";
      iconEl.setAttribute("aria-hidden", "true");
      iconEl.textContent = meta.icon;

      const contentEl = document.createElement("div");
      contentEl.className = "notif-item-content";

      const headEl = document.createElement("div");
      headEl.className = "notif-item-head";

      const tagEl = document.createElement("span");
      tagEl.className = "notif-item-tag is-" + item.type;
      tagEl.textContent = meta.label;

      const timeEl = document.createElement("span");
      timeEl.className = "notif-item-time";
      timeEl.textContent = this.formatTime(item.createdAt);

      headEl.appendChild(tagEl);
      headEl.appendChild(timeEl);

      const titleEl = document.createElement("div");
      titleEl.className = "notif-item-title";
      titleEl.textContent = item.title;

      contentEl.appendChild(headEl);
      contentEl.appendChild(titleEl);

      if (item.body) {
        const bodyEl = document.createElement("div");
        bodyEl.className = "notif-item-body";
        bodyEl.textContent = item.body;
        contentEl.appendChild(bodyEl);
      }

      row.appendChild(iconEl);
      row.appendChild(contentEl);

      if (!item.read) {
        const dotEl = document.createElement("span");
        dotEl.className = "notif-unread-dot";
        dotEl.setAttribute("aria-label", "未読");
        row.appendChild(dotEl);
      }

      row.addEventListener("click", () => {
        this.markAsRead(item.id);
        if (item.friendUid) {
          this.close();
          const canOpenChat =
            typeof FriendChatApp !== "undefined" &&
            typeof FriendChatApp.openChat === "function" &&
            typeof FriendChatApp.isAvailable === "function" &&
            FriendChatApp.isAvailable();
          const friendObj =
            typeof FriendService !== "undefined" &&
            FriendService.friendsMap &&
            FriendService.friendsMap.has(item.friendUid)
              ? FriendService.friendsMap.get(item.friendUid)
              : null;

          if (canOpenChat && friendObj) {
            FriendChatApp.openChat(friendObj);
            return;
          }
          if (typeof switchTab === "function") {
            switchTab(item.actionTab || "friends");
            window.scrollTo({ top: 0, behavior: "auto" });
          }
          return;
        }
        if (item.actionTab && typeof switchTab === "function") {
          this.close();
          switchTab(item.actionTab);
          window.scrollTo({ top: 0, behavior: "auto" });
        }
      });

      listEl.appendChild(row);
    });
  }
};

/* -------------------- 2. 更新履歴（What's New）モーダル -------------------- */
const WhatsNewModal = {
  STORAGE_KEY: "othello_last_seen_version_v1",
  isOpen: false,
  initialized: false,
  waitTimer: null,

  init() {
    if (this.initialized) return;
    this.initialized = true;

    this.updateVersionBadge();
    this.renderChangelog();
    this.bindEvents();
    this.checkAutoOpen();
  },

  updateVersionBadge() {
    const headerBadge = document.querySelector("header .version-badge");
    if (headerBadge) {
      headerBadge.textContent = APP_VERSION;
    }
    const modalBadge = document.getElementById("whats-new-version-badge");
    if (modalBadge) {
      modalBadge.textContent = APP_VERSION;
    }
  },

  bindEvents() {
    const modal = document.getElementById("whats-new-modal");
    const closeBtn = document.getElementById("btn-whats-new-close");
    const okBtn = document.getElementById("btn-whats-new-ok");

    if (closeBtn) closeBtn.addEventListener("click", () => this.close());
    if (okBtn) okBtn.addEventListener("click", () => this.close());
    if (modal) {
      modal.addEventListener("click", e => {
        if (e.target === modal) this.close();
      });
    }

    document.querySelectorAll("[data-open-whats-new]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (typeof DrawerUI !== "undefined") DrawerUI.close();
        this.open();
      });
    });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && this.isOpen) {
        this.close();
      }
    });
  },

  isTutorialActive() {
    const tutModal = document.getElementById("tutorial-modal");
    const tutPopover = document.getElementById("tutorial-popover");
    return Boolean(
      (tutModal && tutModal.classList.contains("is-open")) ||
      (tutPopover && tutPopover.classList.contains("is-open"))
    );
  },

  getLastSeenVersion() {
    try {
      return localStorage.getItem(this.STORAGE_KEY) || "";
    } catch (e) {
      return "";
    }
  },

  markVersionSeen() {
    try {
      localStorage.setItem(this.STORAGE_KEY, APP_VERSION);
    } catch (e) {
      // 保存不可環境でも継続
    }
  },

  checkAutoOpen() {
    const lastSeen = this.getLastSeenVersion();
    if (lastSeen === APP_VERSION) return;

    const tryShow = () => {
      if (this.isTutorialActive()) {
        this.waitTimer = setTimeout(tryShow, 800);
        return;
      }
      this.waitTimer = null;
      if (this.getLastSeenVersion() !== APP_VERSION) {
        this.open();
      }
    };

    // 起動直後のチュートリアル判定が終わるのを少し待ってからチェック
    this.waitTimer = setTimeout(tryShow, 450);
  },

  renderChangelog() {
    const listEl = document.getElementById("whats-new-list");
    if (!listEl) return;

    listEl.innerHTML = "";
    CHANGELOG.forEach((entry, idx) => {
      const card = document.createElement("div");
      card.className = "whats-new-entry" + (idx === 0 ? " is-latest" : "");

      const head = document.createElement("div");
      head.className = "whats-new-entry-head";

      const ver = document.createElement("span");
      ver.className = "version-badge";
      ver.textContent = entry.version;

      const title = document.createElement("strong");
      title.className = "whats-new-entry-title";
      title.textContent = entry.title;

      const date = document.createElement("span");
      date.className = "whats-new-entry-date";
      date.textContent = entry.date || "";

      head.appendChild(ver);
      head.appendChild(title);
      head.appendChild(date);
      card.appendChild(head);

      if (Array.isArray(entry.items) && entry.items.length > 0) {
        const ul = document.createElement("ul");
        ul.className = "whats-new-items";
        entry.items.forEach(text => {
          const li = document.createElement("li");
          li.textContent = text;
          ul.appendChild(li);
        });
        card.appendChild(ul);
      }

      listEl.appendChild(card);
    });
  },

  open() {
    const modal = document.getElementById("whats-new-modal");
    if (!modal) return;
    if (typeof GlossaryUI !== "undefined") GlossaryUI.close();
    this.isOpen = true;
    this.markVersionSeen();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("whats-new-open");
  },

  close() {
    const modal = document.getElementById("whats-new-modal");
    if (!modal) return;
    this.isOpen = false;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("whats-new-open");
  }
};

/* -------------------- 3. バグ報告＆新機能の要望フォーム（FeedbackModal） -------------------- */
const FeedbackModal = {
  MAX_LEN: 500,
  COOLDOWN_MS: 10000,

  isOpen: false,
  initialized: false,
  selectedCategory: "feature",
  isSending: false,
  cooldownUntil: 0,
  cooldownTimer: null,

  init() {
    if (this.initialized) return;
    this.initialized = true;
    this.bindEvents();
    this.updateCharCount();
  },

  bindEvents() {
    const modal = document.getElementById("feedback-modal");
    const closeBtn = document.getElementById("btn-feedback-close");
    const cancelBtn = document.getElementById("btn-feedback-cancel");
    const submitBtn = document.getElementById("btn-feedback-submit");
    const textarea = document.getElementById("feedback-message-input");

    if (closeBtn) closeBtn.addEventListener("click", () => this.close());
    if (cancelBtn) cancelBtn.addEventListener("click", () => this.close());
    if (submitBtn) submitBtn.addEventListener("click", () => this.submit());

    if (modal) {
      modal.addEventListener("click", e => {
        if (e.target === modal) this.close();
      });
    }

    document.querySelectorAll("[data-open-feedback]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (typeof DrawerUI !== "undefined") DrawerUI.close();
        this.open();
      });
    });

    document.querySelectorAll("[data-feedback-category]").forEach(btn => {
      btn.addEventListener("click", () => {
        this.selectCategory(btn.dataset.feedbackCategory);
      });
    });

    if (textarea) {
      textarea.addEventListener("input", () => this.updateCharCount());
    }

    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && this.isOpen) {
        this.close();
      }
    });
  },

  selectCategory(cat) {
    const safeCat = (cat === "bug" || cat === "other") ? cat : "feature";
    this.selectedCategory = safeCat;
    document.querySelectorAll("[data-feedback-category]").forEach(btn => {
      const isSelected = btn.dataset.feedbackCategory === safeCat;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });
  },

  updateCharCount() {
    const textarea = document.getElementById("feedback-message-input");
    const countEl = document.getElementById("feedback-char-count");
    if (!textarea || !countEl) return;

    if (textarea.value.length > this.MAX_LEN) {
      textarea.value = textarea.value.slice(0, this.MAX_LEN);
    }
    const remaining = this.MAX_LEN - textarea.value.length;
    countEl.textContent = `残り ${remaining}文字`;
    countEl.classList.toggle("is-low", remaining <= 30);
  },

  setStatus(text = "", type = "") {
    const el = document.getElementById("feedback-status");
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

  canSendNow() {
    return typeof CloudSync !== "undefined" && CloudSync.isLoggedIn();
  },

  syncAvailabilityUI() {
    const loginNote = document.getElementById("feedback-login-note");
    const submitBtn = document.getElementById("btn-feedback-submit");
    const textarea = document.getElementById("feedback-message-input");
    const loggedIn = this.canSendNow();
    const remainSec = Math.max(0, Math.ceil((this.cooldownUntil - Date.now()) / 1000));

    if (loginNote) {
      loginNote.style.display = loggedIn ? "none" : "block";
    }
    if (textarea) {
      textarea.disabled = !loggedIn || this.isSending;
    }
    if (submitBtn) {
      submitBtn.disabled = !loggedIn || this.isSending || remainSec > 0;
      if (this.isSending) {
        submitBtn.textContent = "送信中…";
      } else if (remainSec > 0) {
        submitBtn.textContent = `送信する（${remainSec}秒待機）`;
      } else {
        submitBtn.textContent = "送信する";
      }
    }
  },

  startCooldown() {
    this.cooldownUntil = Date.now() + this.COOLDOWN_MS;
    if (this.cooldownTimer) {
      clearInterval(this.cooldownTimer);
      this.cooldownTimer = null;
    }
    this.syncAvailabilityUI();
    this.cooldownTimer = setInterval(() => {
      if (Date.now() >= this.cooldownUntil) {
        clearInterval(this.cooldownTimer);
        this.cooldownTimer = null;
      }
      this.syncAvailabilityUI();
    }, 500);
  },

  async submit() {
    if (this.isSending) return;

    if (!this.canSendNow()) {
      this.setStatus("ログインすると送信できます（マイページの「アカウント・クラウド同期」からログインしてください）。", "warn");
      this.syncAvailabilityUI();
      return;
    }

    if (Date.now() < this.cooldownUntil) {
      this.syncAvailabilityUI();
      return;
    }

    const textarea = document.getElementById("feedback-message-input");
    const message = textarea ? textarea.value.trim() : "";
    if (!message) {
      this.setStatus("内容を入力してください。", "warn");
      if (textarea) textarea.focus();
      return;
    }

    this.isSending = true;
    this.setStatus("送信しています…", "");
    this.syncAvailabilityUI();

    try {
      const fromUid = CloudSync.user ? CloudSync.user.uid : "";
      const fromName = (typeof ProfileApp !== "undefined" && typeof ProfileApp.getName === "function")
        ? ProfileApp.getName()
        : "あなた";

      await CloudSync.db.collection("feedback").add({
        fromUid,
        fromName,
        category: this.selectedCategory,
        message: message.slice(0, this.MAX_LEN),
        appVersion: APP_VERSION,
        userAgent: typeof navigator !== "undefined" && navigator.userAgent ? navigator.userAgent : "",
        createdAt: Date.now()
      });

      if (textarea) textarea.value = "";
      this.updateCharCount();
      this.setStatus("送信しました！ご意見ありがとうございます！", "ok");
      this.startCooldown();
    } catch (err) {
      this.setStatus("送信に失敗しました。通信環境を確認して再度お試しください。", "ng");
    } finally {
      this.isSending = false;
      this.syncAvailabilityUI();
    }
  },

  open() {
    const modal = document.getElementById("feedback-modal");
    if (!modal) return;
    if (typeof GlossaryUI !== "undefined") GlossaryUI.close();
    this.isOpen = true;
    this.setStatus("");
    this.selectCategory(this.selectedCategory);
    this.updateCharCount();
    this.syncAvailabilityUI();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("feedback-modal-open");
  },

  close() {
    const modal = document.getElementById("feedback-modal");
    if (!modal) return;
    this.isOpen = false;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("feedback-modal-open");
  }
};