(function (global) {
  'use strict';

  const API_BASE = 'https://openrouter.ai/api/v1';
  const MAX_TOOL_ROUNDS = 6;

  const TOOL_DECLARATIONS = [
    {
      type: 'function',
      function: {
        name: 'search_products',
        description: 'Search the Verdant Market grocery catalog by keyword, category, dietary tag, max price, or sale status.',
        parameters: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Keyword or ingredient search query (e.g. "pasta", "avocado", "breakfast", "protein").'
            },
            category: {
              type: 'string',
              description: 'Optional aisle category.',
              enum: [
                'All Aisles',
                'Produce',
                'Dairy & Eggs',
                'Bakery',
                'Pantry',
                'Meat & Seafood',
                'Plant-Based',
                'Beverages',
                'Snacks'
              ]
            },
            dietary_tag: {
              type: 'string',
              description: 'Optional dietary or attribute filter.',
              enum: ['Organic', 'Vegan', 'Gluten-Free', 'Local']
            },
            max_price: {
              type: 'number',
              description: 'Optional maximum item price in USD.'
            },
            on_sale_only: {
              type: 'boolean',
              description: 'Set true to return only discounted items on sale.'
            }
          }
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'get_cart',
        description: 'Inspect the user’s current shopping basket, item quantities, active promo code, delivery fee, and totals.',
        parameters: {
          type: 'object',
          properties: {}
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'add_to_cart',
        description: 'Add one or more grocery items to the user’s live shopping cart.',
        parameters: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              description: 'List of items and quantities to add.',
              items: {
                type: 'object',
                properties: {
                  product_id: {
                    type: 'string',
                    description: 'Exact catalog product ID (e.g. "prod-pasta", "prod-avocado").'
                  },
                  quantity: {
                    type: 'integer',
                    description: 'Quantity to add (defaults to 1).'
                  }
                },
                required: ['product_id']
              }
            }
          },
          required: ['items']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'update_cart_item',
        description: 'Set a specific quantity for an item in the cart, or set quantity to 0 to remove it.',
        parameters: {
          type: 'object',
          properties: {
            product_id: {
              type: 'string',
              description: 'Exact catalog product ID.'
            },
            quantity: {
              type: 'integer',
              description: 'New quantity (0 removes the item from the cart).'
            }
          },
          required: ['product_id', 'quantity']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'clear_cart',
        description: 'Empty all items and promo codes from the shopping cart.',
        parameters: {
          type: 'object',
          properties: {}
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'apply_promo_code',
        description: 'Validate and apply a store promo code (such as FRESH15 or WELCOME10) to the cart.',
        parameters: {
          type: 'object',
          properties: {
            code: {
              type: 'string',
              description: 'Promo code string, e.g. "FRESH15" or "WELCOME10".'
            }
          },
          required: ['code']
        }
      }
    }
  ];

  function buildSystemInstruction() {
    const { STORE_INFO, PRODUCTS } = global.VerdantApp.Catalog;
    const { getCartSummary } = global.VerdantApp.Store;
    const cart = getCartSummary();

    const catalogLines = PRODUCTS.map((p) => {
      const sale = p.originalPrice ? ` (SALE from $${p.originalPrice.toFixed(2)})` : '';
      return `- ${p.id} | ${p.name} | ${p.category} | $${p.price.toFixed(2)}${sale} | ${p.unit} | tags: [${p.tags.join(', ')}] | stock: ${p.stock}`;
    }).join('\n');

    const cartText = cart.items.length
      ? cart.items.map((i) => `${i.quantity}x ${i.name} (${i.id}) = $${i.lineTotal.toFixed(2)}`).join('; ')
      : 'Empty';

    return [
      `You are Verdant AI, the friendly, knowledgeable grocery shopper and meal-planning assistant for ${STORE_INFO.name}.`,
      `Store Info: Open ${STORE_INFO.hours}. Free delivery on orders $${STORE_INFO.freeDeliveryThreshold}+ (otherwise $${STORE_INFO.deliveryFee.toFixed(2)}).`,
      `Promo Codes: FRESH15 (15% off subtotal >= $40), WELCOME10 ($10 off subtotal >= $50).`,
      ``,
      `Current User Cart (${cart.itemCount} items, subtotal $${cart.subtotal.toFixed(2)}, active promo: ${cart.promoCode || 'none'}):`,
      cartText,
      ``,
      `Available Store Catalog (ONLY recommend items from this live inventory using exact IDs and prices):`,
      catalogLines,
      ``,
      `Behavior Guidelines:`,
      `1. Keep answers concise, warm, and practical with clear prices and bullet lists where helpful.`,
      `2. When recommending products or answering availability/sale/dietary questions, call search_products so the store UI can display clickable cards alongside your answer.`,
      `3. When the user asks you to add, remove, update, clear, or apply a promo code—or asks you to build a meal/budget bundle and add it—use the cart tools (add_to_cart, update_cart_item, clear_cart, apply_promo_code) directly with exact product IDs.`,
      `4. Never invent products, prices, or SKUs not present in the catalog. If an ingredient isn't stocked (e.g., garlic or basil), be honest and suggest the closest pantry/produce items we do carry.`,
      `5. When building budget bundles, calculate totals accurately and mention if the user qualifies for free delivery ($50+) or a promo code like FRESH15.`
    ].join('\n');
  }

  function executeToolCall(name, rawArgs) {
    let args = {};
    if (typeof rawArgs === 'string') {
      try {
        args = rawArgs.trim() ? JSON.parse(rawArgs) : {};
      } catch (_err) {
        args = {};
      }
    } else if (rawArgs && typeof rawArgs === 'object') {
      args = rawArgs;
    }

    const Store = global.VerdantApp.Store;

    switch (name) {
      case 'search_products': {
        const matches = Store.searchCatalog({
          query: args.query || '',
          category: args.category || 'All Aisles',
          dietary: args.dietary_tag ? [args.dietary_tag] : [],
          maxPrice: args.max_price ?? null,
          onSaleOnly: Boolean(args.on_sale_only)
        });
        const slim = matches.slice(0, 12).map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          price: p.price,
          originalPrice: p.originalPrice,
          unit: p.unit,
          tags: p.tags,
          stock: p.stock
        }));
        return {
          toolResult: {
            ok: true,
            count: matches.length,
            products: slim
          },
          badge: `Searched catalog (${matches.length} ${matches.length === 1 ? 'match' : 'matches'})`,
          productIds: slim.map((p) => p.id)
        };
      }

      case 'get_cart': {
        const summary = Store.getCartSummary();
        return {
          toolResult: {
            ok: true,
            itemCount: summary.itemCount,
            subtotal: summary.subtotal,
            discount: summary.discount,
            promoCode: summary.promoCode || null,
            deliveryFee: summary.deliveryFee,
            freeDeliveryRemaining: summary.freeDeliveryRemaining,
            total: summary.total,
            items: summary.items.map((i) => ({
              id: i.id,
              name: i.name,
              quantity: i.quantity,
              unitPrice: i.price,
              lineTotal: i.lineTotal
            }))
          },
          badge: `Checked cart (${summary.itemCount} ${summary.itemCount === 1 ? 'item' : 'items'})`,
          productIds: []
        };
      }

      case 'add_to_cart': {
        const items = Array.isArray(args.items) ? args.items : [];
        const added = [];
        const errors = [];
        const touchedIds = [];

        items.forEach((item) => {
          if (!item || !item.product_id) return;
          const res = Store.addToCart(item.product_id, item.quantity || 1);
          if (res.ok) {
            added.push({
              id: res.product.id,
              name: res.product.name,
              price: res.product.price,
              newQuantityInCart: res.quantity
            });
            touchedIds.push(res.product.id);
          } else {
            errors.push(res.error);
          }
        });

        const summary = Store.getCartSummary();
        return {
          toolResult: {
            ok: errors.length === 0,
            added,
            errors,
            cartSummary: {
              itemCount: summary.itemCount,
              subtotal: summary.subtotal,
              discount: summary.discount,
              deliveryFee: summary.deliveryFee,
              total: summary.total
            }
          },
          badge: added.length
            ? `Added ${added.length} ${added.length === 1 ? 'item' : 'items'} to cart`
            : 'Attempted cart update',
          productIds: touchedIds,
          mutatedCart: added.length > 0
        };
      }

      case 'update_cart_item': {
        const res = Store.updateCartQty(args.product_id, args.quantity);
        const summary = Store.getCartSummary();
        return {
          toolResult: {
            ok: res.ok,
            error: res.error || null,
            productId: args.product_id,
            quantity: res.quantity ?? 0,
            removed: Boolean(res.removed),
            cartSubtotal: summary.subtotal,
            cartTotal: summary.total
          },
          badge: res.ok
            ? res.removed
              ? `Removed ${res.product.name}`
              : `Updated ${res.product.name} (${res.quantity})`
            : 'Update failed',
          productIds: res.ok && !res.removed ? [res.product.id] : [],
          mutatedCart: res.ok
        };
      }

      case 'clear_cart': {
        Store.clearCart();
        return {
          toolResult: { ok: true, message: 'Cart cleared.' },
          badge: 'Cleared cart',
          productIds: [],
          mutatedCart: true
        };
      }

      case 'apply_promo_code': {
        const res = Store.applyPromoCode(args.code || '');
        const summary = Store.getCartSummary();
        return {
          toolResult: {
            ok: res.ok,
            message: res.message,
            promoCode: summary.promoCode || null,
            discount: summary.discount,
            total: summary.total
          },
          badge: res.ok ? `Applied ${summary.promoCode}` : `Checked promo ${String(args.code || '').toUpperCase()}`,
          productIds: [],
          mutatedCart: Boolean(res.applied)
        };
      }

      default:
        return {
          toolResult: { ok: false, error: `Unknown tool: ${name}` },
          badge: `Unknown tool ${name}`,
          productIds: []
        };
    }
  }

  function formatApiError(status, payload, model) {
    const apiMsg = payload?.error?.message || payload?.message || '';
    if (status === 401) {
      return 'OpenRouter rejected your API key (401). Please check that your sk-or-v1-... key is valid in Settings.';
    }
    if (status === 402) {
      return `OpenRouter account credits/quota reached (402): ${apiMsg || 'Use a :free model such as nvidia/nemotron-3.5-super-vl:free.'}`;
    }
    if (status === 404) {
      return `Model "${model}" was not found or has no active endpoint (${apiMsg || '404'}). Open Settings and click "Fetch live models" to pick an available free chat model.`;
    }
    if (status === 429) {
      return `OpenRouter rate limit reached (429): ${apiMsg || 'Too many requests on this free model right now. Wait a few seconds or switch to openrouter/free in Settings.'}`;
    }
    if (status >= 500) {
      return `OpenRouter upstream service error (${status}). Please retry or switch to openrouter/free.`;
    }
    return apiMsg || `OpenRouter request failed (HTTP ${status}).`;
  }

  function getRefererOrigin() {
    try {
      const origin = global.location?.origin;
      if (origin && /^https?:\/\//i.test(origin)) return origin;
    } catch (_err) {
      // Ignore under restricted environments
    }
    return 'http://localhost';
  }

  async function verifyKey(apiKey, signal) {
    const cleanKey = String(apiKey || '').trim();
    if (!cleanKey) {
      throw new Error('Please enter an OpenRouter API key first.');
    }

    const res = await fetch(`${API_BASE}/key`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cleanKey}`
      },
      signal
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(formatApiError(res.status, data, 'key'));
      err.status = res.status;
      throw err;
    }
    return data?.data || data;
  }

  async function fetchAvailableModels(apiKey, signal) {
    if (apiKey) {
      await verifyKey(apiKey, signal);
    }

    const res = await fetch(`${API_BASE}/models`, {
      method: 'GET',
      signal
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(formatApiError(res.status, data, 'models'));
      err.status = res.status;
      throw err;
    }

    const rawModels = Array.isArray(data.data) ? data.data : [];
    const usable = rawModels
      .filter((m) => {
        const id = m.id || '';
        const modality = m.architecture?.modality || '';
        return id && !/embed|tts|whisper|image-gen/i.test(id) && (!modality || modality.includes('->text'));
      })
      .map((m) => ({
        id: m.id,
        displayName: m.name || m.id,
        isFree: m.id.endsWith(':free') || m.id === 'openrouter/free',
        supportsTools: Array.isArray(m.supported_parameters) && m.supported_parameters.includes('tools')
      }));

    // Prioritize free chat models that support tool calling
    usable.sort((a, b) => {
      const score = (m) => {
        if (m.id === 'nvidia/nemotron-3.5-super-vl:free') return 0;
        if (m.id === 'nvidia/nemotron-3.5-super-vl:free') return 1;
        if (m.id === 'nvidia/nemotron-3.5-lightning:free') return 2;
        if (m.id === 'openrouter/free') return 3;
        if (m.isFree && m.supportsTools) return 4;
        if (m.isFree) return 5;
        return 6;
      };
      return score(a) - score(b) || a.id.localeCompare(b.id);
    });

    return usable;
  }

  async function chatCompletion({ apiKey, model, messages, useTools, signal }) {
    const body = {
      model,
      messages,
      temperature: 0.6
    };

    if (useTools) {
      body.tools = TOOL_DECLARATIONS;
      body.tool_choice = 'auto';
    }

    const res = await fetch(`${API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': getRefererOrigin(),
        'X-Title': 'Verdant Market'
      },
      body: JSON.stringify(body),
      signal
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(formatApiError(res.status, data, model));
      err.status = res.status;
      err.rawMessage = data?.error?.message || '';
      throw err;
    }
    return data;
  }

  function extractMessageText(message) {
    if (!message) return '';
    if (typeof message.content === 'string') {
      return message.content.trim();
    }
    if (Array.isArray(message.content)) {
      return message.content
        .filter((part) => part && part.type === 'text' && typeof part.text === 'string')
        .map((part) => part.text)
        .join('\n\n')
        .trim();
    }
    return '';
  }

  async function sendChatTurn({ apiKey, model, history, userText, onStatus, onCartMutation, signal }) {
    const cleanKey = String(apiKey || '').trim();
    if (!cleanKey) {
      throw new Error('No OpenRouter API key configured. Please connect your API key first.');
    }

    const workingHistory = Array.isArray(history)
      ? JSON.parse(JSON.stringify(history))
      : [];

    workingHistory.push({
      role: 'user',
      content: userText
    });

    const systemMessage = {
      role: 'system',
      content: buildSystemInstruction()
    };

    const toolBadges = [];
    const featuredProductIds = [];
    let finalText = '';
    let useTools = true;

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      if (onStatus) {
        onStatus(round === 0 ? `Asking ${model}...` : 'Generating response...');
      }

      let response;
      try {
        response = await chatCompletion({
          apiKey: cleanKey,
          model,
          messages: [systemMessage, ...workingHistory],
          useTools,
          signal
        });
      } catch (err) {
        const msgLower = `${err.message} ${err.rawMessage || ''}`.toLowerCase();
        if (useTools && (err.status === 400 || err.status === 404) && /tool|function/.test(msgLower)) {
          useTools = false;
          if (onStatus) onStatus(`Retrying ${model} without tools...`);
          response = await chatCompletion({
            apiKey: cleanKey,
            model,
            messages: [systemMessage, ...workingHistory],
            useTools: false,
            signal
          });
        } else {
          throw err;
        }
      }

      const choice = response?.choices?.[0];
      const assistantMsg = choice?.message;

      if (!assistantMsg) {
        throw new Error('OpenRouter returned an empty response.');
      }

      const historyEntry = {
        role: 'assistant',
        content: assistantMsg.content ?? null
      };
      if (Array.isArray(assistantMsg.tool_calls) && assistantMsg.tool_calls.length > 0) {
        historyEntry.tool_calls = JSON.parse(JSON.stringify(assistantMsg.tool_calls));
      }
      if (assistantMsg.reasoning_details) {
        historyEntry.reasoning_details = JSON.parse(JSON.stringify(assistantMsg.reasoning_details));
      }
      workingHistory.push(historyEntry);

      const toolCalls = Array.isArray(assistantMsg.tool_calls) ? assistantMsg.tool_calls : [];

      if (toolCalls.length === 0) {
        finalText = extractMessageText(assistantMsg);
        break;
      }

      let roundMutatedCart = false;

      for (const call of toolCalls) {
        const fnName = call?.function?.name || '';
        const fnArgs = call?.function?.arguments || '{}';
        if (!fnName) continue;

        if (onStatus) {
          onStatus(`Running ${fnName.replace(/_/g, ' ')}...`);
        }

        const outcome = executeToolCall(fnName, fnArgs);
        if (outcome.badge) {
          toolBadges.push(outcome.badge);
        }
        if (Array.isArray(outcome.productIds)) {
          outcome.productIds.forEach((id) => {
            if (!featuredProductIds.includes(id)) {
              featuredProductIds.push(id);
            }
          });
        }
        if (outcome.mutatedCart) {
          roundMutatedCart = true;
        }

        workingHistory.push({
          role: 'tool',
          tool_call_id: call.id,
          name: fnName,
          content: JSON.stringify(outcome.toolResult)
        });
      }

      if (roundMutatedCart && onCartMutation) {
        onCartMutation();
      }
    }

    if (!finalText) {
      finalText = 'Done! Let me know if you want to adjust anything in your basket.';
    }

    return {
      replyText: finalText,
      updatedHistory: workingHistory,
      toolBadges,
      featuredProductIds: featuredProductIds.slice(0, 6)
    };
  }

  global.VerdantApp = global.VerdantApp || {};
  global.VerdantApp.AI = {
    verifyKey,
    fetchAvailableModels,
    sendChatTurn
  };
})(window);
