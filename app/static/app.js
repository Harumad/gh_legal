(() => {
  "use strict";

  const STORAGE_KEY = "ghana_law_bot_conversations_v1";
  const ACTIVE_KEY = "ghana_law_bot_active_v1";

  const app = document.getElementById("app");
  const sidebarOverlay = document.getElementById("sidebarOverlay");
  const menuBtn = document.getElementById("menuBtn");
  const sidebarClose = document.getElementById("sidebarClose");
  const newChatBtn = document.getElementById("newChatBtn");
  const newChatTopBtn = document.getElementById("newChatTopBtn");
  const historyList = document.getElementById("historyList");
  const historyEmpty = document.getElementById("historyEmpty");
  const welcome = document.getElementById("welcome");
  const messagesEl = document.getElementById("messages");
  const chatScroll = document.getElementById("chatScroll");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("messageInput");
  const sendBtn = document.getElementById("sendBtn");
  const statusPill = document.getElementById("statusPill");
  const statusText = document.getElementById("statusText");
  const sidebarModelLabel = document.getElementById("sidebarModelLabel");

  let conversations = loadConversations();
  let activeId = loadActiveId();
  let busy = false;

  /* ---------------- Storage ---------------- */
  function loadConversations() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((c) => c && typeof c.id === "string" && Array.isArray(c.messages))
        .map((c) => ({
          id: c.id,
          title: typeof c.title === "string" ? c.title : "Untitled chat",
          updatedAt: Number(c.updatedAt) || Date.now(),
          messages: c.messages
            .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
            .map((m) => ({
              role: m.role,
              content: m.content,
              error: Boolean(m.error),
            })),
        }))
        .slice(0, 40);
    } catch (_) {
      return [];
    }
  }

  function loadActiveId() {
    try {
      return localStorage.getItem(ACTIVE_KEY) || null;
    } catch (_) {
      return null;
    }
  }

  function saveConversations() {
    try {
      conversations.sort((a, b) => b.updatedAt - a.updatedAt);
      if (conversations.length > 40) conversations = conversations.slice(0, 40);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
      if (activeId) localStorage.setItem(ACTIVE_KEY, activeId);
      else localStorage.removeItem(ACTIVE_KEY);
    } catch (_) {
      /* Storage can be unavailable in private mode; chat still works in memory. */
    }
  }

  function currentConversation() {
    return conversations.find((c) => c.id === activeId) || null;
  }

  function makeId() {
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function titleFromMessage(text) {
    const clean = text.replace(/\s+/g, " ").trim();
    return clean.length > 46 ? clean.slice(0, 46).trimEnd() + "…" : clean || "New chat";
  }

  /* ---------------- Markdown ---------------- */
  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function inlineMarkdown(text) {
    let s = escapeHtml(text);
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    return s;
  }

  function renderMarkdown(source) {
    const lines = String(source).replace(/\r\n?/g, "\n").split("\n");
    const out = [];
    let listType = null;
    let paragraph = [];

    const flushParagraph = () => {
      if (paragraph.length) {
        out.push("<p>" + paragraph.map(inlineMarkdown).join("<br>") + "</p>");
        paragraph = [];
      }
    };
    const closeList = () => {
      if (listType) {
        out.push("</" + listType + ">");
        listType = null;
      }
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        flushParagraph();
        closeList();
        continue;
      }

      const heading = line.match(/^#{1,4}\s+(.+)$/);
      if (heading) {
        flushParagraph();
        closeList();
        out.push("<h3>" + inlineMarkdown(heading[1]) + "</h3>");
        continue;
      }

      const bullet = line.match(/^[-*•]\s+(.+)$/);
      const numbered = line.match(/^\d+[.)]\s+(.+)$/);
      if (bullet || numbered) {
        flushParagraph();
        const wanted = bullet ? "ul" : "ol";
        if (listType !== wanted) {
          closeList();
          listType = wanted;
          out.push("<" + wanted + ">");
        }
        out.push("<li>" + inlineMarkdown((bullet || numbered)[1]) + "</li>");
        continue;
      }

      const quote = line.match(/^>\s?(.*)$/);
      if (quote) {
        flushParagraph();
        closeList();
        out.push("<blockquote>" + inlineMarkdown(quote[1]) + "</blockquote>");
        continue;
      }

      closeList();
      paragraph.push(line);
    }

    flushParagraph();
    closeList();
    return out.join("");
  }

  /* ---------------- Rendering ---------------- */
  function scrollToBottom(force = true) {
    if (force) chatScroll.scrollTop = chatScroll.scrollHeight;
  }

  function createMessageRow(role, content, options = {}) {
    const row = document.createElement("div");
    row.className = "message-row " + (role === "user" ? "user" : "assistant-row");

    if (role === "user") {
      const bubble = document.createElement("div");
      bubble.className = "user-bubble";
      bubble.textContent = content;
      row.appendChild(bubble);
      return row;
    }

    const avatar = document.createElement("div");
    avatar.className = "assistant-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = "GL";

    const body = document.createElement("div");
    body.className = "assistant-content" + (options.error ? " error" : "");

    if (options.typing) {
      body.innerHTML = '<span class="typing" aria-label="Assistant is thinking"><span></span><span></span><span></span></span>';
    } else if (options.error) {
      const box = document.createElement("div");
      box.className = "error-box";
      box.textContent = content;
      body.appendChild(box);
    } else {
      body.innerHTML = renderMarkdown(content);
    }

    row.appendChild(avatar);
    row.appendChild(body);
    return row;
  }

  function renderHistory() {
    historyList.innerHTML = "";
    const sorted = conversations.slice().sort((a, b) => b.updatedAt - a.updatedAt);

    historyEmpty.style.display = sorted.length ? "none" : "block";

    sorted.forEach((conversation) => {
      const item = document.createElement("div");
      item.className = "history-item" + (conversation.id === activeId ? " active" : "");
      item.dataset.id = conversation.id;

      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "history-open";
      openBtn.title = conversation.title;
      openBtn.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2Z"/></svg>' +
        '<span class="history-title"></span>';
      openBtn.querySelector(".history-title").textContent = conversation.title;
      openBtn.addEventListener("click", () => selectConversation(conversation.id));

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "history-delete";
      deleteBtn.title = "Delete chat";
      deleteBtn.setAttribute("aria-label", "Delete chat: " + conversation.title);
      deleteBtn.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
      deleteBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        deleteConversation(conversation.id);
      });

      item.appendChild(openBtn);
      item.appendChild(deleteBtn);
      historyList.appendChild(item);
    });
  }

  function renderConversation() {
    messagesEl.innerHTML = "";
    const conversation = currentConversation();

    if (!conversation || conversation.messages.length === 0) {
      welcome.style.display = "";
      messagesEl.style.display = "none";
      return;
    }

    welcome.style.display = "none";
    messagesEl.style.display = "flex";

    conversation.messages.forEach((message) => {
      messagesEl.appendChild(
        createMessageRow(message.role, message.content, { error: message.error })
      );
    });
    scrollToBottom();
  }

  function showTyping() {
    const existing = document.getElementById("typingRow");
    if (existing) existing.remove();
    const row = createMessageRow("assistant", "", { typing: true });
    row.id = "typingRow";
    messagesEl.appendChild(row);
    scrollToBottom();
  }

  function removeTyping() {
    const row = document.getElementById("typingRow");
    if (row) row.remove();
  }

  /* ---------------- Actions ---------------- */
  function setBusy(value) {
    busy = value;
    sendBtn.disabled = value || !input.value.trim();
    if (!value) input.focus();
  }

  function updateSendButton() {
    sendBtn.disabled = busy || !input.value.trim();
  }

  function autoResize() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 170) + "px";
  }

  function closeSidebar() {
    app.classList.remove("sidebar-open");
  }

  function selectConversation(id) {
    if (busy) return;
    if (!conversations.some((c) => c.id === id)) return;
    activeId = id;
    saveConversations();
    renderHistory();
    renderConversation();
    closeSidebar();
    input.focus();
  }

  function deleteConversation(id) {
    if (busy && id === activeId) return;
    conversations = conversations.filter((c) => c.id !== id);
    if (activeId === id) activeId = null;
    saveConversations();
    renderHistory();
    renderConversation();
  }

  function startNewChat() {
    if (busy) return;
    activeId = null;
    try {
      localStorage.removeItem(ACTIVE_KEY);
    } catch (_) { /* ignore */ }
    renderHistory();
    renderConversation();
    input.value = "";
    autoResize();
    updateSendButton();
    closeSidebar();
    input.focus();
  }

  async function sendMessage(rawText) {
    const clean = String(rawText || "").trim();
    if (!clean || busy) return;

    let conversation = currentConversation();
    if (!conversation) {
      conversation = {
        id: makeId(),
        title: titleFromMessage(clean),
        updatedAt: Date.now(),
        messages: [],
      };
      conversations.unshift(conversation);
      activeId = conversation.id;
    }

    const priorHistory = conversation.messages
      .filter((m) => !m.error)
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    conversation.messages.push({ role: "user", content: clean, error: false });
    conversation.updatedAt = Date.now();

    welcome.style.display = "none";
    messagesEl.style.display = "flex";
    messagesEl.appendChild(createMessageRow("user", clean));
    scrollToBottom();

    input.value = "";
    autoResize();
    setBusy(true);
    saveConversations();
    renderHistory();
    showTyping();

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean, history: priorHistory }),
      });

      let data = {};
      try {
        data = await response.json();
      } catch (_) {
        data = {};
      }
      removeTyping();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong while contacting the assistant.");
      }
      if (!data.reply) {
        throw new Error("The assistant returned an empty reply.");
      }

      conversation.messages.push({ role: "assistant", content: data.reply, error: false });
      conversation.updatedAt = Date.now();
      messagesEl.appendChild(createMessageRow("assistant", data.reply));
      scrollToBottom();
    } catch (error) {
      removeTyping();
      const message = error && error.message ? error.message : "Something went wrong. Please try again.";
      conversation.messages.push({ role: "assistant", content: message, error: true });
      conversation.updatedAt = Date.now();
      messagesEl.appendChild(createMessageRow("assistant", message, { error: true }));
      scrollToBottom();
    } finally {
      saveConversations();
      renderHistory();
      setBusy(false);
      updateSendButton();
    }
  }

  /* ---------------- Events ---------------- */
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(input.value);
  });

  input.addEventListener("input", () => {
    autoResize();
    updateSendButton();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!busy) sendMessage(input.value);
    }
  });

  newChatBtn.addEventListener("click", startNewChat);
  newChatTopBtn.addEventListener("click", startNewChat);
  menuBtn.addEventListener("click", () => app.classList.add("sidebar-open"));
  sidebarClose.addEventListener("click", closeSidebar);
  sidebarOverlay.addEventListener("click", closeSidebar);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeSidebar();
  });

  document.querySelectorAll(".prompt-card").forEach((card) => {
    card.addEventListener("click", () => {
      const prompt = card.getAttribute("data-prompt") || "";
      if (prompt) sendMessage(prompt);
    });
  });

  /* ---------------- Health ---------------- */
  async function checkHealth() {
    try {
      const response = await fetch("/api/health", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || data.status !== "ok") throw new Error("unhealthy");

      if (data.model) sidebarModelLabel.textContent = data.model;
      if (data.api_configured) {
        statusPill.className = "connection-dot ok";
        statusPill.title = "Ready";
        statusText.parentElement.className = "status-text ok";
        statusText.textContent = "Ready";
      } else {
        statusPill.className = "connection-dot error";
        statusPill.title = "API key missing";
        statusText.parentElement.className = "status-text error";
        statusText.textContent = "API key missing";
      }
      sidebarModelLabel.title = data.corpus_chars > 0
        ? "Local corpus loaded: " + data.corpus_chars.toLocaleString() + " characters"
        : "No usable local corpus files were recovered; answers use the model's general legal knowledge.";
    } catch (_) {
      statusPill.className = "connection-dot error";
      statusPill.title = "Offline";
      statusText.parentElement.className = "status-text error";
      statusText.textContent = "Offline";
    }
  }

  /* ---------------- Init ---------------- */
  autoResize();
  updateSendButton();
  renderHistory();
  renderConversation();
  checkHealth();
  input.focus();
})();
