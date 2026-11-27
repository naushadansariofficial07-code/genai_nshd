(function (global) {
  'use strict';

  const els = {};
  let activeModalProductId = null;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    els.toastContainer.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('visible'));
    setTimeout(() => {
      toast.classList.remove('visible');
      setTimeout(() => toast.remove(), 220);
    }, 2600);
  }

  function renderCategories() {
    const { CATEGORIES, PRODUCTS } = global.VerdantApp.Catalog;
    const { category } = global.VerdantApp.Store.state.filters;

    els.categoryTabs.innerHTML = CATEGORIES.map((cat) => {
      const count =
        cat === 'All Aisles'
          ? PRODUCTS.length
          : PRODUCTS.filter((p) => p.category === cat).length;
      const active = cat === category;
      return `
        <button
          type="button"
          role="tab"
          aria-selected="${active}"
          class="cat-tab${active ? ' active' : ''}"
          data-category="${escapeHtml(cat)}"
        >
          <span>${escapeHtml(cat)}</span>
          <span class="cat-count">${count}</span>
        </button>
      `;
    }).join('');
  }

  function renderDietaryFilters() {
    const { DIETARY_FILTERS } = global.VerdantApp.Catalog;
    const { dietary, search, category } = global.VerdantApp.Store.state.filters;

    els.dietaryFilters.innerHTML = DIETARY_FILTERS.map((tag) => {
      const active = dietary.includes(tag);
      return `
        <button
          type="button"
          class="filter-pill${active ? ' active' : ''}"
          aria-pressed="${active}"
          data-dietary="${escapeHtml(tag)}"
        >${escapeHtml(tag)}</button>
      `;
    }).join('');

    const hasFilters = Boolean(search || category !== 'All Aisles' || dietary.length > 0);
    els.resetFiltersBtn.hidden = !hasFilters;
  }

  function renderProductGrid() {
    const { renderProductArt } = global.VerdantApp.Catalog;
    const Store = global.VerdantApp.Store;
    const { filters } = Store.state;

    const items = Store.searchCatalog({
      query: filters.search,
      category: filters.category,
      dietary: filters.dietary,
      sort: filters.sort
    });

    const parts = [];
    if (filters.category !== 'All Aisles') parts.push(filters.category);
    if (filters.dietary.length) parts.push(filters.dietary.join(' + '));
    if (filters.search) parts.push(`"${filters.search}"`);

    els.catalogSubtitle.textContent = parts.length
      ? `${items.length} ${items.length === 1 ? 'item' : 'items'} matching ${parts.join(' · ')}`
      : `Showing ${items.length} fresh items ready for delivery`;

    if (items.length === 0) {
      els.productGrid.innerHTML = '';
      els.catalogEmpty.hidden = false;
      return;
    }

    els.catalogEmpty.hidden = true;
    els.productGrid.innerHTML = items
      .map((p) => {
        const qty = Store.getCartQuantity(p.id);
        const discountPct = p.originalPrice
          ? Math.round((1 - p.price / p.originalPrice) * 100)
          : 0;

        const actionHtml =
          qty > 0
            ? `
              <div class="qty-stepper" aria-label="Quantity for ${escapeHtml(p.name)}">
                <button type="button" data-card-dec="${escapeHtml(p.id)}" aria-label="Decrease quantity">&minus;</button>
                <span>${qty}</span>
                <button type="button" data-card-inc="${escapeHtml(p.id)}" aria-label="Increase quantity">+</button>
              </div>
            `
            : `<button type="button" class="btn-add-card" data-card-add="${escapeHtml(p.id)}">+ Add</button>`;

        return `
          <article class="product-card" data-product-id="${escapeHtml(p.id)}">
            <div class="product-media" style="background: ${escapeHtml(p.bg)}" data-open-product="${escapeHtml(p.id)}">
              <div class="product-badges">
                ${discountPct ? `<span class="badge-sale">-${discountPct}%</span>` : '<span></span>'}
                ${p.stock <= 10 ? `<span class="badge-low-stock">Only ${p.stock} left</span>` : ''}
              </div>
              ${renderProductArt(p, 'product-svg')}
            </div>

            <div class="product-body">
              <div class="product-meta-top">
                <span>${escapeHtml(p.category)}</span>
                <span class="product-rating">&#9733; ${p.rating.toFixed(1)}</span>
              </div>
              <h3 class="product-title" data-open-product="${escapeHtml(p.id)}">${escapeHtml(p.name)}</h3>
              <div class="product-unit">${escapeHtml(p.unit)} &middot; ${escapeHtml(p.origin)}</div>

              <div class="product-tags">
                ${p.tags.slice(0, 3).map((t) => `<span class="product-tag">${escapeHtml(t)}</span>`).join('')}
              </div>

              <div class="product-footer">
                <div class="price-group">
                  <span class="price-current">$${p.price.toFixed(2)}</span>
                  ${p.originalPrice ? `<span class="price-original">$${p.originalPrice.toFixed(2)}</span>` : ''}
                </div>
                ${actionHtml}
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderHeaderStatus() {
    const Store = global.VerdantApp.Store;
    const summary = Store.getCartSummary();
    els.headerCartCount.textContent = String(summary.itemCount);
    els.headerCartTotal.textContent = `$${summary.total.toFixed(2)}`;

    const { apiKey, model } = Store.state.aiConfig;
    const connected = Boolean(apiKey);
    els.headerAiDot.classList.toggle('connected', connected);
    els.headerAiLabel.textContent = connected ? model : 'Connect OpenRouter';
  }

  function renderCartDrawer() {
    const { renderProductArt } = global.VerdantApp.Catalog;
    const Store = global.VerdantApp.Store;
    const summary = Store.getCartSummary();

    els.cartItemSummary.textContent = `${summary.itemCount} ${summary.itemCount === 1 ? 'item' : 'items'}`;

    const pct = Math.min(100, Math.round((summary.subtotal / summary.freeDeliveryThreshold) * 100));
    els.deliveryProgressFill.style.width = `${pct}%`;

    if (summary.subtotal === 0) {
      els.deliveryProgressText.innerHTML = `Add <strong>$${summary.freeDeliveryThreshold.toFixed(2)}</strong> for free delivery`;
    } else if (summary.freeDeliveryRemaining > 0) {
      els.deliveryProgressText.innerHTML = `Add <strong>$${summary.freeDeliveryRemaining.toFixed(2)}</strong> more for <strong>free delivery</strong>`;
    } else {
      els.deliveryProgressText.innerHTML = `Unlocked <strong>Free Delivery</strong> on this order!`;
    }

    if (summary.items.length === 0) {
      els.cartItemsList.hidden = true;
      els.cartFooter.hidden = true;
      els.cartEmptyState.hidden = false;
      els.cartItemsList.innerHTML = '';
      return;
    }

    els.cartItemsList.hidden = false;
    els.cartFooter.hidden = false;
    els.cartEmptyState.hidden = true;

    els.cartItemsList.innerHTML = summary.items
      .map(
        (item) => `
        <div class="cart-item">
          <div class="cart-item-thumb" style="background: ${escapeHtml(item.bg)}">
            ${renderProductArt(item)}
          </div>
          <div class="cart-item-info">
            <h4>${escapeHtml(item.name)}</h4>
            <div class="cart-item-meta">$${item.price.toFixed(2)} &middot; ${escapeHtml(item.unit)}</div>
            <div class="cart-item-controls">
              <div class="qty-stepper-light">
                <button type="button" data-cart-dec="${escapeHtml(item.id)}" aria-label="Decrease quantity">&minus;</button>
                <span>${item.quantity}</span>
                <button type="button" data-cart-inc="${escapeHtml(item.id)}" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="cart-remove-btn" data-cart-remove="${escapeHtml(item.id)}">Remove</button>
            </div>
          </div>
          <div class="cart-item-total">$${item.lineTotal.toFixed(2)}</div>
        </div>
      `
      )
      .join('');

    els.promoInput.value = summary.promoCode || '';
    if (summary.promoCode) {
      els.promoFeedback.textContent = summary.promoMessage;
      els.promoFeedback.className = `promo-feedback ${summary.promoValid ? 'ok' : 'err'}`;
    } else {
      els.promoFeedback.textContent = '';
      els.promoFeedback.className = 'promo-feedback';
    }

    els.deliverySlotSelect.value = summary.deliverySlot;
    els.cartSubtotal.textContent = `$${summary.subtotal.toFixed(2)}`;

    if (summary.discount > 0) {
      els.cartDiscountRow.hidden = false;
      els.cartDiscountCode.textContent = summary.promoCode;
      els.cartDiscount.textContent = `-$${summary.discount.toFixed(2)}`;
    } else {
      els.cartDiscountRow.hidden = true;
    }

    els.cartDelivery.textContent = summary.deliveryFee === 0 ? 'FREE' : `$${summary.deliveryFee.toFixed(2)}`;
    els.cartTotal.textContent = `$${summary.total.toFixed(2)}`;
  }

  function openCartDrawer() {
    els.cartBackdrop.hidden = false;
    els.cartDrawer.hidden = false;
    renderCartDrawer();
  }

  function closeCartDrawer() {
    els.cartBackdrop.hidden = true;
    els.cartDrawer.hidden = true;
  }

  function openProductModal(productId) {
    const Store = global.VerdantApp.Store;
    const { renderProductArt } = global.VerdantApp.Catalog;
    const product = Store.getProductById(productId);
    if (!product) return;

    activeModalProductId = productId;
    const qty = Store.getCartQuantity(productId);

    els.productModalBody.innerHTML = `
      <div class="modal-art-box" style="background: ${escapeHtml(product.bg)}">
        ${renderProductArt(product)}
      </div>
      <div class="modal-product-info">
        <span class="hero-eyebrow">${escapeHtml(product.category)} &middot; ${escapeHtml(product.origin)}</span>
        <h2 id="modal-product-title">${escapeHtml(product.name)}</h2>
        <div class="price-group">
          <span class="price-current">$${product.price.toFixed(2)}</span>
          ${product.originalPrice ? `<span class="price-original">$${product.originalPrice.toFixed(2)}</span>` : ''}
          <span class="product-unit" style="margin:0 0 0 0.3rem">/ ${escapeHtml(product.unit)}</span>
        </div>

        <p class="modal-product-desc">${escapeHtml(product.description)}</p>

        <div class="product-tags">
          ${product.tags.map((t) => `<span class="product-tag">${escapeHtml(t)}</span>`).join('')}
        </div>

        <div class="modal-specs">
          <div><strong>Nutrition:</strong> ${escapeHtml(product.nutrition)}</div>
          <div><strong>Storage:</strong> ${escapeHtml(product.storage)}</div>
          <div><strong>Rating:</strong> &#9733; ${product.rating.toFixed(1)} (${product.reviews} reviews) &middot; ${product.stock} in stock</div>
        </div>

        <div class="modal-actions">
          ${
            qty > 0
              ? `
                <div class="qty-stepper">
                  <button type="button" data-modal-dec="${escapeHtml(product.id)}" aria-label="Decrease quantity">&minus;</button>
                  <span>${qty}</span>
                  <button type="button" data-modal-inc="${escapeHtml(product.id)}" aria-label="Increase quantity">+</button>
                </div>
              `
              : `<button type="button" class="btn-primary" data-modal-add="${escapeHtml(product.id)}">Add to Basket</button>`
          }
          <button type="button" class="btn-secondary" data-modal-ask="${escapeHtml(product.id)}">
            Ask Verdant AI about this
          </button>
        </div>
      </div>
    `;

    els.productModal.hidden = false;
  }

  function closeProductModal() {
    activeModalProductId = null;
    els.productModal.hidden = true;
  }

  function openCheckoutModal() {
    const Store = global.VerdantApp.Store;
    const summary = Store.getCartSummary();
    if (summary.items.length === 0) return;

    const orderId = `VRD-${Math.floor(100000 + Math.random() * 900000)}`;
    const itemLines = summary.items
      .map((i) => `<div>${i.quantity} &times; ${escapeHtml(i.name)} — <strong>$${i.lineTotal.toFixed(2)}</strong></div>`)
      .join('');

    els.checkoutModalBody.innerHTML = `
      <div class="order-success-badge" aria-hidden="true">&#10003;</div>
      <h2 id="checkout-modal-title" style="font-family:var(--font-display);margin:0 0 0.3rem;">Demo Order Placed!</h2>
      <p style="margin:0;color:var(--text-secondary);font-size:0.9rem;">
        Order <code>${orderId}</code> is scheduled for <strong>${escapeHtml(summary.deliverySlot)}</strong>.
        (Frontend simulation — no real charge occurred.)
      </p>
      <div class="order-summary-box">
        ${itemLines}
        <hr style="border:none;border-top:1px solid var(--border-light);width:100%;margin:0.35rem 0;" />
        <div><strong>Total Paid: $${summary.total.toFixed(2)}</strong></div>
      </div>
      <button type="button" id="checkout-done-btn" class="btn-primary" style="width:100%">Continue Shopping</button>
    `;

    Store.clearCart();
    closeCartDrawer();
    els.checkoutModal.hidden = false;

    document.getElementById('checkout-done-btn').addEventListener('click', () => {
      els.checkoutModal.hidden = true;
    });
  }

  function setApiTestStatus(message, kind) {
    if (!message) {
      els.apiTestStatus.hidden = true;
      els.apiTestStatus.textContent = '';
      return;
    }
    els.apiTestStatus.hidden = false;
    els.apiTestStatus.className = `api-test-status ${kind || 'info'}`;
    els.apiTestStatus.textContent = message;
  }

  function populateModelDropdown(models, selectedModel) {
    const existingOptions = Array.from(els.aiModelSelect.options).map((o) => o.value);
    models.forEach((m) => {
      if (!existingOptions.includes(m.id)) {
        const opt = document.createElement('option');
        opt.value = m.id;
        opt.textContent = m.isFree ? `${m.id} (Free)` : `${m.id}`;
        els.aiModelSelect.appendChild(opt);
      }
    });

    if (Array.from(els.aiModelSelect.options).some((o) => o.value === selectedModel)) {
      els.aiModelSelect.value = selectedModel;
      els.aiCustomModelInput.value = '';
    } else if (selectedModel) {
      els.aiCustomModelInput.value = selectedModel;
    }
  }

  function openApiModal() {
    const { apiKey, model, rememberKey } = global.VerdantApp.Store.state.aiConfig;
    els.aiApiKeyInput.value = apiKey || '';
    els.rememberKeyCheckbox.checked = rememberKey;
    populateModelDropdown([], model);
    setApiTestStatus('', 'info');
    els.apiModal.hidden = false;
    setTimeout(() => els.aiApiKeyInput.focus(), 40);
  }

  function closeApiModal() {
    els.apiModal.hidden = true;
  }

  async function refreshModelsFromApi(keyToUse) {
    const key = (keyToUse ?? els.aiApiKeyInput.value).trim();
    if (!key) {
      setApiTestStatus('Enter your OpenRouter API key first to test and fetch models.', 'err');
      return null;
    }
    setApiTestStatus('Verifying OpenRouter key & loading available chat models...', 'info');
    try {
      const models = await global.VerdantApp.AI.fetchAvailableModels(key);
      if (models.length === 0) {
        setApiTestStatus('Key verified, but no chat models were returned.', 'err');
        return [];
      }
      const current = els.aiCustomModelInput.value.trim() || els.aiModelSelect.value;
      // Rebuild select with live verified models (free models prioritized at top)
      els.aiModelSelect.innerHTML = models
        .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.id)}${m.isFree ? ' (Free)' : ''}</option>`)
        .join('');
      if (models.some((m) => m.id === current)) {
        els.aiModelSelect.value = current;
      } else {
        els.aiModelSelect.value = models[0].id;
      }
      const freeCount = models.filter((m) => m.isFree).length;
      setApiTestStatus(`Connected! Verified key & loaded ${models.length} chat models (${freeCount} free).`, 'ok');
      return models;
    } catch (err) {
      setApiTestStatus(err.message || 'Failed to verify OpenRouter API key.', 'err');
      return null;
    }
  }

  function bindEvents() {
    const Store = global.VerdantApp.Store;

    // Promo banner copy & apply
    document.querySelectorAll('[data-promo-code]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.getAttribute('data-promo-code');
        const res = Store.applyPromoCode(code);
        showToast(res.message);
        openCartDrawer();
      });
    });

    // Search
    els.searchInput.addEventListener('input', () => {
      const val = els.searchInput.value;
      els.searchClear.hidden = !val;
      Store.setFilter({ search: val });
    });

    els.searchClear.addEventListener('click', () => {
      els.searchInput.value = '';
      els.searchClear.hidden = true;
      Store.setFilter({ search: '' });
      els.searchInput.focus();
    });

    // Sort
    els.sortSelect.addEventListener('change', () => {
      Store.setFilter({ sort: els.sortSelect.value });
    });

    // Category tabs
    els.categoryTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-category]');
      if (!btn) return;
      Store.setFilter({ category: btn.getAttribute('data-category') });
    });

    // Dietary filters
    els.dietaryFilters.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dietary]');
      if (!btn) return;
      const tag = btn.getAttribute('data-dietary');
      const current = Store.state.filters.dietary;
      const next = current.includes(tag)
        ? current.filter((t) => t !== tag)
        : [...current, tag];
      Store.setFilter({ dietary: next });
    });

    const resetAllFilters = () => {
      els.searchInput.value = '';
      els.searchClear.hidden = true;
      els.sortSelect.value = 'featured';
      Store.resetFilters();
    };

    els.resetFiltersBtn.addEventListener('click', resetAllFilters);
    els.emptyResetBtn.addEventListener('click', resetAllFilters);
    els.emptyAskAiBtn.addEventListener('click', () => {
      const q = Store.state.filters.search || 'healthy dinner ideas';
      global.VerdantApp.Chat.askAssistant(`I searched for "${q}" and didn't find an exact match. What similar items in the store would you suggest?`);
    });

    // Hero AI buttons & chips
    els.heroOpenChatBtn.addEventListener('click', () => global.VerdantApp.Chat.openChat());
    document.querySelectorAll('[data-ai-prompt]').forEach((chip) => {
      chip.addEventListener('click', () => {
        global.VerdantApp.Chat.askAssistant(chip.getAttribute('data-ai-prompt'));
      });
    });

    // Product grid delegation
    els.productGrid.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-card-add]');
      if (addBtn) {
        const id = addBtn.getAttribute('data-card-add');
        const res = Store.addToCart(id, 1);
        if (res.ok) showToast(`Added ${res.product.name}`);
        return;
      }

      const incBtn = e.target.closest('[data-card-inc]');
      if (incBtn) {
        const id = incBtn.getAttribute('data-card-inc');
        const qty = Store.getCartQuantity(id);
        Store.updateCartQty(id, qty + 1);
        return;
      }

      const decBtn = e.target.closest('[data-card-dec]');
      if (decBtn) {
        const id = decBtn.getAttribute('data-card-dec');
        const qty = Store.getCartQuantity(id);
        Store.updateCartQty(id, qty - 1);
        return;
      }

      const openTarget = e.target.closest('[data-open-product]');
      if (openTarget) {
        openProductModal(openTarget.getAttribute('data-open-product'));
      }
    });

    // Product detail modal delegation
    els.closeProductModal.addEventListener('click', closeProductModal);
    els.productModal.addEventListener('click', (e) => {
      if (e.target === els.productModal) {
        closeProductModal();
        return;
      }
      const addBtn = e.target.closest('[data-modal-add]');
      if (addBtn) {
        const id = addBtn.getAttribute('data-modal-add');
        const res = Store.addToCart(id, 1);
        if (res.ok) showToast(`Added ${res.product.name}`);
        openProductModal(id);
        return;
      }
      const incBtn = e.target.closest('[data-modal-inc]');
      if (incBtn) {
        const id = incBtn.getAttribute('data-modal-inc');
        Store.updateCartQty(id, Store.getCartQuantity(id) + 1);
        openProductModal(id);
        return;
      }
      const decBtn = e.target.closest('[data-modal-dec]');
      if (decBtn) {
        const id = decBtn.getAttribute('data-modal-dec');
        Store.updateCartQty(id, Store.getCartQuantity(id) - 1);
        openProductModal(id);
        return;
      }
      const askBtn = e.target.closest('[data-modal-ask]');
      if (askBtn) {
        const product = Store.getProductById(askBtn.getAttribute('data-modal-ask'));
        closeProductModal();
        if (product) {
          global.VerdantApp.Chat.askAssistant(
            `Give me a quick recipe or pairing idea using ${product.name} and other ingredients available in Verdant Market.`
          );
        }
      }
    });

    // Cart drawer
    els.openCartBtn.addEventListener('click', openCartDrawer);
    els.closeCartBtn.addEventListener('click', closeCartDrawer);
    els.cartBackdrop.addEventListener('click', closeCartDrawer);
    els.cartAskAiBtn.addEventListener('click', () => {
      closeCartDrawer();
      global.VerdantApp.Chat.askAssistant('Help me build a balanced weekly grocery basket around $45 and add the items.');
    });

    els.cartItemsList.addEventListener('click', (e) => {
      const incBtn = e.target.closest('[data-cart-inc]');
      if (incBtn) {
        const id = incBtn.getAttribute('data-cart-inc');
        Store.updateCartQty(id, Store.getCartQuantity(id) + 1);
        return;
      }
      const decBtn = e.target.closest('[data-cart-dec]');
      if (decBtn) {
        const id = decBtn.getAttribute('data-cart-dec');
        Store.updateCartQty(id, Store.getCartQuantity(id) - 1);
        return;
      }
      const rmBtn = e.target.closest('[data-cart-remove]');
      if (rmBtn) {
        Store.removeFromCart(rmBtn.getAttribute('data-cart-remove'));
      }
    });

    els.promoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = Store.applyPromoCode(els.promoInput.value);
      els.promoFeedback.textContent = res.message;
      els.promoFeedback.className = `promo-feedback ${res.ok ? 'ok' : 'err'}`;
    });

    els.deliverySlotSelect.addEventListener('change', () => {
      Store.setDeliverySlot(els.deliverySlotSelect.value);
    });

    els.clearCartBtn.addEventListener('click', () => {
      Store.clearCart();
      showToast('Basket cleared');
    });

    els.checkoutBtn.addEventListener('click', openCheckoutModal);
    els.closeCheckoutModal.addEventListener('click', () => {
      els.checkoutModal.hidden = true;
    });
    els.checkoutModal.addEventListener('click', (e) => {
      if (e.target === els.checkoutModal) els.checkoutModal.hidden = true;
    });

    // API Modal
    els.openApiModalBtn.addEventListener('click', openApiModal);
    els.closeApiModal.addEventListener('click', closeApiModal);
    els.apiModal.addEventListener('click', (e) => {
      if (e.target === els.apiModal) closeApiModal();
    });

    els.toggleKeyVisibility.addEventListener('click', () => {
      const isPwd = els.aiApiKeyInput.type === 'password';
      els.aiApiKeyInput.type = isPwd ? 'text' : 'password';
      els.toggleKeyVisibility.textContent = isPwd ? 'Hide' : 'Show';
    });

    els.refreshModelsBtn.addEventListener('click', () => {
      refreshModelsFromApi();
    });

    els.clearApiKeyBtn.addEventListener('click', () => {
      Store.clearApiKey();
      els.aiApiKeyInput.value = '';
      setApiTestStatus('API key removed from this browser.', 'info');
      showToast('OpenRouter API key cleared');
    });

    els.apiConfigForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const key = els.aiApiKeyInput.value.trim();
      if (!key) {
        setApiTestStatus('Please paste your OpenRouter API key.', 'err');
        return;
      }

      els.saveApiKeyBtn.disabled = true;
      const models = await refreshModelsFromApi(key);
      els.saveApiKeyBtn.disabled = false;

      if (models === null) {
        return;
      }

      const chosenModel =
        els.aiCustomModelInput.value.trim() ||
        els.aiModelSelect.value ||
        Store.DEFAULT_MODEL;

      Store.setAiConfig({
        apiKey: key,
        model: chosenModel,
        rememberKey: els.rememberKeyCheckbox.checked
      });

      showToast(`Connected (${chosenModel})`);
      setTimeout(closeApiModal, 550);
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) {
        e.preventDefault();
        els.searchInput.focus();
      } else if (e.key === 'Escape') {
        if (!els.apiModal.hidden) closeApiModal();
        else if (!els.productModal.hidden) closeProductModal();
        else if (!els.checkoutModal.hidden) els.checkoutModal.hidden = true;
        else if (!els.cartDrawer.hidden) closeCartDrawer();
        else if (global.VerdantApp.Chat.isOpen()) global.VerdantApp.Chat.closeChat();
      }
    });
  }

  function cacheElements() {
    els.searchInput = document.getElementById('search-input');
    els.searchClear = document.getElementById('search-clear');
    els.sortSelect = document.getElementById('sort-select');
    els.categoryTabs = document.getElementById('category-tabs');
    els.dietaryFilters = document.getElementById('dietary-filters');
    els.resetFiltersBtn = document.getElementById('reset-filters-btn');
    els.catalogSubtitle = document.getElementById('catalog-subtitle');
    els.productGrid = document.getElementById('product-grid');
    els.catalogEmpty = document.getElementById('catalog-empty');
    els.emptyResetBtn = document.getElementById('empty-reset-btn');
    els.emptyAskAiBtn = document.getElementById('empty-ask-ai-btn');
    els.heroOpenChatBtn = document.getElementById('hero-open-chat-btn');

    els.openApiModalBtn = document.getElementById('open-api-modal-btn');
    els.headerAiDot = document.getElementById('header-ai-dot');
    els.headerAiLabel = document.getElementById('header-ai-label');
    els.openCartBtn = document.getElementById('open-cart-btn');
    els.headerCartCount = document.getElementById('header-cart-count');
    els.headerCartTotal = document.getElementById('header-cart-total');

    els.cartBackdrop = document.getElementById('cart-backdrop');
    els.cartDrawer = document.getElementById('cart-drawer');
    els.closeCartBtn = document.getElementById('close-cart-btn');
    els.cartItemSummary = document.getElementById('cart-item-summary');
    els.deliveryProgressText = document.getElementById('delivery-progress-text');
    els.deliveryProgressFill = document.getElementById('delivery-progress-fill');
    els.cartItemsList = document.getElementById('cart-items-list');
    els.cartEmptyState = document.getElementById('cart-empty-state');
    els.cartAskAiBtn = document.getElementById('cart-ask-ai-btn');
    els.cartFooter = document.getElementById('cart-footer');
    els.promoForm = document.getElementById('promo-form');
    els.promoInput = document.getElementById('promo-input');
    els.promoFeedback = document.getElementById('promo-feedback');
    els.deliverySlotSelect = document.getElementById('delivery-slot-select');
    els.cartSubtotal = document.getElementById('cart-subtotal');
    els.cartDiscountRow = document.getElementById('cart-discount-row');
    els.cartDiscountCode = document.getElementById('cart-discount-code');
    els.cartDiscount = document.getElementById('cart-discount');
    els.cartDelivery = document.getElementById('cart-delivery');
    els.cartTotal = document.getElementById('cart-total');
    els.clearCartBtn = document.getElementById('clear-cart-btn');
    els.checkoutBtn = document.getElementById('checkout-btn');

    els.productModal = document.getElementById('product-modal');
    els.closeProductModal = document.getElementById('close-product-modal');
    els.productModalBody = document.getElementById('product-modal-body');

    els.checkoutModal = document.getElementById('checkout-modal');
    els.closeCheckoutModal = document.getElementById('close-checkout-modal');
    els.checkoutModalBody = document.getElementById('checkout-modal-body');

    els.apiModal = document.getElementById('api-modal');
    els.closeApiModal = document.getElementById('close-api-modal');
    els.apiConfigForm = document.getElementById('api-config-form');
    els.aiApiKeyInput = document.getElementById('ai-api-key-input');
    els.toggleKeyVisibility = document.getElementById('toggle-key-visibility');
    els.rememberKeyCheckbox = document.getElementById('remember-key-checkbox');
    els.refreshModelsBtn = document.getElementById('refresh-models-btn');
    els.aiModelSelect = document.getElementById('ai-model-select');
    els.aiCustomModelInput = document.getElementById('ai-custom-model-input');
    els.apiTestStatus = document.getElementById('api-test-status');
    els.clearApiKeyBtn = document.getElementById('clear-api-key-btn');
    els.saveApiKeyBtn = document.getElementById('save-api-key-btn');

    els.toastContainer = document.getElementById('toast-container');
  }

  function init() {
    cacheElements();
    bindEvents();

    global.VerdantApp.Store.subscribe((_state, reason) => {
      if (reason === 'filters') {
        renderCategories();
        renderDietaryFilters();
        renderProductGrid();
      } else if (reason === 'cart' || reason === 'delivery') {
        renderHeaderStatus();
        renderProductGrid();
        if (!els.cartDrawer.hidden) {
          renderCartDrawer();
        }
        if (activeModalProductId && !els.productModal.hidden) {
          openProductModal(activeModalProductId);
        }
      } else if (reason === 'aiConfig') {
        renderHeaderStatus();
      }
    });

    renderCategories();
    renderDietaryFilters();
    renderProductGrid();
    renderHeaderStatus();
    global.VerdantApp.Chat.init();
  }

  global.VerdantApp = global.VerdantApp || {};
  global.VerdantApp.UI = {
    init,
    showToast,
    openApiModal,
    openCartDrawer
  };

  document.addEventListener('DOMContentLoaded', init);
})(window);
