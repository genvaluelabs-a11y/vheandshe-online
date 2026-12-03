// Example catalogue. Replace names, prices and photos with the boutique's real stock.
export type Category = 'Midi' | 'Maxi' | 'Mini' | 'Evening' | 'Outerwear';
export type Occasion = 'everyday' | 'date-night' | 'evening';

/** A 3D coat, trench or blazer that layers over the dress on the form. */
export type OuterModel = {
  style: 'trench' | 'coat' | 'blazer';
  color: string;
  lining: string;
  buttonColor: string;
  /** hem height on the 1.7 m form: 0.95 hip, 0.6 knee, 0.4 midi */
  length: number;
  fabric: 'wool' | 'gabardine' | 'crepe';
  breasted: 'single' | 'double';
  belt?: boolean;
};

/** How the 3D 360° dress is built. */
export type Model = {
  cut: 'mini' | 'knee' | 'midi' | 'maxi' | 'column' | 'ball' | 'mermaid';
  neck: 'strap' | 'tank' | 'strapless';
  fabric: 'satin' | 'crepe' | 'cotton' | 'chiffon' | 'sequin' | 'lace' | 'jersey';
  color: string;
  pattern?: { type: 'dots' | 'check' | 'floral'; ink: string; ink2?: string; leaf?: string };
  belt?: boolean;
  buttons?: boolean;
  /** tiered ruffle skirt: number of tiers */
  tiers?: number;
};

export type Vibe = 'romantic' | 'bold' | 'easy' | 'classic';
export type Tone = 'light' | 'dark' | 'red' | 'print' | 'white';

export type Product = {
  slug: string;
  name: string;
  price: number;
  category: Category;
  occasion: Occasion;
  colour: string;
  img: string; // Unsplash photo id, full URL, or /public path
  alt: string;
  isNew?: boolean;
  desc: string;
  details: string[];
  /** The 3D dress. For outerwear this is the dress shown underneath. */
  model: Model;
  /** Outerwear only: the 3D coat/jacket */
  outer?: OuterModel;
  /** Used by the "Style me" quiz */
  vibe: Vibe[];
  tone: Tone[];
  /** Optional real 360° photos (front first, going clockwise). 4 = front/side/back/side, 24–36 = smooth spin.
   *  When present they replace the 3D dress. */
  views?: string[];
  /** Extra photos shown on the product page (managed from the store dashboard) */
  gallery?: string[];
  /** Sizes that are sold out */
  soldOut?: string[];
  /** In-store deal this piece belongs to (prices are set in site.ts) */
  deal?: Deal;
};

export type Deal = 'clothing' | 'clearance';

export const SIZES = ['XS', 'S', 'M', 'L', 'XL'];

