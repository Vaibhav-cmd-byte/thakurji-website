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

export const PRODUCTS = [
  { id: 'jalebi', name: 'Jalebi', hi: 'जलेबी', tag: 'Fresh daily', img: 'jalebi.jpg', unit: 'kg', price: null, opts: KG,
    desc: 'Hot, crisp saffron-syrup coils, served with malai rabri and a scatter of pistachio.' },
  { id: 'motichoor', name: 'Motichoor Laddu', hi: 'मोतीचूर लड्डू', tag: 'Festival favourite', img: 'motichoor.jpg', unit: 'kg', price: null, opts: KG,
    desc: 'Tiny ghee-fried pearls bound together and finished with a silver leaf.' },
  { id: 'besan', name: 'Besan Laddu', hi: 'बेसन लड्डू', tag: 'Classic', img: 'besan.jpg', unit: 'kg', price: null, opts: KG,
    desc: 'Roasted gram flour rounds, hand-shaped and finished in clarified ghee.' },
  { id: 'barfi', name: 'Chequered Barfi', hi: 'चेकर्ड बर्फी', tag: 'Premium', img: 'barfi.jpg', unit: 'kg', price: 1200, opts: KG,
    desc: 'Three-layer barfi — pistachio, saffron and cardamom — topped with almond.' },
  { id: 'dryfruit', name: 'Dry Fruit Laddu', hi: 'ड्राई फ्रूट लड्डू', tag: 'Nutty & rich', img: 'dryfruit.jpg', unit: 'kg', price: null, opts: KG,
    desc: 'Whole almonds, cashews and pistachios, bound in ghee and honey.' },
  { id: 'mewa', name: 'Mewa Bite', hi: 'मेवा बाइट', tag: '₹40 a piece · 15 days shelf life', img: 'mewa.jpg', unit: 'pc', price: 40,
    opts: [ { label: 'Choco × 6', q: 6, variant: 'Choco' }, { label: 'Kaju × 6', q: 6, variant: 'Kaju' },
            { label: 'Choco × 12', q: 12, variant: 'Choco' }, { label: 'Kaju × 12', q: 12, variant: 'Kaju' } ],
    desc: 'Little dry-fruit bites, about 30 g each — chocolate in a brown wrapper or cashew in gold foil.' },
  { id: 'ghewar', name: 'Rajasthani Ghewar', hi: 'घेवर', tag: 'Seasonal', img: 'ghewar.jpg', unit: 'kg', price: null, opts: KG,
    desc: 'Honeycomb-textured disc, finished with rabri, pistachio and silver leaf.' },
];
