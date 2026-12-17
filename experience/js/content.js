// ─────────────────────────────────────────────────────────────
//  All shop details live here. Change a name, price or number
//  in this one file and the 3D tags, cards and bill all update.
//  price: number = rupees per kg (unit 'kg') or per piece (unit 'pc')
//  price: null   = shown as "Price at counter"
//  The admin page (/admin/) can override prices, mark items sold
//  out or hidden, and add new items. Those live changes are applied
//  at the bottom of this file; the values here stay the defaults.
// ─────────────────────────────────────────────────────────────
import { loadMenu } from './live.js';

export const SHOP = {
  name: 'Thakur Ji Sweets',
  hindi: 'ठाकुर जी स्वीट्स',
  address: 'Kanodia Building, 58/74, Birhana Road, Naughara, Kanpur 208001',
  hours: '8:30 AM – 10:30 PM, every day',
  phones: ['93893 54113', '83181 36393'],
  whatsapp: '919389354113',
  instagram: 'https://www.instagram.com/thakurjisweetskanpur',
  reel: 'https://www.instagram.com/reel/DeqgIbmyzly/',
  mapsQuery: 'Thakur Ji Sweets, Kanodia Building, 58/74, Birhana Road, Naughara, Kanpur 208001',
};

const KG = [
  { label: '250 g', q: 250 }, { label: '500 g', q: 500 },
  { label: '1 kg', q: 1000 }, { label: '2 kg', q: 2000 },
];

// two sweets on one tray, each with its own price
const KGV = (short, name, price) => KG.slice(0, 3).map((o) => ({ label: `${short} ${o.label}`, q: o.q, name, price }));
const PCS = (n) => n.map((q) => ({ label: `${q} pcs`, q }));

// where: 'counter' = main glass counter trays, 'bowls' = syrup counter, 'halwai' = halwai corner
export const PRODUCTS = [
  { id: 'jalebi', where: 'counter', name: 'Jalebi', hi: 'जलेबी', tag: 'Fresh daily', img: 'jalebi.jpg', unit: 'kg', price: 500, opts: KG,
    desc: 'Hot, crisp saffron-syrup coils, served with malai rabri and a scatter of pistachio.' },
  { id: 'kaju', where: 'counter', name: 'Kaju Katli', hi: 'काजू कतली', tag: 'Most gifted', img: null, unit: 'kg', price: 1200, opts: KG,
    desc: 'Thin cashew diamonds with a silver leaf finish — the box everyone hopes to receive.' },
  { id: 'mix', where: 'counter', name: 'Mix Sweets', hi: 'मिक्स मिठाई', tag: 'A bit of everything', img: 'mix.jpg', unit: 'kg', price: 640, opts: KG,
    desc: 'An assorted kilo of our everyday favourites — peda, barfi, rolls and laddu in one box.' },
  { id: 'dfmix', where: 'counter', name: 'Dry Fruit Mix', hi: 'ड्राई फ्रूट मिक्स', tag: 'Rich & royal', img: 'dfmix.jpg', unit: 'kg', price: 1400, opts: KG,
    desc: 'Cashew, almond and pistachio sweets made with dry fruits and ghee — our richest box.' },
  { id: 'boondi', where: 'counter', name: 'Boondi Ladoo', hi: 'बूंदी लड्डू', tag: 'Festival favourite', img: 'boondi.jpg', unit: 'kg', price: 540, price2: 640,
    opts: [...KGV('Boondi', 'Boondi Ladoo', 540), ...KGV('Mewa', 'Mewa Boondi Ladoo', 640)],
    desc: 'Ghee-fried boondi pearls rolled by hand. Mewa Boondi adds cashew, almond and melon seeds.' },
  { id: 'besan', where: 'counter', name: 'Besan Ladoo', hi: 'बेसन लड्डू', tag: 'Classic', img: 'besan.jpg', unit: 'kg', price: 500, price2: 640,
    opts: [...KGV('Besan', 'Besan Ladoo', 500), ...KGV('Mewa', 'Mewa Besan Ladoo', 640)],
    desc: 'Roasted gram flour rounds, hand-shaped in clarified ghee. Mewa Besan is packed with dry fruits.' },
  { id: 'peda', where: 'counter', name: 'Kesariya Peda', hi: 'केसरिया पेड़ा', tag: 'Saffron & khoya', img: null, unit: 'kg', price: 580, opts: KG,
    desc: 'Slow-cooked khoya with real kesar and cardamom, pressed by hand and topped with pistachio.' },
  { id: 'dryfruit', where: 'counter', name: 'Dry Fruit Ladoo', hi: 'ड्राई फ्रूट लड्डू', tag: 'Honey Mewa & Khajoor', img: 'dryfruit.jpg', unit: 'kg', price: 1400,
    opts: [...KGV('Honey Mewa', 'Honey Mewa Ladoo', 1400), ...KGV('Khajoor', 'Khajoor Ladoo', 1400)],
    desc: 'Two rich ladoos: Honey Mewa, bound with honey and dry fruits, and Khajoor, made with dates and nuts.' },
  { id: 'chocokaju', where: 'counter', name: 'Choco Kaju Ladoo', hi: 'चोको काजू लड्डू', tag: 'New · White & Dark', img: 'chocokaju.jpg', unit: 'kg', price: 1400,
    opts: [...KGV('White', 'White Choco Kaju Ladoo', 1400), ...KGV('Dark', 'Dark Choco Kaju Ladoo', 1400)],
    desc: 'Cashew ladoo rolled in chocolate chips — White with a saffron touch, or Dark for the chocolate lovers.' },
  { id: 'mewa', where: 'counter', name: 'Mewa Bite', hi: 'मेवा बाइट', tag: '₹40 a piece · 15 days shelf life', img: 'mewa.jpg', unit: 'pc', price: 40,
    opts: [ { label: 'Choco × 6', q: 6, variant: 'Choco' }, { label: 'Kaju × 6', q: 6, variant: 'Kaju' },
            { label: 'Choco × 12', q: 12, variant: 'Choco' }, { label: 'Kaju × 12', q: 12, variant: 'Kaju' } ],
    desc: 'Little dry-fruit bites, about 30 g each — chocolate in a brown wrapper or cashew in gold foil.' },
  { id: 'ghewar', where: 'counter', name: 'Rajasthani Ghewar', hi: 'घेवर', tag: 'On order · special occasions', img: 'ghewar.jpg', unit: 'kg', price: null, note: 'Available on order',
    opts: [ { label: 'Enquire on WhatsApp', enquire: 'Namaste! I want to order Rajasthani Ghewar. Please share availability.' } ],
    desc: 'Honeycomb-textured disc, finished with rabri, pistachio and silver leaf.' },

  { id: 'gulab', where: 'bowls', name: 'Gulab Jamun', hi: 'गुलाब जामुन', tag: 'Served warm', img: null, unit: 'pc', price: 30, opts: PCS([2, 4, 8, 12]),
    desc: 'Soft khoya dumplings, fried slow and soaked in rose-cardamom syrup.' },
  { id: 'rasgulla', where: 'bowls', name: 'Rasgulla', hi: 'रसगुल्ला', tag: 'Spongy & light', img: null, unit: 'pc', price: 20, opts: PCS([2, 4, 8, 12]),
    desc: 'Fresh chhena balls simmered in light sugar syrup until they spring back.' },
  { id: 'rajbhog', where: 'bowls', name: 'Raj Bhog', hi: 'राज भोग', tag: 'Kesar filled', img: null, unit: 'pc', price: 35, opts: PCS([2, 4, 8, 12]),
    desc: 'The king-size saffron rasgulla, with a little dry fruit treasure inside.' },
  { id: 'rasmalai', where: 'bowls', name: 'Rasmalai', hi: 'रसमलाई', tag: 'Chilled', img: null, unit: 'pc', price: 40, opts: PCS([2, 4, 8, 12]),
    desc: 'Flat chhena discs resting in thick saffron milk, topped with pistachio.' },

  { id: 'thali', where: 'gift', name: 'Chhapan Bhog Thali', hi: 'छप्पन भोग थाली', tag: '56 offerings', img: 'chhappan.jpg', unit: 'thali', price: 1700,
    opts: [ { label: '1 thali', q: 1 }, { label: '2 thalis', q: 2 } ],
    desc: 'Fifty-six sweets and savouries arranged on one thali — for puja, Annakoot and big family occasions.' },

  { id: 'kachaudi', where: 'halwai', name: 'Kachaudi Sabji', hi: 'कचौड़ी सब्ज़ी', tag: '4 pieces a plate', img: null, unit: 'plate', price: 70,
    opts: [ { label: '1 plate', q: 1 }, { label: '2 plates', q: 2 }, { label: '4 plates', q: 4 } ],
    desc: 'Four hot, flaky kachaudis with aloo sabji — straight from the kadhai.' },
];