export const products: Product[] = [
  // ───────────── Dresses (names, colours and 3D models match each photo) ─────────────
  {
    slug: 'bordeaux-tulle-gown', name: 'Bordeaux Tulle Gown', price: 228, category: 'Evening', occasion: 'evening',
    colour: 'Bordeaux', img: '1568252542512-9fe8fe9c87bb', alt: 'Model in a strapless bordeaux tulle ball gown with floral appliqué and a sweeping train', isNew: true,
    desc: 'Layers of bordeaux tulle scattered with hand-placed floral appliqué, a strapless sweetheart bodice and a skirt that sweeps behind you. Made for the entrance.',
    details: ['Layered tulle with floral appliqué', 'Strapless sweetheart bodice', 'Full skirt with train', 'Specialist clean'],
    model: { cut: 'ball', neck: 'strapless', fabric: 'chiffon', color: '#6b1830', pattern: { type: 'floral', ink: '#b8405f', ink2: '#d77a92', leaf: '#5a1226' } },
    vibe: ['romantic', 'bold'], tone: ['red', 'dark'],
  },
  {
    slug: 'noir-satin-column', name: 'Noir Satin Column', price: 168, category: 'Evening', occasion: 'date-night',
    colour: 'Black', img: '1623580674393-edf6eb7090f8', alt: 'Model in a strapless black satin column gown with a high leg slit', isNew: true,
    desc: 'Liquid black satin cut close to the body, with a sculpted strapless neckline and a high slit. Quietly dramatic.',
    details: ['Heavy satin', 'Strapless, boned bodice', 'High leg slit', 'Floor length', 'Dry clean'],
    model: { cut: 'column', neck: 'strapless', fabric: 'satin', color: '#141214' },
    vibe: ['classic', 'bold'], tone: ['dark'],
  },
  {
    slug: 'sapphire-ball-gown', name: 'Sapphire Ball Gown', price: 248, category: 'Evening', occasion: 'evening',
    colour: 'Royal blue', img: '1617258856138-402b60da4e2a', alt: 'Model in an off-the-shoulder royal blue beaded ball gown', isNew: true,
    desc: 'Royal blue, off the shoulder and beaded all over so it catches every light in the room. For galas, proms and the big birthday.',
    details: ['Beaded tulle over satin', 'Off-the-shoulder neckline', 'Full ball-gown skirt', 'Specialist clean'],
    model: { cut: 'ball', neck: 'strapless', fabric: 'sequin', color: '#2341a8' },
    vibe: ['bold', 'romantic'], tone: ['dark'],
  },
  {
    slug: 'merlot-mermaid-gown', name: 'Merlot Mermaid Gown', price: 218, category: 'Evening', occasion: 'evening',
    colour: 'Merlot', img: '1583039949165-96ee24b0d8de', alt: 'Model in a wine-red mermaid gown with a pooling train', isNew: true,
    desc: 'Fitted through the hips and knees, then flaring into a dramatic pooled hem. Deep merlot satin that photographs beautifully.',
    details: ['Stretch satin', 'Fitted mermaid silhouette', 'Flared hem with train', 'Dry clean'],
    model: { cut: 'mermaid', neck: 'strapless', fabric: 'satin', color: '#5a1020' },
    vibe: ['bold', 'classic'], tone: ['red', 'dark'],
  },
  {
    slug: 'powder-blue-tulle-gown', name: 'Powder Blue Tulle Gown', price: 238, category: 'Evening', occasion: 'evening',
    colour: 'Powder blue', img: '1610048616025-11a3dcc9fd0b', alt: 'Model in a powder blue embellished tulle gown with sheer sleeves', isNew: true,
    desc: 'Soft powder blue tulle with delicate embellishment and sheer sleeves. Romantic, airy and made to twirl in.',
    details: ['Embellished tulle', 'Sheer long sleeves', 'Full floor-length skirt', 'Specialist clean'],
    model: { cut: 'ball', neck: 'tank', fabric: 'chiffon', color: '#b3cbe2' },
    vibe: ['romantic'], tone: ['light'],
  },
  {
    slug: 'lagoon-leaf-mini', name: 'Lagoon Leaf Mini', price: 86, category: 'Mini', occasion: 'everyday',
    colour: 'Teal leaf print', img: '1617383619176-593fe8bfcde4', alt: 'Model in a strapless white mini dress with a bold teal leaf print', isNew: true,
    desc: 'A bold teal leaf print on crisp white, cut into a strapless mini. Holiday energy, all year round.',
    details: ['Cotton blend', 'Strapless with inner grip', 'Mini length', 'Machine wash cold'],
    model: { cut: 'mini', neck: 'strapless', fabric: 'cotton', color: '#f7f6f1', pattern: { type: 'floral', ink: '#17989a', ink2: '#0e7a80', leaf: '#17989a' } },
    vibe: ['easy', 'bold'], tone: ['print', 'light'],
  },
  {
    slug: 'midnight-tide-maxi', name: 'Midnight Tide Maxi', price: 124, category: 'Maxi', occasion: 'date-night',
    colour: 'Black', img: '1532693490338-2f188ebd96c9', alt: 'Model in a flowing black chiffon maxi dress on a beach at dusk', isNew: true,
    desc: 'Yards of black chiffon that catch every breeze. Effortless at sunset, unforgettable after dark.',
    details: ['Flowing chiffon', 'Lined bodice', 'Maxi length', 'Dry clean'],
    model: { cut: 'maxi', neck: 'strap', fabric: 'chiffon', color: '#151317' },
    vibe: ['romantic', 'bold'], tone: ['dark'],
  },
  {
    slug: 'blush-button-midi', name: 'Blush Button Midi', price: 92, category: 'Midi', occasion: 'everyday',
    colour: 'Blush', img: '1532675432006-329c6fed7045', alt: 'Model in a blush button-front midi dress holding a vintage suitcase', isNew: true,
    desc: 'A soft blush midi buttoned all the way down, with a gently flared skirt. Throw on a hat and go.',
    details: ['Washed cotton', 'Full button front', 'Midi length', 'Machine wash cold'],
    model: { cut: 'midi', neck: 'tank', fabric: 'cotton', color: '#efd8cb', buttons: true },
    vibe: ['easy', 'classic'], tone: ['light'],
  },
  {
    slug: 'rose-gold-sequin-gown', name: 'Rose Gold Sequin Gown', price: 198, category: 'Evening', occasion: 'evening',
    colour: 'Rose gold', img: '1547697933-66bcb20f114a', alt: 'Model in a rose gold sequin gown with an open back',
    desc: 'All-over rose gold sequins on a body-skimming silhouette with an open back. It glows in every light.',
    details: ['Sequinned mesh', 'Open back', 'Floor length', 'Specialist clean'],
    model: { cut: 'mermaid', neck: 'strap', fabric: 'sequin', color: '#c9a08f' },
    vibe: ['bold'], tone: ['light'],
  },
  {
    slug: 'poppy-dot-sundress', name: 'Poppy Dot Sundress', price: 84, category: 'Midi', occasion: 'everyday',
    colour: 'Red dot', img: '1502716119720-b23a93e5fe1b', alt: 'Model in a red and white polka dot sundress in a field',
    desc: 'Cheerful white dots on a rich red, with a swingy skirt that moves when you do. Pure summer.',
    details: ['Cotton poplin', 'Fitted bodice', 'Midi length', 'Machine wash cold'],
    model: { cut: 'knee', neck: 'tank', fabric: 'cotton', color: '#a3172b', pattern: { type: 'dots', ink: '#fbf6ef' } },
    vibe: ['bold', 'easy'], tone: ['red', 'print'],
  },
  {
    slug: 'scarlet-chiffon-gown', name: 'Scarlet Chiffon Gown', price: 168, category: 'Maxi', occasion: 'date-night',
    colour: 'Scarlet', img: '1586693231040-e89840e7d805', alt: 'Model in a flowing scarlet chiffon gown standing in a forest',
    desc: 'Pure scarlet chiffon with fine straps and a skirt that floats around you. Impossible to miss.',
    details: ['Flowing chiffon', 'Fine adjustable straps', 'Floor length', 'Dry clean'],
    model: { cut: 'maxi', neck: 'strap', fabric: 'chiffon', color: '#c8161e' },
    vibe: ['romantic', 'bold'], tone: ['red'],
  },
  {
    slug: 'noir-ruffle-gown', name: 'Noir Ruffle Gown', price: 238, category: 'Evening', occasion: 'evening',
    colour: 'Black', img: '1568251188392-ae32f898cb3b', alt: 'Model in a black off-the-shoulder gown with a tiered ruffle skirt',
    desc: 'Off-the-shoulder ruffles and cascading tiers in shimmering black. A gown that walks into the room before you do.',
    details: ['Embellished organza', 'Off-the-shoulder ruffle', 'Tiered high-low skirt', 'Specialist clean'],
    model: { cut: 'ball', neck: 'strapless', fabric: 'crepe', color: '#151315', tiers: 4 },
    vibe: ['bold'], tone: ['dark'],
  },
  {
    slug: 'ivory-lace-tulle-dress', name: 'Ivory Lace & Tulle Dress', price: 148, category: 'Maxi', occasion: 'date-night',
    colour: 'Ivory', img: '1591221662157-6f62de5508eb', alt: 'Ivory dress with a lace bodice and tulle skirt on a hanger',
    desc: 'A sleeveless lace bodice over a soft tulle skirt. Rehearsal dinners, engagement shoots, the moments you want to remember.',
    details: ['Floral lace bodice', 'Tulle skirt', 'Floor length', 'Hand wash'],
    model: { cut: 'maxi', neck: 'tank', fabric: 'lace', color: '#f5f1ea' },
    vibe: ['romantic'], tone: ['light', 'white'],
  },
  {
    slug: 'sage-lace-party-dress', name: 'Sage Lace Party Dress', price: 82, category: 'Midi', occasion: 'everyday',
    colour: 'Sage', img: '1544586947-3e09d1a036f1', alt: 'Sage sleeveless party dress with a printed lace pattern on a hanger',
    desc: 'A sleeveless sage dress with a vintage lace print and a full, swishy skirt. Garden parties and Sunday lunches.',
    details: ['Printed cotton', 'Sleeveless', 'Knee length', 'Machine wash cold'],
    model: { cut: 'knee', neck: 'tank', fabric: 'lace', color: '#a8ab8c' },
    vibe: ['romantic', 'easy'], tone: ['print', 'light'],
  },

  // ───────────── Outerwear (shown on the form over a black slip) ─────────────
  {
    slug: 'classic-camel-trench', name: 'Classic Camel Trench', price: 168, category: 'Outerwear', occasion: 'everyday',
    colour: 'Camel', img: '1633821879282-0c4e91f96232', alt: 'Woman in a belted camel trench coat', isNew: true,
    desc: 'The trench every wardrobe needs: camel gabardine, storm flaps, a belt to cinch it and a wine lining you only show off on purpose.',
    details: ['Cotton gabardine', 'Self belt with buckle', 'Knee length', 'Dry clean'],
    model: { cut: 'midi', neck: 'strap', fabric: 'satin', color: '#141214' },
    outer: { style: 'trench', color: '#c9ab80', lining: '#6b1322', buttonColor: '#3a2a1f', length: 0.6, fabric: 'gabardine', breasted: 'double', belt: true },
    vibe: ['classic'], tone: ['light'],
  },
  {
    slug: 'noir-belted-trench', name: 'Noir Belted Trench', price: 178, category: 'Outerwear', occasion: 'everyday',
    colour: 'Black', img: '1760551937537-a29dbbfab30b', alt: 'Woman in a black belted trench coat', isNew: true,
    desc: 'The trench in black: sharper, moodier, and perfect over a slip dress.',
    details: ['Cotton gabardine', 'Self belt', 'Knee length', 'Dry clean'],
    model: { cut: 'midi', neck: 'strap', fabric: 'satin', color: '#141214' },
    outer: { style: 'trench', color: '#18161a', lining: '#b89a62', buttonColor: '#0c0b0c', length: 0.58, fabric: 'gabardine', breasted: 'double', belt: true },
    vibe: ['bold', 'classic'], tone: ['dark'],
  },
  {
    slug: 'camel-belted-wrap-coat', name: 'Camel Belted Wrap Coat', price: 198, category: 'Outerwear', occasion: 'everyday',
    colour: 'Camel', img: '1539533113208-f6df8cc8b543', alt: 'Woman in a camel wool wrap coat tied at the waist',
    desc: 'A soft camel wool wrap coat with a tie belt and long, clean lines. Warm, easy, and endlessly elegant.',
    details: ['Wool blend', 'Tie belt', 'Below-knee length', 'Dry clean'],
    model: { cut: 'midi', neck: 'strap', fabric: 'satin', color: '#141214' },
    outer: { style: 'coat', color: '#a9784c', lining: '#d9b7ad', buttonColor: '#2a1c13', length: 0.46, fabric: 'wool', breasted: 'single', belt: true },
    vibe: ['classic', 'easy'], tone: ['light'],
  },
  {
    slug: 'ivory-oversized-blazer', name: 'Ivory Oversized Blazer', price: 148, category: 'Outerwear', occasion: 'everyday',
    colour: 'Ivory', img: '1632149877166-f75d49000351', alt: 'Woman in an ivory oversized blazer with black boots',
    desc: 'A long, oversized ivory blazer that doubles as a mini dress. Wear it over anything for instant polish.',
    details: ['Wool-feel crepe', 'Single-breasted', 'Thigh length', 'Dry clean'],
    model: { cut: 'midi', neck: 'strap', fabric: 'satin', color: '#141214' },
    outer: { style: 'blazer', color: '#efebe3', lining: '#b89a62', buttonColor: '#e2d6c2', length: 0.78, fabric: 'crepe', breasted: 'single' },
    vibe: ['classic', 'romantic'], tone: ['light'],
  },
  {
    slug: 'ruby-wool-coat', name: 'Ruby Wool Coat', price: 188, category: 'Outerwear', occasion: 'everyday',
    colour: 'Ruby', img: '1685571310105-73020ae623cd', alt: 'Woman in a ruby red wool coat leaning against a wall', isNew: true,
    desc: 'A statement red coat for grey Kansas days. Impossible to lose in a crowd.',
    details: ['Wool blend', 'Single-breasted', 'Knee length', 'Dry clean'],
    model: { cut: 'midi', neck: 'strap', fabric: 'satin', color: '#141214' },
    outer: { style: 'coat', color: '#a3141f', lining: '#141214', buttonColor: '#1a0c0e', length: 0.6, fabric: 'wool', breasted: 'single' },
    vibe: ['bold'], tone: ['red'],
  },
  {
    slug: 'midnight-double-blazer', name: 'Midnight Double-Breasted Blazer', price: 158, category: 'Outerwear', occasion: 'everyday',
    colour: 'Midnight navy', img: '1584273143981-41c073dfe8f8', alt: 'Woman in a fitted midnight navy double-breasted blazer',
    desc: 'A sharp, nipped-in double-breasted blazer in midnight navy. Turns any dress into an outfit.',
    details: ['Stretch crepe', 'Double-breasted', 'Hip length', 'Dry clean'],
    model: { cut: 'midi', neck: 'strap', fabric: 'satin', color: '#141214' },
    outer: { style: 'blazer', color: '#1c2133', lining: '#6b1322', buttonColor: '#0c0b0c', length: 0.96, fabric: 'crepe', breasted: 'double' },
    vibe: ['classic', 'bold'], tone: ['dark'],
  },
];

