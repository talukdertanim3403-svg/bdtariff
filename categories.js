// ============================================================
// Category definitions — HS chapter ranges mapped to industry groups.
// `match(hs)` decides whether a given HS code belongs to the category.
// Order matters: more specific categories (e.g. Bicycle Parts) are
// checked before their broader parent chapter (Automobile / Machinery).
// ============================================================
const CATEGORIES = [
  {
    id: 'bicycle', name: 'Bicycle Parts', icon: 'pedal_bike',
    match: hs => hs.startsWith('8712') || hs.startsWith('8714')
  },
  {
    id: 'automobile', name: 'Automobile', icon: 'directions_car',
    match: hs => hs.slice(0,2) === '87'
  },
  {
    id: 'electronics', name: 'Electronics', icon: 'devices',
    match: hs => hs.slice(0,2) === '85'
  },
  {
    id: 'machinery', name: 'Industrial Machinery', icon: 'precision_manufacturing',
    match: hs => hs.slice(0,2) === '84'
  },
  {
    id: 'chemicals', name: 'Chemicals', icon: 'science',
    match: hs => { const c = +hs.slice(0,2); return c >= 28 && c <= 38; }
  },
  {
    id: 'textile', name: 'Textile', icon: 'checkroom',
    match: hs => { const c = +hs.slice(0,2); return c >= 50 && c <= 63; }
  },
  {
    id: 'medical', name: 'Medical', icon: 'medical_services',
    match: hs => hs.slice(0,2) === '90' || hs.slice(0,2) === '30'
  },
  {
    id: 'agriculture', name: 'Agriculture', icon: 'agriculture',
    match: hs => { const c = +hs.slice(0,2); return c >= 1 && c <= 14; }
  },
  {
    id: 'food', name: 'Food', icon: 'restaurant',
    match: hs => { const c = +hs.slice(0,2); return c >= 15 && c <= 24; }
  },
  {
    id: 'construction', name: 'Construction', icon: 'construction',
    match: hs => { const c = +hs.slice(0,2); return c === 25 || (c >= 68 && c <= 70); }
  },
  {
    id: 'plastic', name: 'Plastic', icon: 'recycling',
    match: hs => hs.slice(0,2) === '39'
  },
  {
    id: 'rubber', name: 'Rubber', icon: 'tire_repair',
    match: hs => hs.slice(0,2) === '40'
  },
  {
    id: 'metal', name: 'Metal', icon: 'hardware',
    match: hs => { const c = +hs.slice(0,2); return c >= 72 && c <= 83; }
  },
  {
    id: 'paper', name: 'Paper', icon: 'description',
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
  return DATA.filter(cat.match);
}
