export type ProductCategory = 'All' | 'T-Shirts' | 'Oversized' | 'Hoodies';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest';

export interface Product {
  id: string;
  title: string;
  category: Exclude<ProductCategory, 'All'>;
  colorway: string;
  swatchHex: string;
  fabricWeightGsm: number;
  fabricNote: string;
  price: number; // Stored as whole INR rupees (integers)
  image: string;
  imageWidth: number;
  imageHeight: number;
  description: string;
  careInstructions: string[];
  sizes: Array<'S' | 'M' | 'L' | 'XL'>;
  label?: 'New' | 'Bestseller';
  releaseOrder: number; // Higher = newer
}

export interface HeroColorway {
  id: 'matte-black' | 'off-white' | 'sage-green';
  name: string;
  subtitle: string;
  swatchHex: string;
  image: string;
  image520: string;
  width: number;
  height: number;
  alt: string;
  ringTint: string;
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return inrFormatter.format(safe);
}

export const BRAND_INFO = {
  name: 'SOUL CLOTHING',
  tagline: 'Wear Your Soul',
  instagramHandle: '@soulout_clothings',
  instagramUrl: 'https://www.instagram.com/soulout_clothings',
  email: 'Souloutclothings@gmail.com',
  rackImage: './assets/aistudio/image_16382d64.png',
  rackWidth: 482,
  rackHeight: 347,
};

export const FREE_SHIPPING_THRESHOLD = 1999;
export const BUNDLE_MIN_TEES = 2;
export const BUNDLE_DISCOUNT_AMOUNT = 300;

export function isTeeCategory(category: Product['category']): boolean {
  return category === 'T-Shirts' || category === 'Oversized';
}

export const HERO_COLORWAYS: HeroColorway[] = [
  {
    id: 'matte-black',
    name: 'Matte Black',
    subtitle: '240 GSM Acid-Wash · Gold Balance Print',
    swatchHex: '#1c1c1c',
    image: './assets/hero/matte-black-896.png',
    image520: './assets/hero/matte-black-520.png',
    width: 827,
    height: 943,
    alt: 'Soul Clothing Matte Black charcoal oversized t-shirt with gold mind-and-heart Balance emblem',
    ringTint: '#c7ccd3',
  },
  {
    id: 'off-white',
    name: 'Off-White',
    subtitle: '220 GSM Branch-Fleck · Soulout Drop',
    swatchHex: '#ece9e1',
    image: './assets/hero/off-white-896.png',
    image520: './assets/hero/off-white-520.png',
    width: 768,
    height: 840,
    alt: 'Soul Clothing Off-White branch-fleck t-shirt with stacked Soulout Wear Your Soul typography',
    ringTint: '#d2cec6',
  },
  {
    id: 'sage-green',
    name: 'Sage Green',
    subtitle: '240 GSM Garment-Dyed · Studio Crest',
    swatchHex: '#768473',
    image: './assets/hero/sage-green-896.png',
    image520: './assets/hero/sage-green-520.png',
    width: 816,
    height: 856,
    alt: 'Soul Clothing Sage Green heavyweight t-shirt with circular Soul Studio Series crest',
    ringTint: '#c2ccc0',
  },
];

export const CATEGORIES: ProductCategory[] = ['All', 'T-Shirts', 'Oversized', 'Hoodies'];

export const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' },
];

