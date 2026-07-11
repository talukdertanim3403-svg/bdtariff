// ============================================================
// Category definitions — HS chapter ranges mapped to industry groups.
// `match(hs)` decides whether a given HS code belongs to the category.
// Order matters: more specific categories (e.g. Bicycle Parts) are
// checked before their broader parent chapter (Automobile / Machinery).
// ============================================================
const CATEGORIES = [
  {
    id: 'bicycle', name: 'Bicycle Parts', icon: 'pedal_bike', desc: 'Bicycles, frames, and cycle parts',
    match: hs => hs.startsWith('8712') || hs.startsWith('8714')
  },
  {
    id: 'automobile', name: 'Automobile', icon: 'directions_car', desc: 'Cars, motorcycles, and vehicle parts',
    match: hs => hs.slice(0,2) === '87'
  },
  {
    id: 'electronics', name: 'Electronics', icon: 'devices', desc: 'Devices, appliances, and electrical goods',
    match: hs => hs.slice(0,2) === '85'
  },
  {
    id: 'machinery', name: 'Industrial Machinery', icon: 'precision_manufacturing', desc: 'Industrial and mechanical equipment',
    match: hs => hs.slice(0,2) === '84'
  },
  {
    id: 'chemicals', name: 'Chemicals', icon: 'science', desc: 'Industrial and specialty chemicals',
    match: hs => { const c = +hs.slice(0,2); return c >= 28 && c <= 38; }
  },
  {
    id: 'textile', name: 'Textile', icon: 'checkroom', desc: 'Fabrics, yarns, and garments',
    match: hs => { const c = +hs.slice(0,2); return c >= 50 && c <= 63; }
  },
  {
    id: 'medical', name: 'Medical', icon: 'medical_services', desc: 'Medical devices and pharmaceuticals',
    match: hs => hs.slice(0,2) === '90' || hs.slice(0,2) === '30'
  },
  {
    id: 'agriculture', name: 'Agriculture', icon: 'agriculture', desc: 'Live animals and raw agricultural goods',
    match: hs => { const c = +hs.slice(0,2); return c >= 1 && c <= 14; }
  },
  {
    id: 'food', name: 'Food', icon: 'restaurant', desc: 'Processed food, beverages, and tobacco',
    match: hs => { const c = +hs.slice(0,2); return c >= 15 && c <= 24; }
  },
  {
    id: 'construction', name: 'Construction', icon: 'construction', desc: 'Building materials, stone, and glass',
    match: hs => { const c = +hs.slice(0,2); return c === 25 || (c >= 68 && c <= 70); }
  },
  {
    id: 'plastic', name: 'Plastic', icon: 'recycling', desc: 'Plastic goods and raw resins',
    match: hs => hs.slice(0,2) === '39'
  },
  {
    id: 'rubber', name: 'Rubber', icon: 'tire_repair', desc: 'Rubber goods and tyres',
    match: hs => hs.slice(0,2) === '40'
  },
  {
    id: 'metal', name: 'Metal', icon: 'hardware', desc: 'Base metals and metal articles',
    match: hs => { const c = +hs.slice(0,2); return c >= 72 && c <= 83; }
  },
  {
    id: 'paper', name: 'Paper', icon: 'description', desc: 'Paper, paperboard, and printed goods',
    match: hs => { const c = +hs.slice(0,2); return c >= 47 && c <= 49; }
  },
];

function categoryCounts(){
  const counts = {};
  CATEGORIES.forEach(c => counts[c.id] = 0);
  let other = 0;
  DATA.forEach(d => {
    const cat = CATEGORIES.find(c => c.match(d.hs));
    if (cat) counts[cat.id]++;
    else other++;
  });
  counts['others'] = other;
  return counts;
}

function dataForCategory(id){
  if (id === 'others'){
    return DATA.filter(d => !CATEGORIES.some(c => c.match(d.hs)));
  }
  const cat = CATEGORIES.find(c => c.id === id);
  if (!cat) return [];
  return DATA.filter(d => cat.match(d.hs));
}
