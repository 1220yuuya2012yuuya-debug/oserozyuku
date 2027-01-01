/* ============================================================================
ONLINE MATCH LAYER（友達とパーティコード対戦：PeerJS / WebRTC & チャット）
   ============================================================================ */

/* -------------------- 友達とパーティコード対戦（PeerJS / WebRTC） -------------------- */
const OnlineMatch = {
  ROOM_PREFIX: "othello-app-room-",
  DEFAULT_PEER_NAME: "相手",
  peer: null,
  conn: null,
  state: "idle", // "idle" | "creating" | "waiting" | "connecting" | "playing"
  role: null,    // "host" | "guest" | null
  roomCode: "",
  myColor: BLACK,
  peerName: "相手",
  peerBio: "",
  peerAvatar: null,
  manualClose: false,
  retryCount: 0,
  connectTimeout: null,
  copyMsgTimer: null,
  rematchRequestedByMe: false,
  rematchRequestedByPeer: false,
  gameStarted: false,
  CHAT_MAX_LEN: 120,
  CHAT_MAX_HISTORY: 80,
  chatMessages: [],

  getPeerDisplayName() {
    if (typeof ProfileApp !== "undefined" && typeof ProfileApp.formatOtherPlayerName === "function") {
      return ProfileApp.formatOtherPlayerName(this.peerName);
    }
    const cleaned = String(this.peerName || "").trim().slice(0, 12);
    return (!cleaned || cleaned === "あなた") ? this.DEFAULT_PEER_NAME : cleaned;
  },

  getPeerBio() {
    return typeof this.peerBio === "string" ? this.peerBio : "";
  },

  getPeerAvatar() {
    if (this.peerAvatar) return this.peerAvatar;
    return (typeof ProfileApp !== "undefined") ? ProfileApp.DEFAULT_PEER_AVATAR : null;
  },

  resetPeerProfile() {
    this.peerName = this.DEFAULT_PEER_NAME;
    this.peerBio = "";
    this.peerAvatar = null;
  },

  sendHello() {
    const myRawName = (typeof ProfileApp !== "undefined" && typeof ProfileApp.getRawName === "function")
      ? ProfileApp.getRawName()
      : "";
    const myBio = (typeof ProfileApp !== "undefined") ? ProfileApp.getBio() : "";
    const myAvatar = (typeof ProfileApp !== "undefined") ? ProfileApp.getOutgoingAvatar() : null;
    return this.send({ type: "hello", name: myRawName, bio: myBio, avatar: myAvatar });
  },

  init() {
    const btnCreate = document.getElementById("btn-online-create");
    const btnJoin = document.getElementById("btn-online-join");
    const codeInput = document.getElementById("online-code-input");
    const btnCopy = document.getElementById("btn-online-copy");
    const btnCancel = document.getElementById("btn-online-cancel");
    const btnLeave = document.getElementById("btn-online-leave");
    const btnLeaveBottom = document.getElementById("btn-online-leave-bottom");
    const btnRematch = document.getElementById("btn-online-rematch");

    if (btnCreate) btnCreate.addEventListener("click", () => this.createRoom());
    if (btnJoin) btnJoin.addEventListener("click", () => this.joinRoom());
    if (codeInput) {
      codeInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.joinRoom();
        }
      });
    }
    if (btnCopy) btnCopy.addEventListener("click", () => this.copyRoomCode());
    if (btnCancel) btnCancel.addEventListener("click", () => this.disconnect(true, true, "部屋を閉じました。"));
    if (btnLeave) btnLeave.addEventListener("click", () => this.disconnect(true, true, "部屋を抜けました。"));
    if (btnLeaveBottom) btnLeaveBottom.addEventListener("click", () => this.disconnect(true, true, "部屋を抜けました。"));
    if (btnRematch) btnRematch.addEventListener("click", () => this.handleRematchClick());

    const chatInput = document.getElementById("online-chat-input");
    const chatSendBtn = document.getElementById("btn-online-chat-send");
    if (chatSendBtn) {
      chatSendBtn.addEventListener("click", () => this.sendChatFromInput());
    }
    if (chatInput) {
      chatInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.sendChatFromInput();
        }
      });
      chatInput.addEventListener("input", () => this.setChatError(""));
    }
    document.querySelectorAll(".chat-quick-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const msg = btn.dataset.chatQuick || "";
        if (msg) this.sendChatMessage(msg);
      });
    });

    window.addEventListener("online", () => this.refreshAvailability());
    window.addEventListener("offline", () => {
      if (this.state !== "idle") {
        this.disconnect(false, true, "ネットワーク接続が切れました。オンライン接続時に再度お試しください。", "warn");
      } else {
        this.refreshAvailability();
      }
    });
    window.addEventListener("beforeunload", () => {
      this.send({ type: "leave" });
      this.cleanupResources();
    });

    this.refreshAvailability();
  },

  isAvailable() {
    const hasPeer = typeof Peer === "function";
    const isOnline = (typeof navigator === "undefined") || (navigator.onLine !== false);
    const isFileProtocol = (typeof window !== "undefined" && window.location && window.location.protocol === "file:");
    return hasPeer && isOnline && !isFileProtocol;
  },

  isPlaying() {
    return this.state === "playing" && Boolean(this.conn && this.conn.open);
  },

  generateRoomCode() {
    return String(1000 + Math.floor(Math.random() * 9000));
  },

  normalizeCodeInput(raw) {
    return String(raw || "")
      .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/[^0-9]/g, "")
      .slice(0, 6);
  },

  clearConnectTimeout() {
    if (this.connectTimeout) {
      clearTimeout(this.connectTimeout);
      this.connectTimeout = null;
    }
  },

  cleanupResources() {
    this.clearConnectTimeout();
    this.manualClose = true;
    if (this.conn) {
      try { this.conn.close(); } catch (e) {}
      this.conn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch (e) {}
      this.peer = null;
    }
  },

  send(payload) {
    if (!this.conn || !this.conn.open) return false;
    try {
      this.conn.send(payload);
      return true;
    } catch (e) {
      return false;
    }
  },

  createRoomForInvite(targetName, onRoomReady) {
    this.inviteTargetName = targetName || "フレンド";
    this.onRoomReadyCallback = typeof onRoomReady === "function" ? onRoomReady : null;
    this.createRoom(false, true);
  },

  createRoom(isRetry = false, isInvite = false) {
    if (!this.isAvailable()) {
      this.refreshAvailability();
      return;
    }
    if (typeof SettingsApp !== "undefined" && SettingsApp.hasCurrentNameNgError()) {
      SettingsApp.setPlayerNameError("この名前は使用できません");
      PlayApp.setStatus("この名前は使用できません。別の名前に変更してから部屋を作ってください。", "ng");
      return;
    }
    if (!isRetry) {
      this.retryCount = 0;
      if (!isInvite) {
        this.inviteTargetName = "";
        this.onRoomReadyCallback = null;
      }
    }
    this.cleanupResources();
    this.manualClose = false;
    this.role = "host";
    this.myColor = BLACK;
    this.roomCode = this.generateRoomCode();
    this.state = "creating";
    this.gameStarted = false;
    this.rematchRequestedByMe = false;
    this.rematchRequestedByPeer = false;
    this.resetPeerProfile();

    this.syncUI();
    PlayApp.setStatus(
      this.inviteTargetName ? `${this.inviteTargetName}さんへの対戦部屋を準備しています…` : "部屋を作成しています…",
      ""
    );

    const peerId = this.ROOM_PREFIX + this.roomCode;
    let peer;
    try {
      peer = new Peer(peerId);
    } catch (e) {
      this.handleFatalError("通信の初期化に失敗しました。時間をおいて再度お試しください。");
      return;
    }

    this.peer = peer;

    this.connectTimeout = setTimeout(() => {
      if (this.state === "creating") {
        this.handleFatalError("シグナリングサーバーへ接続できませんでした。通信環境を確認してください。");
      }
    }, 12000);

    peer.on("open", () => {
      if (this.peer !== peer) return;
      this.clearConnectTimeout();
      this.state = "waiting";
      this.syncUI();

      if (this.inviteTargetName) {
        PlayApp.setStatus(`${this.inviteTargetName}さんへ対戦招待を送りました。応答を待っています…`, "");
      } else {
        PlayApp.setStatus(`パーティコード「${this.roomCode}」を発行しました。友達の参加を待っています…`, "");
      }
      PlayApp.render();

      if (typeof this.onRoomReadyCallback === "function") {
        const cb = this.onRoomReadyCallback;
        this.onRoomReadyCallback = null;
        cb(this.roomCode);
      }
    });

    peer.on("connection", conn => {
      if (this.peer !== peer) return;
      if (this.conn && this.conn.open) {
        try { conn.close(); } catch (e) {}
        return;
      }
      this.attachConnection(conn);
    });

    peer.on("error", err => {
      if (this.peer !== peer || this.manualClose) return;
      const errType = err && err.type ? err.type : "";
      if (errType === "unavailable-id" && this.state === "creating" && this.retryCount < 3) {
        this.retryCount++;
        this.createRoom(true, Boolean(this.inviteTargetName));
        return;
      }
      this.handleFatalError("部屋の作成または通信でエラーが発生しました。もう一度お試しください。");
    });

    peer.on("disconnected", () => {
      if (this.peer !== peer || this.manualClose) return;
      if (this.state === "waiting") {
        this.handleFatalError("サーバーとの接続が切れました。再度「部屋を作る」を押してください。");
      }
    });
  },

  joinWithCode(directCode) {
    this.joinRoom(directCode);
  },

  joinRoom(directCode = null) {
    if (!this.isAvailable()) {
      this.refreshAvailability();
      return;
    }
    if (typeof SettingsApp !== "undefined" && SettingsApp.hasCurrentNameNgError()) {
      SettingsApp.setPlayerNameError("この名前は使用できません");
      PlayApp.setStatus("この名前は使用できません。別の名前に変更してから参加してください。", "ng");
      return;
    }
    const inputEl = document.getElementById("online-code-input");
    const rawCode = (typeof directCode === "string" && directCode.length > 0)
      ? directCode
      : (inputEl ? inputEl.value : "");
    const code = this.normalizeCodeInput(rawCode);
    if (inputEl) inputEl.value = code;

    if (code.length < 4 || code.length > 6) {
      PlayApp.setStatus("パーティコードは4〜6桁の半角数字で入力してください。", "warn");
      return;
    }

    this.cleanupResources();
    this.manualClose = false;
    this.role = "guest";
    this.myColor = WHITE;
    this.roomCode = code;
    this.state = "connecting";
    this.gameStarted = false;
    this.rematchRequestedByMe = false;
    this.rematchRequestedByPeer = false;
    this.resetPeerProfile();

    this.syncUI();
    PlayApp.setStatus(`パーティコード「${code}」の部屋に接続しています…`, "");

    let peer;
    try {
      peer = new Peer();
    } catch (e) {
      this.handleFatalError("通信の初期化に失敗しました。時間をおいて再度お試しください。");
      return;
    }

    this.peer = peer;

    this.connectTimeout = setTimeout(() => {
      if (this.state === "connecting") {
        this.handleFatalError(`部屋「${code}」に接続できませんでした。コードが正しいか、相手が待機中か確認してください。`);
      }
    }, 12000);

    peer.on("open", () => {
      if (this.peer !== peer) return;
      try {
        const conn = peer.connect(this.ROOM_PREFIX + code, { reliable: true });
        this.attachConnection(conn);
      } catch (e) {
        this.handleFatalError("部屋への接続開始に失敗しました。");
      }
    });

    peer.on("error", err => {
      if (this.peer !== peer || this.manualClose) return;
      const errType = err && err.type ? err.type : "";
      if (errType === "peer-unavailable") {
        this.handleFatalError(`パーティコード「${code}」の部屋が見つかりませんでした。コードを確認してください。`);
      } else {
        this.handleFatalError("接続中にエラーが発生しました。通信環境とコードを確認して再度お試しください。");
      }
    });
  },

  attachConnection(conn) {
    this.conn = conn;
    this.resetPeerProfile();
    let opened = false;

    const onOpen = () => {
      if (opened || this.conn !== conn) return;
      opened = true;
      this.clearConnectTimeout();
      this.state = "playing";
      this.rematchRequestedByMe = false;
      this.rematchRequestedByPeer = false;

      // 接続確立時にお互いのプロフィール（名前・ひとこと・アイコン）を交換
      this.sendHello();

      if (this.role === "host") {
        this.myColor = BLACK;
        this.send({ type: "start", hostColor: BLACK, roomCode: this.roomCode });
        this.gameStarted = true;
        this.syncUI();
        PlayApp.startOnlineMatch(this.myColor, false);
      } else {
        // ゲスト側：ホストからの start 通知を待つ（未着でも既定の白番で開始できるよう保険）
        this.syncUI();
        if (!this.gameStarted) {
          this.gameStarted = true;
          PlayApp.startOnlineMatch(WHITE, false);
        }
      }
    };

    if (conn.open) {
      onOpen();
    } else {
      conn.on("open", onOpen);
    }

    conn.on("data", data => {
      if (this.conn !== conn) return;
      this.handleIncomingData(data);
    });

    conn.on("close", () => {
      if (this.conn !== conn || this.manualClose) return;
      this.disconnect(false, true, "相手との接続が切れました。新しい部屋を作るか再参加してください。", "warn");
    });

    conn.on("error", () => {
      if (this.conn !== conn || this.manualClose) return;
      this.disconnect(false, true, "通信エラーにより接続が切断されました。", "ng");
    });
  },

  handleIncomingData(data) {
    if (!data || typeof data !== "object") return;

    if (data.type === "hello") {
      this.peerName = (typeof ProfileApp !== "undefined" && typeof ProfileApp.formatOtherPlayerName === "function")
        ? ProfileApp.formatOtherPlayerName(data.name)
        : this.DEFAULT_PEER_NAME;

      const incomingBio = (typeof ProfileApp !== "undefined")
        ? ProfileApp.sanitizeBio(data.bio, true)
        : String(data.bio || "").replace(/[\r\n]+/g, " ").trim().slice(0, 40);
      this.peerBio = (incomingBio && !isNgPlayerName(incomingBio)) ? incomingBio : "";

      this.peerAvatar = (typeof ProfileApp !== "undefined")
        ? ProfileApp.sanitizeRemoteAvatar(data.avatar)
        : null;

      this.syncUI();
      if (PlayApp.playMode === "online") {
        PlayApp.render();
      }
      return;
    }

    if (data.type === "start") {
      const hostColor = data.hostColor === WHITE ? WHITE : BLACK;
      const guestColor = Othello.opponent(hostColor);
      this.myColor = this.role === "host" ? hostColor : guestColor;
      this.state = "playing";
      this.gameStarted = true;
      this.rematchRequestedByMe = false;
      this.rematchRequestedByPeer = false;
      this.sendHello();
      this.syncUI();
      PlayApp.startOnlineMatch(this.myColor, false);
      return;
    }

    if (data.type === "move") {
      if (!this.isPlaying()) return;
      const r = Number(data.r);
      const c = Number(data.c);
      if (Othello.inBounds(r, c)) {
        PlayApp.applyOnlineMove(r, c, false);
      }
      return;
    }

    if (data.type === "rematch_request") {
      if (!this.isPlaying() || !PlayApp.gameOver) return;
      if (this.rematchRequestedByMe) {
        this.send({ type: "rematch_accept" });
        this.startRematch();
      } else {
        this.rematchRequestedByPeer = true;
        this.syncRematchUI();
        PlayApp.setStatus("相手が「もう一度対戦（先後交代）」を希望しています！承諾すると再戦が始まります。", "ok");
      }
      return;
    }

    if (data.type === "rematch_accept") {
      if (!this.isPlaying() || !PlayApp.gameOver) return;
      this.startRematch();
      return;
    }

    if (data.type === "chat") {
      if (!this.isPlaying()) return;
      const incomingText = this.sanitizeChatText(data.text);
      if (incomingText && !isNgPlayerName(incomingText)) {
        this.appendChatMessage("peer", incomingText, data.ts);
      }
      return;
    }

    if (data.type === "leave") {
      this.disconnect(false, true, "相手が部屋を抜けました。", "warn");
    }
  },

  sendMove(r, c) {
    return this.send({ type: "move", r, c });
  },

  onGameOver() {
    this.rematchRequestedByMe = false;
    this.rematchRequestedByPeer = false;
    this.syncRematchUI();
    this.updateTurnUI();
  },

  handleRematchClick() {
    if (!this.isPlaying() || !PlayApp.gameOver) return;

    if (this.rematchRequestedByPeer) {
      this.send({ type: "rematch_accept" });
      this.startRematch();
      return;
    }

    if (this.rematchRequestedByMe) return;
    this.rematchRequestedByMe = true;
    this.send({ type: "rematch_request" });
    this.syncRematchUI();
    PlayApp.setStatus("再戦リクエストを送信しました。相手の承認を待っています…", "");
  },

  startRematch() {
    this.rematchRequestedByMe = false;
    this.rematchRequestedByPeer = false;
    this.myColor = Othello.opponent(this.myColor);
    this.syncUI();
    PlayApp.startOnlineMatch(this.myColor, true);
  },

  disconnect(notifyPeer = true, showStatus = true, customMsg = null, msgType = "") {
    if (notifyPeer) {
      this.send({ type: "leave" });
    }
    if (typeof FriendService !== "undefined" && FriendService.outgoingInvite) {
      FriendService.cancelOutgoingInvite(false);
    }
    this.cleanupResources();
    this.state = "idle";
    this.role = null;
    this.roomCode = "";
    this.inviteTargetName = "";
    this.onRoomReadyCallback = null;
    this.gameStarted = false;
    this.rematchRequestedByMe = false;
    this.rematchRequestedByPeer = false;
    this.resetPeerProfile();
    this.clearChat();

    this.syncUI();

    if (PlayApp.playMode === "online") {
      PlayApp.resetOnlineBoardState(
        showStatus ? (customMsg || "部屋を作るか、パーティコードを入力して参加してください。") : null,
        msgType
      );
    }
  },

  handleFatalError(message) {
    if (typeof FriendService !== "undefined" && FriendService.outgoingInvite) {
      FriendService.cancelOutgoingInvite(false);
    }
    this.cleanupResources();
    this.state = "idle";
    this.role = null;
    this.roomCode = "";
    this.inviteTargetName = "";
    this.onRoomReadyCallback = null;
    this.gameStarted = false;
    this.rematchRequestedByMe = false;
    this.rematchRequestedByPeer = false;
    this.resetPeerProfile();
    this.clearChat();

    this.syncUI();
    if (PlayApp.playMode === "online") {
      PlayApp.resetOnlineBoardState(message, "ng");
    }
  },

  copyRoomCode() {
    if (!this.roomCode) return;
    const msgEl = document.getElementById("online-copy-msg");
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
        navigator.clipboard.writeText(this.roomCode).then(showCopied).catch(() => {
          this.fallbackCopyText(this.roomCode, showCopied);
        });
      } else {
        this.fallbackCopyText(this.roomCode, showCopied);
      }
    } catch (e) {
      this.fallbackCopyText(this.roomCode, showCopied);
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

  refreshAvailability() {
    this.syncUI();
    if (PlayApp.playMode === "online" && this.state === "idle") {
      if (!this.isAvailable()) {
        PlayApp.setStatus("オンライン接続時（GitHub Pages等）に利用できます。", "warn");
      } else {
        PlayApp.setStatus("「部屋を作る」か、友達のパーティコードを入力して「参加する」を押してください。", "");
      }
      PlayApp.render();
    }
  },

  syncRematchUI() {
    const box = document.getElementById("online-rematch-box");
    const note = document.getElementById("online-rematch-note");
    const btn = document.getElementById("btn-online-rematch");
    if (!box || !note || !btn) return;

    const showBox = this.isPlaying() && PlayApp.gameOver;
    box.style.display = showBox ? "block" : "none";
    if (!showBox) return;

    if (this.rematchRequestedByPeer) {
      note.textContent = "相手が先後を入れ替えての再戦を希望しています！";
      btn.disabled = false;
      btn.textContent = "再戦を承諾する（先後交代）";
    } else if (this.rematchRequestedByMe) {
      note.textContent = "再戦リクエストを送信しました。相手の承認を待っています…";
      btn.disabled = true;
      btn.textContent = "承認待ち…";
    } else {
      note.textContent = "終局しました。先後を入れ替えてもう一度対戦できます。";
      btn.disabled = false;
      btn.textContent = "もう一度対戦（先後交代）";
    }
  },

  updateTurnUI() {
    const myName = (typeof ProfileApp !== "undefined") ? ProfileApp.getName() : "あなた";
    const oppName = this.getPeerDisplayName();
    const colorBadge = document.getElementById("online-my-color-badge");
    const turnBadge = document.getElementById("online-turn-badge");
    if (colorBadge) {
      colorBadge.textContent = this.myColor === BLACK ? `${myName}：黒（先手）` : `${myName}：白（後手）`;
    }
    if (turnBadge) {
      if (!this.isPlaying()) {
        turnBadge.textContent = "待機中";
        turnBadge.className = "online-turn-pill is-opp-turn";
      } else if (PlayApp.gameOver) {
        turnBadge.textContent = "終局";
        turnBadge.className = "online-turn-pill is-gameover";
      } else if (PlayApp.turn === this.myColor) {
        turnBadge.textContent = `${myName}の手番`;
        turnBadge.className = "online-turn-pill is-my-turn";
      } else {
        turnBadge.textContent = `${oppName}の手番`;
        turnBadge.className = "online-turn-pill is-opp-turn";
      }
    }
  },

  updatePeerCardUI() {
    const card = document.getElementById("online-peer-card");
    const waitNote = document.getElementById("online-peer-wait-note");
    const avatarEl = document.getElementById("online-peer-avatar");
    const nameEl = document.getElementById("online-peer-name");
    const bioEl = document.getElementById("online-peer-bio");

    const isOnlineMode = typeof PlayApp !== "undefined" && PlayApp.playMode === "online";
    const show = this.state === "playing";

    if (waitNote) {
      waitNote.style.display = (isOnlineMode && !show) ? "block" : "none";
    }
    if (!card) return;

    card.style.display = show ? "flex" : "none";
    if (!show) return;

    if (avatarEl && typeof ProfileApp !== "undefined") {
      ProfileApp.renderAvatarElement(avatarEl, this.getPeerAvatar());
    }
    if (nameEl) {
      nameEl.textContent = this.getPeerDisplayName();
    }
    if (bioEl) {
      const bio = this.getPeerBio();
      bioEl.textContent = bio;
      bioEl.style.display = bio ? "block" : "none";
    }
  },

  /* ---------- オンライン対戦チャット ---------- */
  sanitizeChatText(raw) {
    if (typeof raw !== "string") return "";
    return raw.replace(/[\r\n]+/g, " ").trim().slice(0, this.CHAT_MAX_LEN);
  },

  setChatError(message = "") {
    const errEl = document.getElementById("online-chat-error");
    const inputEl = document.getElementById("online-chat-input");
    const hasErr = Boolean(message);
    if (inputEl) inputEl.classList.toggle("is-error", hasErr);
    if (errEl) {
      errEl.textContent = message;
      errEl.style.display = hasErr ? "block" : "none";
    }
  },

  formatChatTime(ts) {
    const d = new Date(Number.isFinite(Number(ts)) ? Number(ts) : Date.now());
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  },

  sendChatFromInput() {
    const inputEl = document.getElementById("online-chat-input");
    if (!inputEl) return;
    const sent = this.sendChatMessage(inputEl.value);
    if (sent) {
      inputEl.value = "";
    }
  },

  sendChatMessage(rawText) {
    if (!this.isPlaying()) return false;
    const text = this.sanitizeChatText(rawText);
    if (!text) return false;
    if (isNgPlayerName(text)) {
      this.setChatError("使用できない言葉が含まれているため送信できません");
      return false;
    }

    this.setChatError("");
    const ts = Date.now();
    const ok = this.send({ type: "chat", text, ts });
    if (!ok) {
      this.setChatError("メッセージの送信に失敗しました");
      return false;
    }
    this.appendChatMessage("me", text, ts);
    return true;
  },

  appendChatMessage(sender, text, ts = Date.now()) {
    const clean = this.sanitizeChatText(text);
    if (!clean) return;
    this.chatMessages.push({
      sender: sender === "me" ? "me" : "peer",
      text: clean,
      ts: Number(ts) || Date.now()
    });
    if (this.chatMessages.length > this.CHAT_MAX_HISTORY) {
      this.chatMessages = this.chatMessages.slice(-this.CHAT_MAX_HISTORY);
    }
    this.renderChatMessages();
  },

  clearChat() {
    this.chatMessages = [];
    const inputEl = document.getElementById("online-chat-input");
    if (inputEl) inputEl.value = "";
    this.setChatError("");
    this.renderChatMessages();
  },

  renderChatMessages() {
    const listEl = document.getElementById("online-chat-messages");
    if (!listEl) return;
    listEl.innerHTML = "";

    if (this.chatMessages.length === 0) {
      const empty = document.createElement("div");
      empty.className = "online-chat-empty";
      empty.id = "online-chat-empty";
      empty.textContent = this.isPlaying()
        ? "メッセージを送ってあいさつしてみましょう！"
        : "対局が始まると相手とチャットできます。";
      listEl.appendChild(empty);
      return;
    }

    const myName = (typeof ProfileApp !== "undefined") ? ProfileApp.getName() : "あなた";
    const oppName = this.getPeerDisplayName();

    this.chatMessages.forEach(msg => {
      const row = document.createElement("div");
      row.className = "chat-msg-row " + (msg.sender === "me" ? "is-me" : "is-peer");

      const meta = document.createElement("div");
      meta.className = "chat-meta";
      meta.textContent = `${msg.sender === "me" ? myName : oppName} ・ ${this.formatChatTime(msg.ts)}`;

      const bubble = document.createElement("div");
      bubble.className = "chat-bubble";
      bubble.textContent = msg.text;

      row.appendChild(meta);
      row.appendChild(bubble);
      listEl.appendChild(row);
    });

    listEl.scrollTop = listEl.scrollHeight;
  },

  syncChatUI() {
    const playing = this.isPlaying();
    const badge = document.getElementById("online-chat-badge");
    const inputEl = document.getElementById("online-chat-input");
    const sendBtn = document.getElementById("btn-online-chat-send");

    if (badge) {
      badge.textContent = playing ? "接続中" : "未接続";
    }
    if (inputEl) inputEl.disabled = !playing;
    if (sendBtn) sendBtn.disabled = !playing;

    document.querySelectorAll(".chat-quick-btn").forEach(btn => {
      btn.disabled = !playing;
    });

    this.renderChatMessages();
  },

  syncUI() {
    const available = this.isAvailable();
    const offlineNote = document.getElementById("online-offline-note");
    const nameBar = document.getElementById("online-name-bar");
    const lobby = document.getElementById("online-lobby");
    const waiting = document.getElementById("online-waiting");
    const connectedBar = document.getElementById("online-connected-bar");
    const actionsCard = document.getElementById("play-online-actions-card");
    const connBadge = document.getElementById("online-conn-badge");
    const btnCreate = document.getElementById("btn-online-create");
    const btnJoin = document.getElementById("btn-online-join");
    const codeInput = document.getElementById("online-code-input");
    const roomCodeEl = document.getElementById("online-room-code");
    const activeCodeEl = document.getElementById("online-active-code");

    if (offlineNote) {
      offlineNote.style.display = available ? "none" : "block";
    }

    const disableLobbyInputs = !available || this.state === "creating" || this.state === "connecting";
    if (btnCreate) btnCreate.disabled = disableLobbyInputs;
    if (btnJoin) btnJoin.disabled = disableLobbyInputs;
    if (codeInput) codeInput.disabled = disableLobbyInputs;

    const showLobby = this.state === "idle" || this.state === "creating" || this.state === "connecting";
    if (nameBar) {
      nameBar.style.display = showLobby ? "flex" : "none";
    }
    if (lobby) {
      lobby.style.display = showLobby ? "grid" : "none";
    }
    if (waiting) {
      waiting.style.display = this.state === "waiting" ? "flex" : "none";
    }
    if (connectedBar) {
      connectedBar.style.display = this.state === "playing" ? "flex" : "none";
    }
    if (actionsCard && PlayApp.playMode === "online") {
      actionsCard.style.display = this.state === "playing" ? "block" : "none";
    }

    if (roomCodeEl) roomCodeEl.textContent = this.roomCode || "----";
    if (activeCodeEl) activeCodeEl.textContent = this.roomCode || "----";

    if (connBadge) {
      if (!available) {
        connBadge.textContent = "オフライン";
        connBadge.className = "online-conn-badge is-offline";
      } else if (this.state === "playing") {
        connBadge.textContent = "接続中（対局中）";
        connBadge.className = "online-conn-badge is-connected";
      } else if (this.state === "waiting") {
        connBadge.textContent = "接続待機中…";
        connBadge.className = "online-conn-badge is-waiting";
      } else if (this.state === "creating" || this.state === "connecting") {
        connBadge.textContent = "接続処理中…";
        connBadge.className = "online-conn-badge is-waiting";
      } else {
        connBadge.textContent = "未接続";
        connBadge.className = "online-conn-badge is-idle";
      }
    }

    this.updatePeerCardUI();
    this.updateTurnUI();
    this.syncRematchUI();
    this.syncChatUI();
    if (typeof FriendService !== "undefined") {
      FriendService.renderInviteBanner();
    }
  }
};