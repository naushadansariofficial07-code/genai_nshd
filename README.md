# Verdant Market — Grocery Shop & OpenRouter AI Shopper

A **frontend-only** online grocery storefront with an integrated, tool-calling **OpenRouter AI** chatbot built with zero-dependency HTML, CSS, and vanilla JavaScript.

## Features

- **Storefront & Catalog**: 25 curated grocery items across 8 aisles (`Produce`, `Dairy & Eggs`, `Bakery`, `Pantry`, `Meat & Seafood`, `Plant-Based`, `Beverages`, `Snacks`) with custom SVG artwork, origin stories, nutrition facts, and sale badges.
- **Instant Filtering & Search**: Search by keyword or dietary preference (`Organic`, `Vegan`, `Gluten-Free`, `Local`, `On Sale`), sort by price/rating, and inspect full product modals.
- **Interactive Shopping Basket**: Slide-over cart drawer with live quantity steppers, `$50` free-delivery progress bar, promo code validation (`FRESH15` for 15% off `$40+`, `WELCOME10` for `$10` off `$50+`), delivery window selector, and demo order confirmation.
- **Functional OpenRouter AI Chatbot (`js/openrouter.js`)**:
  - Direct browser integration with `https://openrouter.ai/api/v1/chat/completions` using `nvidia/nemotron-3.5-super-vl:free` by default (plus live model discovery from `/api/v1/models`).
  - Grounded in live store inventory, pricing, promos, and current basket state via a dynamic system prompt.
  - **Function / Tool Calling** (`search_products`, `get_cart`, `add_to_cart`, `update_cart_item`, `clear_cart`, `apply_promo_code`) with automatic fallback if a chosen model does not support tools.
  - Inline clickable product cards rendered directly inside chat replies when the assistant searches or adds items.

## Running Locally

You can open `index.html` directly in any browser, or serve it with Python:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## OpenRouter Configuration

- Local configuration is stored in the gitignored `js/local-config.js` file (`apiKey` and default `model: "nvidia/nemotron-3.5-super-vl:free"`), so the chatbot connects automatically on page load.
- You can also switch models, inspect/fetch free models, or update your key anytime via **OpenRouter Settings** in the top navigation bar or the chat panel header.

> **Security Note:** Because this is a frontend-only app, any API key loaded in the browser is visible in local files/network requests. Keep `js/local-config.js` gitignored, rotate keys if shared, and use a backend proxy before deploying publicly.
