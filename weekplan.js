'use strict';
/*
 * Planificador semanal: elige recetas de comida y cena para cada día según el esquema
 * del menú ideal (plan.js) y el tiempo que tienes, y saca la lista de la compra.
 * Sin dependencias del DOM: lo usa app.js y los tests. Necesita plan.js y recipes.js.
 */

const PLAN_SLOTS = ['COM', 'CEN'];
const MAIN_PROTEINS = ['PESCADO', 'LEGUMBRE', 'CARNE', 'HUEVO'];
// Sin esquema (o si no pide proteína): comidas rotando legumbre, pescado y carne; cenas, pescado y huevo.
const DEFAULT_LUNCH = ['LEGUMBRE', 'PESCADO', 'CARNE', 'LEGUMBRE', 'PESCADO', 'CARNE', 'LEGUMBRE'];
const DEFAULT_DINNER = ['PESCADO', 'HUEVO', 'PESCADO', 'HUEVO', 'PESCADO', 'HUEVO', 'PESCADO'];
// tmx / af: 0 no usar la Thermomix / la freidora de aire, 1 a veces, 2 siempre que se pueda.
const WP_DEFAULT_PREFS = { adults: 2, babies: 1, maxWeekday: 20, maxWeekend: 60, maxTmx: 60, tmx: 0, af: 0 };
const TMX_BONUS = [0, 1.2, 4];

