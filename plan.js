'use strict';
/*
 * Menú ideal: clasificar comida en grupos, leer el esquema del Sheet y calcular
 * el cumplimiento por día y por semana. Sin dependencias: lo usa app.js y los tests.
 */

const GROUPS = [
  { key: 'VERDURA', label: 'Verdura', icon: '🥦' },
  { key: 'FRUTA', label: 'Fruta', icon: '🍎' },
  { key: 'CHO', label: 'CHO', icon: '🍞', title: 'Hidratos: pan, arroz, pasta, patata, avena…' },
  { key: 'LACTEO', label: 'Lácteo', icon: '🥛' },
  { key: 'PESCADO', label: 'Pescado', icon: '🐟' },
  { key: 'LEGUMBRE', label: 'Legumbre', icon: '🫘' },
  { key: 'CARNE', label: 'Carne', icon: '🍗' },
  { key: 'HUEVO', label: 'Huevo', icon: '🥚' },
  { key: 'FS', label: 'Frutos secos', icon: '🥜' }
];
// Grupo derivado del esquema: "elegir proteína no cárnica" (tofu, soja, legumbre, pescado,
// marisco, huevo, queso fresco…). No se clasifica con diccionario: sale de los otros grupos.
const PROT_NC = { key: 'PROT_NC', label: 'Proteína no cárnica', icon: '🌱', derived: true };
const PLAN_GROUPS = [...GROUPS, PROT_NC];
const GROUP = Object.fromEntries(PLAN_GROUPS.map(g => [g.key, g]));
const FRESH_CHEESE_RE = /\b(queso fresco|queso de burgos|requeson|cottage|mozzarella fresca)\b/;

/** Proteína no cárnica: legumbre (tofu, soja…), pescado o marisco, huevo o queso fresco, sin carne. */
function hasNonMeatProtein(groups, text) {
  if (groups.includes('CARNE')) return false;
  return ['LEGUMBRE', 'PESCADO', 'HUEVO'].some(g => groups.includes(g)) || FRESH_CHEESE_RE.test(normText(text));
}

/** Grupos para el menú ideal: los del diccionario más los derivados (proteína no cárnica). */
function withDerived(groups, text) {
  return hasNonMeatProtein(groups, text) ? [...groups, 'PROT_NC'] : groups;
}

// Palabras (sin acentos, en minúsculas) que identifican cada grupo. Se comprueban
// como prefijo de palabra: "lenteja" encuentra "lentejas".
const DICTIONARY = {
  PESCADO: ['pescado', 'rape', 'merluza', 'salmon', 'lubina', 'atun', 'sardin', 'bacalao', 'dorada', 'lenguado',
    'gamba', 'gambon', 'langostin', 'mejillon', 'calamar', 'chipiron', 'chopito', 'pulpo', 'sepia', 'boqueron',
    'anchoa', 'trucha', 'emperador', 'marisco', 'almeja', 'berberecho', 'caballa', 'rodaballo', 'surimi',
    'salmonete', 'nigiri', 'sushi', 'maki', 'sashimi', 'pez ', 'bonito', 'perca', 'panga', 'besugo', 'navaja',
    'vieira', 'cigala', 'nécora', 'centollo', 'angula', 'gula', 'kubak', 'anguila', 'cazon', 'pota', 'jurel', 'chicharro'],
  CARNE: ['carne', 'pollo', 'pavo', 'ternera', 'cerdo', 'lomo', 'solomillo', 'filete', 'hamburguesa', 'albondiga',
    'chuleta', 'costilla', 'jamon', 'chorizo', 'salchich', 'cordero', 'conejo', 'pechuga', 'contramuslo', 'muslo',
    'cachopo', 'morcilla', 'oreja', 'molleja', 'entrecot', 'secreto', 'kebab', 'york', 'butifarra', 'pato',
    'foie', 'fiambre', 'embutido', 'longaniza', 'lacon', 'cecina', 'carrillera', 'rabo', 'picada', 'bistec',
    'escalope', 'san jacobo', 'flamenquin', 'pinchos morunos', 'alitas', 'nuggets', 'bacon', 'panceta', 'pepito'],
  HUEVO: ['huevo', 'tortilla', 'revuelto', 'francesa', 'clara ', 'claras ', 'yema'],
  LEGUMBRE: ['lenteja', 'garbanzo', 'alubia', 'judia blanca', 'judias blancas', 'judia pinta', 'judias pintas',
    'judia roja', 'judias rojas', 'judion', 'hummus', 'humus', 'soja', 'edamame', 'frijol', 'potaje', 'fabada',
    'cocido', 'falafel', 'tofu', 'tempeh', 'azuki', 'guisante', 'habas', 'legumbre'],
  VERDURA: ['verdura', 'ensalada', 'lechuga', 'tomate', 'tomatito', 'tomates cherry', 'pimiento', 'cebolla', 'calabacin', 'berenjena', 'brocoli',
    'coliflor', 'espinaca', 'acelga', 'judias verdes', 'judia verde', 'zanahoria', 'pepino', 'rucula', 'champinon',
    'seta', 'esparrago', 'alcachofa', 'puerro', 'vichyssoise', 'menestra', 'jardinera', 'paisana', 'juliana', 'calabaza', 'pisto', 'gazpacho', 'salmorejo', 'crema de', 'pure de',
    'col ', 'coles ', 'repollo', 'canonigo', 'remolacha', 'apio', 'menestra', 'escarola', 'endibia', 'lombarda', 'kale',
    'pepinillo', 'piparra', 'rabano', 'aguacate', 'guacamole', 'cogollo', 'brotes', 'germinado', 'vainas', 'grelos',
    'borraja', 'cardo', 'nabo', 'hortaliza', 'pak choi', 'wok'],
  FRUTA: ['fruta', 'manzana', 'pera', 'platano', 'banana', 'naranja', 'mandarina', 'kiwi', 'fresa', 'melon', 'sandia',
    'uva', 'melocoton', 'nectarina', 'paraguaya', 'pina', 'mango', 'arandano', 'frambuesa', 'cereza', 'ciruela',
    'higo', 'pomelo', 'granada', 'guayaba', 'papaya', 'albaricoque', 'caqui', 'chirimoya', 'macedonia', 'compota',
    'mora', 'lichi', 'maracuya', 'datil', 'orejon', 'pasas', 'membrillo', 'limon'],
  LACTEO: ['leche', 'yogur', 'queso', 'kefir', 'actimel', 'cuajada', 'requeson', 'skyr', 'natillas', 'cortado',
    'batido', 'lacteo', 'skir', 'helado', 'mozzarella', 'mozzarela', 'parmesano', 'burgos', 'feta', 'ricotta', 'quark', 'petit',
    'flan', 'arroz con leche', 'nata', 'mantequilla', 'cafe con leche', 'capuccino', 'latte'],
  CHO: ['pan ', 'panes ', 'panecillo', 'tostada', 'tosta', 'arroz', 'pasta', 'espagueti', 'spaguetti', 'espaguetis', 'macarron', 'fideo',
    'fideua', 'tallarin', 'noodle', 'patata', 'avena', 'quinoa', 'cuscus', 'cous', 'cereal', 'muesli', 'granola',
    'tortita', 'wrap', 'pizza', 'galleta', 'bizcocho', 'bollo', 'bollito', 'croissant', 'magdalena', 'maiz', 'boniato',
    'gnocchi', 'nioqui', 'lasana', 'empanada', 'empanadilla', 'nachos', 'totopo', 'bocadillo', 'sandwich', 'paella',
    'risotto', 'oatibix', 'biscote', 'picos', 'regaña', 'barrita', 'pad thai', 'ramen', 'canelon', 'raviol',
    'tortellini', 'bulgur', 'mijo', 'trigo', 'centeno', 'espelta', 'crepe', 'tortita de arroz', 'tarta', 'churro',
    'porra', 'mermelada', 'miel', 'pita', 'arepa', 'burrito', 'fajita', 'quesadilla', 'croqueta', 'sobao',
    'polenta', 'tapioca', 'yuca', 'ensaladilla', 'harina', 'rebozado', 'empanado', 'gofre', 'tortilla de patata', 'patatas',
    'batata', 'weetabix', 'corn flakes', 'copos', 'vichyssoise'],
  FS: ['nuez', 'nueces', 'almendra', 'avellana', 'pistacho', 'anacardo', 'cacahuete', 'frutos secos', 'pipas',
    'piñones', 'pinones', 'macadamia', 'crema de cacahuete', 'semillas']
};
// Excepciones: "judías verdes" no es legumbre; "tortita" no es huevo; "leche de avena/soja" no es lácteo animal…
const DICT_EXCLUDE = {
  LEGUMBRE: ['judias verdes', 'judia verde', 'salsa de soja', 'leche de soja', 'guisantes congelados con'],
  HUEVO: ['tortita', 'tortilla de trigo', 'tortilla integral', 'tortilla mexicana', 'tortilla de maiz'],
  CARNE: ['de pollo de', 'pez espada'],
  VERDURA: ['crema de cacahuete', 'pure de patata', 'tomate frito', 'pan con tomate', 'pan integral con tomate', 'tostada con tomate', 'tostada de pan integral con tomate', 'tomate rallado'],
  CHO: ['pan de molde integral'],
  LACTEO: ['leche de avena', 'leche de almendra', 'leche de soja', 'bebida de avena'],
  PESCADO: []
};