export const PRODUCTS: Product[] = [
  {
    id: 'wolf-lightning-tee',
    title: 'Wolf Lightning Graphic Tee',
    category: 'Oversized',
    colorway: 'Storm Black',
    swatchHex: '#171c26',
    fabricWeightGsm: 240,
    fabricNote: '240 GSM combed cotton',
    price: 1299,
    image: './assets/products/studio/wolf-lightning.jpg',
    imageWidth: 720,
    imageHeight: 960,
    description:
      'All-over subtle lightning wash base paired with our fierce silver-wolf and amber tribal graphic print. Cut with dropped shoulders and a boxy streetwear drape.',
    careInstructions: [
      'Machine wash cold inside out with similar dark colors',
      'Use mild liquid detergent; do not bleach',
      'Dry flat in shade to protect print vibrancy',
      'Iron inside out on low heat — avoid direct iron on graphic',
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    label: 'Bestseller',
    releaseOrder: 4,
  },
  {
    id: 'unreal-portraits-tee',
    title: 'Unreal Portraits Camo Tee',
    category: 'T-Shirts',
    colorway: 'Off-White Branch',
    swatchHex: '#ede7dc',
    fabricWeightGsm: 220,
    fabricNote: '220 GSM cotton jersey',
    price: 1199,
    image: './assets/products/studio/unreal-portraits.jpg',
    imageWidth: 720,
    imageHeight: 960,
    description:
      'Cream woodland-branch canvas overlaid with stark stacked typography. Soft-washed finish with a reinforced ribbed crewneck collar.',
    careInstructions: [
      'Machine wash cold inside out with light colors',
      'Do not soak or use chlorine bleach',
      'Line dry in shade; avoid tumble drying',
      'Cool iron on reverse side only',
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    label: 'New',
    releaseOrder: 6,
  },
  {
    id: 'black-panther-branch-tee',
    title: 'Black Panther Branch Tee',
    category: 'Oversized',
    colorway: 'Bone Woodland',
    swatchHex: '#dfd7c8',
    fabricWeightGsm: 240,
    fabricNote: '240 GSM heavyweight cotton',
    price: 1299,
    image: './assets/products/studio/black-panther.jpg',
    imageWidth: 720,
    imageHeight: 960,
    description:
      'Deep espresso foliage camo print across an unbleached off-white silhouette with bold front block lettering and roomy sleeves.',
    careInstructions: [
      'Cold gentle machine wash inside out',
      'Wash separately on first wash to lock pigment',
      'Dry flat in shade to maintain boxy shape',
      'Warm iron on reverse; avoid direct heat on lettering',
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    releaseOrder: 3,
  },
  {
    id: 'balance-acid-tee',
    title: 'Balance Acid-Wash Tee',
    category: 'Oversized',
    colorway: 'Washed Charcoal',
    swatchHex: '#33312f',
    fabricWeightGsm: 250,
    fabricNote: '250 GSM mineral-wash cotton',
    price: 1249,
    image: './assets/products/studio/balance-acid.jpg',
    imageWidth: 720,
    imageHeight: 960,
    description:
      'Signature mineral-washed charcoal tee featuring the gold mind-and-heart Balance linework graphic across the chest panel.',
    careInstructions: [
      'Wash cold inside out — mineral wash fades gently over time',
      'Do not dry clean or bleach',
      'Hang dry in shade away from direct sunlight',
      'Iron inside out on low to preserve gold print detail',
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    label: 'Bestseller',
    releaseOrder: 5,
  },
  {
    id: 'soul-classic-tee',
    title: 'Soul Classic Tee',
    category: 'T-Shirts',
    colorway: 'Matte Black',
    swatchHex: '#181a1d',
    fabricWeightGsm: 220,
    fabricNote: '220 GSM ringspun cotton',
    price: 1099,
    image: './assets/products/studio/soul-classic.jpg',
    imageWidth: 720,
    imageHeight: 960,
    description:
      'Everyday core silhouette in deep matte black with subtle tonal stitching and minimalist Soul Clothing chest typography.',
    careInstructions: [
      'Machine wash cold with darks',
      'Mild detergent recommended; skip fabric softeners',
      'Line dry in shade to retain deep black tone',
      'Low heat iron on reverse side',
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    releaseOrder: 1,
  },
  {
    id: 'zenith-sage-tee',
    title: 'Zenith Heavyweight Tee',
    category: 'T-Shirts',
    colorway: 'Sage Green',
    swatchHex: '#768473',
    fabricWeightGsm: 240,
    fabricNote: '240 GSM garment-dyed cotton',
    price: 1149,
    image: './assets/products/studio/zenith-sage.jpg',
    imageWidth: 720,
    imageHeight: 960,
    description:
      'Garment-dyed muted sage tee engineered for structure without stiffness. Finished with the circular Soul Studio Series crest centered on the chest.',
    careInstructions: [
      'Wash cold inside out with similar earthy tones',
      'Avoid bleach and harsh stain removers',
      'Reshape while damp and dry flat in shade',
      'Iron inside out on low heat',
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    label: 'New',
    releaseOrder: 7,
  },
  {
    id: 'chalk-boxy-hoodie',
    title: 'Chalk Essential Hoodie',
    category: 'Hoodies',
    colorway: 'Off-White',
    swatchHex: '#edeae4',
    fabricWeightGsm: 420,
    fabricNote: '420 GSM brushed fleece',
    price: 2199,
    image: './assets/products/studio/chalk-hoodie.jpg',
    imageWidth: 720,
    imageHeight: 960,
    description:
      'Structured double-lined hood with zero drawcord clutter, deep kangaroo pocket, tonal embroidered Soulout mark, and heavy ribbed cuffs in clean off-white.',
    careInstructions: [
      'Gentle cold wash inside out to protect brushed interior',
      'Wash only with lights and whites',
      'Lay flat to dry so heavy cuffs keep their structure',
      'Steam lightly instead of pressing directly on embroidery',
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    releaseOrder: 2,
  },
  {
    id: 'shadow-drift-hoodie',
    title: 'Shadow Drift Hoodie',
    category: 'Hoodies',
    colorway: 'Washed Charcoal',
    swatchHex: '#2a2d32',
    fabricWeightGsm: 420,
    fabricNote: '420 GSM looped fleece',
    price: 2299,
    image: './assets/products/studio/shadow-hoodie.jpg',
    imageWidth: 720,
    imageHeight: 960,
    description:
      'Boxy drop-shoulder fleece hoodie finished in a muted charcoal wash with double-lined hood, wide ribbed hem, and minimal Shadow chest typography.',
    careInstructions: [
      'Cold gentle machine wash inside out with dark garments',
      'Do not wring or bleach',
      'Dry flat in shade to avoid shoulder stretch marks',
      'Warm iron on reverse only; skip direct heat on print',
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    label: 'New',
    releaseOrder: 8,
  },
];
