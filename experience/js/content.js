// ─────────────────────────────────────────────────────────────
//  All shop details live here. Change a name, price or number
//  in this one file and the 3D tags, cards and bill all update.
//  price: number = rupees per kg (unit 'kg') or per piece (unit 'pc')
//  price: null   = shown as "Price at counter"
// ─────────────────────────────────────────────────────────────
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

const PCS = (n) => n.map((q) => ({ label: `${q} pcs`, q }));

// where: 'counter' = main glass counter trays, 'bowls' = syrup counter, 'halwai' = halwai corner
export const PRODUCTS = [
  { id: 'jalebi', where: 'counter', name: 'Jalebi', hi: 'जलेबी', tag: 'Fresh daily', img: 'jalebi.jpg', unit: 'kg', price: 500, opts: KG,
    desc: 'Hot, crisp saffron-syrup coils, served with malai rabri and a scatter of pistachio.' },
  { id: 'kaju', where: 'counter', name: 'Kaju Katli', hi: 'काजू कतली', tag: 'Most gifted', img: null, unit: 'kg', price: 1200, opts: KG,
    desc: 'Thin cashew diamonds with a silver leaf finish — the box everyone hopes to receive.' },
  { id: 'barfi', where: 'counter', name: 'Chequered Barfi', hi: 'चेकर्ड बर्फी', tag: 'Premium', img: 'barfi.jpg', unit: 'kg', price: 1200, opts: KG,
    desc: 'Three-layer barfi — pistachio, saffron and cardamom — topped with almond.' },
  { id: 'mix', where: 'counter', name: 'Mix Mithai', hi: 'मिक्स मिठाई', tag: 'A bit of everything', img: 'mix.jpg', unit: 'kg', price: 640, opts: KG,
    desc: 'An assorted kilo of our everyday favourites — peda, barfi, rolls and laddu in one box.' },
  { id: 'dfmix', where: 'counter', name: 'Dry Fruit Mix', hi: 'ड्राई फ्रूट मिक्स', tag: 'Rich & royal', img: 'dfmix.jpg', unit: 'kg', price: 1400, opts: KG,
    desc: 'Cashew, almond and pistachio sweets made with dry fruits and ghee — our richest box.' },
  { id: 'motichoor', where: 'counter', name: 'Motichoor Laddu', hi: 'मोतीचूर लड्डू', tag: 'Festival favourite', img: 'motichoor.jpg', unit: 'kg', price: null, opts: KG,
    desc: 'Tiny ghee-fried pearls bound together and finished with a silver leaf.' },
  { id: 'besan', where: 'counter', name: 'Besan Laddu', hi: 'बेसन लड्डू', tag: 'Classic', img: 'besan.jpg', unit: 'kg', price: null, opts: KG,
    desc: 'Roasted gram flour rounds, hand-shaped and finished in clarified ghee.' },
  { id: 'dryfruit', where: 'counter', name: 'Dry Fruit Laddu', hi: 'ड्राई फ्रूट लड्डू', tag: 'Nutty & rich', img: 'dryfruit.jpg', unit: 'kg', price: null, opts: KG,
    desc: 'Whole almonds, cashews and pistachios, bound in ghee and honey.' },
  { id: 'mewa', where: 'counter', name: 'Mewa Bite', hi: 'मेवा बाइट', tag: '₹40 a piece · 15 days shelf life', img: 'mewa.jpg', unit: 'pc', price: 40,
    opts: [ { label: 'Choco × 6', q: 6, variant: 'Choco' }, { label: 'Kaju × 6', q: 6, variant: 'Kaju' },
            { label: 'Choco × 12', q: 12, variant: 'Choco' }, { label: 'Kaju × 12', q: 12, variant: 'Kaju' } ],
    desc: 'Little dry-fruit bites, about 30 g each — chocolate in a brown wrapper or cashew in gold foil.' },
  { id: 'ghewar', where: 'counter', name: 'Rajasthani Ghewar', hi: 'घेवर', tag: 'Seasonal', img: 'ghewar.jpg', unit: 'kg', price: null, opts: KG,
    desc: 'Honeycomb-textured disc, finished with rabri, pistachio and silver leaf.' },

  { id: 'gulab', where: 'bowls', name: 'Gulab Jamun', hi: 'गुलाब जामुन', tag: 'Served warm', img: null, unit: 'pc', price: 30, opts: PCS([2, 4, 8, 12]),
    desc: 'Soft khoya dumplings, fried slow and soaked in rose-cardamom syrup.' },
  { id: 'rasgulla', where: 'bowls', name: 'Rasgulla', hi: 'रसगुल्ला', tag: 'Spongy & light', img: null, unit: 'pc', price: 20, opts: PCS([2, 4, 8, 12]),
    desc: 'Fresh chhena balls simmered in light sugar syrup until they spring back.' },
  { id: 'rajbhog', where: 'bowls', name: 'Raj Bhog', hi: 'राज भोग', tag: 'Kesar filled', img: null, unit: 'pc', price: 35, opts: PCS([2, 4, 8, 12]),
    desc: 'The king-size saffron rasgulla, with a little dry fruit treasure inside.' },
  { id: 'rasmalai', where: 'bowls', name: 'Rasmalai', hi: 'रसमलाई', tag: 'Chilled', img: null, unit: 'pc', price: 40, opts: PCS([2, 4, 8, 12]),
    desc: 'Flat chhena discs resting in thick saffron milk, topped with pistachio.' },

  { id: 'kachaudi', where: 'halwai', name: 'Kachaudi Sabji', hi: 'कचौड़ी सब्ज़ी', tag: '4 pieces a plate', img: null, unit: 'plate', price: 70,
    opts: [ { label: '1 plate', q: 1 }, { label: '2 plates', q: 2 }, { label: '4 plates', q: 4 } ],
    desc: 'Four hot, flaky kachaudis with aloo sabji — straight from the kadhai.' },
];
