(function (global) {
  'use strict';

  const STARTER_PROMPTS = [
    'Plan a quick vegetarian pasta dinner and add the ingredients to my cart.',
    'What organic items are on sale right now?',
    'Build a $35 high-protein breakfast haul and add it to my cart.',
    'Check my cart and apply the best promo code.'
  ];

  let isOpen = false;
  let isExpanded = false;
  let activeAbortController = null;
  let isSending = false;

  const els = {};

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatInlineMarkdown(escapedText) {
    return escapedText
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  }

  function renderMarkdownSafe(raw) {
    const text = String(raw || '').replace(/\r\n/g, '\n').trim();
    if (!text) return '';

    const lines = text.split('\n');
    const html = [];
    let listType = null;

    const closeList = () => {
      if (listType) {
        html.push(listType === 'ul' ? '</ul>' : '</ol>');
        listType = null;
      }
    };

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        closeList();
        return;
      }

      const ulMatch = trimmed.match(/^[-*•]\s+(.*)$/);
      const olMatch = trimmed.match(/^\d+\.\s+(.*)$/);

      if (ulMatch) {
        if (listType !== 'ul') {
          closeList();
          listType = 'ul';
          html.push('<ul>');
        }
        html.push(`<li>${formatInlineMarkdown(escapeHtml(ulMatch[1]))}</li>`);
      } else if (olMatch) {
        if (listType !== 'ol') {
          closeList();
          listType = 'ol';
          html.push('<ol>');
        }
        html.push(`<li>${formatInlineMarkdown(escapeHtml(olMatch[1]))}</li>`);
      } else {
        closeList();
        html.push(`<p>${formatInlineMarkdown(escapeHtml(trimmed))}</p>`);
      }
    });

    closeList();
    return html.join('');
  }

  function renderMiniProducts(productIds) {
    if (!Array.isArray(productIds) || productIds.length === 0) return '';
    const Store = global.VerdantApp.Store;

    const cards = productIds
      .map((id) => {
        const p = Store.getProductById(id);
        if (!p) return '';
        const qty = Store.getCartQuantity(p.id);
        return `
          <div class="chat-mini-product" data-product-id="${escapeHtml(p.id)}">
            <div class="chat-mini-product-info">
              <div class="chat-mini-product-name">${escapeHtml(p.name)}</div>
              <div class="chat-mini-product-sub">$${p.price.toFixed(2)} &middot; ${escapeHtml(p.unit)}</div>
            </div>
            <button type="button" class="chat-mini-add-btn" data-chat-add-id="${escapeHtml(p.id)}">
              ${qty > 0 ? `In cart (${qty}) +` : '+ Add'}
            </button>
          </div>
        `;
      })
      .filter(Boolean)
      .join('');

    return cards ? `<div class="chat-inline-products">${cards}</div>` : '';
  }

  function renderMessages() {
    const Store = global.VerdantApp.Store;
    const messages = Store.state.chatMessages;

    if (messages.length === 0) {
      const quickButtons = STARTER_PROMPTS.map(
        (prompt) =>
          `<button type="button" class="chat-quick-btn" data-quick-prompt="${escapeHtml(prompt)}">${escapeHtml(prompt)}</button>`
      ).join('');

      els.messages.innerHTML = `
        <div class="chat-msg assistant">
          <div class="chat-bubble">
            <p>Hi! I’m <strong>Verdant AI</strong>, your personal grocery assistant powered by OpenRouter.</p>
            <p>Tell me what you’re cooking, your budget, or dietary preferences—I can search our shelves, suggest recipes, and add items straight to your cart.</p>
            <div class="chat-quick-prompts">${quickButtons}</div>
          </div>
        </div>
      `;
      return;
    }

    els.messages.innerHTML = messages
      .map((msg) => {
        if (msg.role === 'user') {
          return `
            <div class="chat-msg user">
              <div class="chat-bubble">${renderMarkdownSafe(msg.text)}</div>
            </div>
          `;
        }

        const isError = Boolean(msg.isError);
        const chipsHtml =
          Array.isArray(msg.toolBadges) && msg.toolBadges.length > 0
            ? `<div class="chat-tool-chips">${msg.toolBadges
                .map((b) => `<span class="chat-tool-chip">${escapeHtml(b)}</span>`)
                .join('')}</div>`
            : '';

        const productsHtml = !isError ? renderMiniProducts(msg.featuredProductIds) : '';

        return `
          <div class="chat-msg assistant${isError ? ' error' : ''}">
            <div class="chat-bubble">
              ${chipsHtml}
              ${renderMarkdownSafe(msg.text)}
            </div>
            ${productsHtml}
          </div>
        `;
      })
      .join('');

    els.messages.scrollTop = els.messages.scrollHeight;
  }

  function updateConnectionUI() {
    const { apiKey, model } = global.VerdantApp.Store.state.aiConfig;
    const connected = Boolean(apiKey);

    els.keyBanner.hidden = connected;
    els.statusDot.classList.toggle('connected', connected);
    els.modelBadge.textContent = connected ? `${model}` : 'Not connected';
  }

  function setSendingState(sending, statusText) {
    isSending = sending;
    els.sendBtn.disabled = sending;
    els.activity.hidden = !sending;
    if (statusText) {
      els.activityText.textContent = statusText;
    }
  }

  function openChat() {
    isOpen = true;
    els.panel.hidden = false;
    els.fab.hidden = true;
    els.fab.setAttribute('aria-expanded', 'true');
    updateConnectionUI();
    renderMessages();
    setTimeout(() => {
      if (global.VerdantApp.Store.state.aiConfig.apiKey) {
        els.input.focus();
      } else {
        els.inlineKeyInput.focus();
      }
    }, 50);
  }

  function closeChat() {
    isOpen = false;
    els.panel.hidden = true;
    els.fab.hidden = false;
    els.fab.setAttribute('aria-expanded', 'false');
  }

  function toggleExpand() {
    isExpanded = !isExpanded;
    els.panel.classList.toggle('expanded', isExpanded);
  }

  async function sendMessage(rawText) {
    const text = String(rawText || '').trim();
    if (!text || isSending) return;

    const Store = global.VerdantApp.Store;
    const AI = global.VerdantApp.AI;
    const { apiKey, model } = Store.state.aiConfig;

    if (!apiKey) {
      openChat();
      global.VerdantApp.UI?.showToast('Connect your OpenRouter API key above to start chatting.');
      els.inlineKeyInput.focus();
      return;
    }

    Store.appendChatMessage({ role: 'user', text });
    renderMessages();

    activeAbortController = new AbortController();
    setSendingState(true, `Asking ${model}...`);

    try {
      const result = await AI.sendChatTurn({
        apiKey,
        model,
        history: Store.state.aiHistory,
        userText: text,
        signal: activeAbortController.signal,
        onStatus: (status) => {
          els.activityText.textContent = status;
        },
        onCartMutation: () => {
          global.VerdantApp.UI?.showToast('Verdant AI updated your basket');
        }
      });

      Store.setAiHistory(result.updatedHistory);
      Store.appendChatMessage({
        role: 'assistant',
        text: result.replyText,
        toolBadges: result.toolBadges,
        featuredProductIds: result.featuredProductIds
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        Store.appendChatMessage({
          role: 'assistant',
          text: 'Request cancelled.',
          isError: true
        });
      } else {
        Store.appendChatMessage({
          role: 'assistant',
          text: err.message || 'Could not reach OpenRouter API. Please check your key and connection.',
          isError: true
        });
      }
    } finally {
      activeAbortController = null;
      setSendingState(false);
      renderMessages();
      els.input.focus();
    }
  }

  function askAssistant(promptText) {
    openChat();
    if (!global.VerdantApp.Store.state.aiConfig.apiKey) {
      els.input.value = promptText;
      autoResizeTextarea();
      global.VerdantApp.UI?.showToast('Paste your OpenRouter API key first, then press Send.');
      return;
    }
    sendMessage(promptText);
  }

  function autoResizeTextarea() {
    els.input.style.height = 'auto';
    els.input.style.height = `${Math.min(els.input.scrollHeight, 110)}px`;
  }

  function init() {
    els.fab = document.getElementById('chat-fab');
    els.panel = document.getElementById('chat-panel');
    els.closeBtn = document.getElementById('chat-close-btn');
    els.expandBtn = document.getElementById('chat-expand-btn');
    els.clearBtn = document.getElementById('chat-clear-btn');
    els.settingsBtn = document.getElementById('chat-settings-btn');
    els.statusDot = document.getElementById('chat-status-dot');
    els.modelBadge = document.getElementById('chat-model-badge');
    els.keyBanner = document.getElementById('chat-key-banner');
    els.inlineKeyForm = document.getElementById('chat-inline-key-form');
    els.inlineKeyInput = document.getElementById('chat-inline-key-input');
    els.messages = document.getElementById('chat-messages');
    els.activity = document.getElementById('chat-activity');
    els.activityText = document.getElementById('chat-activity-text');
    els.stopBtn = document.getElementById('chat-stop-btn');
    els.form = document.getElementById('chat-form');
    els.input = document.getElementById('chat-input');
    els.sendBtn = document.getElementById('chat-send-btn');

    els.fab.addEventListener('click', openChat);
    els.closeBtn.addEventListener('click', closeChat);
    els.expandBtn.addEventListener('click', toggleExpand);

    els.settingsBtn.addEventListener('click', () => {
      global.VerdantApp.UI?.openApiModal();
    });

    els.clearBtn.addEventListener('click', () => {
      if (activeAbortController) {
        activeAbortController.abort();
      }
      global.VerdantApp.Store.clearChat();
      renderMessages();
      global.VerdantApp.UI?.showToast('Conversation cleared');
    });

    els.stopBtn.addEventListener('click', () => {
      if (activeAbortController) {
        activeAbortController.abort();
      }
    });

    els.inlineKeyForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const key = els.inlineKeyInput.value.trim();
      if (!key) return;
      global.VerdantApp.Store.setAiConfig({ apiKey: key });
      els.inlineKeyInput.value = '';
      global.VerdantApp.UI?.showToast('OpenRouter API key connected!');
      if (els.input.value.trim()) {
        const pending = els.input.value.trim();
        els.input.value = '';
        autoResizeTextarea();
        sendMessage(pending);
      } else {
        els.input.focus();
      }
    });

    els.form.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = els.input.value;
      if (!value.trim() || isSending) return;
      els.input.value = '';
      autoResizeTextarea();
      sendMessage(value);
    });

    els.input.addEventListener('input', autoResizeTextarea);
    els.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        els.form.requestSubmit();
      }
    });

    els.messages.addEventListener('click', (e) => {
      const quickBtn = e.target.closest('[data-quick-prompt]');
      if (quickBtn) {
        askAssistant(quickBtn.getAttribute('data-quick-prompt'));
        return;
      }

      const addBtn = e.target.closest('[data-chat-add-id]');
      if (addBtn) {
        const id = addBtn.getAttribute('data-chat-add-id');
        const res = global.VerdantApp.Store.addToCart(id, 1);
        if (res.ok) {
          global.VerdantApp.UI?.showToast(`Added ${res.product.name} to basket`);
        }
      }
    });

    global.VerdantApp.Store.subscribe((_state, reason) => {
      if (reason === 'aiConfig') {
        updateConnectionUI();
      }
      if (reason === 'cart' && isOpen) {
        renderMessages();
      }
      if (reason === 'chat') {
        renderMessages();
      }
    });

    updateConnectionUI();
    renderMessages();
  }

  global.VerdantApp = global.VerdantApp || {};
  global.VerdantApp.Chat = {
    init,
    openChat,
    closeChat,
    askAssistant,
    isOpen: () => isOpen
  };
})(window);