// Baina box for weddings: customised, so it is an enquiry only (WhatsApp)
export const BAINA = { name: 'Baina Box', hi: 'बैना बॉक्स', desc: 'Customised wedding baina boxes — your choice of sweets, quantity and packing. Price on request.' };

// ── defaults snapshot (used by the admin page) ──
export const PRODUCTS_BASE = JSON.parse(JSON.stringify(PRODUCTS));

// ── live menu from the admin page ──
// m = { items: { id: { price, hidden, soldOut, v: { variantName: price } } }, added: [ {id, where, name, hi, tag, unit, price, desc} ] }
export function applyMenu(list, m) {
  if (!m) return list;
  const num = (x) => (x === '' || x === null || x === undefined || !isFinite(+x) ? null : +x);
  for (const p of list) {
    const o = m.items?.[p.id]; if (!o) continue;
    if (o.hidden) p.hidden = true;
    if (o.soldOut) p.soldOut = true;
    const named = p.opts.filter((x) => x.name);
    if (named.length) {
      for (const x of named) { const np = num(o.v?.[x.name]); if (np != null) x.price = np; }
      const ps = [...new Set(named.map((x) => x.price))].sort((a, b) => a - b);
      p.price = ps[0]; if (ps.length > 1) p.price2 = ps[ps.length - 1]; else delete p.price2;
    } else if ('price' in o) {
      const np = num(o.price);
      if (np != null) p.price = np;
    }
  }
  for (const a of m.added || []) {
    if (!a || !a.name || !a.id) continue;
    const unit = ['kg', 'pc', 'plate'].includes(a.unit) ? a.unit : 'kg';
    const opts = unit === 'kg' ? KG : unit === 'pc' ? PCS([2, 4, 8, 12]) : [{ label: '1 plate', q: 1 }, { label: '2 plates', q: 2 }];
    list.push({ id: a.id, added: true, where: ['counter', 'bowls', 'halwai'].includes(a.where) ? a.where : 'counter', name: a.name, hi: a.hi || a.name,
      tag: a.tag || 'New', img: null, unit, price: num(a.price), note: num(a.price) == null ? 'Ask at counter' : undefined, opts, desc: a.desc || '',
      hidden: !!a.hidden, soldOut: !!a.soldOut });
  }
  return list;
}

applyMenu(PRODUCTS, await loadMenu());
