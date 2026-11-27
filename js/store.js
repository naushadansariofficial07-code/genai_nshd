(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    cart: 'verdant_cart_v1',
    promo: 'verdant_promo_v1',
    deliverySlot: 'verdant_delivery_slot_v1',
    aiConfig: 'verdant_openrouter_config_v1',
    aiSessionKey: 'verdant_openrouter_session_key_v1',
    chatMessages: 'verdant_chat_messages_v2',
    aiHistory: 'verdant_openrouter_history_v1'
  };

  const DEFAULT_MODEL = 'nvidia/nemotron-3.5-super-vl:free';
  const listeners = new Set();

  function safeReadJSON(storage, key, fallback) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function safeWriteJSON(storage, key, value) {
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // Ignore storage quota issues gracefully
    }
  }

  const catalogRef = () => global.VerdantApp.Catalog;

  function loadInitialConfig() {
    const localCfg = global.VerdantApp?.LocalConfig || {};
    const saved = safeReadJSON(localStorage, STORAGE_KEYS.aiConfig, null);
    const sessionKey = sessionStorage.getItem(STORAGE_KEYS.aiSessionKey) || '';

    if (!saved) {
      return {
        apiKey: localCfg.apiKey || '',
        model: localCfg.model || DEFAULT_MODEL,
        rememberKey: true
      };
    }

    const fallbackKey = saved.clearedLocalDefault ? '' : (localCfg.apiKey || '');
    return {
      apiKey: saved.rememberKey ? (saved.apiKey || fallbackKey) : (sessionKey || fallbackKey),
      model: saved.model || localCfg.model || DEFAULT_MODEL,
      rememberKey: saved.rememberKey !== false
    };
  }

  const state = {
    cart: safeReadJSON(localStorage, STORAGE_KEYS.cart, []),
    promoCode: localStorage.getItem(STORAGE_KEYS.promo) || '',
    deliverySlot: localStorage.getItem(STORAGE_KEYS.deliverySlot) || 'Today, 5:00 PM – 7:00 PM',
    filters: {
      search: '',
      category: 'All Aisles',
      dietary: [],
      sort: 'featured'
    },
    aiConfig: loadInitialConfig(),
    chatMessages: safeReadJSON(localStorage, STORAGE_KEYS.chatMessages, []),
    aiHistory: safeReadJSON(localStorage, STORAGE_KEYS.aiHistory, [])
  };

  function persistCart() {
    safeWriteJSON(localStorage, STORAGE_KEYS.cart, state.cart);
  }

  function emitChange(reason) {
    listeners.forEach((fn) => {
      try {
        fn(state, reason);
      } catch (err) {
        console.error('Store listener error:', err);
      }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getProductById(productId) {
    return catalogRef().PRODUCTS.find((p) => p.id === productId) || null;
  }

  function getCartQuantity(productId) {
    const item = state.cart.find((entry) => entry.id === productId);
    return item ? item.quantity : 0;
  }

  function addToCart(productId, quantity = 1) {
    const product = getProductById(productId);
    if (!product) {
      return { ok: false, error: `Unknown product ID: ${productId}` };
    }
    const qty = Math.max(1, Math.min(99, Math.round(Number(quantity) || 1)));
    const existing = state.cart.find((entry) => entry.id === productId);
    const prevQty = existing ? existing.quantity : 0;
    const nextQty = Math.min(product.stock, prevQty + qty);

    if (existing) {
      existing.quantity = nextQty;
    } else {
      state.cart.push({ id: productId, quantity: nextQty });
    }
    persistCart();
    emitChange('cart');
    return {
      ok: true,
      product,
      quantity: nextQty,
      cappedAtStock: nextQty < prevQty + qty
    };
  }

  function updateCartQty(productId, quantity) {
    const product = getProductById(productId);
    if (!product) {
      return { ok: false, error: `Unknown product ID: ${productId}` };
    }
    const qty = Math.round(Number(quantity));
    if (Number.isNaN(qty) || qty <= 0) {
      state.cart = state.cart.filter((entry) => entry.id !== productId);
      persistCart();
      emitChange('cart');
      return { ok: true, product, quantity: 0, removed: true };
    }

    const bounded = Math.min(product.stock, qty);
    const existing = state.cart.find((entry) => entry.id === productId);
    if (existing) {
      existing.quantity = bounded;
    } else {
      state.cart.push({ id: productId, quantity: bounded });
    }
    persistCart();
    emitChange('cart');
    return { ok: true, product, quantity: bounded };
  }

  function removeFromCart(productId) {
    return updateCartQty(productId, 0);
  }

  function clearCart() {
    state.cart = [];
    state.promoCode = '';
    localStorage.removeItem(STORAGE_KEYS.promo);
    persistCart();
    emitChange('cart');
  }

  function evaluatePromo(code, subtotal) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return { valid: false, discount: 0, message: '' };
    const promo = catalogRef().STORE_INFO.promos[clean];
    if (!promo) {
      return {
        valid: false,
        discount: 0,
        message: `Promo code "${clean}" is not recognized. Try FRESH15 or WELCOME10.`
      };
    }
    if (subtotal < promo.minSubtotal) {
      return {
        valid: false,
        promo,
        discount: 0,
        message: `${promo.code} requires a subtotal of at least $${promo.minSubtotal.toFixed(2)} (add $${(promo.minSubtotal - subtotal).toFixed(2)} more).`
      };
    }
    const discount =
      promo.type === 'percent'
        ? Math.round(subtotal * (promo.value / 100) * 100) / 100
        : Math.min(subtotal, promo.value);

    return {
      valid: true,
      promo,
      discount,
      message: `${promo.code} applied (${promo.description}).`
    };
  }

  function applyPromoCode(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) {
      state.promoCode = '';
      localStorage.removeItem(STORAGE_KEYS.promo);
      emitChange('cart');
      return { ok: true, message: 'Promo code cleared.' };
    }
    const summary = getCartSummary();
    const check = evaluatePromo(clean, summary.subtotal);
    if (!check.promo) {
      return { ok: false, message: check.message };
    }
    state.promoCode = clean;
    localStorage.setItem(STORAGE_KEYS.promo, clean);
    emitChange('cart');
    return {
      ok: check.valid,
      applied: true,
      discount: check.discount,
      message: check.message
    };
  }

  function setDeliverySlot(slot) {
    state.deliverySlot = slot;
    localStorage.setItem(STORAGE_KEYS.deliverySlot, slot);
    emitChange('delivery');
  }

  function getCartSummary() {
    const info = catalogRef().STORE_INFO;
    const detailedItems = state.cart
      .map((entry) => {
        const product = getProductById(entry.id);
        if (!product) return null;
        const lineTotal = Math.round(product.price * entry.quantity * 100) / 100;
        return {
          ...product,
          quantity: entry.quantity,
          lineTotal
        };
      })
      .filter(Boolean);

    const itemCount = detailedItems.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = Math.round(detailedItems.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100;
    const promoEval = state.promoCode ? evaluatePromo(state.promoCode, subtotal) : { valid: false, discount: 0, message: '' };
    const discount = promoEval.valid ? promoEval.discount : 0;
    const discountedSubtotal = Math.max(0, Math.round((subtotal - discount) * 100) / 100);
    const freeDeliveryRemaining = Math.max(0, Math.round((info.freeDeliveryThreshold - subtotal) * 100) / 100);
    const deliveryFee = subtotal === 0 || subtotal >= info.freeDeliveryThreshold ? 0 : info.deliveryFee;
    const total = Math.round((discountedSubtotal + deliveryFee) * 100) / 100;

    return {
      items: detailedItems,
      itemCount,
      subtotal,
      promoCode: state.promoCode,
      promoValid: promoEval.valid,
      promoMessage: promoEval.message,
      discount,
      deliveryFee,
      freeDeliveryThreshold: info.freeDeliveryThreshold,
      freeDeliveryRemaining,
      deliverySlot: state.deliverySlot,
      total
    };
  }

  function searchCatalog({ query = '', category = 'All Aisles', dietary = [], maxPrice = null, onSaleOnly = false, sort = 'featured' } = {}) {
    const q = String(query || '').trim().toLowerCase();
    const cat = String(category || 'All Aisles').trim();
    const tags = Array.isArray(dietary) ? dietary : [];

    let results = catalogRef().PRODUCTS.filter((p) => {
      if (cat && cat !== 'All Aisles' && p.category.toLowerCase() !== cat.toLowerCase()) {
        return false;
      }
      if (onSaleOnly && !p.originalPrice) {
        return false;
      }
      if (maxPrice !== null && maxPrice !== undefined && Number(maxPrice) > 0 && p.price > Number(maxPrice)) {
        return false;
      }
      if (tags.length > 0) {
        for (const tag of tags) {
          if (tag === 'On Sale') {
            if (!p.originalPrice) return false;
          } else if (!p.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
            return false;
          }
        }
      }
      if (q) {
        const haystack = `${p.name} ${p.category} ${p.description} ${p.origin} ${p.tags.join(' ')} ${p.unit}`.toLowerCase();
        const terms = q.split(/\s+/).filter(Boolean);
        if (!terms.every((term) => haystack.includes(term))) {
          return false;
        }
      }
      return true;
    });

    if (sort === 'price-asc') {
      results = [...results].sort((a, b) => a.price - b.price);
    } else if (sort === 'price-desc') {
      results = [...results].sort((a, b) => b.price - a.price);
    } else if (sort === 'rating') {
      results = [...results].sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    }

    return results;
  }

  function setFilter(patch) {
    state.filters = { ...state.filters, ...patch };
    emitChange('filters');
  }

  function resetFilters() {
    state.filters = {
      search: '',
      category: 'All Aisles',
      dietary: [],
      sort: 'featured'
    };
    emitChange('filters');
  }

  function setAiConfig({ apiKey, model, rememberKey }) {
    const cleanKey = String(apiKey ?? state.aiConfig.apiKey ?? '').trim();
    const cleanModel = String(model ?? state.aiConfig.model ?? DEFAULT_MODEL).trim() || DEFAULT_MODEL;
    const remember = rememberKey !== undefined ? Boolean(rememberKey) : state.aiConfig.rememberKey;

    state.aiConfig = {
      apiKey: cleanKey,
      model: cleanModel,
      rememberKey: remember
    };

    if (remember) {
      sessionStorage.removeItem(STORAGE_KEYS.aiSessionKey);
      safeWriteJSON(localStorage, STORAGE_KEYS.aiConfig, {
        apiKey: cleanKey,
        model: cleanModel,
        rememberKey: true,
        clearedLocalDefault: !cleanKey
      });
    } else {
      sessionStorage.setItem(STORAGE_KEYS.aiSessionKey, cleanKey);
      safeWriteJSON(localStorage, STORAGE_KEYS.aiConfig, {
        apiKey: '',
        model: cleanModel,
        rememberKey: false,
        clearedLocalDefault: !cleanKey
      });
    }
    emitChange('aiConfig');
  }

  function clearApiKey() {
    state.aiConfig.apiKey = '';
    sessionStorage.removeItem(STORAGE_KEYS.aiSessionKey);
    safeWriteJSON(localStorage, STORAGE_KEYS.aiConfig, {
      apiKey: '',
      model: state.aiConfig.model,
      rememberKey: state.aiConfig.rememberKey,
      clearedLocalDefault: true
    });
    emitChange('aiConfig');
  }

  function appendChatMessage(msg) {
    state.chatMessages.push(msg);
    if (state.chatMessages.length > 60) {
      state.chatMessages = state.chatMessages.slice(-60);
    }
    safeWriteJSON(localStorage, STORAGE_KEYS.chatMessages, state.chatMessages);
  }

  function setAiHistory(history) {
    state.aiHistory = history.slice(-40);
    safeWriteJSON(localStorage, STORAGE_KEYS.aiHistory, state.aiHistory);
  }

  function clearChat() {
    state.chatMessages = [];
    state.aiHistory = [];
    localStorage.removeItem(STORAGE_KEYS.chatMessages);
    localStorage.removeItem(STORAGE_KEYS.aiHistory);
    emitChange('chat');
  }

  global.VerdantApp = global.VerdantApp || {};
  global.VerdantApp.Store = {
    DEFAULT_MODEL,
    state,
    subscribe,
    getProductById,
    getCartQuantity,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    applyPromoCode,
    setDeliverySlot,
    getCartSummary,
    searchCatalog,
    setFilter,
    resetFilters,
    setAiConfig,
    clearApiKey,
    appendChatMessage,
    setAiHistory,
    clearChat
  };
})(window);
