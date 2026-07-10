// ============================================================
// Standard HS "Section" groupings (WCO Harmonized System structure).
// This is a fixed international classification structure, not
// specific legal/SRO data — used only to label Section/Chapter.
// ============================================================
const HS_SECTIONS = [
  { section: 'I',    range: [1, 5],   name: 'Live Animals & Animal Products' },
  { section: 'II',   range: [6, 14],  name: 'Vegetable Products' },
  { section: 'III',  range: [15, 15], name: 'Animal or Vegetable Fats & Oils' },
  { section: 'IV',   range: [16, 24], name: 'Foodstuffs, Beverages & Tobacco' },
  { section: 'V',    range: [25, 27], name: 'Mineral Products' },
  { section: 'VI',   range: [28, 38], name: 'Chemical Products' },
  { section: 'VII',  range: [39, 40], name: 'Plastics & Rubber' },
  { section: 'VIII', range: [41, 43], name: 'Hides, Skins & Leather' },
  { section: 'IX',   range: [44, 46], name: 'Wood & Wood Products' },
  { section: 'X',    range: [47, 49], name: 'Paper & Paperboard' },
  { section: 'XI',   range: [50, 63], name: 'Textiles & Textile Articles' },
  { section: 'XII',  range: [64, 67], name: 'Footwear & Headgear' },
  { section: 'XIII', range: [68, 70], name: 'Stone, Ceramic & Glass' },
  { section: 'XIV',  range: [71, 71], name: 'Pearls, Precious Stones & Metals' },
  { section: 'XV',   range: [72, 83], name: 'Base Metals & Articles' },
  { section: 'XVI',  range: [84, 85], name: 'Machinery & Electrical Equipment' },
  { section: 'XVII', range: [86, 89], name: 'Vehicles, Aircraft & Vessels' },
  { section: 'XVIII',range: [90, 92], name: 'Optical, Precision & Musical Instruments' },
  { section: 'XIX',  range: [93, 93], name: 'Arms & Ammunition' },
  { section: 'XX',   range: [94, 96], name: 'Miscellaneous Manufactured Articles' },
  { section: 'XXI',  range: [97, 98], name: 'Works of Art & Antiques' },
];

function classifyHs(hs){
  const chapter = hs.slice(0, 2);
  const heading = hs.length >= 4 ? hs.slice(0, 4) : null;
  const subheading = hs.length >= 6 ? hs.slice(0, 6) : null;
  const chapterNum = parseInt(chapter, 10);
  const sec = HS_SECTIONS.find(s => chapterNum >= s.range[0] && chapterNum <= s.range[1]);
  return {
    section: sec ? `Section ${sec.section} — ${sec.name}` : null,
    chapter: `Chapter ${chapter}`,
    heading: heading ? `Heading ${heading}` : null,
    subheading: subheading ? `Subheading ${subheading}` : null,
  };
}

function fyChangeLabel(curr, prev){
  if (curr == null || prev == null) return { cls: 'chg-flat', text: '—' };
  const diff = curr - prev;
  if (Math.abs(diff) < 0.001) return { cls: 'chg-flat', text: 'No change' };
  const arrow = diff > 0 ? '▲' : '▼';
  return { cls: diff > 0 ? 'chg-up' : 'chg-down', text: `${arrow} ${Math.abs(diff).toFixed(1)} pt` };
}
