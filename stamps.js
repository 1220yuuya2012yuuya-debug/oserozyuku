/* ============================================================================
   STAMP CATALOG（スタンプ定義・エンコード／デコード・XSS安全なDOM生成）
   ============================================================================ */

const StampCatalog = {
  TOKEN_PREFIX: "[STAMP:",
  TOKEN_SUFFIX: "]",
  TOKEN_REGEX: /^\[STAMP:([a-z0-9_-]+)\]$/,

  list: [
    {
      id: "yoroshiku",
      label: "よろしく！",
      speaker: "翔太",
      color: "#d97706",
      svg: '<svg viewBox="0 0 64 64" width="56" height="56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<circle cx="32" cy="32" r="28" fill="#fef3c7" stroke="#d97706" stroke-width="3"/>' +
        '<path d="M16 25c2-9 10-14 16-14s14 5 16 14c-4-4-10-6-16-6s-12 2-16 6z" fill="#92400e"/>' +
        '<circle cx="24" cy="31" r="2.8" fill="#1f2937"/>' +
        '<circle cx="40" cy="31" r="2.8" fill="#1f2937"/>' +
        '<circle cx="19" cy="36" r="3" fill="#fca5a5" opacity="0.75"/>' +
        '<circle cx="45" cy="36" r="3" fill="#fca5a5" opacity="0.75"/>' +
        '<path d="M23 39c2.5 5 15.5 5 18 0" fill="none" stroke="#92400e" stroke-width="2.8" stroke-linecap="round"/>' +
        '<circle cx="52" cy="14" r="6" fill="#181b1e" stroke="#ffffff" stroke-width="2"/>' +
        '<path d="M52 8a6 6 0 0 1 0 12z" fill="#f8f9f7"/>' +
        '</svg>'
    },
    {
      id: "umai",
      label: "うまいっ！",
      speaker: "翔太",
      color: "#ea580c",
      svg: '<svg viewBox="0 0 64 64" width="56" height="56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<circle cx="32" cy="32" r="28" fill="#ffedd5" stroke="#ea580c" stroke-width="3"/>' +
        '<path d="M15 24c3-9 11-13 17-13s14 4 17 13c-5-4-11-6-17-6s-12 2-17 6z" fill="#9a3412"/>' +
        '<path d="M24 27l1.6 3.4 3.4 1.6-3.4 1.6L24 37l-1.6-3.4L19 32l3.4-1.6z" fill="#ea580c"/>' +
        '<path d="M40 27l1.6 3.4 3.4 1.6-3.4 1.6L40 37l-1.6-3.4L35 32l3.4-1.6z" fill="#ea580c"/>' +
        '<ellipse cx="32" cy="44" rx="6" ry="5" fill="#9a3412"/>' +
        '<ellipse cx="32" cy="45.5" rx="3.8" ry="2.4" fill="#fca5a5"/>' +
        '<path d="M11 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f59e0b"/>' +
        '<path d="M53 10l1.5 3.5 3.5 1.5-3.5 1.5L53 20l-1.5-3.5L48 15l3.5-1.5z" fill="#f59e0b"/>' +
        '</svg>'
    },
    {
      id: "shimatta",
      label: "しまった…！",
      speaker: "翔太",
      color: "#dc2626",
      svg: '<svg viewBox="0 0 64 64" width="56" height="56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<circle cx="32" cy="32" r="28" fill="#fee2e2" stroke="#dc2626" stroke-width="3"/>' +
        '<path d="M16 25c2-9 10-14 16-14s14 5 16 14c-4-4-10-6-16-6s-12 2-16 6z" fill="#991b1b"/>' +
        '<path d="M20 29l7 4-7 4" fill="none" stroke="#1f2937" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M44 29l-7 4 7 4" fill="none" stroke="#1f2937" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M24 45c2.5-3 5.5 3 8 0s5.5 3 8 0" fill="none" stroke="#991b1b" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M50 15c0 0 5 6 5 9.5a5 5 0 0 1-10 0c0-3.5 5-9.5 5-9.5z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.6"/>' +
        '</svg>'
    },
    {
      id: "arigatou",
      label: "ありがとう！",
      speaker: "翔太",
      color: "#10b981",
      svg: '<svg viewBox="0 0 64 64" width="56" height="56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<circle cx="32" cy="32" r="28" fill="#d1fae5" stroke="#10b981" stroke-width="3"/>' +
        '<path d="M16 25c2-9 10-14 16-14s14 5 16 14c-4-4-10-6-16-6s-12 2-16 6z" fill="#065f46"/>' +
        '<path d="M20 33c1.8-3.5 6.2-3.5 8 0" fill="none" stroke="#1f2937" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M36 33c1.8-3.5 6.2-3.5 8 0" fill="none" stroke="#1f2937" stroke-width="2.8" stroke-linecap="round"/>' +
        '<circle cx="19" cy="38" r="3.2" fill="#f9a8d4" opacity="0.8"/>' +
        '<circle cx="45" cy="38" r="3.2" fill="#f9a8d4" opacity="0.8"/>' +
        '<path d="M24 41c2.5 4.5 13.5 4.5 16 0" fill="none" stroke="#065f46" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M51 11c-2.2 0-3.6 1.5-4 2.8-.4-1.3-1.8-2.8-4-2.8-2.6 0-4.5 2-4.5 4.6 0 3.7 5.1 6.7 8.5 9.4 3.4-2.7 8.5-5.7 8.5-9.4 0-2.6-1.9-4.6-4.5-4.6z" fill="#f43f5e"/>' +
        '</svg>'
    },
    {
      id: "iite",
      label: "ええ手やな！",
      speaker: "輝明",
      color: "#0284c7",
      svg: '<svg viewBox="0 0 64 64" width="56" height="56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<circle cx="32" cy="32" r="28" fill="#e0f2fe" stroke="#0284c7" stroke-width="3"/>' +
        '<path d="M14 25c2-10 11-15 18-15 8 0 15 5 18 14-6-3-12-4-18-4-7 0-13 2-18 5z" fill="#0c4a6e"/>' +
        '<path d="M20 28l7 1.5" stroke="#0c4a6e" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M44 28l-7 1.5" stroke="#0c4a6e" stroke-width="2.4" stroke-linecap="round"/>' +
        '<circle cx="24" cy="33" r="2.6" fill="#0f172a"/>' +
        '<circle cx="40" cy="33" r="2.6" fill="#0f172a"/>' +
        '<path d="M24 41c4 3.8 12 3.8 16 0" fill="none" stroke="#0c4a6e" stroke-width="2.8" stroke-linecap="round"/>' +
        '<circle cx="52" cy="48" r="9" fill="#0284c7" stroke="#ffffff" stroke-width="2"/>' +
        '<path d="M48 48.5l2.8 2.8 5.4-5.8" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>'
    },
    {
      id: "yossha",
      label: "よっしゃ！",
      speaker: "輝明",
      color: "#2563eb",
      svg: '<svg viewBox="0 0 64 64" width="56" height="56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<circle cx="32" cy="32" r="28" fill="#dbeafe" stroke="#2563eb" stroke-width="3"/>' +
        '<path d="M14 24c2-9 11-14 18-14 8 0 15 5 18 14-6-3-12-4-18-4-7 0-13 2-18 4z" fill="#1e3a8a"/>' +
        '<path d="M20 28l7 2.5" stroke="#1e3a8a" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M44 28l-7 2.5" stroke="#1e3a8a" stroke-width="2.6" stroke-linecap="round"/>' +
        '<circle cx="24" cy="33" r="2.8" fill="#0f172a"/>' +
        '<circle cx="40" cy="33" r="2.8" fill="#0f172a"/>' +
        '<path d="M22 40h20c-1 6-5 9-10 9s-9-3-10-9z" fill="#1e3a8a"/>' +
        '<path d="M26 42h12" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M51 9l2 4.5 4.8.7-3.5 3.3.9 4.7-4.2-2.3-4.2 2.3.9-4.7-3.5-3.3 4.8-.7z" fill="#facc15" stroke="#ca8a04" stroke-width="1.2"/>' +
        '</svg>'
    },
    {
      id: "kangaechu",
      label: "うーん、考え中…",
      speaker: "思考中",
      color: "#7c3aed",
      svg: '<svg viewBox="0 0 64 64" width="56" height="56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<circle cx="30" cy="35" r="24" fill="#ede9fe" stroke="#7c3aed" stroke-width="3"/>' +
        '<circle cx="23" cy="32" r="2.6" fill="#1f2937"/>' +
        '<circle cx="37" cy="32" r="2.6" fill="#1f2937"/>' +
        '<path d="M20 27c2-1.5 5-1.5 7 0" fill="none" stroke="#4c1d95" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M34 26c2-1.5 5-1.5 7 0" fill="none" stroke="#4c1d95" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M24 43c3-2 9-2 12 0" fill="none" stroke="#4c1d95" stroke-width="2.6" stroke-linecap="round"/>' +
        '<rect x="37" y="6" width="22" height="16" rx="8" fill="#ffffff" stroke="#7c3aed" stroke-width="2.2"/>' +
        '<circle cx="43" cy="14" r="1.9" fill="#7c3aed"/>' +
        '<circle cx="48" cy="14" r="1.9" fill="#7c3aed"/>' +
        '<circle cx="53" cy="14" r="1.9" fill="#7c3aed"/>' +
        '<circle cx="41" cy="25" r="2.3" fill="#ffffff" stroke="#7c3aed" stroke-width="1.6"/>' +
        '</svg>'
    },
    {
      id: "gg",
      label: "いい勝負やった！（GG）",
      speaker: "輝明",
      color: "#0f8a5f",
      svg: '<svg viewBox="0 0 64 64" width="56" height="56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<circle cx="32" cy="32" r="28" fill="#dcfce7" stroke="#0f8a5f" stroke-width="3"/>' +
        '<circle cx="24" cy="36" r="12" fill="#181b1e" stroke="#4b5563" stroke-width="2.2"/>' +
        '<circle cx="40" cy="36" r="12" fill="#f8f9f7" stroke="#9ca3af" stroke-width="2.2"/>' +
        '<path d="M20 20l4-8 8 5 8-5 4 8z" fill="#facc15" stroke="#ca8a04" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M12 18l1.6 3.2 3.2 1.6-3.2 1.6L12 27.6l-1.6-3.2-3.2-1.6 3.2-1.6z" fill="#0f8a5f"/>' +
        '<path d="M52 18l1.6 3.2 3.2 1.6-3.2 1.6L52 27.6l-1.6-3.2-3.2-1.6 3.2-1.6z" fill="#0f8a5f"/>' +
        '</svg>'
    }
  ],

  getById(id) {
    if (typeof id !== "string" || !id) return null;
    for (let i = 0; i < this.list.length; i++) {
      if (this.list[i].id === id) return this.list[i];
    }
    return null;
  },

  encode(id) {
    const stamp = this.getById(id);
    if (!stamp) return "";
    return this.TOKEN_PREFIX + stamp.id + this.TOKEN_SUFFIX;
  },

  decode(text) {
    if (typeof text !== "string") return null;
    const trimmed = text.trim();
    const match = this.TOKEN_REGEX.exec(trimmed);
    if (!match) return null;
    return this.getById(match[1]);
  },

  createSvgNode(svgMarkup) {
    if (typeof svgMarkup !== "string" || !svgMarkup) return null;
    try {
      if (typeof DOMParser !== "undefined") {
        const parser = new DOMParser();
        const doc = parser.parseFromString(svgMarkup, "image/svg+xml");
        const svgEl = doc && doc.documentElement;
        if (svgEl && svgEl.tagName && svgEl.tagName.toLowerCase() === "svg") {
          return document.importNode(svgEl, true);
        }
      }
    } catch (e) {
      // パース失敗時はフォールバック
    }
    return null;
  },

  renderStampElement(stamp, options = {}) {
    const safeStamp = stamp && typeof stamp === "object" ? this.getById(stamp.id) : null;
    const card = document.createElement("div");
    card.className = "stamp-card";
    if (options && options.compact) {
      card.classList.add("is-compact");
    }
    if (!safeStamp) return card;

    card.setAttribute("data-stamp-id", safeStamp.id);
    card.style.setProperty("--stamp-color", safeStamp.color);

    const art = document.createElement("div");
    art.className = "stamp-art";
    art.setAttribute("aria-hidden", "true");
    const svgNode = this.createSvgNode(safeStamp.svg);
    if (svgNode) {
      art.appendChild(svgNode);
    }

    const label = document.createElement("div");
    label.className = "stamp-label";
    label.textContent = safeStamp.label;

    const speaker = document.createElement("div");
    speaker.className = "stamp-speaker";
    speaker.textContent = safeStamp.speaker;

    card.appendChild(art);
    card.appendChild(label);
    card.appendChild(speaker);
    return card;
  },

  renderPickerButtons(containerEl, onSelect) {
    if (!containerEl) return;
    containerEl.innerHTML = "";
    const grid = document.createElement("div");
    grid.className = "stamp-picker-grid";

    this.list.forEach(stamp => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stamp-picker-item";
      btn.setAttribute("data-stamp-id", stamp.id);
      btn.setAttribute("title", `${stamp.speaker}：${stamp.label}`);
      btn.setAttribute("aria-label", `${stamp.speaker}のスタンプ「${stamp.label}」を送る`);
      btn.style.setProperty("--stamp-color", stamp.color);

      const art = document.createElement("span");
      art.className = "stamp-picker-art";
      art.setAttribute("aria-hidden", "true");
      const svgNode = this.createSvgNode(stamp.svg);
      if (svgNode) {
        art.appendChild(svgNode);
      }

      const text = document.createElement("span");
      text.className = "stamp-picker-label";
      text.textContent = stamp.label;

      btn.appendChild(art);
      btn.appendChild(text);
      btn.addEventListener("click", () => {
        if (typeof onSelect === "function") {
          onSelect(stamp);
        }
      });

      grid.appendChild(btn);
    });

    containerEl.appendChild(grid);
  }
};