// ── Diccionario editable: base + palabras añadidas − palabras quitadas (Ajustes → Diccionario) ──
let customDict = { add: {}, remove: {} };
let effectiveDict = DICTIONARY;

/** custom = { add: { VERDURA: ['kale'] }, remove: { LACTEO: ['cortado'] } } */
function setCustomDictionary(custom) {
  customDict = { add: {}, remove: {}, ...(custom || {}) };
  effectiveDict = {};
  for (const g of Object.keys(DICTIONARY)) {
    const removed = new Set((customDict.remove[g] || []).map(normText));
    const base = DICTIONARY[g].filter(w => !removed.has(normText(w)));
    const added = (customDict.add[g] || []).filter(w => !base.some(b => normText(b) === normText(w)));
    effectiveDict[g] = [...base, ...added];
  }
}

/** Palabras de un grupo para mostrarlas: [{word, custom}] */
function dictionaryWords(g) {
  const added = new Set((customDict.add[g] || []).map(w => normText(w)));
  return (effectiveDict[g] || []).map(w => ({ word: w.trim(), custom: added.has(normText(w)) }));
}

const normText = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/\s+/g, ' ').trim();
const pieceKey = s => normText(s).replace(/[.,;:]+$/, '').replace(/^(?:(?:y|e|con|1|un|una)\s+)+(?=\D)/, '').trim();

function wordMatch(text, word) {
  // Prefijo de palabra: "lenteja" encuentra "lentejas", pero "pera" no encuentra "esperar".
  // Si la palabra del diccionario acaba en espacio, tiene que ser la palabra entera ("pan " ≠ "panceta").
  const exact = word.endsWith(' ');
  const w = normText(word);
  let i = text.indexOf(w);
  while (i !== -1) {
    const before = i === 0 || /[^a-z0-9]/.test(text[i - 1]);
    const after = !exact || i + w.length >= text.length || /[^a-z0-9]/.test(text[i + w.length]);
    if (before && after) return true;
    i = text.indexOf(w, i + 1);
  }
  return false;
}

/** Grupos de un trozo de texto (sin tener en cuenta correcciones). */
function classifyByDictionary(text) {
  let t = ' ' + normText(text) + ' ';
  const found = new Set();
  for (const g of Object.keys(effectiveDict)) {
    let tt = t;
    for (const ex of DICT_EXCLUDE[g] || []) tt = tt.split(normText(ex)).join(' ');
    if (effectiveDict[g].some(w => wordMatch(tt.trim(), w))) found.add(g);
  }
  // "pan con tomate" no cuenta como ración de verdura; el resto de tomate sí.
  return [...found];
}

/** Separa una línea del Sheet en trozos clasificables. */
function splitFoodPieces(line) {
  return String(line || '')
    .replace(/^\s*\d{1,2}[:.]?\d{2}\b/, '')
    .replace(/\b(bebidas?|suplementos?)\s*:[^.]*/gi, '')          // bebida y suplementos no cuentan
    .split(/[.,;\n()]|\s+y\s+(?=\S)/)
    .map(s => s.trim())
    .filter(s => s && !/^en (casa|la oficina|el trabajo|restaurante|un restaurante)/i.test(s));
}

/**
 * Grupos de una comida (texto de una franja). overrides: {clave: [grupos]} con las
 * correcciones del usuario, que mandan sobre el diccionario.
 * Devuelve { groups: [...], pieces: [{text, key, groups, corrected}] }
 */
function classifyMeal(text, overrides) {
  overrides = overrides || {};
  const pieces = [];
  const groups = new Set();
  // Primero se comprueba si la línea entera o la frase tiene una corrección.
  for (const line of String(text || '').split('\n')) {
    for (const piece of splitFoodPieces(line)) {
      const key = pieceKey(piece);
      if (!key) continue;
      const corrected = Object.prototype.hasOwnProperty.call(overrides, key);
      const g = corrected ? overrides[key] : classifyByDictionary(piece);
      g.forEach(x => groups.add(x));
      pieces.push({ text: piece, key, groups: g, corrected });
    }
  }
  return { groups: [...groups], pieces };
}

// ───────────────────────── Esquema del Sheet ─────────────────────────

const SCHEME_ROWS = [
  [/^DESAYUNO/, 'DES'], [/^MM ?1/, 'MM1'], [/^MM ?2/, 'MM2'], [/^MEDIA MANANA/, 'MM1'],
  [/^COMIDA/, 'COM'], [/^ALMUERZO/, 'COM'], [/^MERIENDA/, 'MER'],
  [/^CENA/, 'CEN'], [/^POST/, 'DE'], [/^PRE/, 'AE'], [/^ANTES/, 'AE'], [/^DURANTE/, 'DU']
];
const WEEKDAYS_UP = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
const TOKEN_GROUP = [
  [/^LACTEO/, 'LACTEO'], [/^FRUTA/, 'FRUTA'], [/^CHO/, 'CHO'], [/^FS\b/, 'FS'], [/^FRUTOS SECOS/, 'FS'],
  [/^VERDURA/, 'VERDURA'], [/^PESCADO/, 'PESCADO'], [/^LEGUMBRE/, 'LEGUMBRE'], [/^CARNE\b/, 'CARNE'], [/^HUEVO/, 'HUEVO'],
  [/^HC\b/, 'CHO'], [/^HIDRATOS/, 'CHO'], [/^AVENA/, 'CHO']
];
// Si un trozo no empieza por un grupo ("Smoothie: un par de dátiles o un plátano…"), se busca fruta dentro.
const FRUIT_IN_TEXT_RE = /\b(FRUTA|PLATANO|MANGO|DATIL)/;

/**
 * values: la pestaña "ESQUEMA DE MENÚ IDEAL" como tabla (filas × columnas).
 * Devuelve days[0..6] (lunes..domingo) = { training: texto, slots: { DES: {groups:[{g, note}], training:bool, libre:bool}, … } }
 */