export const categories: Category[] = ['Midi', 'Maxi', 'Mini', 'Evening', 'Outerwear'];
export const dresses = products.filter((p) => !p.outer);
export const outerwear = products.filter((p) => !!p.outer);

export const occasions: { key: Occasion; title: string; line: string; img: string; alt: string }[] = [
  { key: 'everyday', title: 'Everyday', line: 'Easy midis and sundresses', img: '1511130558090-00af810c21b1', alt: 'Woman in sunglasses and a floral dress by a white wall' },
  { key: 'date-night', title: 'Date night', line: 'Satin, scarlet and a little daring', img: '1586693231040-e89840e7d805', alt: 'Model in a scarlet chiffon gown' },
  { key: 'evening', title: 'Big nights', line: 'Ball gowns, mermaids and sequins', img: '1568252542512-9fe8fe9c87bb', alt: 'Model in a bordeaux tulle ball gown' },
];

export const money = (n: number) => `$${n.toLocaleString('en-US')}`;
export const findProduct = (slug: string) => products.find((p) => p.slug === slug);
/** Built-in products have their own static page; ones added from the dashboard use /item/?p= */
export const builtIn = new Set(products.map((p) => p.slug));
export const productHref = (slug: string) => (builtIn.has(slug) ? `/product/${slug}/` : `/item/?p=${encodeURIComponent(slug)}`);
