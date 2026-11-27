const fs = require('fs');
const path = require('path');

function loadModule(pkgName) {
  const localPath = path.resolve(__dirname, `../../backend/node_modules/${pkgName}`);
  if (fs.existsSync(localPath)) {
    return require(localPath);
  }
  return require(pkgName);
}

const dotenv = loadModule('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const mysql = loadModule('mysql2/promise');

const CATEGORIES = [
  {
    name: "Men's Shirts",
    slug: 'mens-shirts',
    description: 'Crisp Oxford, linen, and tailored casual shirts crafted for everyday polish.',
    image_url: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80',
    display_order: 1,
  },
  {
    name: 'T-Shirts',
    slug: 't-shirts',
    description: 'Combed cotton crewnecks, heavyweight tees, and clean minimal essentials.',
    image_url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
    display_order: 2,
  },
  {
    name: 'Polo T-Shirts',
    slug: 'polo-t-shirts',
    description: 'Breathable pique and knitted polos bridging smart and relaxed dressing.',
    image_url: 'https://images.unsplash.com/photo-1626557981101-aae6f84aa6ff?auto=format&fit=crop&w=900&q=80',
    display_order: 3,
  },
  {
    name: 'Jeans',
    slug: 'jeans',
    description: 'Slim, tapered, and straight stretch denim engineered for all-day comfort.',
    image_url: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80',
    display_order: 4,
  },
  {
    name: 'Trousers',
    slug: 'trousers',
    description: 'Tailored chinos, pleated trousers, and wrinkle-resistant smart bottoms.',
    image_url: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80',
    display_order: 5,
  },
  {
    name: 'Formal Wear',
    slug: 'formal-wear',
    description: 'Structured blazers, two-piece suits, and sharp office tailoring.',
    image_url: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80',
    display_order: 6,
  },
  {
    name: 'Casual Wear',
    slug: 'casual-wear',
    description: 'Relaxed overshirts, co-ord sets, and effortless weekend staples.',
    image_url: 'https://images.unsplash.com/photo-1516826957135-700dedea698c?auto=format&fit=crop&w=900&q=80',
    display_order: 7,
  },
  {
    name: 'Traditional Wear',
    slug: 'traditional-wear',
    description: 'Modern kurtas, Nehru jackets, and festive ethnic tailoring.',
    image_url: 'https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?auto=format&fit=crop&w=900&q=80',
    display_order: 8,
  },
  {
    name: 'Jackets',
    slug: 'jackets',
    description: 'Bomber jackets, denim layers, and sleek urban outerwear.',
    image_url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80',
    display_order: 9,
  },
  {
    name: 'Hoodies',
    slug: 'hoodies',
    description: 'Heavyweight French terry hoodies and structured winter fleeces.',
    image_url: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
    display_order: 10,
  },
  {
    name: 'Shorts',
    slug: 'shorts',
    description: 'Chino shorts, linen drawstring shorts, and active utility cuts.',
    image_url: 'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&w=900&q=80',
    display_order: 11,
  },
  {
    name: 'Accessories',
    slug: 'accessories',
    description: 'Full-grain leather belts, minimalist wallets, ties, and caps.',
    image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
    display_order: 12,
  },
];

const PHOTO_POOLS = {
  'mens-shirts': [
    'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1589310243389-96a5483213a8?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=80',
  ],
  't-shirts': [
    'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=80',
  ],
  'polo-t-shirts': [
    'https://images.unsplash.com/photo-1626557981101-aae6f84aa6ff?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1625910513413-5fc45d4a6f45?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1571945153237-4929e783af4a?auto=format&fit=crop&w=900&q=80',
  ],
  'jeans': [
    'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1604176354204-9268737828e4?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1582552938357-32b906df40cb?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1555689502-c4b22d76c56f?auto=format&fit=crop&w=900&q=80',
  ],
  'trousers': [
    'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1584865288642-42078afe6942?auto=format&fit=crop&w=900&q=80',
  ],
  'formal-wear': [
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1555069519-127aadedf1ee?auto=format&fit=crop&w=900&q=80',
  ],
  'casual-wear': [
    'https://images.unsplash.com/photo-1516826957135-700dedea698c?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1504593811423-6dd665756598?auto=format&fit=crop&w=900&q=80',
  ],
  'traditional-wear': [
    'https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1609505848912-b7c3b8b4beda?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1622122201714-77da0ca8e5d2?auto=format&fit=crop&w=900&q=80',
  ],
  'jackets': [
    'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=900&q=80',
  ],
  'hoodies': [
    'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1509942774463-acf339cf8775?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1578681994506-b8f463449011?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1564557287817-3785e38ec1f5?auto=format&fit=crop&w=900&q=80',
  ],
  'shorts': [
    'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1565084888279-aca607ecce0c?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1617952385804-7b326fa4275b?auto=format&fit=crop&w=900&q=80',
  ],
  'accessories': [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=80',
  ],
};

const COLOR_SETS = [
  [
    { name: 'Charcoal Black', hex: '#1C1C1C' },
    { name: 'Ivory White', hex: '#F4F3EF' },
    { name: 'Midnight Navy', hex: '#1D2939' },
  ],
  [
    { name: 'Jet Black', hex: '#0F0F0F' },
    { name: 'Stone Beige', hex: '#D6CFC2' },
    { name: 'Olive Moss', hex: '#4B5642' },
  ],
  [
    { name: 'Slate Grey', hex: '#525866' },
    { name: 'Crisp White', hex: '#FAFAFA' },
    { name: 'Espresso Brown', hex: '#4A3728' },
  ],
];

const PRODUCT_CATALOG = [
  // 1. Men's Shirts (5)
  ['mens-shirts', 'HD Oxford Button-Down Shirt', 'HD Essential', 1499, 899, '100% Combed Oxford Cotton', 'Tailored Slim Fit', { new: 1, best: 1, budget: 1, feat: 1 }],
  ['mens-shirts', 'Breeze Pure Linen Resort Shirt', 'HD Atelier', 1999, 1299, '100% European Flax Linen', 'Relaxed Fit', { new: 1, trend: 1, prem: 1 }],
  ['mens-shirts', 'Midnight Poplin Stretch Dress Shirt', 'HD Tailored', 1799, 1099, '97% Giza Cotton, 3% Elastane', 'Modern Slim Fit', { best: 1, feat: 1 }],
  ['mens-shirts', 'Brushed Twill Charcoal Overshirt', 'HD Urban', 2199, 1399, 'Heavyweight Brushed Cotton Twill', 'Structured Regular Fit', { trend: 1, season: 1 }],
  ['mens-shirts', 'Everyday Mandarin Collar Shirt', 'HD Essential', 1299, 799, '100% Breathable Cotton Slub', 'Regular Fit', { budget: 1, best: 1 }],

  // 2. T-Shirts (5)
  ['t-shirts', 'Heavyweight 240GSM Supima Crew Tee', 'HD Essential', 899, 499, '100% Supima Combed Cotton (240 GSM)', 'Relaxed Boxy Fit', { new: 1, best: 1, budget: 1, feat: 1 }],
  ['t-shirts', 'Minimalist Ribbed Neck Tee', 'HD Urban', 799, 449, '100% Organic Cotton Jersey', 'Slim Fit', { budget: 1, trend: 1 }],
  ['t-shirts', 'Drop-Shoulder Streetwear Tee', 'HD Urban', 1199, 699, '100% French Terry Cotton', 'Oversized Fit', { new: 1, trend: 1, budget: 1 }],
  ['t-shirts', 'Mercerized Luxury V-Neck Tee', 'HD Atelier', 1299, 799, '100% Mercerized Cotton', 'Tailored Fit', { prem: 1, budget: 1 }],
  ['t-shirts', 'Active Dry-Tech Training Tee', 'HD Essential', 999, 599, 'Poly-Cotton Moisture-Wicking Blend', 'Athletic Fit', { season: 1, budget: 1 }],

  // 3. Polo T-Shirts (5)
  ['polo-t-shirts', 'Classic Pique Knit Collar Polo', 'HD Essential', 1399, 799, '100% Honeycomb Cotton Pique', 'Regular Fit', { best: 1, budget: 1, feat: 1 }],
  ['polo-t-shirts', 'Zipper Placket Mercerized Polo', 'HD Atelier', 1899, 1199, '100% Double-Mercerized Cotton', 'Tailored Fit', { new: 1, prem: 1, trend: 1 }],
  ['polo-t-shirts', 'Waffle Textured Short-Sleeve Polo', 'HD Urban', 1599, 999, 'Cotton-Modal Waffle Knit', 'Slim Fit', { new: 1, season: 1 }],
  ['polo-t-shirts', 'Tipped Collar Heritage Polo', 'HD Tailored', 1499, 899, '100% Combed Pique Cotton', 'Regular Fit', { best: 1, budget: 1 }],
  ['polo-t-shirts', 'Fine Gauge Milano Knit Polo', 'HD Atelier', 2299, 1499, '70% Cotton, 30% Viscose Fine Knit', 'Tailored Fit', { prem: 1, feat: 1 }],

  // 4. Jeans (5)
  ['jeans', 'Selvedge Charcoal Slim Tapered Jeans', 'HD Denim Co.', 2499, 1499, '98% Cotton, 2% Lycra 12oz Denim', 'Slim Tapered', { best: 1, feat: 1 }],
  ['jeans', 'Raw Indigo Straight Fit Denim', 'HD Denim Co.', 2199, 1299, '99% Cotton, 1% Elastane', 'Straight Fit', { new: 1, trend: 1 }],
  ['jeans', 'Essential Jet Black Stretch Jeans', 'HD Essential', 1799, 999, '98% Cotton, 2% Spandex', 'Slim Fit', { best: 1, budget: 1 }],
  ['jeans', 'Washed Ash Grey Relaxed Denim', 'HD Urban', 2299, 1399, '100% Rigid Comfort Cotton', 'Relaxed Fit', { new: 1, season: 1 }],
  ['jeans', 'Artisan Vintage Mid-Wash Jeans', 'HD Atelier', 2799, 1699, '13oz Turkish Cotton Denim', 'Tapered Fit', { prem: 1 }],

  // 5. Trousers (5)
  ['trousers', 'Pleated Wool-Blend Tailored Trousers', 'HD Tailored', 2799, 1699, '65% Polyester, 30% Viscose, 5% Elastane', 'Tailored Tapered', { new: 1, prem: 1, feat: 1 }],
  ['trousers', 'Everyday Stretch Twill Chinos', 'HD Essential', 1799, 999, '97% Cotton Twill, 3% Elastane', 'Slim Tapered', { best: 1, budget: 1 }],
  ['trousers', 'Drawstring Smart Ankle Trousers', 'HD Urban', 1999, 1199, 'Cotton-Linen Blend', 'Relaxed Tapered', { trend: 1, season: 1 }],
  ['trousers', 'Wrinkle-Free Executive Formal Pant', 'HD Tailored', 2299, 1399, 'Poly-Rayon Suiting Fabric', 'Classic Straight', { best: 1 }],
  ['trousers', 'Utility Cargo Tapered Trousers', 'HD Urban', 2199, 1299, '100% Heavy Cotton Ripstop', 'Relaxed Fit', { new: 1, trend: 1 }],

  // 6. Formal Wear (5)
  ['formal-wear', 'Obsidian Two-Piece Tailored Suit', 'HD Atelier', 7999, 4999, '72% Fine Wool Blend, 28% Polyester', 'Structured Slim Fit', { prem: 1, feat: 1, best: 1 }],
  ['formal-wear', 'Single-Breasted Charcoal Blazer', 'HD Tailored', 4999, 3199, 'Textured Poly-Viscose Hopsack', 'Tailored Fit', { prem: 1, new: 1 }],
  ['formal-wear', 'Double-Button Midnight Tuxedo Coat', 'HD Atelier', 6499, 4199, 'Italian Finish Satin-Lapel Blend', 'Slim Fit', { prem: 1, season: 1 }],
  ['formal-wear', 'Executive Crisp Shirt & Trouser Set', 'HD Tailored', 3499, 2199, 'Giza Cotton + Stretch Suiting', 'Regular Tailored', { best: 1, season: 1 }],
  ['formal-wear', 'Classic Structured Waistcoat Vest', 'HD Tailored', 2299, 1399, 'Fine Matte Suiting Fabric', 'Slim Fit', { trend: 1 }],

  // 7. Casual Wear (5)
  ['casual-wear', 'Textured Waffle Co-ord Lounge Set', 'HD Urban', 2499, 1499, '100% Cotton Waffle Knit', 'Relaxed Fit', { new: 1, trend: 1, feat: 1 }],
  ['casual-wear', 'Cuban Collar Viscose Weekend Shirt', 'HD Urban', 1499, 899, '100% Breathable Ecovero Viscose', 'Relaxed Fit', { budget: 1, season: 1 }],
  ['casual-wear', 'Soft Chambray Everyday Shirt', 'HD Essential', 1599, 949, '100% Light Wash Cotton Chambray', 'Regular Fit', { budget: 1, best: 1 }],
  ['casual-wear', 'Minimalist Knit Crewneck Pullover', 'HD Atelier', 2399, 1499, '100% Combed Fine Knit Cotton', 'Modern Fit', { prem: 1, new: 1 }],
  ['casual-wear', 'Relaxed Utility Shacket', 'HD Urban', 2699, 1599, 'Heavyweight Cotton Canvas', 'Boxy Fit', { trend: 1 }],

  // 8. Traditional Wear (5)
  ['traditional-wear', 'Ivory Silk-Blend Festive Kurta', 'HD Heritage', 2499, 1499, 'Cotton-Silk Jacquard Blend', 'Regular Straight', { new: 1, feat: 1, season: 1 }],
  ['traditional-wear', 'Charcoal Textured Nehru Jacket', 'HD Heritage', 2999, 1799, 'Raw Silk Texture Poly-Viscose', 'Tailored Fit', { prem: 1, best: 1 }],
  ['traditional-wear', 'Everyday Pure Cotton Short Kurta', 'HD Essential', 1299, 749, '100% Handloom Slub Cotton', 'Comfort Fit', { budget: 1, best: 1 }],
  ['traditional-wear', 'Midnight Embroidered Kurta Pyjama Set', 'HD Heritage', 3999, 2499, 'Fine Viscose Silk Blend', 'Tailored Straight', { prem: 1, season: 1 }],
  ['traditional-wear', 'Bandhgala Ceremonial Modi Jacket', 'HD Atelier', 3499, 2199, 'Matte Wool-Touch Suiting', 'Slim Fit', { prem: 1, trend: 1 }],

  // 9. Jackets (5)
  ['jackets', 'Minimalist Matte Nylon Bomber Jacket', 'HD Urban', 3299, 1999, 'Water-Resistant Matte Nylon + Satin Lining', 'Regular Fit', { new: 1, best: 1, feat: 1 }],
  ['jackets', 'Washed Charcoal Trucker Denim Jacket', 'HD Denim Co.', 2999, 1799, '100% 13oz Cotton Denim', 'Boxy Fit', { trend: 1, best: 1 }],
  ['jackets', 'Vegan Suede Harrington Jacket', 'HD Atelier', 3999, 2499, 'Micro-Suede Shell with Cotton Lining', 'Tailored Fit', { prem: 1, new: 1 }],
  ['jackets', 'Lightweight Packable Windcheater', 'HD Essential', 2199, 1299, '100% Ripstop Polyester', 'Relaxed Fit', { season: 1 }],
  ['jackets', 'Quilted Urban Puffer Vest', 'HD Urban', 2499, 1499, 'Recycled Poly-Fill Matte Shell', 'Regular Fit', { season: 1 }],

  // 10. Hoodies (5)
  ['hoodies', '400GSM Heavyweight Boxy Hoodie', 'HD Urban', 2199, 1299, '100% Loopback French Terry (400 GSM)', 'Oversized Fit', { new: 1, best: 1, feat: 1 }],
  ['hoodies', 'Essential Fleece Pullover Hoodie', 'HD Essential', 1599, 899, '80% Cotton, 20% Polyester Fleece', 'Regular Fit', { budget: 1, best: 1 }],
  ['hoodies', 'Full-Zip Minimalist Tech Hoodie', 'HD Urban', 2299, 1399, 'Double-Knit Interlock Cotton Blend', 'Modern Slim Fit', { trend: 1 }],
  ['hoodies', 'Garment-Dyed Charcoal Sweatshirt', 'HD Atelier', 1899, 1199, '100% Organic Brushed Cotton', 'Relaxed Fit', { season: 1 }],
  ['hoodies', 'Contrast Seam Athletic Hoodie', 'HD Urban', 1999, 1199, '340 GSM Combed Cotton Terry', 'Regular Fit', { new: 1 }],

  // 11. Shorts (5)
  ['shorts', 'Tailored Stretch Chino Shorts', 'HD Essential', 1299, 699, '98% Cotton Twill, 2% Elastane', 'Above-Knee Slim', { best: 1, budget: 1, feat: 1 }],
  ['shorts', 'Breezy Linen Drawstring Shorts', 'HD Atelier', 1499, 899, '55% Linen, 45% Cotton', 'Relaxed Fit', { new: 1, budget: 1, season: 1 }],
  ['shorts', 'French Terry Lounge Shorts', 'HD Essential', 999, 549, '100% French Terry Cotton', 'Comfort Fit', { budget: 1, best: 1 }],
  ['shorts', 'Cargo Multi-Pocket Utility Shorts', 'HD Urban', 1599, 949, '100% Cotton Ripstop', 'Relaxed Fit', { trend: 1, budget: 1 }],
  ['shorts', 'Raw-Hem Denim Summer Shorts', 'HD Denim Co.', 1499, 899, '99% Cotton, 1% Lycra', 'Regular Fit', { season: 1 }],

  // 12. Accessories (5)
  ['accessories', 'Full-Grain Italian Leather Belt', 'HD Atelier', 1299, 699, '100% Genuine Full-Grain Cowhide Leather', 'Adjustable 30-40', { best: 1, budget: 1, feat: 1 }],
  ['accessories', 'Minimalist RFID Leather Bi-Fold Wallet', 'HD Atelier', 1199, 649, 'Top-Grain Nappa Leather', 'One Size', { new: 1, budget: 1 }],
  ['accessories', 'Matte Black Chronograph Dress Watch', 'HD Atelier', 3499, 1999, '316L Stainless Steel & Mineral Glass', '42mm Case', { prem: 1, feat: 1 }],
  ['accessories', 'Silk Jacquard Charcoal Necktie & Square', 'HD Tailored', 999, 549, '100% Woven Micro-Silk', 'Standard 7cm', { budget: 1, season: 1 }],
  ['accessories', 'Structured Cotton Twill Baseball Cap', 'HD Urban', 799, 449, '100% Brushed Cotton Twill', 'Adjustable Strap', { budget: 1, trend: 1 }],
];

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getSizesForCategory(slug) {
  if (slug === 'jeans' || slug === 'trousers') return ['30', '32', '34', '36'];
  if (slug === 'accessories') return ['One Size'];
  return ['S', 'M', 'L', 'XL'];
}

async function seedProducts(existingConnection = null) {
  const connection =
    existingConnection ||
    (await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'hd_mens_collections',
    }));

  try {
    // 1. Seed 12 Categories
    const categoryIdBySlug = {};
    for (const cat of CATEGORIES) {
      await connection.query(
        `INSERT INTO categories (name, slug, description, image_url, display_order, is_active)
         VALUES (?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           description = VALUES(description),
           image_url = VALUES(image_url),
           display_order = VALUES(display_order)`,
        [cat.name, cat.slug, cat.description, cat.image_url, cat.display_order]
      );
      const [rows] = await connection.query('SELECT id FROM categories WHERE slug = ?', [cat.slug]);
      categoryIdBySlug[cat.slug] = rows[0].id;
    }

    // 2. Check existing products
    const [prodCount] = await connection.query('SELECT COUNT(*) AS total FROM products');
    if (prodCount[0].total >= 50) {
      console.log(`[seed-products] Skipping product seed (${prodCount[0].total} products already exist).`);
    } else {
      for (let idx = 0; idx < PRODUCT_CATALOG.length; idx++) {
        const [catSlug, name, brand, originalPrice, sellingPrice, materialInfo, fitType, flags] =
          PRODUCT_CATALOG[idx];
        const categoryId = categoryIdBySlug[catSlug];
        const codeNum = String(idx + 1).padStart(3, '0');
        const productCode = `HDM-${codeNum}`;
        const slug = `${slugify(name)}-${codeNum}`;
        const discountPct = Number(
          (((originalPrice - sellingPrice) / originalPrice) * 100).toFixed(2)
        );
        const ratingAvg = Number((4.1 + ((idx * 7) % 9) * 0.1).toFixed(2));
        const ratingCount = 12 + ((idx * 13) % 85);

        const shortDesc = `${name} crafted with ${materialInfo} in a ${fitType.toLowerCase()}.`;
        const fullDesc = `${name} by ${brand} blends international minimalist styling with everyday durability. Engineered in ${materialInfo} with clean stitching, precision tailoring, and a versatile ${fitType.toLowerCase()} silhouette designed for modern Indian wardrobes.`;

        const [res] = await connection.query(
          `INSERT INTO products (
             category_id, product_code, name, slug, brand, short_description, description,
             material_info, fit_type, care_instructions, original_price, selling_price,
             discount_percentage, rating_avg, rating_count,
             is_new_arrival, is_trending, is_best_seller, is_budget_friendly,
             is_premium, is_seasonal_offer, is_featured, is_active
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
           ON DUPLICATE KEY UPDATE name = VALUES(name)`,
          [
            categoryId,
            productCode,
            name,
            slug,
            brand,
            shortDesc,
            fullDesc,
            materialInfo,
            fitType,
            'Machine wash cold with similar colours. Do not bleach. Warm iron if needed.',
            originalPrice,
            sellingPrice,
            discountPct,
            ratingAvg,
            ratingCount,
            flags.new ? 1 : 0,
            flags.trend ? 1 : 0,
            flags.best ? 1 : 0,
            flags.budget ? 1 : 0,
            flags.prem ? 1 : 0,
            flags.season ? 1 : 0,
            flags.feat ? 1 : 0,
          ]
        );

        let productId = res.insertId;
        if (!productId) {
          const [pRows] = await connection.query('SELECT id FROM products WHERE product_code = ?', [
            productCode,
          ]);
          productId = pRows[0].id;
        }

        // Insert 3 gallery images per product
        const [imgCount] = await connection.query(
          'SELECT COUNT(*) AS cnt FROM product_images WHERE product_id = ?',
          [productId]
        );
        if (imgCount[0].cnt === 0) {
          const pool = PHOTO_POOLS[catSlug] || PHOTO_POOLS['mens-shirts'];
          const img1 = pool[idx % pool.length];
          const img2 = pool[(idx + 1) % pool.length];
          const img3 = pool[(idx + 2) % pool.length];
          await connection.query(
            `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
             VALUES (?, ?, ?, 1, 1), (?, ?, ?, 0, 2), (?, ?, ?, 0, 3)`,
            [
              productId, img1, `${name} front view`,
              productId, img2, `${name} detail view`,
              productId, img3, `${name} alternate styling`,
            ]
          );
        }

        // Insert variants + inventory
        const [varCount] = await connection.query(
          'SELECT COUNT(*) AS cnt FROM product_variants WHERE product_id = ?',
          [productId]
        );
        if (varCount[0].cnt === 0) {
          const sizes = getSizesForCategory(catSlug);
          const colors = COLOR_SETS[idx % COLOR_SETS.length];
          let vIdx = 0;
          for (const color of colors) {
            for (const size of sizes) {
              vIdx++;
              const sku = `${productCode}-${size.replace(/\s+/g, '')}-${color.name.slice(0, 3).toUpperCase()}`;
              const [varRes] = await connection.query(
                `INSERT INTO product_variants (product_id, sku, size, color_name, color_hex, additional_price, is_active)
                 VALUES (?, ?, ?, ?, ?, 0.00, 1)`,
                [productId, sku, size, color.name, color.hex]
              );
              // Give a few variants low stock (3..6) so admin low-stock alerts show immediately
              const stockQty = (idx % 7 === 0 && vIdx === 1) ? 4 : 18 + ((idx * 5 + vIdx * 3) % 45);
              await connection.query(
                `INSERT INTO inventory (variant_id, product_id, stock_quantity, reserved_quantity, low_stock_threshold)
                 VALUES (?, ?, ?, 0, 8)`,
                [varRes.insertId, productId, stockQty]
              );
            }
          }
        }
      }
      console.log(`[seed-products] Inserted 12 categories and ${PRODUCT_CATALOG.length} products with variants & inventory.`);
    }

    // 3. Seed Coupons
    const coupons = [
      ['HDWELCOME10', '10% off on your first HD Men\'s Collections order', 'percentage', 10.0, 999.0, 500.0, 1000],
      ['FESTIVE20', '20% seasonal savings on orders above Rs. 1,999', 'percentage', 20.0, 1999.0, 1000.0, 500],
      ['FLAT250', 'Flat Rs. 250 off on orders above Rs. 1,499', 'fixed', 250.0, 1499.0, null, 800],
      ['PREMIUM15', '15% off on Premium & Formal Collections', 'percentage', 15.0, 2499.0, 1500.0, 300],
    ];
    for (const c of coupons) {
      await connection.query(
        `INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, valid_from, valid_until, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL 30 DAY), DATE_ADD(NOW(), INTERVAL 365 DAY), 1)
         ON DUPLICATE KEY UPDATE description = VALUES(description)`,
        c
      );
    }
  } finally {
    if (!existingConnection) {
      await connection.end();
    }
  }
}

if (require.main === module) {
  seedProducts()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[seed-products] Failed:', err);
      process.exit(1);
    });
}

module.exports = { seedProducts };
