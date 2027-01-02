/* ============================================================================
   FRIEND PRESENCE & REALTIME CHAT（オンライン表示・フレンドチャット）
   ============================================================================ */

const FriendChatApp = {
  HEARTBEAT_MS: 60 * 1000,         // アクティブタブ時のハートビート間隔（60秒）
  ONLINE_THRESHOLD_MS: 150 * 1000, // オンライン判定しきい値（2分30秒）
  PRESENCE_REFRESH_MS: 30 * 1000,  // 相対時刻ラベルの再描画間隔（30秒）
  SEND_COOLDOWN_MS: 1000,          // 連投防止クールダウン（1秒）
  TYPING_THROTTLE_MS: 2500,        // 入力中ステータスの送信間隔（2.5秒）
  TYPING_EXPIRE_MS: 5000,          // 相手の入力中表示の有効期限（5秒）
  MAX_TEXT_LEN: 200,               // チャット最大文字数
  MESSAGE_LIMIT: 50,               // 購読する最新メッセージ件数
  CHAT_TOAST_DURATION_MS: 5000,    // チャット通知ポップアップの自動消去時間（5秒）
  CHAT_TOAST_MAX: 3,               // チャット通知ポップアップの同時最大表示件数
  READ_STORAGE_KEY: "othello_friend_chat_last_read_v1",

  initialized: false,
  currentUid: null,
  heartbeatTimer: null,
  refreshTimer: null,
  chatToastHost: null,
  _notifAudioCtx: null,

  // フレンドごとのプレゼンス＆未読監視状態
  presenceMap: new Map(),             // uid -> { isOnline: boolean, lastSeen: number }
  presenceUnsubs: new Map(),          // uid -> unsubscribe function
  unreadUnsubs: new Map(),            // uid -> unsubscribe function
  unreadInitializedSet: new Set(),    // 初回スナップショット完了済みの uid
  unreadWatchStartedAtMap: new Map(), // uid -> 初回基準タイムスタンプ
  notifiedMsgIds: new Set(),          // 二重通知防止用の msgId セット
  latestPeerMsgMap: new Map(),        // uid -> { createdAt: number, fromUid: string }
  lastReadMap: {},                    // chatId -> timestamp

  // チャットモーダル状態
  isModalOpen: false,
  activeFriendUid: null,
  activeFriendName: "",
  activeChatId: null,
  unsubActiveChat: null,
  unsubActiveChatMeta: null,
  peerReadAt: 0,
  peerTypingAt: 0,
  peerTypingTimer: null,
  lastCloudReadAt: 0,
  lastTypingSentAt: 0,
  isTypingSent: false,
  lastSendAt: 0,
  cooldownTimer: null,
  isSending: false,
  isStampPickerOpen: false,

  /* ---------- 初期化 ---------- */
  init() {
    if (this.initialized) return;
    this.initialized = true;

    this.loadLastReadMap();
    this.bindModalEvents();
    this.bindLifecycleEvents();
    this.startPresenceRefreshTimer();
    this.hookFriendServiceBadge();
    this.updateDrawerFriendBadge();
  },

  isAvailable() {
    return typeof CloudSync !== "undefined" && CloudSync.isLoggedIn() && Boolean(CloudSync.db);
  },

  getChatId(uidA, uidB) {
    return [String(uidA || ""), String(uidB || "")].sort().join("_");
  },

  /* ---------- ライフサイクル・ハートビート制御 ---------- */
  bindLifecycleEvents() {
    document.addEventListener("visibilitychange", () => {
      if (!this.currentUid || !this.isAvailable()) {
        this.stopHeartbeat();
        return;
      }
      if (document.visibilityState === "visible") {
        this.writePresence(true);
        this.startHeartbeat();
        this.refreshAllPresenceDisplays();
      } else {
        this.stopHeartbeat();
      }
    });

    window.addEventListener("pagehide", () => {
      if (this.currentUid && this.isAvailable()) {
        if (this.isModalOpen) {
          this.clearTypingStatus();
        }
        this.writePresence(false);
      }
      this.stopHeartbeat();
    });

    window.addEventListener("offline", () => {
      this.stopHeartbeat();
      this.stopAllFriendWatchers();
      this.stopActiveChatListener();
    });

    window.addEventListener("online", () => {
      if (this.currentUid && this.isAvailable()) {
        if (document.visibilityState === "visible") {
          this.writePresence(true);
          this.startHeartbeat();
        }
        if (typeof FriendService !== "undefined" && FriendService.friendsMap) {
          this.syncFriendWatchers(Array.from(FriendService.friendsMap.keys()));
        }
        if (this.isModalOpen && this.activeFriendUid) {
          this.subscribeActiveChat(this.activeFriendUid);
        }
      }
    });
  },

  onAuthChanged(user) {
    this.stopHeartbeat();

    if (!user || !this.isAvailable()) {
      this.currentUid = null;
      this.stopAllFriendWatchers();
      this.presenceMap.clear();
      this.latestPeerMsgMap.clear();
      this.notifiedMsgIds.clear();
      this.clearAllChatToasts();
      if (this.isModalOpen) {
        this.closeChat();
      }
      this.updateDrawerFriendBadge();
      return;
    }

    this.currentUid = user.uid;
    if (document.visibilityState === "visible") {
      this.writePresence(true);
      this.startHeartbeat();
    }
    this.updateDrawerFriendBadge();
  },

  startHeartbeat() {
    this.stopHeartbeat();
    if (!this.currentUid || !this.isAvailable()) return;
    if (document.visibilityState !== "visible") return;

    this.heartbeatTimer = setInterval(() => {
      if (!this.currentUid || !this.isAvailable()) {
        this.stopHeartbeat();
        return;
      }
      if (document.visibilityState !== "visible") {
        this.stopHeartbeat();
        return;
      }
      this.writePresence(true);
    }, this.HEARTBEAT_MS);
  },

  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  },

  writePresence(isOnline) {
    if (!this.currentUid || !this.isAvailable()) return Promise.resolve();
    try {
      return CloudSync.db
        .collection("users")
        .doc(this.currentUid)
        .set(
          {
            isOnline: Boolean(isOnline),
            lastSeen: Date.now()
          },
          { merge: true }
        )
        .catch(() => {});
    } catch (e) {
      return Promise.resolve();
    }
  },

  async markOffline() {
    this.stopHeartbeat();
    if (!this.currentUid || !this.isAvailable()) return;
    await this.writePresence(false);
  },

  startPresenceRefreshTimer() {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    this.refreshTimer = setInterval(() => {
      this.refreshAllPresenceDisplays();
    }, this.PRESENCE_REFRESH_MS);
  },

  /* ---------- フレンドごとのプレゼンス＆未読リアルタイム監視 ---------- */
  syncFriendWatchers(friendUids) {
    if (!this.isAvailable() || !this.currentUid) {
      this.stopAllFriendWatchers();
      return;
    }

    const uidList = Array.isArray(friendUids) ? friendUids.filter(Boolean) : [];
    const uidSet = new Set(uidList);

    // 削除されたフレンドのリスナーを解除
    Array.from(this.presenceUnsubs.keys()).forEach(uid => {
      if (!uidSet.has(uid)) {
        this.stopFriendWatcher(uid);
      }
    });

    // 未購読のフレンドを追加購読
    uidList.forEach(uid => {
      if (!this.presenceUnsubs.has(uid)) {
        this.watchFriendPresence(uid);
      }
      if (!this.unreadUnsubs.has(uid)) {
        this.watchFriendUnread(uid);
      }
    });

    // チャット中の相手がフレンドから削除されていたらモーダルを閉じる
    if (this.isModalOpen && this.activeFriendUid && !uidSet.has(this.activeFriendUid)) {
      this.closeChat();
    }
    this.updateDrawerFriendBadge();
  },

  watchFriendPresence(friendUid) {
    if (!this.isAvailable() || !friendUid) return;
    try {
      const unsub = CloudSync.db
        .collection("users")
        .doc(friendUid)
        .onSnapshot(
          snap => {
            const d = snap.exists ? (snap.data() || {}) : {};
            const isOnline = Boolean(d.isOnline);
            const lastSeen = Number(d.lastSeen) || 0;
            this.presenceMap.set(friendUid, { isOnline, lastSeen });

            if (typeof FriendService !== "undefined" && FriendService.friendsMap && FriendService.friendsMap.has(friendUid)) {
              const f = FriendService.friendsMap.get(friendUid);
              f.isOnline = isOnline;
              f.lastSeen = lastSeen;
            }

            this.updateFriendCardPresenceUI(friendUid);
            if (this.isModalOpen && this.activeFriendUid === friendUid) {
              this.updateModalHeaderPresence();
            }
          },
          () => {
            // 購読エラー時は既存表示を維持
          }
        );
      this.presenceUnsubs.set(friendUid, unsub);
    } catch (e) {
      // 初期化失敗時は静かに継続
    }
  },

  watchFriendUnread(friendUid) {
    if (!this.isAvailable() || !this.currentUid || !friendUid) return;
    const chatId = this.getChatId(this.currentUid, friendUid);
    const watchStartedAt = Date.now();
    let isInitialSnapshot = true;

    try {
      const unsub = CloudSync.db
        .collection("friendChats")
        .doc(chatId)
        .collection("messages")
        .orderBy("createdAt", "desc")
        .limit(1)
        .onSnapshot(
          snap => {
            if (isInitialSnapshot) {
              isInitialSnapshot = false;
              let initialMaxTs = 0;
              if (!snap.empty) {
                snap.docs.forEach(doc => {
                  this.notifiedMsgIds.add(doc.id);
                  const initData = doc.data() || {};
                  const ts = Number(initData.createdAt) || 0;
                  if (ts > initialMaxTs) initialMaxTs = ts;
                });
              }
              this.unreadWatchStartedAtMap.set(friendUid, Math.max(watchStartedAt, initialMaxTs));
              this.unreadInitializedSet.add(friendUid);
            } else if (typeof snap.docChanges === "function") {
              const baselineTs = this.unreadWatchStartedAtMap.get(friendUid) || watchStartedAt;
              snap.docChanges().forEach(change => {
                if (!change || change.type !== "added" || !change.doc) return;
                const msgId = change.doc.id;
                const cd = change.doc.data() || {};
                const cFromUid = typeof cd.fromUid === "string" ? cd.fromUid : "";
                const cCreatedAt = Number(cd.createdAt) || 0;
                const cText = typeof cd.text === "string" ? cd.text : "";

                if (!cFromUid || cFromUid === this.currentUid) return;
                if (cCreatedAt < baselineTs) return;
                if (this.notifiedMsgIds.has(msgId)) return;

                this.handleIncomingChatMessage(friendUid, msgId, cText, cCreatedAt);
              });
            }

            if (snap.empty) {
              this.latestPeerMsgMap.delete(friendUid);
              this.updateFriendCardUnreadUI(friendUid);
              return;
            }
            const d = snap.docs[0].data() || {};
            const fromUid = typeof d.fromUid === "string" ? d.fromUid : "";
            const createdAt = Number(d.createdAt) || 0;

            if (fromUid && fromUid !== this.currentUid && createdAt > 0) {
              this.latestPeerMsgMap.set(friendUid, { createdAt, fromUid });
              if (this.isModalOpen && this.activeFriendUid === friendUid) {
                this.markAsRead(chatId, Math.max(Date.now(), createdAt));
              }
            } else {
              this.latestPeerMsgMap.delete(friendUid);
            }
            this.updateFriendCardUnreadUI(friendUid);
          },
          () => {
            // 購読エラー時は静かに継続
          }
        );
      this.unreadUnsubs.set(friendUid, unsub);
    } catch (e) {
      // 初期化失敗時は静かに継続
    }
  },

  stopFriendWatcher(friendUid) {
    const pUnsub = this.presenceUnsubs.get(friendUid);
    if (typeof pUnsub === "function") {
      try { pUnsub(); } catch (e) {}
    }
    this.presenceUnsubs.delete(friendUid);

    const uUnsub = this.unreadUnsubs.get(friendUid);
    if (typeof uUnsub === "function") {
      try { uUnsub(); } catch (e) {}
    }
    this.unreadUnsubs.delete(friendUid);

    this.unreadInitializedSet.delete(friendUid);
    this.unreadWatchStartedAtMap.delete(friendUid);
    this.presenceMap.delete(friendUid);
    this.latestPeerMsgMap.delete(friendUid);
  },

  stopAllFriendWatchers() {
    this.presenceUnsubs.forEach(unsub => {
      if (typeof unsub === "function") {
        try { unsub(); } catch (e) {}
      }
    });
    this.presenceUnsubs.clear();

    this.unreadUnsubs.forEach(unsub => {
      if (typeof unsub === "function") {
        try { unsub(); } catch (e) {}
      }
    });
    this.unreadUnsubs.clear();
    this.unreadInitializedSet.clear();
    this.unreadWatchStartedAtMap.clear();
  },

  /* ---------- オンライン判定＆ステータス整形 ---------- */
  getPresenceInfo(friendUid) {
    let raw = this.presenceMap.get(friendUid);
    if (!raw && typeof FriendService !== "undefined" && FriendService.friendsMap && FriendService.friendsMap.has(friendUid)) {
      const f = FriendService.friendsMap.get(friendUid);
      raw = {
        isOnline: Boolean(f && f.isOnline),
        lastSeen: Number(f && f.lastSeen) || 0
      };
    }

    const isOnlineFlag = Boolean(raw && raw.isOnline);
    const lastSeen = Number(raw && raw.lastSeen) || 0;
    const now = Date.now();

    if (isOnlineFlag && lastSeen > 0 && (now - lastSeen) <= this.ONLINE_THRESHOLD_MS) {
      return {
        online: true,
        label: "オンライン",
        lastSeen
      };
    }

    if (lastSeen > 0) {
      return {
        online: false,
        label: `オフライン（最終：${this.formatRelativeTime(lastSeen, now)}）`,
        lastSeen
      };
    }

    return {
      online: false,
      label: "オフライン",
      lastSeen: 0
    };
  },

  formatRelativeTime(timestamp, now = Date.now()) {
    const diffMs = Math.max(0, now - Number(timestamp || 0));
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) {
      return `${Math.max(1, mins)}分前`;
    }
    const hours = Math.floor(mins / 60);
    if (hours < 24) {
      return `${hours}時間前`;
    }
    const days = Math.floor(hours / 24);
    return `${days}日前`;
  },

  formatMessageTime(timestamp) {
    const ts = Number(timestamp);
    if (!Number.isFinite(ts) || ts <= 0) return "";
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  },

  /* ---------- 既読・未読管理（localStorage） ---------- */
  loadLastReadMap() {
    try {
      const raw = localStorage.getItem(this.READ_STORAGE_KEY);
      if (!raw) {
        this.lastReadMap = {};
        return;
      }
      const parsed = JSON.parse(raw);
      this.lastReadMap = (parsed && typeof parsed === "object" && !Array.isArray(parsed)) ? parsed : {};
    } catch (e) {
      this.lastReadMap = {};
    }
  },

  saveLastReadMap() {
    try {
      localStorage.setItem(this.READ_STORAGE_KEY, JSON.stringify(this.lastReadMap));
    } catch (e) {
      // 保存不可環境でも継続
    }
  },

  markAsRead(chatId, timestamp = Date.now()) {
    if (!chatId) return;
    const prev = Number(this.lastReadMap[chatId]) || 0;
    const next = Math.max(prev, Number(timestamp) || Date.now());
    this.lastReadMap[chatId] = next;
    this.saveLastReadMap();
  },

  hasUnread(friendUid) {
    if (!this.currentUid || !friendUid) return false;
    if (this.isModalOpen && this.activeFriendUid === friendUid) return false;

    const latest = this.latestPeerMsgMap.get(friendUid);
    if (!latest || !latest.createdAt || latest.fromUid === this.currentUid) return false;

    const chatId = this.getChatId(this.currentUid, friendUid);
    const lastRead = Number(this.lastReadMap[chatId]) || 0;
    return latest.createdAt > lastRead;
  },

  /* ---------- フレンドカード上の表示部分更新 ---------- */
  updateFriendCardPresenceUI(friendUid) {
    if (!friendUid) return;
    const listEl = document.getElementById("friend-list");
    if (!listEl) return;

    const card = listEl.querySelector(`.friend-card[data-friend-uid="${friendUid}"]`);
    if (!card) return;

    const info = this.getPresenceInfo(friendUid);
    const dotEl = card.querySelector("[data-friend-presence-dot]");
    const labelEl = card.querySelector("[data-friend-presence-label]");

    if (dotEl) {
      dotEl.className = "presence-dot " + (info.online ? "is-online" : "is-offline");
      dotEl.setAttribute("title", info.label);
    }
    if (labelEl) {
      labelEl.className = "friend-presence-label " + (info.online ? "is-online" : "is-offline");
      labelEl.textContent = info.label;
    }
  },

  updateFriendCardUnreadUI(friendUid) {
    if (friendUid) {
      const listEl = document.getElementById("friend-list");
      if (listEl) {
        const card = listEl.querySelector(`.friend-card[data-friend-uid="${friendUid}"]`);
        if (card) {
          const badgeEl = card.querySelector("[data-friend-unread-badge]");
          if (badgeEl) {
            const unread = this.hasUnread(friendUid);
            badgeEl.style.display = unread ? "inline-flex" : "none";
          }
        }
      }
    }
    this.updateDrawerFriendBadge();
  },

  hookFriendServiceBadge() {
    if (typeof FriendService === "undefined" || FriendService.__drawerBadgeHooked) return;
    FriendService.__drawerBadgeHooked = true;

    if (typeof FriendService.renderRequests === "function") {
      const origRenderRequests = FriendService.renderRequests.bind(FriendService);
      FriendService.renderRequests = (...args) => {
        const res = origRenderRequests(...args);
        this.updateDrawerFriendBadge();
        return res;
      };
    }

    if (typeof FriendService.renderAll === "function") {
      const origRenderAll = FriendService.renderAll.bind(FriendService);
      FriendService.renderAll = (...args) => {
        const res = origRenderAll(...args);
        this.updateDrawerFriendBadge();
        return res;
      };
    }
  },

  updateDrawerFriendBadge() {
    const badgeEl = document.getElementById("drawer-friend-badge");
    if (!badgeEl) return;

    if (!this.isAvailable() || !this.currentUid) {
      badgeEl.style.display = "none";
      badgeEl.textContent = "";
      return;
    }

    let unreadCount = 0;
    this.latestPeerMsgMap.forEach((_, uid) => {
      if (this.hasUnread(uid)) unreadCount++;
    });

    const requestCount = (typeof FriendService !== "undefined" && Array.isArray(FriendService.incomingRequests))
      ? FriendService.incomingRequests.length
      : 0;

    const total = unreadCount + requestCount;
    if (total > 0) {
      badgeEl.textContent = total > 99 ? "99+" : String(total);
      badgeEl.style.display = "inline-flex";
    } else {
      badgeEl.style.display = "none";
      badgeEl.textContent = "";
    }
  },

  refreshAllPresenceDisplays() {
    const friendsTab = document.getElementById("tab-friends");
    const isFriendsVisible = Boolean(friendsTab && friendsTab.classList.contains("active"));

    if (isFriendsVisible && typeof FriendService !== "undefined" && FriendService.friendsMap) {
      FriendService.friendsMap.forEach((_, uid) => {
        this.updateFriendCardPresenceUI(uid);
      });
    }

    if (this.isModalOpen && this.activeFriendUid) {
      this.updateModalHeaderPresence();
    }
  },

  /* ---------- チャットモーダル制御 ---------- */
  bindModalEvents() {
    const modal = document.getElementById("friend-chat-modal");
    const closeBtn = document.getElementById("btn-friend-chat-close");
    const inputEl = document.getElementById("friend-chat-input");
    const sendBtn = document.getElementById("btn-friend-chat-send");
    const stampBtn = document.getElementById("btn-friend-chat-stamp");

    this.renderStampPicker();

    if (stampBtn) {
      stampBtn.addEventListener("click", () => this.toggleStampPicker());
    }

    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.closeChat());
    }

    if (modal) {
      modal.addEventListener("click", e => {
        if (e.target === modal) {
          this.closeChat();
        }
      });
    }

    if (inputEl) {
      inputEl.addEventListener("input", () => {
        this.updateCharCount();
        this.clearChatError();
        this.handleTypingInput();
      });
      inputEl.addEventListener("keydown", e => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          this.sendMessage();
        }
      });
    }

    if (sendBtn) {
      sendBtn.addEventListener("click", () => this.sendMessage());
    }

    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && this.isModalOpen) {
        if (typeof TutorialApp !== "undefined" && TutorialApp.isTourActive) return;
        this.closeChat();
      }
    });

    if (typeof window !== "undefined" && window.visualViewport) {
      window.visualViewport.addEventListener("resize", () => {
        if (this.isModalOpen) {
          this.scrollMessagesToBottom();
        }
      });
    }
  },

  openChat(friend) {
    if (!friend || !friend.uid || !this.isAvailable() || !this.currentUid) return;

    const modal = document.getElementById("friend-chat-modal");
    const avatarEl = document.getElementById("friend-chat-avatar");
    const nameEl = document.getElementById("friend-chat-name");
    const inputEl = document.getElementById("friend-chat-input");
    const messagesEl = document.getElementById("friend-chat-messages");
    if (!modal) return;

    this.clearTypingStatus();
    this.stopActiveChatListener();

    this.activeFriendUid = friend.uid;
    this.activeFriendName = friend.name || "相手";
    this.activeChatId = this.getChatId(this.currentUid, friend.uid);
    this.isModalOpen = true;
    this.peerReadAt = 0;
    this.peerTypingAt = 0;
    this.lastCloudReadAt = 0;
    this.lastTypingSentAt = 0;
    this.isTypingSent = false;
    this.hidePeerTypingUI();
    this.closeStampPicker();

    if (avatarEl && typeof ProfileApp !== "undefined") {
      ProfileApp.renderAvatarElement(avatarEl, friend.avatar);
    }
    if (nameEl) {
      nameEl.textContent = this.activeFriendName;
    }
    this.updateModalHeaderPresence();

    if (messagesEl) {
      messagesEl.innerHTML = "";
      const loading = document.createElement("div");
      loading.className = "friend-chat-empty";
      loading.textContent = "メッセージを読み込んでいます…";
      messagesEl.appendChild(loading);
    }

    if (inputEl) {
      inputEl.value = "";
      this.updateCharCount();
    }
    this.clearChatError();

    // 開いた瞬間に既読時刻を更新して未読バッジを消す
    const openNow = Date.now();
    this.markAsRead(this.activeChatId, openNow);
    this.writeReadAt(this.activeChatId, openNow);
    this.updateFriendCardUnreadUI(friend.uid);
    this.updateDrawerFriendBadge();

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("friend-chat-open");

    this.subscribeActiveChat(friend.uid);

    // 初回訪問ミニガイド（未表示なら2ステップのガイドを起動）
    if (typeof TutorialApp !== "undefined" && typeof TutorialApp.startFeatureGuide === "function") {
      setTimeout(() => {
        if (this.isModalOpen) {
          TutorialApp.startFeatureGuide("friend_chat", false);
        }
      }, 180);
    }
  },

  closeChat() {
    const modal = document.getElementById("friend-chat-modal");
    const prevFriendUid = this.activeFriendUid;
    const prevChatId = this.activeChatId;

    this.clearTypingStatus(prevChatId);

    if (prevChatId) {
      this.markAsRead(prevChatId, Date.now());
    }

    this.stopActiveChatListener();
    this.isModalOpen = false;
    this.activeFriendUid = null;
    this.activeFriendName = "";
    this.activeChatId = null;
    this.peerReadAt = 0;
    this.peerTypingAt = 0;
    this.lastCloudReadAt = 0;
    this.hidePeerTypingUI();
    this.closeStampPicker();
    this.clearChatError();

    if (modal) {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    }
    document.body.classList.remove("friend-chat-open");

    if (prevFriendUid) {
      this.updateFriendCardUnreadUI(prevFriendUid);
    }
    this.updateDrawerFriendBadge();
  },

  updateModalHeaderPresence() {
    if (!this.activeFriendUid) return;
    const dotEl = document.getElementById("friend-chat-presence-dot");
    const statusEl = document.getElementById("friend-chat-status");
    const info = this.getPresenceInfo(this.activeFriendUid);

    if (dotEl) {
      dotEl.className = "presence-dot " + (info.online ? "is-online" : "is-offline");
    }
    if (statusEl) {
      statusEl.className = "friend-chat-status " + (info.online ? "is-online" : "is-offline");
      statusEl.textContent = info.label;
    }
  },

  /* ---------- チャットメッセージ購読・描画・送信 ---------- */
  stopActiveChatListener() {
    if (typeof this.unsubActiveChat === "function") {
      try { this.unsubActiveChat(); } catch (e) {}
      this.unsubActiveChat = null;
    }
    if (typeof this.unsubActiveChatMeta === "function") {
      try { this.unsubActiveChatMeta(); } catch (e) {}
      this.unsubActiveChatMeta = null;
    }
    this.clearPeerTypingTimer();
  },

  subscribeActiveChat(friendUid) {
    this.stopActiveChatListener();
    if (!this.isAvailable() || !this.currentUid || !friendUid) return;

    const chatId = this.getChatId(this.currentUid, friendUid);
    this.subscribeActiveChatMeta(friendUid);

    try {
      this.unsubActiveChat = CloudSync.db
        .collection("friendChats")
        .doc(chatId)
        .collection("messages")
        .orderBy("createdAt", "asc")
        .limitToLast(this.MESSAGE_LIMIT)
        .onSnapshot(
          snap => {
            const messages = [];
            let latestTs = 0;
            let latestPeerTs = 0;
            snap.forEach(doc => {
              const d = doc.data() || {};
              const fromUid = typeof d.fromUid === "string" ? d.fromUid : "";
              const createdAt = Number(d.createdAt) || 0;
              if (createdAt > latestTs) latestTs = createdAt;
              if (fromUid && fromUid !== this.currentUid && createdAt > latestPeerTs) {
                latestPeerTs = createdAt;
              }
              messages.push({
                id: doc.id,
                fromUid,
                text: typeof d.text === "string" ? d.text : "",
                createdAt
              });
            });

            this.renderMessages(messages);
            const readTs = Math.max(Date.now(), latestTs);
            this.markAsRead(chatId, readTs);
            if (latestPeerTs > 0 && latestPeerTs > this.lastCloudReadAt) {
              this.writeReadAt(chatId, readTs);
            }
            this.updateFriendCardUnreadUI(friendUid);
          },
          () => {
            this.showChatError("メッセージの読み込みに失敗しました。通信環境を確認してください。");
          }
        );
    } catch (e) {
      this.showChatError("チャットの接続に失敗しました。");
    }
  },

  renderMessages(messages) {
    const messagesEl = document.getElementById("friend-chat-messages");
    if (!messagesEl) return;

    messagesEl.innerHTML = "";
    if (!Array.isArray(messages) || messages.length === 0) {
      const empty = document.createElement("div");
      empty.className = "friend-chat-empty";
      empty.textContent = "まだメッセージがありません。対戦の約束や感想戦を送ってみましょう！";
      messagesEl.appendChild(empty);
      return;
    }

    messages.forEach(msg => {
      const isMe = msg.fromUid === this.currentUid;
      const decodedStamp = (typeof StampCatalog !== "undefined")
        ? StampCatalog.decode(msg.text)
        : null;

      const row = document.createElement("div");
      row.className = "friend-chat-row " + (isMe ? "is-me" : "is-peer");
      if (decodedStamp) {
        row.classList.add("is-stamp");
      }

      const timeEl = document.createElement("span");
      timeEl.className = "friend-chat-time";
      timeEl.textContent = this.formatMessageTime(msg.createdAt);

      if (decodedStamp) {
        const stampEl = StampCatalog.renderStampElement(decodedStamp);
        row.appendChild(stampEl);
      } else {
        const bubble = document.createElement("div");
        bubble.className = "friend-chat-bubble";
        bubble.textContent = msg.text;
        row.appendChild(bubble);
      }

      if (isMe) {
        const metaEl = document.createElement("div");
        metaEl.className = "friend-chat-meta";

        const readEl = document.createElement("span");
        readEl.className = "friend-chat-read";
        readEl.setAttribute("data-msg-ts", String(msg.createdAt || 0));
        readEl.textContent = "既読";
        const isRead = msg.createdAt > 0 && this.peerReadAt > 0 && msg.createdAt <= this.peerReadAt;
        readEl.style.display = isRead ? "block" : "none";

        metaEl.appendChild(readEl);
        metaEl.appendChild(timeEl);
        row.appendChild(metaEl);
      } else {
        row.appendChild(timeEl);
      }

      messagesEl.appendChild(row);
    });

    this.scrollMessagesToBottom();
  },

  /* ---------- 既読・入力中ステータス（friendChats/{chatId} 親ドキュメント） ---------- */
  subscribeActiveChatMeta(friendUid) {
    if (typeof this.unsubActiveChatMeta === "function") {
      try { this.unsubActiveChatMeta(); } catch (e) {}
      this.unsubActiveChatMeta = null;
    }
    if (!this.isAvailable() || !this.currentUid || !friendUid) return;

    const chatId = this.getChatId(this.currentUid, friendUid);
    try {
      this.unsubActiveChatMeta = CloudSync.db
        .collection("friendChats")
        .doc(chatId)
        .onSnapshot(
          snap => {
            const d = snap.exists ? (snap.data() || {}) : {};
            const readMap = d.readAt && typeof d.readAt === "object" ? d.readAt : {};
            const typingMap = d.typingAt && typeof d.typingAt === "object" ? d.typingAt : {};

            this.peerReadAt = Number(readMap[friendUid]) || 0;
            this.peerTypingAt = Number(typingMap[friendUid]) || 0;

            this.updateReadIndicators();
            this.updatePeerTypingUI();
          },
          () => {
            // メタ情報購読エラー時は既存表示を維持
          }
        );
    } catch (e) {
      // 初期化失敗時は静かに継続
    }
  },

  writeReadAt(chatId, timestamp = Date.now()) {
    if (!chatId || !this.currentUid || !this.isAvailable()) return;
    const ts = Number(timestamp) || Date.now();
    if (chatId === this.activeChatId && ts <= this.lastCloudReadAt) return;
    if (chatId === this.activeChatId) {
      this.lastCloudReadAt = ts;
    }
    try {
      CloudSync.db
        .collection("friendChats")
        .doc(chatId)
        .set({ readAt: { [this.currentUid]: ts } }, { merge: true })
        .catch(() => {});
    } catch (e) {
      // 書き込み失敗時は静かに継続
    }
  },

  updateReadIndicators() {
    const messagesEl = document.getElementById("friend-chat-messages");
    if (!messagesEl) return;

    const nodes = messagesEl.querySelectorAll(".friend-chat-read[data-msg-ts]");
    nodes.forEach(el => {
      const msgTs = Number(el.getAttribute("data-msg-ts")) || 0;
      const isRead = msgTs > 0 && this.peerReadAt > 0 && msgTs <= this.peerReadAt;
      el.style.display = isRead ? "block" : "none";
    });
  },

  writeTypingAt(chatId, timestamp) {
    if (!chatId || !this.currentUid || !this.isAvailable()) return;
    const ts = Number(timestamp) || 0;
    try {
      CloudSync.db
        .collection("friendChats")
        .doc(chatId)
        .set({ typingAt: { [this.currentUid]: ts } }, { merge: true })
        .catch(() => {});
    } catch (e) {
      // 書き込み失敗時は静かに継続
    }
  },

  handleTypingInput() {
    if (!this.isModalOpen || !this.activeChatId || !this.currentUid || !this.isAvailable()) return;
    const inputEl = document.getElementById("friend-chat-input");
    if (!inputEl) return;

    if (inputEl.value.length > 0) {
      const now = Date.now();
      if (!this.isTypingSent || (now - this.lastTypingSentAt) >= this.TYPING_THROTTLE_MS) {
        this.isTypingSent = true;
        this.lastTypingSentAt = now;
        this.writeTypingAt(this.activeChatId, now);
      }
    } else if (this.isTypingSent) {
      this.clearTypingStatus();
    }
  },

  clearTypingStatus(chatId = this.activeChatId) {
    const targetChatId = chatId || this.activeChatId;
    const shouldWrite = this.isTypingSent && Boolean(targetChatId);
    this.isTypingSent = false;
    this.lastTypingSentAt = 0;
    if (shouldWrite) {
      this.writeTypingAt(targetChatId, 0);
    }
  },

  clearPeerTypingTimer() {
    if (this.peerTypingTimer) {
      clearTimeout(this.peerTypingTimer);
      this.peerTypingTimer = null;
    }
  },

  hidePeerTypingUI() {
    this.clearPeerTypingTimer();
    const typingEl = document.getElementById("friend-chat-typing");
    if (typingEl) {
      typingEl.style.display = "none";
    }
  },

  updatePeerTypingUI() {
    this.clearPeerTypingTimer();
    const typingEl = document.getElementById("friend-chat-typing");
    const textEl = document.getElementById("friend-chat-typing-text");
    if (!typingEl) return;

    const elapsed = Date.now() - this.peerTypingAt;
    if (this.isModalOpen && this.peerTypingAt > 0 && elapsed <= this.TYPING_EXPIRE_MS) {
      if (textEl) {
        textEl.textContent = `${this.activeFriendName || "相手"}さんが入力中`;
      }
      typingEl.style.display = "flex";

      const remaining = Math.max(100, Math.min(this.TYPING_EXPIRE_MS, this.TYPING_EXPIRE_MS - elapsed));
      this.peerTypingTimer = setTimeout(() => {
        this.peerTypingTimer = null;
        this.hidePeerTypingUI();
      }, remaining + 50);
    } else {
      typingEl.style.display = "none";
    }
  },

  scrollMessagesToBottom() {
    const messagesEl = document.getElementById("friend-chat-messages");
    if (!messagesEl) return;
    requestAnimationFrame(() => {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    });
  },

  updateCharCount() {
    const inputEl = document.getElementById("friend-chat-input");
    const countEl = document.getElementById("friend-chat-char-count");
    if (!inputEl || !countEl) return;

    const len = inputEl.value.length;
    const remaining = Math.max(0, this.MAX_TEXT_LEN - len);
    countEl.textContent = `残り ${remaining}文字`;
    countEl.classList.toggle("is-low", remaining <= 20);
  },

  showChatError(text) {
    const errEl = document.getElementById("friend-chat-error");
    if (!errEl) return;
    errEl.textContent = text;
    errEl.style.display = "block";
  },

  clearChatError() {
    const errEl = document.getElementById("friend-chat-error");
    if (!errEl) return;
    errEl.textContent = "";
    errEl.style.display = "none";
  },

  setSendDisabled(disabled) {
    const isDisabled = Boolean(disabled);
    const sendBtn = document.getElementById("btn-friend-chat-send");
    const stampBtn = document.getElementById("btn-friend-chat-stamp");
    if (sendBtn) sendBtn.disabled = isDisabled;
    if (stampBtn) stampBtn.disabled = isDisabled;
  },

  async sendMessage() {
    if (!this.isModalOpen || !this.activeChatId || !this.currentUid || !this.isAvailable()) return;
    if (this.isSending) return;

    const inputEl = document.getElementById("friend-chat-input");
    if (!inputEl) return;

    const now = Date.now();
    if (now - this.lastSendAt < this.SEND_COOLDOWN_MS) {
      this.showChatError("連続送信はできません。1秒ほどお待ちください。");
      return;
    }

    const text = String(inputEl.value || "").trim();
    if (!text) return;

    if (text.length > this.MAX_TEXT_LEN) {
      this.showChatError(`メッセージは${this.MAX_TEXT_LEN}文字以内で入力してください。`);
      return;
    }

    if (typeof isNgPlayerName === "function" && isNgPlayerName(text)) {
      this.showChatError("使用できない言葉が含まれています。内容を見直してください。");
      return;
    }

    this.clearChatError();
    this.isSending = true;
    this.lastSendAt = now;
    this.setSendDisabled(true);

    try {
      await CloudSync.db
        .collection("friendChats")
        .doc(this.activeChatId)
        .collection("messages")
        .add({
          fromUid: this.currentUid,
          text,
          createdAt: Date.now()
        });

      inputEl.value = "";
      this.updateCharCount();
      this.clearTypingStatus();
      const readNow = Date.now();
      this.markAsRead(this.activeChatId, readNow);
      this.writeReadAt(this.activeChatId, readNow);
    } catch (e) {
      this.showChatError("メッセージの送信に失敗しました。通信環境を確認してください。");
    } finally {
      this.isSending = false;
      if (this.cooldownTimer) clearTimeout(this.cooldownTimer);
      const wait = Math.max(0, this.SEND_COOLDOWN_MS - (Date.now() - this.lastSendAt));
      this.cooldownTimer = setTimeout(() => {
        this.cooldownTimer = null;
        this.setSendDisabled(false);
      }, wait);
    }
  },

  /* ---------- スタンプピッカー制御＆スタンプ送信 ---------- */
  renderStampPicker() {
    const pickerEl = document.getElementById("friend-chat-stamp-picker");
    if (!pickerEl || typeof StampCatalog === "undefined") return;
    StampCatalog.renderPickerButtons(pickerEl, stamp => {
      if (stamp && stamp.id) {
        this.sendStamp(stamp.id);
      }
    });
  },

  toggleStampPicker() {
    if (this.isStampPickerOpen) {
      this.closeStampPicker();
    } else {
      this.openStampPicker();
    }
  },

  openStampPicker() {
    const pickerEl = document.getElementById("friend-chat-stamp-picker");
    const btnEl = document.getElementById("btn-friend-chat-stamp");
    if (!pickerEl) return;

    if (!pickerEl.children.length) {
      this.renderStampPicker();
    }
    this.isStampPickerOpen = true;
    pickerEl.classList.add("is-open");
    pickerEl.setAttribute("aria-hidden", "false");
    if (btnEl) {
      btnEl.classList.add("is-open");
      btnEl.setAttribute("aria-expanded", "true");
    }
  },

  closeStampPicker() {
    const pickerEl = document.getElementById("friend-chat-stamp-picker");
    const btnEl = document.getElementById("btn-friend-chat-stamp");
    this.isStampPickerOpen = false;
    if (pickerEl) {
      pickerEl.classList.remove("is-open");
      pickerEl.setAttribute("aria-hidden", "true");
    }
    if (btnEl) {
      btnEl.classList.remove("is-open");
      btnEl.setAttribute("aria-expanded", "false");
    }
  },

  async sendStamp(stampId) {
    if (!this.isModalOpen || !this.activeChatId || !this.currentUid || !this.isAvailable()) return;
    if (this.isSending || typeof StampCatalog === "undefined") return;

    const token = StampCatalog.encode(stampId);
    if (!token) return;

    const now = Date.now();
    if (now - this.lastSendAt < this.SEND_COOLDOWN_MS) {
      this.showChatError("連続送信はできません。1秒ほどお待ちください。");
      return;
    }

    this.closeStampPicker();
    this.clearChatError();
    this.isSending = true;
    this.lastSendAt = now;
    this.setSendDisabled(true);

    try {
      await CloudSync.db
        .collection("friendChats")
        .doc(this.activeChatId)
        .collection("messages")
        .add({
          fromUid: this.currentUid,
          text: token,
          createdAt: Date.now()
        });

      const readNow = Date.now();
      this.markAsRead(this.activeChatId, readNow);
      this.writeReadAt(this.activeChatId, readNow);
    } catch (e) {
      this.showChatError("スタンプの送信に失敗しました。通信環境を確認してください。");
    } finally {
      this.isSending = false;
      if (this.cooldownTimer) clearTimeout(this.cooldownTimer);
      const wait = Math.max(0, this.SEND_COOLDOWN_MS - (Date.now() - this.lastSendAt));
      this.cooldownTimer = setTimeout(() => {
        this.cooldownTimer = null;
        this.setSendDisabled(false);
      }, wait);
    }
  },

  /* ---------- 新着チャット通知ポップアップ＆通知センター連携 ---------- */
  formatChatPreviewText(rawText) {
    const text = typeof rawText === "string" ? rawText : "";
    if (typeof StampCatalog !== "undefined" && typeof StampCatalog.decode === "function") {
      const decoded = StampCatalog.decode(text);
      if (decoded && decoded.label) {
        return `スタンプ「${decoded.label}」`;
      }
    }
    const compact = text.replace(/[\r\n]+/g, " ").trim();
    return compact || "新着メッセージ";
  },

  resolveFriendInfo(friendUid) {
    if (
      typeof FriendService !== "undefined" &&
      FriendService.friendsMap &&
      FriendService.friendsMap.has(friendUid)
    ) {
      return FriendService.friendsMap.get(friendUid);
    }
    return {
      uid: friendUid,
      name: "フレンド",
      avatar: (typeof ProfileApp !== "undefined" && ProfileApp.DEFAULT_PEER_AVATAR)
        ? ProfileApp.DEFAULT_PEER_AVATAR
        : { type: "preset", iconId: "othello", bg: "#0f8a5f" }
    };
  },

  playIncomingChatSound() {
    if (typeof SettingsApp !== "undefined" && SettingsApp.state) {
      if (!SettingsApp.state.soundEnabled) return;
      if (Number(SettingsApp.state.soundVolume) <= 0) return;
    }

    try {
      if (typeof SoundFX !== "undefined") {
        if (typeof SoundFX.playNotification === "function") {
          SoundFX.playNotification();
          return;
        }
        if (typeof SoundFX.playHint === "function") {
          SoundFX.playHint();
          return;
        }
      }
    } catch (e) {
      // 既存サウンド再生失敗時はフォールバックへ
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this._notifAudioCtx) {
        this._notifAudioCtx = new AudioCtx();
      }
      const ctx = this._notifAudioCtx;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }

      const rawVol = (typeof SettingsApp !== "undefined" && SettingsApp.state)
        ? Number(SettingsApp.state.soundVolume)
        : 50;
      const gainLevel = Math.max(0.01, Math.min(0.14, (Number.isFinite(rawVol) ? rawVol : 50) / 100 * 0.14));
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const g1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(784, now);
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.exponentialRampToValueAtTime(gainLevel, now + 0.015);
      g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc1.connect(g1);
      g1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.12);

      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(1046.5, now + 0.08);
      g2.gain.setValueAtTime(0.0001, now + 0.08);
      g2.gain.exponentialRampToValueAtTime(gainLevel, now + 0.095);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc2.connect(g2);
      g2.connect(ctx.destination);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.23);
    } catch (e) {
      // 自動再生制限などで鳴らせない環境でも静かに継続
    }
  },

  ensureChatToastHost() {
    if (this.chatToastHost && document.body && document.body.contains(this.chatToastHost)) {
      return this.chatToastHost;
    }
    let host = document.getElementById("friend-chat-toast-host");
    if (!host && document.body) {
      host = document.createElement("div");
      host.id = "friend-chat-toast-host";
      host.className = "chat-toast-host";
      host.setAttribute("aria-live", "polite");
      host.setAttribute("aria-atomic", "false");
      document.body.appendChild(host);
    }
    this.chatToastHost = host || null;
    return this.chatToastHost;
  },

  dismissChatToast(toastEl, immediate = false) {
    if (!toastEl) return;
    if (toastEl._dismissTimer) {
      clearTimeout(toastEl._dismissTimer);
      toastEl._dismissTimer = null;
    }
    if (toastEl._removeTimer) {
      clearTimeout(toastEl._removeTimer);
      toastEl._removeTimer = null;
    }
    if (immediate) {
      if (toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
      return;
    }
    toastEl.classList.remove("is-visible");
    toastEl.classList.add("is-leaving");
    toastEl._removeTimer = setTimeout(() => {
      toastEl._removeTimer = null;
      if (toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
    }, 220);
  },

  clearAllChatToasts() {
    const host = this.chatToastHost || document.getElementById("friend-chat-toast-host");
    if (!host) return;
    while (host.firstElementChild) {
      this.dismissChatToast(host.firstElementChild, true);
    }
  },

  showIncomingChatToast(friendUid, previewText) {
    const host = this.ensureChatToastHost();
    if (!host) return;

    const friend = this.resolveFriendInfo(friendUid);
    const senderName = (friend && typeof friend.name === "string" && friend.name.trim())
      ? friend.name.trim()
      : "フレンド";

    while (host.children.length >= this.CHAT_TOAST_MAX) {
      this.dismissChatToast(host.lastElementChild, true);
    }

    const card = document.createElement("div");
    card.className = "chat-toast";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `${senderName}さんからメッセージ：${previewText}`);

    const avatarEl = document.createElement("span");
    avatarEl.className = "avatar-circle avatar-peer chat-toast-avatar";
    if (typeof ProfileApp !== "undefined" && typeof ProfileApp.renderAvatarElement === "function") {
      ProfileApp.renderAvatarElement(avatarEl, friend ? friend.avatar : null);
    }

    const bodyEl = document.createElement("div");
    bodyEl.className = "chat-toast-body";

    const headEl = document.createElement("div");
    headEl.className = "chat-toast-head";

    const nameEl = document.createElement("span");
    nameEl.className = "chat-toast-sender";
    nameEl.textContent = senderName;

    const labelEl = document.createElement("span");
    labelEl.className = "chat-toast-label";
    labelEl.textContent = "からメッセージ";

    headEl.appendChild(nameEl);
    headEl.appendChild(labelEl);

    const previewEl = document.createElement("div");
    previewEl.className = "chat-toast-preview";
    previewEl.textContent = previewText;

    bodyEl.appendChild(headEl);
    bodyEl.appendChild(previewEl);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "chat-toast-close";
    closeBtn.setAttribute("aria-label", "通知を閉じる");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", e => {
      e.stopPropagation();
      this.dismissChatToast(card);
    });

    const openTargetChat = () => {
      this.dismissChatToast(card);
      if (typeof DrawerUI !== "undefined" && typeof DrawerUI.close === "function") {
        DrawerUI.close();
      }
      if (
        typeof NotificationCenter !== "undefined" &&
        NotificationCenter.isOpen &&
        typeof NotificationCenter.close === "function"
      ) {
        NotificationCenter.close();
      }
      const latestFriend = this.resolveFriendInfo(friendUid);
      this.openChat(latestFriend);
    };

    card.addEventListener("click", openTargetChat);
    card.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openTargetChat();
      }
    });

    card.appendChild(avatarEl);
    card.appendChild(bodyEl);
    card.appendChild(closeBtn);

    host.prepend(card);
    requestAnimationFrame(() => {
      card.classList.add("is-visible");
    });

    card._dismissTimer = setTimeout(() => {
      card._dismissTimer = null;
      this.dismissChatToast(card);
    }, this.CHAT_TOAST_DURATION_MS);
  },

  handleIncomingChatMessage(friendUid, msgId, text, createdAt) {
    if (!friendUid || !msgId || !this.currentUid) return;
    if (this.notifiedMsgIds.has(msgId)) return;
    this.notifiedMsgIds.add(msgId);

    const modal = document.getElementById("friend-chat-modal");
    const isModalVisible = Boolean(
      this.isModalOpen || (modal && modal.classList.contains("is-open"))
    );
    const isViewingSamePeer =
      isModalVisible &&
      this.activeFriendUid === friendUid &&
      document.visibilityState === "visible";

    if (isViewingSamePeer) {
      return;
    }

    const previewText = this.formatChatPreviewText(text);
    const friend = this.resolveFriendInfo(friendUid);
    const senderName = (friend && typeof friend.name === "string" && friend.name.trim())
      ? friend.name.trim()
      : "フレンド";

    this.showIncomingChatToast(friendUid, previewText);
    this.playIncomingChatSound();

    if (typeof NotificationCenter !== "undefined" && typeof NotificationCenter.push === "function") {
      NotificationCenter.push({
        type: "chat",
        title: `${senderName}さんからメッセージ`,
        body: previewText,
        actionTab: "friends",
        friendUid
      });
    }
  }
};