/** Generador pseudoaleatorio con semilla (misma semilla = misma semana). */
function seededRandom(seed) {
  let a = 0;
  for (const ch of String(seed)) a = (Math.imul(a ^ ch.charCodeAt(0), 2654435761) >>> 0);
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Qué pide cada día y franja. scheme: resultado de parseScheme (o null).
 * Devuelve needs[0..6] = { COM: {prot, others, libre}, CEN: {…} }
 */
function planNeeds(scheme) {
  const out = [];
  for (let d = 0; d < 7; d++) {
    const day = {};
    for (const slot of PLAN_SLOTS) {
      const s = scheme && scheme[d] && scheme[d].slots[slot];
      const groups = s ? s.groups.map(x => x.g) : [];
      let prot = groups.filter(g => PROTEINS.includes(g));
      const others = groups.filter(g => !PROTEINS.includes(g));
      const libre = !!(s && s.libre);
      if (!prot.length && !libre) prot = [(slot === 'CEN' ? DEFAULT_DINNER : DEFAULT_LUNCH)[d]];
      day[slot] = { prot, others, libre, fromScheme: !!s };
    }
    out.push(day);
  }
  return out;
}

const recipeProteins = r => r.groups.filter(g => MAIN_PROTEINS.includes(g));

/** ¿La receta cumple lo que pide la franja? (sin mirar el tiempo) */
function recipeMatches(r, slot, need) {
  if (!r.slots.includes(slot)) return false;
  const has = g => g === 'PROT_NC'
    ? !r.groups.includes('CARNE') && ['LEGUMBRE', 'PESCADO', 'HUEVO'].some(x => r.groups.includes(x))
    : r.groups.includes(g);
  if (!need.prot.every(has)) return false;
  if (slot === 'CEN') {
    // Cena: solo huevo o pescado, salvo que el esquema pida otra proteína.
    const asked = need.prot.filter(g => g !== 'PROT_NC');
    const allowed = asked.length ? asked : NUTRI.dinnerProteins;
    if (recipeProteins(r).some(g => !allowed.includes(g))) return false;
  }
  if (need.prot.includes('PROT_NC') && r.groups.includes('CARNE')) return false;
  return true;
}

/** Tiempo máximo para un día (0 = lunes). */
/** Tiempo máximo para un día (0 = lunes) y receta: la Thermomix tiene el suyo, porque cocina sola. */
const maxTimeFor = (d, prefs, r) => {
  const base = d >= 5 ? prefs.maxWeekend : prefs.maxWeekday;
  return r && r.tmx ? Math.max(base, +prefs.maxTmx || 0) : base;
};

/**
 * Recetas que encajan en un día y franja, de mejor a peor.
 * used: Set de ids ya usados esa semana (se penalizan para no repetir).
 */
// Microbiota: carne roja como mucho una vez por semana.
// Mercurio (pautas básicas): alto como mucho 1 vez por semana (3 al mes), moderado 2.
const WEEK_CAPS = [
  { key: 'red', max: 1, test: r => !!r.red },
  { key: 'hgHigh', max: 1, test: r => (recipeMercury(r) || {}).key === 'high' },
  { key: 'hgMod', max: 2, test: r => (recipeMercury(r) || {}).key === 'mod' }
];
const _hgCache = {};
/** Mercurio de una receta según sus ingredientes (pescado), o null. */
function recipeMercury(r) {
  if (!(r.id in _hgCache)) {
    const fish = r.ing.filter(i => i[3] === 'pesc' || /lata|desalado/.test(normText(i[0]))).map(i => i[0]).join(', ');
    _hgCache[r.id] = fish ? mercuryOf(fish) : null;
  }
  return _hgCache[r.id];
}
/** Cuántas recetas de cada límite hay en una lista de ids. */
function capCounts(ids) {
  const c = {};
  ids.forEach(id => { const r = RECIPE[id]; if (r) WEEK_CAPS.forEach(k => { if (k.test(r)) c[k.key] = (c[k.key] || 0) + 1; }); });
  return c;
}

function candidatesFor(d, slot, need, prefs, used, rand, caps = {}) {
  const tmxBonus = TMX_BONUS[+(prefs && prefs.tmx) || 0] || 0;
  const afBonus = TMX_BONUS[+(prefs && prefs.af) || 0] || 0;
  const score = r => {
    let s = need.others.filter(g => r.groups.includes(g)).length;
    if (r.time <= maxTimeFor(d, prefs, r)) s += 10;   // el tiempo manda sobre las preferencias (Thermomix…)
    if (slot === 'CEN' && r.nutri) s += 0.6;
    if (r.tmx) s += tmxBonus;
    if (r.af) s += afBonus;
    WEEK_CAPS.forEach(k => { if (k.test(r) && (caps[k.key] || 0) >= k.max) s -= 20; });
    // Una proteína de más (huevo en la comida del día que la cena ya es de huevo…) descuadra el esquema.
    if (need.prot.length) s -= 0.8 * recipeProteins(r).filter(g => !need.prot.includes(g)).length;
    if (used && used.has(r.id)) s -= 5;
    return s + (rand ? rand() * 1.5 : 0);
  };
  let list = RECIPES.filter(r => recipeMatches(r, slot, need));
  if (!list.length) list = RECIPES.filter(r => r.slots.includes(slot));
  return list.map(r => ({ r, s: score(r) })).sort((a, b) => b.s - a.s).map(x => x.r);
}

/**
 * Propone la semana. keep: {d: {COM: id, CEN: id}} días que no se tocan (los pasados).
 * Devuelve { seed, days: [{COM: id, CEN: id}, …] }
 */
function generateWeek(scheme, prefs, seed, keep) {
  prefs = { ...WP_DEFAULT_PREFS, ...(prefs || {}) };
  const needs = planNeeds(scheme);
  const rand = seededRandom(seed);
  const used = new Set();
  const chosen = [];
  const days = [];
  for (let d = 0; d < 7; d++) {
    const kept = keep && keep[d];
    const day = {};
    for (const slot of PLAN_SLOTS) {
      const id = kept && kept[slot] && RECIPE[kept[slot]] ? kept[slot]
        : (candidatesFor(d, slot, needs[d][slot], prefs, used, rand, capCounts(chosen))[0] || {}).id;
      day[slot] = id;
      used.add(id);
      chosen.push(id);
    }
    days.push(day);
  }
  return { seed, days };
}

// ───────────────────────── Lista de la compra ─────────────────────────

/** Raciones que se cocinan: adultos enteros y media ración por bebé. */
const servingsFactor = prefs => {
  const p = { ...WP_DEFAULT_PREFS, ...(prefs || {}) };
  return Math.max(0.5, (+p.adults || 0) + 0.5 * (+p.babies || 0));
};

/** Cantidad redondeada para comprar. */
function roundQty(q, unit) {
  if (unit === 'g' || unit === 'ml') return q >= 100 ? Math.ceil(q / 50) * 50 : Math.ceil(q / 10) * 10;
  return Math.ceil(q - 1e-9);
}

function formatQty(q, unit) {
  if (!q) return '';
  if ((unit === 'g' || unit === 'ml') && q >= 1000) return `${(q / 1000).toLocaleString('es', { maximumFractionDigits: 2 })} ${unit === 'g' ? 'kg' : 'l'}`;
  if (unit === 'g' || unit === 'ml') return `${q} ${unit}`;
  if (unit === 'ud') return `${q}`;
  if (unit === 'bolsa') return `${q} ${q === 1 ? 'bolsa' : 'bolsas'}`;
  if (unit === 'rama') return `${q} ${q === 1 ? 'rama' : 'ramas'}`;
  if (unit === 'manojo') return `${q} ${q === 1 ? 'manojo' : 'manojos'}`;
  return `${q} ${unit}`;
}

/** 2.5 → "2 ½", 0.25 → "¼" */
function fracText(q) {
  const whole = Math.floor(q + 1e-9);
  const f = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[Math.round((q - whole) * 4) / 4] || '';
  return whole ? (f ? `${whole} ${f}` : `${whole}`) : (f || '0');
}

/** Ingredientes de una receta para `factor` raciones: [{name, qty, unit, sec, text}] */
function scaledIngredients(r, factor) {
  return r.ing.map(([name, q, unit, sec]) => {
    if (!q) return { name, qty: 0, unit: '', sec, text: 'al gusto' };
    if (unit === 'g' || unit === 'ml') {
      const qty = Math.max(5, Math.round(q * factor / 5) * 5);
      return { name, qty, unit, sec, text: formatQty(qty, unit) };
    }
    const qty = Math.max(0.25, Math.round(q * factor * 4) / 4);
    const word = unit === 'ud' ? '' : ` ${unit === 'bolsa' ? (qty > 1 ? 'bolsas' : 'bolsa') : unit === 'rama' ? (qty > 1 ? 'ramas' : 'rama') : unit === 'manojo' ? (qty > 1 ? 'manojos' : 'manojo') : unit}`;
    return { name, qty, unit, sec, text: fracText(qty) + word };
  });
}

/**
 * Lista de la compra de los días from..6. Devuelve [{key, label, items: [{key, name, qty, unit, text, recipes}]}]
 */
function shoppingList(plan, prefs, from = 0) {
  const factor = servingsFactor(prefs);
  const acc = new Map();
  for (let d = from; d < 7; d++) {
    for (const slot of PLAN_SLOTS) {
      const r = RECIPE[plan.days[d] && plan.days[d][slot]];
      if (!r) continue;
      for (const [name, q, unit, sec] of r.ing) {
        const key = normText(name) + '|' + (q ? unit : '');
        const it = acc.get(key) || { key, name, qty: 0, unit: q ? unit : '', sec, recipes: new Set() };
        it.qty += q * factor;
        it.recipes.add(r.name);
        acc.set(key, it);
      }
    }
  }
  return SHOP_SECTIONS.map(s => ({
    ...s,
    items: [...acc.values()].filter(it => it.sec === s.key)
      .map(it => {
        const qty = it.qty ? roundQty(it.qty, it.unit) : 0;
        return { key: it.key, name: it.name, qty, unit: it.unit, sec: it.sec, text: formatQty(qty, it.unit), recipes: [...it.recipes] };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'es'))
  })).filter(s => s.items.length);
}

/** Lista en texto para compartir (sin lo marcado como comprado). */
function shoppingText(sections, bought) {
  return sections.map(s => {
    const items = s.items.filter(it => !(bought && bought.has(it.key)));
    if (!items.length) return '';
    return `${s.label}\n${items.map(it => `- ${it.name}${it.text ? ` (${it.text})` : ''}`).join('\n')}`;
  }).filter(Boolean).join('\n\n');
}

const timeBucket = t => TIME_BUCKETS.find(b => t <= b.max);

// ───────────── Productos de Mercadona (mercadona.js) ─────────────
// Gramos aproximados de una unidad cuando el producto se vende por peso.
const UNIT_G = [
  [/vasito/, 45], [/contramuslo/, 100], [/trucha/, 250], [/berenjena/, 350], [/calabacin/, 300], [/pepino/, 300],
  [/pimiento/, 200], [/cebolla|cebolleta/, 150], [/puerro/, 150], [/tomate/, 150], [/aguacate/, 200], [/manzana/, 180],
  [/lima/, 70], [/limon/, 120], [/zanahoria/, 80], [/patata/, 180], [/lechuga/, 400]
];
const unitGrams = name => (UNIT_G.find(([re]) => re.test(normText(name))) || [0, 150])[1];
const VERDICT_RANK = { ok: 0, unknown: 1, warn: 2 };
const FRESH_SECTIONS = ['fruta', 'pesc', 'carn'];

/** Cuántos paquetes de un producto hacen falta para una cantidad de la lista (al menos 1). */
function packsFor(p, it) {
  const size = p.size || (p.bulk ? p.price / p.bulk : null);
  const q = it.qty;
  let need = 1;
  if (!q || !size) need = 1;
  else if (it.unit === 'g' || it.unit === 'ml') need = p.fmt === 'ud' ? 1 : q / 1000 / size;
  else if (it.unit === 'ud') {
    if (p.units) need = q / p.units;
    else if (p.fmt === 'ud') need = q / size;
    else need = q * unitGrams(it.name) / 1000 / size; // por peso: lo que pesa más o menos cada unidad
  } else if (it.unit === 'rama') need = q / 8;
  else need = q; // bolsa, manojo
  return Math.max(1, Math.ceil(need - 0.08));
}

/**
 * Producto de Mercadona para un artículo de la lista.
 * Revisa la etiqueta con la lista de la nutricionista: descarta los «bad» y prefiere los que están bien,
 * luego el más barato que llega a la cantidad.
 * → { pick: {p, packs, cost, check}, discarded: [{p, check}], note } o null si no hay productos.
 */
function mercadonaPick(it, catalog = (typeof MERCADONA !== 'undefined' ? MERCADONA : null)) {
  const entry = catalog && catalog.items[it.name];
  if (!entry) return null;
  // En fresco (fruta, verdura, pescado, carne) no hay etiqueta que revisar: sin ingredientes cuenta como bien.
  const rank = r => (FRESH_SECTIONS.includes(it.sec) && r.check.verdict === 'unknown' ? 0 : VERDICT_RANK[r.check.verdict]);
  const rows = entry.p.map(p => {
    const check = analyzeIngredients(p.ingr);
    const packs = packsFor(p, it);
    return { p, check, packs, cost: Math.round(packs * p.price * 100) / 100 };
  });
  const good = rows.filter(r => r.check.verdict !== 'bad')
    .sort((a, b) => rank(a) - rank(b) || a.cost - b.cost);
  return { pick: good[0] || null, discarded: rows.filter(r => r.check.verdict === 'bad'), note: entry.note || '' };
}

// ───────────── Buscador de recetas por ingredientes ─────────────
const SEARCH_STOP = new Set(['con', 'de', 'del', 'y', 'e', 'la', 'el', 'las', 'los', 'en', 'a', 'al', 'o']);

/** «garbanzos, bacalao» → ['garbanzo', 'bacalao']. Con comas, cada trozo es un término; si no, cada palabra. */
function searchTerms(q) {
  const t = normText(q).trim();
  if (!t) return [];
  const parts = t.includes(',') ? t.split(/\s*,\s*|\s+y\s+/) : t.split(/\s+/);
  return parts.map(p => p.split(/\s+/).filter(w => !SEARCH_STOP.has(w)).map(w => w.replace(/(es|s)$/, '').replace(/[^a-z0-9ñ]/g, '')).filter(w => w.length >= 2))
    .filter(ws => ws.length);
}

/**
 * Ingredientes de la receta que casan con la búsqueda (todos los términos tienen que estar,
 * en el nombre o en los ingredientes). → null si no casa; [] si casa solo por el nombre.
 */
function recipeSearch(r, terms) {
  if (!terms.length) return [];
  const hit = (text, ws) => ws.every(w => new RegExp(`\\b${w}`).test(normText(text)));
  const found = [];
  for (const ws of terms) {
    const ing = r.ing.filter(i => hit(i[0], ws)).map(i => i[0]);
    if (!ing.length && !hit(r.name, ws)) return null;
    ing.forEach(n => { if (!found.includes(n)) found.push(n); });
  }
  return found;
}