function parseScheme(values) {
  const up = v => normText(v).toUpperCase();
  let headerRow = -1;
  const colOf = {};
  for (let r = 0; r < values.length && headerRow < 0; r++) {
    values[r].forEach((v, c) => { const i = WEEKDAYS_UP.indexOf(up(v)); if (i >= 0) colOf[i] = c; });
    if (Object.keys(colOf).length >= 5) headerRow = r;
  }
  if (headerRow < 0) return null;
  const days = WEEKDAYS_UP.map((_, d) => ({
    training: headerRow > 0 ? String(values[headerRow - 1][colOf[d]] || '').trim() : '',
    slots: {}
  }));
  for (let r = headerRow + 1; r < values.length; r++) {
    const label = up(values[r][0]);
    const rule = SCHEME_ROWS.find(([re]) => re.test(label));
    if (!rule) continue;
    const rowSlot = rule[1];
    days.forEach((day, d) => {
      let cell = String(values[r][colOf[d]] || '').trim();
      if (!cell) return;
      // En la fila de media mañana, los días de entreno por la mañana la celda es el post-entreno.
      // Palabras partidas en dos líneas dentro de la celda ("Frutos\nsecos").
      cell = cell.replace(/frutos\s*\n\s*secos/gi, 'Frutos secos');
      let slot = rowSlot;
      if (/^POST/.test(up(cell))) { slot = 'DE'; cell = cell.replace(/^[^:+]*?(entreno)\s*(\([^)]*\))?\s*:?\s*/i, ''); }
      const isPost = slot === 'DE';
      if (up(cell) === 'DURANTE') {            // "DURANTE" en MM2 el finde: comer durante el entreno
        day.slots.DU = { groups: [], training: true, libre: false, during: true };
        return;
      }
      // "**" = a elegir: no exige nada más (en la comida del sábado: verdura + CHO + lo que quieras)
      let libre = false;
      const groups = [];
      const has = g => groups.some(x => x.g === g);
      // "Elegir proteína no cárnica (tofu, soja…)" puede ocupar varias líneas: se mira la celda entera.
      const nonMeat = /PROTEINA NO CARNICA/.test(up(cell).replace(/\s+/g, ' '));
      if (nonMeat) groups.push({ g: 'PROT_NC', note: '' });
      cell.split(/\n|\+/).map(s => s.trim().replace(/^[^\p{L}\d*]+/u, '')).filter(Boolean).forEach(tok => {
        if (/^\*+$/.test(tok)) { libre = true; return; }
        // "2*HC INTEGRAL" = doble ración: se pide igual (la cantidad no se puede comprobar), con nota.
        const times = tok.match(/^(\d+)\s*\*\s*/);
        if (times) tok = tok.slice(times[0].length);
        const t = up(tok);
        if (nonMeat && /PROTEINA|CARNICA|TOFU|SOJA|QUESO|MARISCO/.test(t)) return;
        const m = TOKEN_GROUP.find(([re]) => re.test(t));
        const g = m ? m[1] : FRUIT_IN_TEXT_RE.test(t) ? 'FRUTA' : null;
        if (!g || has(g)) return;
        const note = (m ? tok.slice(t.match(m[0])[0].length) : '').replace(/\s*\(.*$/s, '').trim().toLowerCase();
        groups.push({ g, note: (times ? `×${times[1]} ` : '') + note });
      });
      const prev = day.slots[slot];
      if (prev) { prev.groups.push(...groups); prev.libre = prev.libre || libre; }
      else day.slots[slot] = { groups, training: isPost, libre };
    });
  }
  // Nota "BICI: llevar 250 ml isotónico y 1 guayaba a la hora": los días de bici se pide el "durante".
  for (const row of values) for (const v of row) {
    const m = String(v || '').trim().match(/^bici\s*:\s*(.+)$/is);
    if (m) days.forEach(day => { day.bikeNote = m[1].replace(/\s+/g, ' ').trim(); });
  }
  return days;
}

const BIKE_RE = /\b(bici|bicicleta|ciclismo|btt|mtb|gravel|rodillo|carretera)\b/i;

// ───────────────────────── Cumplimiento ─────────────────────────

const FOOD_SLOT_KEYS = ['DES', 'MM1', 'MM2', 'COM', 'MER', 'AE', 'DU', 'DE', 'CEN'];
// Grupos que rotan por días: si un día falla, se recupera otro día de la semana.
// El resto (fruta, verdura, lácteo, CHO, frutos secos) se cumple cada día y no se arrastra.
const WEEKLY_GROUPS = ['PESCADO', 'LEGUMBRE', 'CARNE', 'HUEVO'];
const weekdayIndex = iso => (new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)).getDay() + 6) % 7;

