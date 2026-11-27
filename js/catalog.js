(function (global) {
  'use strict';

  const STORE_INFO = {
    name: 'Verdant Market',
    hours: 'Daily 7:00 AM – 10:00 PM',
    freeDeliveryThreshold: 50,
    deliveryFee: 4.99,
    promos: {
      FRESH15: {
        code: 'FRESH15',
        type: 'percent',
        value: 15,
        minSubtotal: 40,
        description: '15% off orders of $40 or more'
      },
      WELCOME10: {
        code: 'WELCOME10',
        type: 'fixed',
        value: 10,
        minSubtotal: 50,
        description: '$10 off orders of $50 or more'
      }
    }
  };

  const CATEGORIES = [
    'All Aisles',
    'Produce',
    'Dairy & Eggs',
    'Bakery',
    'Pantry',
    'Meat & Seafood',
    'Plant-Based',
    'Beverages',
    'Snacks'
  ];

  const DIETARY_FILTERS = ['Organic', 'Vegan', 'Gluten-Free', 'Local', 'On Sale'];

  const PRODUCTS = [
    {
      id: 'prod-avocado',
      name: 'Hass Avocados (4-Pack)',
      category: 'Produce',
      price: 5.49,
      originalPrice: 6.49,
      unit: '4 count (~680g)',
      origin: 'Ventura Grove, CA',
      rating: 4.9,
      reviews: 214,
      stock: 28,
      tags: ['Organic', 'Vegan', 'Gluten-Free'],
      bg: '#e9f3ea',
      accent: '#2d6a4f',
      art: 'avocado',
      description: 'Creamy, buttery Hass avocados picked at peak oil content for guacamole, toast, and salads.',
      nutrition: '240 kcal per fruit · Rich in heart-healthy monounsaturated fats & fiber',
      storage: 'Ripen on counter 2–3 days, then refrigerate up to 5 days.'
    },
    {
      id: 'prod-apples',
      name: 'Honeycrisp Apples',
      category: 'Produce',
      price: 4.79,
      originalPrice: null,
      unit: '2 lb bag',
      origin: 'Yakima Valley, WA',
      rating: 4.8,
      reviews: 162,
      stock: 34,
      tags: ['Local', 'Vegan', 'Gluten-Free'],
      bg: '#fbece9',
      accent: '#c84b31',
      art: 'apple',
      description: 'Explosively crisp and honey-sweet heirloom orchard apples ideal for snacking or baking.',
      nutrition: '95 kcal per medium apple · 4g dietary fiber · Vitamin C',
      storage: 'Keep chilled in the crisper drawer for up to 3 weeks.'
    },
    {
      id: 'prod-spinach',
      name: 'Organic Baby Spinach',
      category: 'Produce',
      price: 3.49,
      originalPrice: 4.29,
      unit: '5 oz clamshell',
      origin: 'Salinas Valley, CA',
      rating: 4.7,
      reviews: 129,
      stock: 19,
      tags: ['Organic', 'Vegan', 'Gluten-Free'],
      bg: '#e5f4ea',
      accent: '#1b4332',
      art: 'spinach',
      description: 'Triple-washed tender baby spinach leaves ready for sautéing, smoothies, and grain bowls.',
      nutrition: '25 kcal per 3 cups · High in Vitamin K, iron & folate',
      storage: 'Refrigerate at 35–38°F and enjoy within 5 days.'
    },
    {
      id: 'prod-tomatoes',
      name: 'Heirloom Cherry Tomatoes',
      category: 'Produce',
      price: 4.29,
      originalPrice: null,
      unit: '1 pint (285g)',
      origin: 'Suncrest Greenhouse',
      rating: 4.9,
      reviews: 143,
      stock: 22,
      tags: ['Organic', 'Local', 'Vegan', 'Gluten-Free'],
      bg: '#fdf0e6',
      accent: '#d9532f',
      art: 'tomato',
      description: 'Vine-ripened red, golden, and purple cherry tomatoes bursting with sweet acidity.',
      nutrition: '30 kcal per cup · Rich in lycopene & antioxidants',
      storage: 'Store on the counter away from direct sun for best flavor.'
    },
    {
      id: 'prod-blueberries',
      name: 'Sweet Organic Blueberries',
      category: 'Produce',
      price: 4.99,
      originalPrice: 5.99,
      unit: '6 oz punnet',
      origin: 'Willamette Farms, OR',
      rating: 4.8,
      reviews: 195,
      stock: 9,
      tags: ['Organic', 'Vegan', 'Gluten-Free'],
      bg: '#eaeefa',
      accent: '#3b4f9b',
      art: 'berries',
      description: 'Plump, sweet-tart berries perfect over yogurt, oats, or eaten by the handful.',
      nutrition: '85 kcal per cup · Packed with anthocyanins & manganese',
      storage: 'Refrigerate unwashed; rinse right before serving.'
    },
    {
      id: 'prod-lemons',
      name: 'Meyer Lemons',
      category: 'Produce',
      price: 3.29,
      originalPrice: null,
      unit: '1 lb bag (4–5 pcs)',
      origin: 'Ojai Orchard, CA',
      rating: 4.8,
      reviews: 88,
      stock: 30,
      tags: ['Local', 'Vegan', 'Gluten-Free'],
      bg: '#fdf7df',
      accent: '#d49b00',
      art: 'lemon',
      description: 'Fragrant thin-skinned citrus with a floral, less acidic juice ideal for dressings and pasta.',
      nutrition: '20 kcal per fruit · High Vitamin C & aromatic zest',
      storage: 'Keep refrigerated up to 2 weeks for maximum juiciness.'
    },
    {
      id: 'prod-eggs',
      name: 'Pasture-Raised Large Eggs',
      category: 'Dairy & Eggs',
      price: 6.49,
      originalPrice: null,
      unit: '12 count carton',
      origin: 'Meadowbrook Pastures',
      rating: 4.9,
      reviews: 310,
      stock: 25,
      tags: ['Local', 'Gluten-Free'],
      bg: '#faf1e4',
      accent: '#b87638',
      art: 'eggs',
      description: 'Deep amber-yolk eggs from hens roaming open pasture on a corn-and-clover diet.',
      nutrition: '70 kcal · 6g complete protein per egg · Omega-3 rich',
      storage: 'Keep refrigerated in original carton at or below 40°F.'
    },
    {
      id: 'prod-yogurt',
      name: 'Strained Greek Yogurt (Plain)',
      category: 'Dairy & Eggs',
      price: 5.29,
      originalPrice: 6.19,
      unit: '24 oz tub',
      origin: 'Clover Ridge Creamery',
      rating: 4.8,
      reviews: 174,
      stock: 18,
      tags: ['Organic', 'Gluten-Free'],
      bg: '#edf4f9',
      accent: '#2e6f95',
      art: 'yogurt',
      description: 'Thick, velvety whole-milk Greek yogurt with live active cultures and zero added sugar.',
      nutrition: '160 kcal · 18g protein per ¾ cup · Active probiotics',
      storage: 'Keep refrigerated; stir and enjoy within 7 days of opening.'
    },
    {
      id: 'prod-cheddar',
      name: 'Aged Sharp Farmhouse Cheddar',
      category: 'Dairy & Eggs',
      price: 6.99,
      originalPrice: null,
      unit: '7 oz block',
      origin: 'Green Mountain Dairy, VT',
      rating: 4.9,
      reviews: 112,
      stock: 15,
      tags: ['Local', 'Gluten-Free'],
      bg: '#fcf2dc',
      accent: '#c98114',
      art: 'cheese',
      description: '14-month cave-aged white cheddar with crystalline crunch and rich savory depth.',
      nutrition: '110 kcal · 7g protein per 1 oz serving · Calcium rich',
      storage: 'Wrap tightly in parchment then bag; refrigerate up to 4 weeks.'
    },
    {
      id: 'prod-sourdough',
      name: 'Country Sourdough Boule',
      category: 'Bakery',
      price: 5.99,
      originalPrice: null,
      unit: '750g whole loaf',
      origin: 'Verdant Hearth Bakehouse',
      rating: 4.9,
      reviews: 248,
      stock: 11,
      tags: ['Local', 'Vegan'],
      bg: '#f7eee2',
      accent: '#9c5a25',
      art: 'bread',
      description: '36-hour naturally leavened sourdough baked each morning for a crackly blistered crust.',
      nutrition: '130 kcal · 4g protein per thick slice · Zero commercial yeast',
      storage: 'Keep cut-side down in a bread bag at room temperature for 3 days, or freeze.'
    },
    {
      id: 'prod-bagels',
      name: 'Multigrain Seeded Bagels',
      category: 'Bakery',
      price: 4.99,
      originalPrice: 5.79,
      unit: '4 pack (400g)',
      origin: 'Verdant Hearth Bakehouse',
      rating: 4.7,
      reviews: 94,
      stock: 16,
      tags: ['Local', 'Vegan'],
      bg: '#f6ede0',
      accent: '#a1622e',
      art: 'bagel',
      description: 'Kettle-boiled chewy bagels rolled in toasted sesame, flax, poppy, and sunflower seeds.',
      nutrition: '250 kcal · 9g protein · 4g whole-grain fiber per bagel',
      storage: 'Store airtight for 3 days or slice and freeze up to 2 months.'
    },
    {
      id: 'prod-croissants',
      name: 'Cultured Butter Croissants',
      category: 'Bakery',
      price: 6.49,
      originalPrice: null,
      unit: '4 pack',
      origin: 'Verdant Hearth Bakehouse',
      rating: 4.8,
      reviews: 158,
      stock: 7,
      tags: ['Local'],
      bg: '#fdf2df',
      accent: '#c27824',
      art: 'croissant',
      description: 'Flaky, honeycomb-layered French-style pastries laminated with European cultured butter.',
      nutrition: '270 kcal per pastry · Made with stone-milled flour & butter',
      storage: 'Toast 3 minutes at 350°F before serving for bakery-warm flakiness.'
    },
    {
      id: 'prod-olive-oil',
      name: 'Cold-Pressed Extra Virgin Olive Oil',
      category: 'Pantry',
      price: 14.99,
      originalPrice: 17.99,
      unit: '500 ml dark glass',
      origin: 'Sierra Estate Groves',
      rating: 4.9,
      reviews: 205,
      stock: 21,
      tags: ['Organic', 'Vegan', 'Gluten-Free'],
      bg: '#eef4e1',
      accent: '#597423',
      art: 'oil',
      description: 'First-press single-origin olive oil with bright grassy notes and a clean peppery finish.',
      nutrition: '120 kcal per tbsp · High polyphenols · 100% cold-extracted',
      storage: 'Store in a cool, dark cupboard away from stove heat.'
    },
    {
      id: 'prod-pasta',
      name: 'Bronze-Die Rigatoni Pasta',
      category: 'Pantry',
      price: 3.79,
      originalPrice: null,
      unit: '500g bag',
      origin: 'Gragnano Heritage Mill',
      rating: 4.8,
      reviews: 169,
      stock: 40,
      tags: ['Organic', 'Vegan'],
      bg: '#fbf3de',
      accent: '#c78b20',
      art: 'pasta',
      description: 'Slow-dried durum wheat rigatoni with ridged textures designed to hug rich sauces.',
      nutrition: '210 kcal · 7g protein per 56g dry serving',
      storage: 'Keep sealed in a dry pantry up to 18 months.'
    },
    {
      id: 'prod-crushed-tomatoes',
      name: 'San Marzano Crushed Tomatoes',
      category: 'Pantry',
      price: 3.99,
      originalPrice: null,
      unit: '28 oz BPA-free tin',
      origin: 'Campania Valley',
      rating: 4.9,
      reviews: 184,
      stock: 32,
      tags: ['Organic', 'Vegan', 'Gluten-Free'],
      bg: '#fcebe7',
      accent: '#b93424',
      art: 'can',
      description: 'Sun-sweetened plum tomatoes crushed with fresh basil leaf for 20-minute weeknight sauces.',
      nutrition: '35 kcal per ½ cup · Low sodium · No citric acid',
      storage: 'Store unopened in pantry; refrigerate leftovers in glass for 4 days.'
    },
    {
      id: 'prod-honey',
      name: 'Raw Wildflower Honey',
      category: 'Pantry',
      price: 8.99,
      originalPrice: null,
      unit: '12 oz glass jar',
      origin: 'Hudson Apiary',
      rating: 4.9,
      reviews: 132,
      stock: 19,
      tags: ['Local', 'Gluten-Free'],
      bg: '#fdf3dc',
      accent: '#bd7c13',
      art: 'honey',
      description: 'Unfiltered floral honey harvested gently to preserve natural enzymes and delicate aromatics.',
      nutrition: '60 kcal per tbsp · Pure raw single-apiary honey',
      storage: 'Keep tightly lidded at room temperature; warm gently if crystallized.'
    },
    {
      id: 'prod-chickpeas',
      name: 'Organic Garbanzo Chickpeas',
      category: 'Pantry',
      price: 2.29,
      originalPrice: 2.79,
      unit: '15 oz can',
      origin: 'Palouse Prairie, ID',
      rating: 4.7,
      reviews: 118,
      stock: 45,
      tags: ['Organic', 'Vegan', 'Gluten-Free'],
      bg: '#f8efe3',
      accent: '#9c7840',
      art: 'beans',
      description: 'Tender, nutty chickpeas simmered with just water and sea salt for curries, salads, and hummus.',
      nutrition: '120 kcal · 6g plant protein · 5g fiber per ½ cup',
      storage: 'Keep in cool pantry; refrigerate unused portion up to 4 days.'
    },
    {
      id: 'prod-salmon',
      name: 'Wild Sockeye Salmon Fillets',
      category: 'Meat & Seafood',
      price: 13.99,
      originalPrice: 16.49,
      unit: '12 oz (2 fillets)',
      origin: 'Bristol Bay, AK',
      rating: 4.9,
      reviews: 151,
      stock: 12,
      tags: ['Gluten-Free'],
      bg: '#fdece8',
      accent: '#d1583f',
      art: 'fish',
      description: 'Sustainably hook-and-line caught wild sockeye with vibrant color and clean ocean richness.',
      nutrition: '230 kcal · 34g protein · 1,800mg Omega-3 per fillet',
      storage: 'Keep chilled at 34–38°F and cook within 2 days.'
    },
    {
      id: 'prod-chicken',
      name: 'Free-Range Chicken Breast',
      category: 'Meat & Seafood',
      price: 8.99,
      originalPrice: null,
      unit: '1 lb pack',
      origin: 'Heritage Valley Farm',
      rating: 4.8,
      reviews: 140,
      stock: 20,
      tags: ['Local', 'Gluten-Free'],
      bg: '#fbf0ec',
      accent: '#b05a4b',
      art: 'poultry',
      description: 'Air-chilled boneless, skinless chicken breasts with no added water or antibiotics.',
      nutrition: '165 kcal · 31g lean protein per 4 oz serving',
      storage: 'Refrigerate on bottom shelf; cook within 3 days or freeze.'
    },
    {
      id: 'prod-oat-milk',
      name: 'Barista Oat Milk',
      category: 'Plant-Based',
      price: 4.29,
      originalPrice: null,
      unit: '32 fl oz carton',
      origin: 'Nordic Grain Co.',
      rating: 4.8,
      reviews: 221,
      stock: 27,
      tags: ['Organic', 'Vegan', 'Gluten-Free'],
      bg: '#f2f0e9',
      accent: '#5d6b58',
      art: 'carton',
      description: 'Silky micro-foamable oat milk crafted with certified gluten-free oats and zero gums.',
      nutrition: '130 kcal per cup · Fortified with Calcium, D2 & B12',
      storage: 'Shelf-stable unopened; refrigerate and shake well after opening.'
    },
    {
      id: 'prod-tofu',
      name: 'Extra-Firm Sprouted Tofu',
      category: 'Plant-Based',
      price: 3.49,
      originalPrice: null,
      unit: '14 oz block',
      origin: 'Cascade Soyworks',
      rating: 4.7,
      reviews: 109,
      stock: 23,
      tags: ['Organic', 'Vegan', 'Gluten-Free'],
      bg: '#eef4ef',
      accent: '#3e6b4c',
      art: 'tofu',
      description: 'High-protein sprouted organic tofu that crisps beautifully in stir-fries and sheet-pan meals.',
      nutrition: '110 kcal · 13g plant protein per 3 oz serving',
      storage: 'Keep refrigerated; submerge leftovers in fresh water up to 4 days.'
    },
    {
      id: 'prod-oj',
      name: 'Cold-Pressed Valencia Orange Juice',
      category: 'Beverages',
      price: 5.79,
      originalPrice: null,
      unit: '32 fl oz bottle',
      origin: 'Sunnyside Citrus',
      rating: 4.9,
      reviews: 136,
      stock: 16,
      tags: ['Organic', 'Vegan', 'Gluten-Free'],
      bg: '#fff2e0',
      accent: '#e07a16',
      art: 'juice',
      description: '100% raw, never-from-concentrate Valencia oranges pressed daily for bright morning flavor.',
      nutrition: '110 kcal per 8 oz · 130% DV Vitamin C · No added sugar',
      storage: 'Keep chilled at all times; enjoy within 5 days of opening.'
    },
    {
      id: 'prod-matcha',
      name: 'Ceremonial Matcha Latte Cans',
      category: 'Beverages',
      price: 9.49,
      originalPrice: 11.49,
      unit: '4 × 8 oz cans',
      origin: 'Uji Tea Collective',
      rating: 4.8,
      reviews: 92,
      stock: 14,
      tags: ['Organic', 'Vegan', 'Gluten-Free'],
      bg: '#e7f4e9',
      accent: '#2b7a44',
      art: 'matcha',
      description: 'Lightly sweetened first-harvest Uji matcha whisked with creamy oat milk for calm focus.',
      nutrition: '70 kcal · 65mg gentle natural caffeine & L-theanine',
      storage: 'Serve ice-cold straight from the fridge.'
    },
    {
      id: 'prod-almonds',
      name: 'Roasted Sea Salt Almonds',
      category: 'Snacks',
      price: 6.79,
      originalPrice: null,
      unit: '10 oz resealable pouch',
      origin: 'Capay Valley Orchards',
      rating: 4.8,
      reviews: 127,
      stock: 26,
      tags: ['Organic', 'Local', 'Vegan', 'Gluten-Free'],
      bg: '#f7eee5',
      accent: '#8c5b32',
      art: 'almonds',
      description: 'Dry-roasted California almonds tumbled with flaky Pacific sea salt for crunchy snacking.',
      nutrition: '170 kcal · 6g protein · Vitamin E per 1 oz handful',
      storage: 'Keep zipped tightly in pantry or fridge for peak crunch.'
    },
    {
      id: 'prod-chocolate',
      name: '72% Dark Chocolate Sea Salt Bar',
      category: 'Snacks',
      price: 4.49,
      originalPrice: 5.29,
      unit: '3 oz single-origin bar',
      origin: 'Small-Batch Bean-to-Bar',
      rating: 4.9,
      reviews: 178,
      stock: 8,
      tags: ['Organic', 'Vegan', 'Gluten-Free'],
      bg: '#efe9e6',
      accent: '#563628',
      art: 'chocolate',
      description: 'Stone-ground Peruvian cacao balanced with crisp fleur de sel and roasted espresso notes.',
      nutrition: '160 kcal per ⅓ bar · Rich in cocoa flavanols & iron',
      storage: 'Store cool and dry at 60–68°F.'
    }
  ];

  function renderProductArt(product, className) {
    const c = product.accent || '#2d6a4f';
    const cls = className ? ` class="${className}"` : '';

    const glyphs = {
      avocado: `
        <path d="M50 14c15 0 26 24 26 42 0 17-11 29-26 29S24 73 24 56c0-18 11-42 26-42z" fill="${c}"/>
        <path d="M50 20c11 0 20 20 20 35 0 13-9 23-20 23s-20-10-20-23c0-15 9-35 20-35z" fill="#b7e4c7"/>
        <circle cx="50" cy="59" r="11" fill="#7f4f24"/>
        <circle cx="47" cy="56" r="3" fill="#a67c52" opacity="0.7"/>`,
      apple: `
        <path d="M50 26c-4-8-16-8-22 1-7 10-5 31 5 46 6 9 13 10 17 7 4 3 11 2 17-7 10-15 12-36 5-46-6-9-18-9-22-1z" fill="${c}"/>
        <path d="M50 26c1-7 5-12 10-14" stroke="#5a3820" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M52 21c7-5 15-4 17 2-6 4-13 4-17-2z" fill="#40916c"/>
        <ellipse cx="37" cy="40" rx="4" ry="8" transform="rotate(-18 37 40)" fill="#ffffff" opacity="0.28"/>`,
      spinach: `
        <path d="M36 74c-14-14-12-39 5-50 11-7 25-4 32 4 4 14-3 34-18 45-7 5-14 6-19 1z" fill="${c}"/>
        <path d="M27 78c10-14 21-28 36-42" stroke="#95d5b2" stroke-width="3" stroke-linecap="round"/>
        <path d="M56 76c-8-10-6-26 6-34 8-5 18-3 22 4 2 10-4 24-14 30-5 3-10 3-14 0z" fill="#40916c"/>`,
      tomato: `
        <circle cx="38" cy="58" r="18" fill="${c}"/>
        <circle cx="64" cy="54" r="16" fill="#e76f51"/>
        <circle cx="51" cy="36" r="14" fill="#f4a261"/>
        <path d="M38 38l-4-6m4 6l5-5m19 3l-3-6m3 6l5-4" stroke="#2d6a4f" stroke-width="2.5" stroke-linecap="round"/>`,
      berries: `
        <circle cx="38" cy="56" r="15" fill="${c}"/>
        <circle cx="62" cy="58" r="15" fill="#4c63b6"/>
        <circle cx="50" cy="39" r="15" fill="#2e3f87"/>
        <circle cx="45" cy="34" r="4" fill="#ffffff" opacity="0.25"/>
        <path d="M46 25l4 4 4-4" stroke="#1e2a5e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
      lemon: `
        <path d="M22 54c0-15 13-25 28-25s28 10 28 25-13 25-28 25-28-10-28-25z" fill="#f4c430"/>
        <circle cx="21" cy="54" r="4.5" fill="#f4c430"/>
        <circle cx="79" cy="54" r="4.5" fill="#f4c430"/>
        <path d="M53 29c6-8 15-9 20-3-5 6-14 8-20 3z" fill="#40916c"/>`,
      eggs: `
        <rect x="20" y="34" width="60" height="44" rx="10" fill="#e6ccb2"/>
        <ellipse cx="35" cy="44" rx="9" ry="13" fill="#fff8ef" stroke="#d4a373" stroke-width="1.5"/>
        <ellipse cx="50" cy="44" rx="9" ry="13" fill="#faedcd" stroke="#d4a373" stroke-width="1.5"/>
        <ellipse cx="65" cy="44" rx="9" ry="13" fill="#fff8ef" stroke="#d4a373" stroke-width="1.5"/>
        <rect x="20" y="54" width="60" height="24" rx="8" fill="#ddb892"/>`,
      yogurt: `
        <path d="M26 36h48l-6 42H32l-6-42z" fill="#ffffff" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
        <rect x="22" y="28" width="56" height="10" rx="5" fill="${c}"/>
        <circle cx="50" cy="56" r="10" fill="${c}" opacity="0.2"/>
        <path d="M44 56h12" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/>`,
      cheese: `
        <path d="M20 66l60-24v30H20v-6z" fill="#f6bd38"/>
        <path d="M20 66l40-34 20 10-60 24z" fill="#ffd966"/>
        <circle cx="48" cy="60" r="4.5" fill="#d98a16" opacity="0.55"/>
        <circle cx="64" cy="55" r="3.5" fill="#d98a16" opacity="0.55"/>
        <circle cx="37" cy="64" r="2.8" fill="#d98a16" opacity="0.55"/>`,
      bread: `
        <path d="M18 65c0-20 14-34 32-34s32 14 32 34c0 6-5 10-12 10H30c-7 0-12-4-12-10z" fill="${c}"/>
        <path d="M35 42l10 8m5-10l10 8m-20 8l9 7" stroke="#f7e3c6" stroke-width="3" stroke-linecap="round"/>`,
      bagel: `
        <circle cx="50" cy="52" r="26" fill="#d48c46"/>
        <circle cx="50" cy="52" r="9.5" fill="#f6ede0"/>
        <circle cx="36" cy="40" r="1.8" fill="#fff7e8"/>
        <circle cx="60" cy="38" r="1.8" fill="#5a3820"/>
        <circle cx="66" cy="54" r="1.8" fill="#fff7e8"/>
        <circle cx="40" cy="66" r="1.8" fill="#5a3820"/>`,
      croissant: `
        <path d="M22 60c4-18 18-26 28-26s24 8 28 26c-4 6-12 8-18 4-5 5-15 5-20 0-6 4-14 2-18-4z" fill="${c}"/>
        <path d="M38 36l-4 24m28-24l4 24" stroke="#f6d59f" stroke-width="2.5" stroke-linecap="round"/>`,
      oil: `
        <rect x="42" y="18" width="16" height="10" rx="2" fill="#8b5e34"/>
        <path d="M44 28h12l8 18v34a4 4 0 0 1-4 4H40a4 4 0 0 1-4-4V46l8-18z" fill="${c}"/>
        <rect x="39" y="50" width="22" height="20" rx="3" fill="#f4f1de"/>
        <circle cx="50" cy="60" r="4" fill="#a7c957"/>`,
      pasta: `
        <rect x="26" y="22" width="48" height="58" rx="6" fill="#f4d35e" stroke="${c}" stroke-width="2.5"/>
        <rect x="34" y="38" width="32" height="24" rx="4" fill="#ffffff"/>
        <rect x="39" y="43" width="8" height="14" rx="2" fill="${c}"/>
        <rect x="51" y="43" width="8" height="14" rx="2" fill="${c}"/>`,
      can: `
        <rect x="28" y="24" width="44" height="54" rx="6" fill="#ffffff" stroke="${c}" stroke-width="2.5"/>
        <rect x="28" y="37" width="44" height="26" fill="${c}"/>
        <circle cx="50" cy="50" r="8" fill="#ffffff" opacity="0.9"/>
        <circle cx="50" cy="50" r="4.5" fill="${c}"/>`,
      honey: `
        <rect x="36" y="20" width="28" height="10" rx="3" fill="#7f4f24"/>
        <rect x="28" y="30" width="44" height="48" rx="12" fill="#f4a226"/>
        <rect x="35" y="45" width="30" height="18" rx="4" fill="#fff8e7"/>
        <path d="M42 54h16" stroke="#7f4f24" stroke-width="2.5" stroke-linecap="round"/>`,
      beans: `
        <rect x="28" y="24" width="44" height="54" rx="6" fill="#f7efe2" stroke="${c}" stroke-width="2.5"/>
        <circle cx="43" cy="46" r="6" fill="#d9b372"/>
        <circle cx="57" cy="48" r="6" fill="#c79b54"/>
        <circle cx="50" cy="59" r="6" fill="#d9b372"/>`,
      fish: `
        <path d="M20 52c14-18 38-18 52 0l10-10v20l-10-10c-14 18-38 18-52 0z" fill="${c}"/>
        <circle cx="34" cy="49" r="2.8" fill="#ffffff"/>
        <path d="M44 43v18m10-16v14" stroke="#ffd8cc" stroke-width="2.2" stroke-linecap="round"/>`,
      poultry: `
        <path d="M28 54c0-15 13-24 28-24 12 0 20 8 20 18 0 13-11 22-26 22-13 0-22-7-22-16z" fill="#f6d1c6" stroke="${c}" stroke-width="2.5"/>
        <path d="M39 46c8-4 17-4 24 0" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,
      carton: `
        <path d="M32 34l18-12 18 12v44a4 4 0 0 1-4 4H36a4 4 0 0 1-4-4V34z" fill="#ffffff" stroke="${c}" stroke-width="2.5"/>
        <rect x="32" y="46" width="36" height="18" fill="${c}" opacity="0.22"/>
        <circle cx="50" cy="55" r="5" fill="${c}"/>`,
      tofu: `
        <path d="M24 44l26-14 26 14v24L50 82 24 68V44z" fill="#ffffff" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M24 44l26 14 26-14M50 58v24" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
      juice: `
        <rect x="42" y="18" width="16" height="8" rx="2" fill="#2d6a4f"/>
        <path d="M40 26h20l6 14v38a4 4 0 0 1-4 4H38a4 4 0 0 1-4-4V40l6-14z" fill="#f7941d"/>
        <rect x="37" y="48" width="26" height="18" rx="3" fill="#fff7e8"/>
        <circle cx="50" cy="57" r="5" fill="#f7941d"/>`,
      matcha: `
        <rect x="32" y="24" width="36" height="54" rx="6" fill="${c}"/>
        <rect x="32" y="24" width="36" height="8" rx="3" fill="#d8eadf"/>
        <circle cx="50" cy="52" r="10" fill="#b7e4c7"/>
        <path d="M46 52h8" stroke="#1b4332" stroke-width="2.5" stroke-linecap="round"/>`,
      almonds: `
        <path d="M24 54h52c-2 15-12 24-26 24S26 69 24 54z" fill="${c}"/>
        <ellipse cx="42" cy="48" rx="7" ry="11" transform="rotate(-22 42 48)" fill="#c98a52"/>
        <ellipse cx="56" cy="46" rx="7" ry="11" transform="rotate(20 56 46)" fill="#b8763e"/>
        <ellipse cx="50" cy="52" rx="6" ry="9" fill="#d9a06a"/>`,
      chocolate: `
        <rect x="30" y="20" width="40" height="60" rx="5" fill="${c}"/>
        <rect x="35" y="26" width="13" height="14" rx="2" fill="#774c39"/>
        <rect x="52" y="26" width="13" height="14" rx="2" fill="#774c39"/>
        <rect x="35" y="44" width="13" height="14" rx="2" fill="#774c39"/>
        <rect x="52" y="44" width="13" height="14" rx="2" fill="#774c39"/>
        <path d="M30 60h40v15a5 5 0 0 1-5 5H35a5 5 0 0 1-5-5V60z" fill="#e9c46a"/>`
    };

    return `<svg${cls} viewBox="0 0 100 100" fill="none" aria-hidden="true">${glyphs[product.art] || glyphs.apple}</svg>`;
  }

  global.VerdantApp = global.VerdantApp || {};
  global.VerdantApp.Catalog = {
    STORE_INFO,
    CATEGORIES,
    DIETARY_FILTERS,
    PRODUCTS,
    renderProductArt
  };
})(window);
