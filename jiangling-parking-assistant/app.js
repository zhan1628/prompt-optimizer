(() => {
  'use strict';

  // ---------- DOM ----------
  const chatScroll = document.getElementById('chatScroll');
  const welcome = document.getElementById('welcome');
  const messagesEl = document.getElementById('messages');
  const input = document.getElementById('input');
  const sendBtn = document.getElementById('sendBtn');
  const clearBtn = document.getElementById('clearBtn');
  const newChatBtn = document.getElementById('newChatBtn');
  const historyList = document.getElementById('historyList');
  const sidebar = document.getElementById('sidebar');
  const sidebarToggle = document.getElementById('sidebarToggle');

  // ---------- State ----------
  const STORAGE_USER = 'jmc-parking-assistant:user-id';
  const STORAGE_HISTORY = 'jmc-parking-assistant:conversations';

  let userId = localStorage.getItem(STORAGE_USER);
  if (!userId) {
    userId = 'web-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(STORAGE_USER, userId);
  }

  let conversations = loadHistory(); // [{id, title, updatedAt}]
  let currentConversationId = null; // Dify conversation_id, null = new
  let currentMessages = []; // {role: 'user'|'assistant', content}
  let isStreaming = false;

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveHistory() {
    localStorage.setItem(STORAGE_HISTORY, JSON.stringify(conversations));
  }

  function upsertConversation(id, title) {
    const existing = conversations.find((c) => c.id === id);
    if (existing) {
      existing.updatedAt = Date.now();
      if (title) existing.title = title;
    } else {
      conversations.unshift({ id, title: title || '新对话', updatedAt: Date.now() });
    }
    conversations.sort((a, b) => b.updatedAt - a.updatedAt);
    saveHistory();
    renderHistory();
  }

  function renderHistory() {
    historyList.innerHTML = '';
    conversations.forEach((c) => {
      const item = document.createElement('div');
      item.className = 'history-item' + (c.id === currentConversationId ? ' active' : '');
      const title = document.createElement('span');
      title.className = 'h-title';
      title.textContent = c.title;
      const del = document.createElement('button');
      del.className = 'h-del';
      del.textContent = '✕';
      del.title = '删除';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        conversations = conversations.filter((x) => x.id !== c.id);
        saveHistory();
        if (c.id === currentConversationId) startNewChat();
        renderHistory();
      });
      item.appendChild(title);
      item.appendChild(del);
      item.addEventListener('click', () => switchConversation(c.id));
      historyList.appendChild(item);
    });
  }

  // ---------- Rendering ----------
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // Very small markdown-ish renderer: bold, inline code, links, line breaks, lists.
  function renderMarkdownLite(text) {
    const lines = escapeHtml(text).split('\n');
    let html = '';
    let inList = false;
    let listTag = 'ul';

    const inline = (s) =>
      s
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

    const closeList = () => {
      if (inList) {
        html += `</${listTag}>`;
        inList = false;
      }
    };

    lines.forEach((line) => {
      const ol = line.match(/^\s*\d+[.、]\s+(.*)$/);
      const ul = line.match(/^\s*[-*]\s+(.*)$/);
      if (ol) {
        if (!inList || listTag !== 'ol') { closeList(); html += '<ol>'; inList = true; listTag = 'ol'; }
        html += `<li>${inline(ol[1])}</li>`;
      } else if (ul) {
        if (!inList || listTag !== 'ul') { closeList(); html += '<ul>'; inList = true; listTag = 'ul'; }
        html += `<li>${inline(ul[1])}</li>`;
      } else if (line.trim() === '') {
        closeList();
      } else {
        closeList();
        html += `<p>${inline(line)}</p>`;
      }
    });
    closeList();
    return html || '<p></p>';
  }

  function scrollToBottom() {
    chatScroll.scrollTop = chatScroll.scrollHeight;
  }

  function showWelcome(show) {
    welcome.style.display = show ? '' : 'none';
  }

  function addMessageEl(role) {
    const wrap = document.createElement('div');
    wrap.className = `msg ${role}`;

    if (role === 'assistant') {
      const avatar = document.createElement('div');
      avatar.className = 'msg-avatar assistant-avatar';
      const img = document.createElement('img');
      img.src = './logo.svg';
      img.alt = '';
      avatar.appendChild(img);
      wrap.appendChild(avatar);
    }

    const body = document.createElement('div');
    body.className = 'msg-body';
    wrap.appendChild(body);

    messagesEl.appendChild(wrap);
    return { wrap, body };
  }

  function addErrorMessage(text) {
    const wrap = document.createElement('div');
    wrap.className = 'msg error';
    const body = document.createElement('div');
    body.className = 'msg-body';
    body.textContent = text;
    wrap.appendChild(body);
    messagesEl.appendChild(wrap);
    scrollToBottom();
  }

  // ---------- Conversation flow ----------
  function startNewChat() {
    currentConversationId = null;
    currentMessages = [];
    messagesEl.innerHTML = '';
    showWelcome(true);
    renderHistory();
    input.value = '';
    autoGrow();
    updateSendState();
    input.focus();
  }

  async function switchConversation(id) {
    if (id === currentConversationId) return;
    currentConversationId = id;
    currentMessages = [];
    messagesEl.innerHTML = '';
    showWelcome(false);
    renderHistory();

    const loadingWrap = document.createElement('div');
    loadingWrap.className = 'msg assistant';
    loadingWrap.innerHTML = '<div class="msg-body"><div class="typing"><span></span><span></span><span></span></div></div>';
    messagesEl.appendChild(loadingWrap);

    try {
      const res = await fetch(`/api/messages?conversation_id=${encodeURIComponent(id)}&user=${encodeURIComponent(userId)}`);
      const data = await res.json();
      messagesEl.innerHTML = '';
      const items = (data.data || []).slice().reverse();
      items.forEach((m) => {
        if (m.query) {
          const { body } = addMessageEl('user');
          body.textContent = m.query;
          currentMessages.push({ role: 'user', content: m.query });
        }
        if (m.answer) {
          const { body } = addMessageEl('assistant');
          body.innerHTML = renderMarkdownLite(m.answer);
          currentMessages.push({ role: 'assistant', content: m.answer });
        }
      });
      scrollToBottom();
    } catch (err) {
      messagesEl.innerHTML = '';
      addErrorMessage('加载历史对话失败，请稍后重试。');
    }
  }

  function autoGrow() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 160) + 'px';
  }

  function updateSendState() {
    sendBtn.disabled = isStreaming || input.value.trim().length === 0;
  }

  async function sendMessage(text) {
    if (isStreaming) return;
    const query = (text !== undefined ? text : input.value).trim();
    if (!query) return;

    showWelcome(false);
    input.value = '';
    autoGrow();

    const { body: userBody } = addMessageEl('user');
    userBody.textContent = query;
    currentMessages.push({ role: 'user', content: query });
    scrollToBottom();

    const { body: assistantBody } = addMessageEl('assistant');
    assistantBody.innerHTML = '<div class="typing"><span></span><span></span><span></span></div>';
    scrollToBottom();

    isStreaming = true;
    updateSendState();

    let answer = '';
    let gotFirstToken = false;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          conversationId: currentConversationId || '',
          user: userId,
        }),
      });

      if (!res.ok || !res.body) {
        let msg = `请求失败 (${res.status})`;
        try {
          const errJson = await res.json();
          if (errJson.error) msg = errJson.error;
        } catch { /* ignore */ }
        throw new Error(msg);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop(); // last partial chunk stays in buffer

        for (const part of parts) {
          const line = part.split('\n').find((l) => l.startsWith('data:'));
          if (!line) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          let evt;
          try {
            evt = JSON.parse(jsonStr);
          } catch {
            continue;
          }

          if (evt.event === 'message' || evt.event === 'agent_message') {
            if (evt.conversation_id) currentConversationId = evt.conversation_id;
            answer += evt.answer || '';
            if (!gotFirstToken) {
              gotFirstToken = true;
              assistantBody.innerHTML = '';
            }
            assistantBody.innerHTML = renderMarkdownLite(answer);
            scrollToBottom();
          } else if (evt.event === 'message_end') {
            if (evt.conversation_id) currentConversationId = evt.conversation_id;
          } else if (evt.event === 'error') {
            throw new Error(evt.message || 'Dify 返回错误');
          }
        }
      }

      if (!gotFirstToken) {
        assistantBody.innerHTML = '<p>（未收到回复内容）</p>';
      }

      if (currentConversationId) {
        const title = currentMessages[0] ? currentMessages[0].content.slice(0, 24) : '新对话';
        upsertConversation(currentConversationId, title);
      }
    } catch (err) {
      assistantBody.parentElement.remove();
      addErrorMessage('抱歉，请求出现问题：' + (err && err.message ? err.message : '未知错误'));
    } finally {
      isStreaming = false;
      updateSendState();
      scrollToBottom();
    }
  }

  // ---------- Events ----------
  input.addEventListener('input', () => {
    autoGrow();
    updateSendState();
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!sendBtn.disabled) sendMessage();
    }
  });

  sendBtn.addEventListener('click', () => sendMessage());

  newChatBtn.addEventListener('click', startNewChat);

  clearBtn.addEventListener('click', () => {
    startNewChat();
  });

  sidebarToggle.addEventListener('click', () => {
    sidebar.classList.toggle('open');
  });

  document.querySelectorAll('.suggestion-card').forEach((card) => {
    card.addEventListener('click', () => sendMessage(card.dataset.q));
  });

  // ---------- Init ----------
  renderHistory();
  updateSendState();
})();