/** Lunes de la semana de una fecha. */
function mondayOf(iso) {
  const d = new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  d.setDate(d.getDate() - weekdayIndex(iso));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Un día: qué tocaba (target por grupo), qué hubo (actual por grupo) y detalle por franja.
 * slots: contenido de las franjas del día. trained: ¿hubo Entreno o Gym?
 * Cada grupo cuenta como mucho 1 por franja (una ración por comida).
 */
function evaluateDay(schemeDay, slots, overrides, trained) {
  const target = {};
  const actual = {};
  const meals = {};
  const expectedSlots = {};
  if (schemeDay) {
    for (const [slot, s] of Object.entries(schemeDay.slots)) {
      if (s.training && !trained) continue;
      expectedSlots[slot] = { groups: s.groups, training: s.training, during: !!s.during, libre: s.libre };
      s.groups.forEach(({ g }) => { target[g] = (target[g] || 0) + 1; });
    }
    if (schemeDay.bikeNote && !expectedSlots.DU && BIKE_RE.test(slots.ENT || '')) {
      expectedSlots.DU = { groups: [], training: true, during: true, libre: false, note: schemeDay.bikeNote };
    }
  }
  for (const slot of FOOD_SLOT_KEYS) {
    const text = slots[slot] || '';
    if (!text.trim()) continue;
    const c0 = classifyMeal(text, overrides);
    // La proteína no cárnica solo se cuenta los días que el esquema la pide.
    const c = target.PROT_NC ? { ...c0, groups: withDerived(c0.groups, text) } : c0;
    meals[slot] = c;
    c.groups.forEach(g => { actual[g] = (actual[g] || 0) + 1; });
  }
  return { target, actual, meals, expectedSlots, trained };
}

/**
 * Semana: days = [{date, slots}] de lunes a domingo; today = fecha de hoy (ISO).
 * Los días futuros no cuentan como fallo, pero sí su objetivo (para saber lo que queda).
 * pending[g] = lo que debería llevar hasta ayer − lo que lleva hasta ayer (si > 0):
 * es lo que hay que recuperar otro día de la semana.
 */
function evaluateWeek(scheme, days, overrides, today) {
  const out = { days: [], target: {}, actual: {}, pending: {}, targetToDate: {}, actualToDate: {} };
  for (const day of days) {
    const wd = weekdayIndex(day.date);
    const schemeDay = scheme ? scheme[wd] : null;
    const trained = !!((day.slots.ENT || '').trim() || (day.slots.GYM || '').trim());
    const ev = evaluateDay(schemeDay, day.slots, overrides, trained);
    ev.date = day.date;
    ev.status = day.date > today ? 'future' : day.date === today ? 'today' : 'past';
    ev.schemeTraining = schemeDay ? schemeDay.training : '';
    out.days.push(ev);
    const add = (obj, src) => Object.entries(src).forEach(([g, n]) => { obj[g] = (obj[g] || 0) + n; });
    add(out.target, ev.target);
    if (ev.status !== 'future') add(out.actual, ev.actual);
    if (ev.status === 'past') { add(out.targetToDate, ev.target); add(out.actualToDate, ev.actual); }
  }
  for (const g of Object.keys(out.targetToDate).filter(x => WEEKLY_GROUPS.includes(x))) {
    const miss = out.targetToDate[g] - (out.actualToDate[g] || 0);
    if (miss > 0) out.pending[g] = miss;
  }
  return out;
}

/**
 * Qué sugerir al registrar una franja: lo que pide el esquema para esa comida y
 * lo pendiente de días anteriores de la semana (sin repetir lo ya tomado hoy).
 * Devuelve [{g, reason: 'scheme'|'pending', note, count}]
 */
function suggestGroups(week, date, slot) {
  const day = week && week.days.find(d => d.date === date);
  if (!day) return [];
  const already = new Set((day.meals[slot] && day.meals[slot].groups) || []);
  const out = [];
  const exp = day.expectedSlots[slot];
  if (exp) {
    exp.groups.forEach(({ g, note }) => { if (!already.has(g)) out.push({ g, reason: 'scheme', note }); });
  }
  // Lo pendiente solo en comidas principales (comida y cena), donde cabe recuperar pescado, legumbre…
  if (['COM', 'CEN'].includes(slot)) {
    for (const [g, n] of Object.entries(week.pending)) {
      const todayLeft = Math.max(0, (day.target[g] || 0) - (day.actual[g] || 0));
      // Si hoy ya tocaba ese grupo en otra comida, la deuda sigue; se sugiere igualmente.
      if (!out.some(x => x.g === g) && !already.has(g)) out.push({ g, reason: 'pending', count: n, todayLeft });
    }
  }
  return out;
}

// ───────────────────────── Progreso ─────────────────────────

/** Filas de la pantalla Progreso. En desayuno, comida y cena también cuenta el plato Harvard. */
const PROGRESS_ROWS = [
  { key: 'DES', label: 'Desayuno', harvard: true },
  { key: 'MM1', label: 'M. mañana' },
  { key: 'COM', label: 'Comida', harvard: true },
  { key: 'MER', label: 'Merienda' },
  { key: 'CEN', label: 'Cena', harvard: true },
  { key: 'DE', label: 'Post-entreno' },
  { key: 'ENT', label: 'Entreno' }
];
const levelOf = s => (s >= 0.85 ? 'good' : s >= 0.6 ? 'mid' : 'bad');

// Cosas no sanas: si aparecen en una comida, esa comida sale en rojo.
// [etiqueta, expresión sobre el texto sin acentos y en minúsculas]
const UNHEALTHY = [
  ['patatas de bolsa', /\b(patatas? (de bolsa|chips?)|chips|ruffles|lays|pringles|snacks? salad)/],
  ['nachos', /\b(nachos|doritos|totopos?)\b/],
  ['refresco', /\b(coca ?-?cola|cocacola|fanta|sprite|7 ?up|refrescos?|nestea|aquarius|tonica|red ?bull|monster|pepsi)\b/],
  ['bollería', /\b(bollos?|bollitos?|bolleria|croissants?|cruasan|napolitanas?|donuts?|magdalenas?|sobaos?|ensaimadas?|palmeras?|berlinas?|muffins?|brownies?|cookies?|churros?|porras?)\b/],
  ['tarta', /\b(tartas?|pasteles?|pastelitos?|bizcochos?|cheesecake)\b/],
  ['galletas', /\b(galletas?|oreos?)\b/],
  ['chocolate', /\b(chocolates?|nutella|bombon(es)?|kit ?kat|cola ?cao|colacao|nesquik)\b/],
  ['helado', /\b(helados?)\b/],
  ['fritos', /\b(patatas? fritas?|fritos?|fritas?|rebozad[oa]s?|empanad[oa]s?|a la romana|croquetas?|tempura|nuggets?|fingers?|san jacobos?)\b/],
  ['comida rápida', /\b(pizzas?|hamburguesas?|kebabs?|burger|perritos? calientes?|hot ?dogs?)\b/],
  ['embutido', /\b(chorizos?|salchich\w*|salami|fuet|bacon|beicon|morcillas?|mortadela|sobrasada|longanizas?|butifarras?|frankfurt\w*)\b/],
  ['alcohol', /\b(cervezas?|cañas?|vinos?|tinto de verano|sangria|copas?|cubatas?|gin ?tonic|gin|ron|whisky|vermut|vermouth|cava|sidra|champan)\b/],
  ['zumo', /\b(zumos?)\b/],
  ['azúcar', /\b(azucar|mermeladas?|miel|chuches?|gominolas?|caramelos?|sirope)\b/]
];
// Lo que anula la penalización en ese trozo: "sin azúcar", "zero", "0,0", "sin alcohol", "tomate frito"…
const UNHEALTHY_OK = /\b(sin azucar|sin azucares|0 ?% azucar|zero|cero|light|0[.,]0|sin alcohol|tomate frito|(cervezas?|tinto de verano|vino) (0|sin|tostada 0))\b/;

/** Cosas no sanas de un texto (comida y bebida): ['refresco', 'bollería'…]. */
function unhealthyItems(text) {
  const found = [];
  String(text || '').replace(/^\s*\d{1,2}[:.]\d{2}\s*/gm, '').split(/[.,;\n()]|\s+y\s+|\s+con\s+/).forEach(piece => {
    const t = normText(piece).toLowerCase();
    if (!t.trim() || UNHEALTHY_OK.test(t)) return;
    UNHEALTHY.forEach(([label, re]) => { if (re.test(t) && !found.includes(label)) found.push(label); });
  });
  return found;
}

/**
 * Nota de un día. ev = evaluateDay(...); slots = celdas del día; status = past|today|future.
 * harvardFn(texto) → 0..1: parte del plato Harvard básico (verdura, proteína, integral) que cumple.
 * - Desayuno, comida y cena: el plato Harvard es la base (completo = bien); el menú ideal suma
 *   (hasta medio punto) para llegar a bien aunque el Harvard no esté completo.
 * - Media mañana, merienda y post-entreno: si es sano, bien; el menú ideal suma.
 * - Algo no sano (refresco, bollería, fritos, embutido, alcohol…): esa comida en rojo.
 * - Comida que tocaba y no está registrada: en rojo si el día ya pasó; pendiente si es hoy.
 * - Entreno: bien si hay entreno o gym; si no, neutro (no penaliza).
 * Devuelve { rows: {DES: {level, score, …}}, day: {level, score} }; level = good|mid|bad|todo|none.
 */
function scoreDay(ev, slots, status, harvardFn) {
  const rows = {};
  const scores = [];
  for (const row of PROGRESS_ROWS) {
    if (row.key === 'ENT') {
      const t = [slots.ENT, slots.GYM].map(x => String(x || '').trim()).filter(Boolean).join(' · ');
      rows.ENT = { level: t ? 'good' : 'none', text: t };
      continue;
    }
    const text = String(slots[row.key] || '').trim();
    const exp = ev.expectedSlots[row.key];
    if (!text) {
      if (!exp) rows[row.key] = { level: 'none' };
      else if (status === 'past') { rows[row.key] = { level: 'bad', score: 0, missing: true }; scores.push(0); }
      else rows[row.key] = { level: 'todo' };
      continue;
    }
    const want = exp ? [...new Set(exp.groups.map(x => x.g))] : [];
    const have = new Set((ev.meals[row.key] && ev.meals[row.key].groups) || []);
    const menu = want.length ? want.filter(g => have.has(g)).length / want.length : 0;
    // Post-entreno: la nutricionista pide HC simple si ha habido series (crema de arroz con miel).
    const bad = unhealthyItems(text).filter(x => !(row.key === 'DE' && x === 'azúcar'));
    let score;
    let harvard = null;
    if (row.harvard && harvardFn) {
      harvard = harvardFn(text);
      score = Math.min(1, harvard + 0.5 * menu);
    } else {
      // Tentempié: sano (algún grupo reconocido) = bien; si no reconozco nada, regular.
      score = Math.min(1, (have.size ? 0.85 : 0.6) + 0.15 * menu);
    }
    if (bad.length) score = Math.min(score, 0.2);
    rows[row.key] = { level: levelOf(score), score, menu: want.length ? menu : null, harvard, unhealthy: bad, missingGroups: want.filter(g => !have.has(g)) };
    scores.push(score);
  }
  const day = scores.length
    ? { score: scores.reduce((a, b) => a + b, 0) / scores.length }
    : { score: null };
  day.level = day.score == null ? 'none' : levelOf(day.score);
  return { rows, day };
}

// ── Colores cambiados a mano ──
// Nota que se usa para la media del día cuando el color se ha puesto a mano.
const LEVEL_SCORE = { good: 1, mid: 0.7, bad: 0.2 };

/** El plato de una celda, para recordar su color: sin hora, lugar, bebida ni suplementos. */
function dishKey(text) {
  return normText(String(text || '').split('\n')[0]
    .replace(/^\s*\d{1,2}[:.]\d{2}\s*/, '')
    .replace(/\b(bebidas?|suplementos?)\s*:[^.]*/gi, '')
    .replace(/^\s*en (casa|la oficina|el trabajo|un restaurante|restaurante|casa de [^.,]+)\s*[.,]?\s*/i, ''))
    .toLowerCase().replace(/[.\s]+$/, '').replace(/\s+/g, ' ').trim();
}

/** Regla de plato que se aplica a un texto (si hay varias, la de peor color). */
function dishRuleFor(text, dishLevels) {
  const t = ' ' + normText(text).toLowerCase().replace(/\s+/g, ' ') + ' ';
  const order = { bad: 0, mid: 1, good: 2 };
  let best = null;
  for (const [k, level] of Object.entries(dishLevels || {})) {
    if (k && t.includes(k) && (!best || order[level] < order[best.level])) best = { dish: k, level };
  }
  return best;
}

/**
 * Aplica lo cambiado a mano a la nota de un día (scoreDay). Manda el color del día y la comida
 * ("2026-11-18|CEN": "mid" o "none" para que no cuente); si no, la regla del plato.
 */
function applyLevelOverrides(sc, slots, date, dayLevels, dishLevels) {
  for (const [key, r] of Object.entries(sc.rows)) {
    if (key === 'ENT') continue;
    const manual = dayLevels && dayLevels[`${date}|${key}`];
    const text = String(slots[key] || '').trim();
    const rule = !manual && text ? dishRuleFor(text, dishLevels) : null;
    const level = manual || (rule && rule.level);
    if (!level) continue;
    r.auto = r.level;
    r.manual = manual ? 'day' : 'dish';
    if (rule) r.dish = rule.dish;
    r.level = level;
    r.score = level === 'none' ? null : LEVEL_SCORE[level];
  }
  const scores = Object.entries(sc.rows).filter(([k, r]) => k !== 'ENT' && r.score != null).map(([, r]) => r.score);
  sc.day = scores.length ? { score: scores.reduce((a, b) => a + b, 0) / scores.length } : { score: null };
  sc.day.level = sc.day.score == null ? 'none' : levelOf(sc.day.score);
  return sc;
}

// ───────────────────────── ¿Qué como? ─────────────────────────

/**
 * Propone comidas completas con platos de tu histórico.
 * needs: [{g, weight}] (lo pendiente de la semana pesa más)
 * candidates: [{text, groups, combo}] en orden de preferencia (lo que más comes primero)
 * Cada propuesta empieza por un plato distinto y se completa con lo que cubra lo que falta.
 * Devuelve [{parts: [texto], covers: [grupo], missing: [grupo]}]
 */
const PROTEINS = ['PESCADO', 'CARNE', 'HUEVO', 'LEGUMBRE', 'PROT_NC'];

// Indicaciones de la nutricionista para las propuestas (noviembre 2026).
const NUTRI = {
  nuts: /\b(nuez|nueces|avellanas?|almendras?)\b/,          // frutos secos preferidos
  banana: /\b(platanos?|bananas?)\b/,                       // plátano: solo días de entreno
  blueFish: /\b(salmon|boquerone?s?|sardin\w*)\b/,          // pescado azul: salmón, boquerones, sardinillas
  whiteFish: /\b(merluza|bacalao|rape|lubina|dorada|lenguado|gallo|pescadilla|rodaballo|besugo|panga|perca|abadejo|corvina)\b/,
  dinnerProteins: ['HUEVO', 'PESCADO'],                      // cenas: alternar huevo y pescado
  tubers: /\b(patatas?|boniatos?|batatas?|yuca|tuberculos?|vichyssoise)\b/,   // por la noche, mejor tubérculos que HC integral
  defaults: ['Nueces', 'Almendras', 'Avellanas', 'Salmón a la plancha', 'Boquerones', 'Sardinillas', 'Merluza a la plancha', 'Patata cocida', 'Boniato asado'],
  // Cenas que recomienda (diciembre 2026). Llevan su propio hidrato (patata o pan integral).
  dinnerIdeas: ['Ensalada de pimiento rojo con patata y boquerones', 'Ensalada de pimiento rojo con patata y sardinillas',
    'Crema de verduras con 2 huevos duros y pan integral'],
  dinnerAvoid: /\b(yogur\w*|avena)\b/,                    // en la cena, nada de yogur con avena
  bikeDuring: { food: '1 guayaba', drinks: 'bebida isotónica, agua', note: 'por cada hora de bici' },
  // Productos de Mercadona recomendados, por comida en la que encajan.
  products: [
    ['Biscotes 100% integrales', 'DES'], ['Pan 100% integral', 'DES COM'], ['Panecillo 100% integral', 'DES COM'],
    ['Weetabix', 'DES'], ['Copos de espelta', 'DES'], ['Avena crunchy', 'DES'],
    ['Tortitas de legumbres', 'MM1 MER'], ['Mixbeans de edamame y soja', 'MM1 MER'],
    ['Vasito de arroz integral', 'COM'], ['Vasito de quinoa integral', 'COM'], ['Noodles de arroz', 'COM'], ['Pasta de avena y maíz', 'COM'],
    ['Verdura micro 3 vegetales', 'COM CEN'], ['Menestra de verduras', 'COM CEN'],
    ['Mix jardinera de verduras', 'COM CEN'], ['Mix paisana de verduras', 'COM CEN'], ['Mix juliana de verduras', 'COM CEN'],
    ['Crema de verduras', 'CEN'], ['Crema de calabaza y zanahoria', 'CEN'], ['Crema de espárragos', 'CEN'], ['Vichyssoise', 'CEN'],
    ['Patata micro', 'COM CEN'], ['Batata micro', 'COM CEN'], ['Puré de patata', 'CEN'],
    ['Taquitos de salmón ahumado', 'COM CEN'], ['Atún al natural', 'COM CEN']
  ]
};

/** Productos recomendados para una comida. */
const productsFor = slot => NUTRI.products.filter(([, slots]) => slots.split(' ').includes(slot)).map(([t]) => t);

/**
 * Ajusta los candidatos de una comida a las indicaciones de la nutricionista.
 * ctx: { slot, trainingDay, fishNote ('azul'|'blanco'|''), dinnerPrefer ('HUEVO'|'PESCADO'|null), needed: Set de grupos,
 *        micro: {pre, pro} lo que falta de microbiota }
 * Devuelve los candidatos sin los que no tocan y con `bonus` para los preferidos.
 */
function applyNutriPrefs(cands, ctx) {
  return cands.map(c => {
    const t = normText(c.text);
    let bonus = c.product ? 0.4 : 0;   // productos recomendados de Mercadona: que salgan en alguna idea
    if (c.groups.includes('FS')) bonus += NUTRI.nuts.test(t) ? 1 : -0.3;
    if (c.groups.includes('FRUTA') && NUTRI.banana.test(t)) {
      if (!ctx.trainingDay) return null;
      bonus += 0.8;
    }
    if (c.groups.includes('PESCADO')) {
      if (ctx.fishNote === 'azul') bonus += NUTRI.blueFish.test(t) ? 1 : NUTRI.whiteFish.test(t) ? -0.8 : -0.3;
      if (ctx.fishNote === 'blanco') bonus += NUTRI.whiteFish.test(t) ? 1 : NUTRI.blueFish.test(t) ? -0.8 : -0.3;
    }
    if (ctx.slot === 'CEN') {
      if (NUTRI.dinnerAvoid.test(t)) return null;
      const idea = NUTRI.dinnerIdeas.some(x => normText(x) === t);
      // En la cena, solo la proteína que pide el menú ideal (huevo o pescado, alternando; carne si la pide).
      // Si no pide ninguna, huevo o pescado.
      const neededProt = PROTEINS.filter(g => g !== 'PROT_NC' && ctx.needed && ctx.needed.has(g));
      const allowed = neededProt.length ? neededProt : NUTRI.dinnerProteins;
      if (c.groups.some(g => PROTEINS.includes(g) && g !== 'PROT_NC' && !allowed.includes(g))) return null;
      if (ctx.dinnerPrefer && c.groups.includes(ctx.dinnerPrefer)) bonus += 0.7;
      // Por la noche, hidratos de tubérculos (patata, boniato…), no cereal; siempre hay alguno en NUTRI.defaults.
      // Las cenas recomendadas valen tal cual (la crema lleva pan integral) y van primero.
      if (idea) bonus += 1.5;
      else if (c.groups.includes('CHO')) { if (!NUTRI.tubers.test(t)) return null; bonus += 0.5; }
    }
    if (ctx.micro) bonus += microBonus(c.text, ctx.micro);
    return { ...c, bonus };
  }).filter(Boolean);
}

function proposeMeals(needs, candidates, count = 5, maxParts = 4) {
  const W = Object.fromEntries(needs.map(n => [n.g, n.weight || 1]));
  // Una comida lleva un solo plato de proteína: cuenta solo la que más pesa de las que trae.
  const gain = (groups, covered) => {
    const hasProtein = [...covered].some(g => PROTEINS.includes(g));
    let protein = 0;
    let rest = 0;
    groups.forEach(g => {
      if (!W[g] || covered.has(g)) return;
      if (PROTEINS.includes(g)) protein = Math.max(protein, W[g]);
      else rest += W[g];
    });
    return rest + (hasProtein ? 0 : protein);
  };
  const proteinsOf = groups => groups.filter(g => PROTEINS.includes(g));
  const extra = groups => groups.filter(g => !W[g]).length;   // grupos que no tocan
  const cands = candidates.map((c, i) => ({ ...c, i }));
  const proposals = [];
  const usedFirst = new Set();
  const seenSets = new Set();
  for (let v = 0; v < count * 3 && proposals.length < count; v++) {
    const first = cands
      .filter(c => !usedFirst.has(c.text))
      .map(c => { const g = gain(c.groups, new Set()); return { c, s: g + (g > 0 ? c.bonus || 0 : 0) + (c.combo ? 0.5 : 0) - 0.15 * extra(c.groups) - c.i * 0.002 }; })
      .filter(x => x.s >= 0.9)
      .sort((a, b) => b.s - a.s)[0];
    if (!first) break;
    usedFirst.add(first.c.text);
    const parts = [first.c];
    const covered = new Set(first.c.groups.filter(g => W[g]));
    while (parts.length < maxParts) {
      const hasProtein = parts.some(p => proteinsOf(p.groups).length);
      const next = cands
        .filter(c => !c.combo && !parts.includes(c) && !(hasProtein && proteinsOf(c.groups).length))
        .map(c => { const g = gain(c.groups, covered); return { c, s: g + (g > 0 ? c.bonus || 0 : 0) - 0.15 * extra(c.groups) - c.i * 0.002 }; })
        .filter(x => x.s >= 0.9)
        .sort((a, b) => b.s - a.s)[0];
      if (!next) break;
      parts.push(next.c);
      next.c.groups.forEach(g => { if (W[g]) covered.add(g); });
    }
    const sig = parts.map(p => p.text).sort().join('|');
    if (seenSets.has(sig)) continue;
    seenSets.add(sig);
    // Las proteínas que no caben en esta comida no faltan: quedan para otra (later).
    const gotProtein = [...covered].some(g => PROTEINS.includes(g));
    const notCovered = needs.map(n => n.g).filter(g => !covered.has(g));
    proposals.push({
      parts: parts.map(p => p.text),
      covers: [...covered],
      later: gotProtein ? notCovered.filter(g => PROTEINS.includes(g)) : [],
      missing: notCovered.filter(g => !(gotProtein && PROTEINS.includes(g)))
    });
  }
  return proposals;
}

// ───────────── Microbiota (documento de la nutricionista, diciembre 2026) ─────────────
// Prebióticos: fibra que fermentan las bacterias buenas. Probióticos: fermentados con bacterias vivas.
// Perjudican: ultraprocesados, edulcorantes, azúcares simples, frituras, carne roja y embutidos.
// Regex sobre texto sin acentos y en minúsculas.
const MICRO_PREBIOTICS = [
  { key: 'almidon', label: 'almidón resistente',
    re: /\b(ensalada (fria )?de (patata|arroz|lentejas?|garbanzos?|alubias?|pasta|quinoa)|ensaladilla|(patatas?|arroz|pasta|lentejas?|garbanzos?|alubias?) (cocid[oa]s? y )?(fri[oa]s?|enfriad[oa]s?)|del dia anterior|recalentad[oa]s?)\b/ },
  { key: 'fructanos', label: 'fructanos', re: /\b(ajos?|ajetes?|puerros?|esparragos?|trigueros?|cebollas?|cebolletas?|chalotas?|alcachofas?|guisantes?|cebada|trigo)\b/ },
  { key: 'gos', label: 'galactooligosacáridos (legumbre)', group: 'LEGUMBRE' },
  { key: 'betaglucanos', label: 'betaglucanos', re: /\b(arroz|paella|risotto|cebada|setas?|champinon\w*|shiitake|boletus|niscalos?|portobello)\b/ },
  { key: 'mucilagos', label: 'mucílagos', re: /\b(algas?|nori|wakame|kombu|lino|chia|sesamo|tahini|tahin)\b/ },
  { key: 'pectinas', label: 'pectinas', re: /\b(platanos?|melocoton\w*|kiwis?|naranjas?|peras?|zanahorias?|manzanas?|cerezas?)\b/ }
];
const MICRO_PROBIOTICS = [
  ['yogur', /\b(yogur\w*|yogurt\w*|skyr)\b/], ['kéfir', /\bkefir\b/],
  ['queso curado', /\b(queso (curado|viejo|anejo|semicurado)|parmesano|manchego)\b/], ['kombucha', /\bkombucha\b/],
  ['chucrut', /\b(chucrut|sauerkraut)\b/], ['kimchi', /\bkimchi\b/], ['tempeh', /\btempeh\b/],
  ['encurtidos', /\b(pepinillos?|encurtid\w*|aceitunas?|banderillas?|piparras?|cebollitas? en vinagre)\b/]
];
const MICRO_HARM = [
  ['carne roja', /\b(ternera|buey|vaca|vacuno|cerdo|cordero|entrecot|chuleton|chuletas?|carrillera|rabo de toro|secreto|presa iberica|magro|costillas?|lomo de cerdo|cochinillo)\b/],
  ['edulcorantes', /\b(sacarina|aspartamo|sucralosa|acesulfamo|edulcorante\w*|(coca ?cola|pepsi|fanta|sprite|refresco\w*|tonica|nestea|aquarius) (zero|light|sin azucar))\b/]
];
const MICRO_HARM_FROM_UNHEALTHY = ['patatas de bolsa', 'bollería', 'refresco', 'fritos', 'comida rápida', 'embutido', 'azúcar', 'helado', 'zumo'];
const MICRO_MAIN = ['COM', 'CEN'];

/** Prebióticos de un texto: [{key, label, words}] */
function microPrebiotics(text, overrides) {
  const t = ' ' + normText(text) + ' ';
  const out = [];
  for (const p of MICRO_PREBIOTICS) {
    if (p.group) {
      const pieces = classifyMeal(text, overrides).pieces.filter(x => x.groups.includes(p.group));
      if (pieces.length) out.push({ key: p.key, label: p.label, words: pieces.map(x => x.text.toLowerCase()) });
      continue;
    }
    const m = t.match(new RegExp(p.re.source, 'g'));
    if (m) out.push({ key: p.key, label: p.label, words: [...new Set(m.map(x => x.trim()))] });
  }
  return out;
}

const microProbiotics = text => MICRO_PROBIOTICS.filter(([, re]) => re.test(normText(text))).map(([l]) => l);

/** Lo que perjudica a la microbiota en un texto (sin duplicar). */
function microHarm(text) {
  const t = normText(text);
  const out = MICRO_HARM.filter(([, re]) => re.test(t)).map(([l]) => l);
  unhealthyItems(text).filter(x => MICRO_HARM_FROM_UNHEALTHY.includes(x)).forEach(x => { if (!out.includes(x)) out.push(x); });
  return out;
}

/**
 * Microbiota de un día. Objetivo: un probiótico en el día y algún prebiótico en comida y cena.
 * Devuelve { pro: [...], pre: {COM: [...], CEN: [...]}, harm: [...], missing: [...], level, score }
 */
function microbiotaDay(slots, status, overrides) {
  const food = FOOD_SLOT_KEYS.map(k => slots[k] || '').filter(x => x.trim());
  const pro = [...new Set(food.flatMap(microProbiotics))];
  const pre = {};
  MICRO_MAIN.forEach(k => { pre[k] = microPrebiotics(slots[k] || '', overrides); });
  const harm = [...new Set(food.flatMap(microHarm))];
  const missing = [];
  if (!pro.length) missing.push('probiótico');
  MICRO_MAIN.forEach(k => { if (!pre[k].length) missing.push(`prebiótico en la ${k === 'COM' ? 'comida' : 'cena'}`); });
  let level;
  if (!food.length) level = status === 'past' ? 'bad' : 'none';
  else if (!missing.length) level = harm.length ? 'mid' : 'good';
  else if (status === 'today') level = 'todo';
  else level = missing.length < 3 ? 'mid' : 'bad';
  const score = { good: 1, mid: 0.7, bad: 0.2 }[level];
  return { pro, pre, harm, missing, level, score: score == null ? null : score };
}

/** Bonus de microbiota para una propuesta: prebiótico o probiótico si faltan; carne roja, menos. */
function microBonus(text, want) {
  let b = 0;
  if (want.pre && microPrebiotics(text).length) b += 0.35;
  if (want.pro && microProbiotics(text).length) b += 0.45;
  if (MICRO_HARM[0][1].test(normText(text))) b -= 0.5;
  return b;
}

// ───────────── Pautas básicas (documento de la nutricionista) ─────────────
// El menú ideal manda. Las pautas son la base: si un día no cumple el menú ideal pero sí,
// más o menos, las pautas básicas, ese día está bien.
const PAUTAS_AVOID = [
  ['carnes grasas', /\b(cerdo|cordero|panceta|torreznos?|codillo|costillas? de cerdo|pato|perdiz|codorniz|faisan|jabali|venado|ciervo)\b/],
  ['salsas', /\b(mayonesa|ketchup|alioli|salsa (barbacoa|rosa|brava|tartara|cesar|carbonara|de queso)|bravas)\b/],
  ['precocinados', /\b(precocinad\w*|congelad[oa]s? de (pizza|lasana)|lasana congelada|pizza congelada|platos? preparad\w*|nuggets?|san jacobos?|fingers?)\b/]
];
const PAUTAS_DAILY = { veggiesFruit: 5, dairy: 2, meals: 4 };
const WHOLE_OR_POTATO_RE = /\b(integral(es)?|avena|quinoa|centeno|espelta|trigo sarraceno|mijo|bulgur|salvado|weetabix|patatas?|boniatos?|batatas?|cous ?cous|cuscus)\b/;

/** Cosas de la lista «a evitar» de las pautas: las no sanas de siempre más carnes grasas, salsas y precocinados. */
function pautasAvoid(text) {
  const t = normText(text);
  const out = unhealthyItems(text);
  PAUTAS_AVOID.forEach(([l, re]) => { if (re.test(t) && !out.includes(l)) out.push(l); });
  return out;
}

/**
 * Pautas básicas de un día: [{key, label, ok}] y ok global.
 * «Más o menos»: nada de la lista a evitar y como mucho un punto sin cumplir.
 */
function pautasDay(slots, overrides) {
  const food = FOOD_SLOT_KEYS.filter(k => String(slots[k] || '').trim());
  const pieces = food.flatMap(k => classifyMeal(slots[k], overrides).pieces);
  const count = g => pieces.filter(p => p.groups.includes(g)).length;
  const groupsOf = k => classifyMeal(slots[k] || '', overrides).groups;
  const allText = food.map(k => slots[k]).join('\n');
  const avoid = pautasAvoid(allText);
  const checks = [
    { key: 'ingestas', label: `Varias ingestas (${food.length})`, ok: food.length >= PAUTAS_DAILY.meals },
    { key: 'verdura', label: 'Verdura en comida y cena', ok: ['COM', 'CEN'].every(k => groupsOf(k).includes('VERDURA')) },
    { key: 'frutaVerdura', label: `Fruta y verdura: ${count('FRUTA') + count('VERDURA')} de 5`, ok: count('FRUTA') + count('VERDURA') >= PAUTAS_DAILY.veggiesFruit },
    { key: 'lacteos', label: `Lácteos: ${count('LACTEO')} de 2–3`, ok: count('LACTEO') >= PAUTAS_DAILY.dairy },
    { key: 'integral', label: 'Hidrato integral (o patata)', ok: food.some(k => groupsOf(k).includes('CHO') && WHOLE_OR_POTATO_RE.test(normText(slots[k]))) },
    { key: 'proteina', label: 'Proteína en comida y cena', ok: ['COM', 'CEN'].every(k => groupsOf(k).some(g => ['PESCADO', 'CARNE', 'HUEVO', 'LEGUMBRE'].includes(g))) }
  ];
  const fails = checks.filter(c => !c.ok).length;
  return { checks, avoid, ok: !!food.length && !avoid.length && fails <= 1 };
}

/**
 * El menú ideal manda, pero si el día no lo cumple y sí cumple, más o menos, las pautas básicas,
 * el día cuenta como bien (sin tocar las filas de cada comida).
 */
function applyPautas(sc, slots, overrides) {
  if (!sc.day || sc.day.score == null || sc.day.level === 'good') return sc;
  const p = pautasDay(slots, overrides);
  if (!p.ok) return sc;
  sc.day = { ...sc.day, menuScore: sc.day.score, score: Math.max(sc.day.score, 0.85), level: 'good', pautas: p };
  return sc;
}

/** Pautas de la semana (hasta hoy): raciones de legumbre, pescado, huevo y carne frente a la pauta. */
const PAUTAS_WEEK = [
  { g: 'LEGUMBRE', label: 'Legumbre', min: 3, max: 4 },
  { g: 'PESCADO', label: 'Pescado', min: 1, max: 4 },
  { g: 'HUEVO', label: 'Huevo', min: 4, max: null, unitWord: 'huevos' },
  { g: 'CARNE', label: 'Carne magra', min: 0, max: 3 }
];
function pautasWeek(daysSlots, overrides) {
  const n = {};
  daysSlots.forEach(slots => FOOD_SLOT_KEYS.forEach(k => {
    if (!String(slots[k] || '').trim()) return;
    classifyMeal(slots[k], overrides).groups.forEach(g => { n[g] = (n[g] || 0) + 1; });
  }));
  return PAUTAS_WEEK.map(p => ({ ...p, n: n[p.g] || 0, ok: (n[p.g] || 0) >= p.min && (p.max == null || (n[p.g] || 0) <= p.max) }));
}

// Mercurio (tabla de las pautas): moderado, 1–2 veces por semana; alto, como mucho 3 al mes.
// Una lata de atún tiene 0,46 ppm según el mismo documento: cuenta como alto.
const MERCURY = [
  { key: 'high', label: 'mercurio alto: como mucho 3 veces al mes', max: 1, re: /\b(atun|bonito|caballa|mero|emperador|pez espada|lucio|tiburon|cazon)\b/ },
  { key: 'mod', label: 'mercurio moderado: 1–2 veces por semana', max: 2, re: /\b(lubina|bacalao|rape|carpa|halibut|langosta)\b/ }
];
const mercuryOf = text => MERCURY.find(m => m.re.test(normText(text))) || null;

// ───────────── Ingredientes a evitar o limitar (lista de la nutricionista) ─────────────
// Cada grupo tiene palabras (sobre texto sin acentos y en minúsculas) y números E.
// bad = evitar; limit = limitar; info = solo aviso (no cambia el veredicto).
const INGREDIENT_GROUPS = [
  { key: 'azucar', label: 'Azúcares añadidos', level: 'bad', words: [
    [/\b(azucar(es)?( (blanco|moreno|invertido|de cana))?|sugar)\b/, 'azúcar'],
    [/\b(jarabes?|syrup)\b( de (glucosa|fructosa|maiz|glucosa y fructosa|glucosa-fructosa|agave|arroz))?/, 'jarabe'],
    [/\bsirope( de (maiz|agave|arce))?\b/, 'sirope'],
    [/\b(fructosa|dextrosa|maltosa|maltodextrina|melaza|dextrose|maltodextrin)\b/, null],
    [/\b(glucosa|glucose)\b/, 'glucosa'],
    [/\b(concentrado de zumos?|zumos? concentrados?)\b/, 'concentrado de zumo'],
    [/\bcaramelo\b/, 'caramelo'],
    [/\bnectar(es)?\b/, 'néctar']
  ] },
  { key: 'grasa', label: 'Grasas de mala calidad', level: 'limit', words: [
    [/\b(parcialmente )?hidrogenad[oa]s?\b|\bhydrogenated\b/, 'grasa hidrogenada', 'bad'],
    [/\bshortening\b/, 'shortening', 'bad'],
    [/\bmargarinas?\b/, 'margarina'],
    [/\baceites? (refinados? )?de (girasol|soja|soya|maiz|algodon|palma|palmiste|colza)\b|\b(sunflower|palm|soybean|rapeseed) oil\b/, null],
    [/\b(aceites?|grasas?) vegetal(es)?\b/, 'aceite o grasa vegetal sin especificar'],
    [/\bgrasas? de palma\b/, 'grasa de palma']
  ] },
  { key: 'harina', label: 'Harinas y almidones refinados', level: 'limit', words: [
    [/\b(harina|semola)( de trigo( duro| blando)?)?\b|\bwheat flour\b/, null, null, /integral|wholemeal|whole ?grain|garbanzo|lenteja|guisante|soja|almendra|avena|centeno integral|legumbre/],
    [/\balmidon(es)?( de (maiz|patata|trigo|arroz|tapioca))? modificados?\b|\bmodified starch\b/, 'almidón modificado'],
    [/\b(fecula|almidon) de (maiz|patata|tapioca|trigo|arroz)\b/, null]
  ] },
  { key: 'sabor', label: 'Potenciadores del sabor y aditivos', level: 'limit', words: [
    [/\bglutamato( monosodico)?\b|\bmonosodium glutamate\b/, 'glutamato', 'bad'],
    [/\bpotenciador(es)? del sabor\b/, 'potenciador del sabor', 'bad'],
    [/\bextracto de levadura\b|\byeast extract\b/, 'extracto de levadura'],
    [/\b(aromas?|saborizantes?) artificial(es)?\b|\bsaborizantes?\b|\bidentico al natural\b/, 'aroma o saborizante artificial'],
    [/\bcolorantes? artificial(es)?\b/, 'colorante artificial', 'bad']
  ] },
  { key: 'edulcorante', label: 'Edulcorantes', level: 'bad', words: [
    [/\b(aspartamo|aspartame|sucralosa|sucralose|acesulfamo( k| de potasio)?|acesulfame( k)?|sacarina|ciclamato|neotamo|neotame|eritritol|erythritol|xilitol|xylitol|lactitol|manitol|sorbitol|maltitol|isomalt|glucosidos de esteviol|estevia|stevia)\b/, null],
    [/\bedulcorantes?\b/, 'edulcorante']
  ] },
  { key: 'emulgente', label: 'Emulgentes y estabilizantes', level: 'limit', words: [
    [/\bcarboximetilcelulosa\b/, null],
    [/\bpolisorbato( 80)?\b/, null],
    [/\b(carragenanos?|carrageninas?|carrageenan)\b/, 'carragenanos'],
    [/\bmono ?y ?digliceridos\b/, 'mono y diglicéridos']
  ] },
  { key: 'lecitina', label: 'Lecitinas (solo si hay mucha)', level: 'info', words: [
    [/\blecitinas?\b|\blecithins?\b/, 'lecitina']
  ] },
  { key: 'carnico', label: 'Conservantes de procesados cárnicos', level: 'limit', words: [
    [/\b(nitritos?|nitratos?)( de (sodio|potasio))?\b|\bnitrite\b/, 'nitritos o nitratos', 'bad'],
    [/\b(poli|di|tri)?fosfatos?\b/, 'fosfatos'],
    [/\b(sulfitos?|metabisulfito|disulfito|anhidrido sulfuroso|bisulfito)\b/, 'sulfitos']
  ] }
];

/** Grupo de un aditivo E (número y letra), o null si no está en la lista. */
function additiveGroup(num, suffix = '') {
  const n = Number(num);
  if (n >= 100 && n <= 199) return { key: 'sabor', term: `E${n}${suffix} (colorante)`, level: 'bad' };
  if (n >= 620 && n <= 625) return { key: 'sabor', term: `E${n} (glutamato)`, level: 'bad' };
  if ([420, 421, 950, 951, 952, 953, 954, 955, 957, 959, 960, 961, 962, 964, 965, 966, 967, 968, 969].includes(n)) return { key: 'edulcorante', term: `E${n}${suffix}`, level: 'bad' };
  if ([407, 433, 466, 471].includes(n)) return { key: 'emulgente', term: `E${n}${suffix}`, level: 'limit' };
  if (n === 322) return { key: 'lecitina', term: 'E322', level: 'info' };
  if (n >= 249 && n <= 252) return { key: 'carnico', term: `E${n} (nitritos/nitratos)`, level: 'bad' };
  if ((n >= 338 && n <= 343) || (n >= 450 && n <= 452)) return { key: 'carnico', term: `E${n}${suffix} (fosfatos)`, level: 'limit' };
  if (n >= 220 && n <= 228) return { key: 'carnico', term: `E${n} (sulfitos)`, level: 'limit' };
  if (n >= 1404 && n <= 1452) return { key: 'harina', term: `E${n} (almidón modificado)`, level: 'limit' };
  return null;
}

/**
 * Revisa los ingredientes de un producto contra la lista de la nutricionista.
 * text: lista de ingredientes; additives: etiquetas de Open Food Facts (['en:e471', …]).
 * → { verdict: 'ok'|'warn'|'bad'|'unknown', hits: [{key, label, level, terms}] }
 */
function analyzeIngredients(text, additives = []) {
  const raw = String(text || '');
  if (!raw.trim() && !additives.length) return { verdict: 'unknown', hits: [] };
  const t = normText(raw)
    .replace(/\bsin azucar(es)? anadid[oa]s?\b|\bazucar(es)? (naturalmente )?presentes?( de forma natural)?( en [a-z ]+)?\b|\bcontiene azucar(es)? natural(es)?\b/g, ' ')
    .replace(/\bsin (gluten|lactosa|edulcorantes?|conservantes?|colorantes?|aceite de palma)\b/g, ' ');
  // Trozos de la lista (para "harina de trigo integral" no contar como refinada).
  const items = t.split(/[,;()\[\]:.]| y (?=harina|semola)/).map(s => s.trim()).filter(Boolean);
  const found = new Map();
  const add = (key, term, level) => {
    const g = INGREDIENT_GROUPS.find(x => x.key === key);
    if (!found.has(key)) found.set(key, { key, label: g.label, level: 'info', terms: [] });
    const h = found.get(key);
    if (!h.terms.includes(term)) h.terms.push(term);
    const rank = { info: 0, limit: 1, bad: 2 };
    if (rank[level] > rank[h.level]) h.level = level;
  };
  INGREDIENT_GROUPS.forEach(g => g.words.forEach(([re, name, level, unless]) => {
    items.forEach(item => {
      const m = item.match(re);
      if (!m || (unless && unless.test(item))) return;
      add(g.key, name || m[0], level || g.level);
    });
  }));
  // Números E, en el texto y en las etiquetas de Open Food Facts.
  const eNums = [...t.matchAll(/\be[\s-]?(\d{3,4})\s?([a-z])?\b/g)].map(m => [m[1], m[2] || ''])
    .concat(additives.map(a => String(a).match(/e(\d{3,4})([a-z])?/i)).filter(Boolean).map(m => [m[1], (m[2] || '').toLowerCase()]));
  eNums.forEach(([n, s]) => { const a = additiveGroup(n, s); if (a) add(a.key, a.term, a.level); });
  const hits = [...found.values()];
  const counted = hits.filter(h => h.level !== 'info');
  const verdict = counted.some(h => h.level === 'bad') || counted.length >= 3 ? 'bad' : counted.length ? 'warn' : 'ok';
  const order = { bad: 0, limit: 1, info: 2 };
  hits.sort((a, b) => order[a.level] - order[b.level]);
  return { verdict, hits, noText: !raw.trim() };
}

if (typeof module !== 'undefined') {
  module.exports = { GROUPS, WEEKLY_GROUPS, proposeMeals, setCustomDictionary, dictionaryWords, classifyMeal, classifyByDictionary, parseScheme, evaluateDay, evaluateWeek, suggestGroups, mondayOf, pieceKey, analyzeIngredients };
}
