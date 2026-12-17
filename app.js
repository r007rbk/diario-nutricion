'use strict';

// Cambia junto con ?v= en index.html y VERSION en sw.js.
const APP_VERSION = 27;
// Versión del script de Google que necesita esta app (solo cambia cuando cambia Code.gs).
const SCRIPT_REQUIRED = 10;

// Si algo falla, que se vea en pantalla en lugar de no hacer nada.
window.addEventListener('error', e => toast(`Error: ${e.message}`));
window.addEventListener('unhandledrejection', e => toast(`Error: ${e.reason && e.reason.message || e.reason}`));

// ───────────────────────── Definiciones ─────────────────────────

const SLOTS = [
  { key: 'GYM', label: 'Gym', icon: '🏋️', group: 'act', kind: 'gym' },
  { key: 'ENT', label: 'Entreno', icon: '🏃', group: 'act', kind: 'ent' },
  { key: 'BAS', label: 'Básico', icon: '🚶', group: 'act', kind: 'bas' },
  { key: 'DES', label: 'Desayuno', icon: '☕', group: 'meal', kind: 'food', harvard: true },
  { key: 'MM1', label: 'Media mañana 1', short: 'MM 1', icon: '🍎', group: 'meal', kind: 'food' },
  { key: 'MM2', label: 'Media mañana 2', short: 'MM 2', icon: '🥪', group: 'meal', kind: 'food' },
  { key: 'COM', label: 'Comida', icon: '🍽️', group: 'meal', kind: 'food', harvard: true },
  { key: 'MER', label: 'Merienda', icon: '🍌', group: 'meal', kind: 'food' },
  { key: 'CEN', label: 'Cena', icon: '🥗', group: 'meal', kind: 'food', harvard: true },
  { key: 'AE', label: 'Antes del deporte', short: 'Antes', icon: '⏱️', group: 'sport', kind: 'food' },
  { key: 'DU', label: 'Durante el deporte', short: 'Durante', icon: '💧', group: 'sport', kind: 'food' },
  { key: 'DE', label: 'Después del deporte', short: 'Después', icon: '🥛', group: 'sport', kind: 'food' },
  { key: 'COMENT', label: 'Comentario', icon: '📝', group: 'other', kind: 'note' }
];
const SLOT = Object.fromEntries(SLOTS.map(s => [s.key, s]));

const HARVARD = [
  { key: 'verdura', label: 'Verdura/fruta' },
  { key: 'proteína', label: 'Proteína' },
  { key: 'integral', label: 'Cereal integral' },
  { key: 'aceite', label: 'Aceite de oliva' },
  { key: 'agua', label: 'Agua / sin azúcar' }
];

// Valoración automática del plato Harvard a partir de lo escrito (sin acentos, minúsculas).
const HARVARD_PROTEIN = ['PESCADO', 'LEGUMBRE', 'CARNE', 'HUEVO', 'FS'];
const WHOLE_RE = /\b(integral(es)?|avena|quinoa|centeno|espelta|trigo sarraceno|mijo|bulgur|salvado|weetabix)\b/;
const OIL_RE = /\b(aceite|aove|oliva|alinad[ao]s?|alino)\b/;
const SUGARY_RE = /\b(coca ?-?cola|fanta|refresco|zumo|batido|nestea|aquarius|tonica|red ?bull|monster|vino|cerveza|vermut|cava|sidra|copa|cubata|gin|ron|whisky|colacao|cola cao)\b/;
const SUGAR_FREE_RE = /\b(zero|light|sin azucar|sin alcohol|0[.,]0|0)\b/;

/** Qué cumple lo escrito: { verdura: true, …, tips: [...] }. Las cantidades no se pueden comprobar. */
function harvardAuto(foodText, drinksText) {
  const food = keyOf(foodText);
  const groups = classifyMeal(clean(foodText), state.overrides).groups;
  const drinks = listOf(drinksText).map(keyOf);
  const sugary = drinks.filter(d => SUGARY_RE.test(d) && !SUGAR_FREE_RE.test(d));
  const r = {
    verdura: groups.includes('VERDURA') || groups.includes('FRUTA'),
    'proteína': HARVARD_PROTEIN.some(g => groups.includes(g)),
    integral: groups.includes('CHO') && WHOLE_RE.test(food),
    aceite: OIL_RE.test(food),
    agua: drinks.length > 0 && !sugary.length
  };
  r.tips = {
    verdura: 'añade verdura o fruta (la mitad del plato)',
    'proteína': 'añade proteína: pescado, pollo, huevo, legumbre o frutos secos',
    integral: groups.includes('CHO') ? 'el cereal no es integral (pan, pasta o arroz integral)' : 'añade cereal integral (un cuarto del plato)',
    aceite: '¿llevaba aceite de oliva? Si es así, tócalo',
    agua: drinks.length ? `mejor agua, infusión o café que ${sugary.join(', ')}` : 'pon la bebida (agua, infusión…)'
  };
  return r;
}

// Campos de las actividades. type: chips (una opción + "otro" libre), num, dur, text
const ACTIVITY_FIELDS = {
  gym: [
    { id: 'tipo', label: 'Tipo', type: 'chips', options: ['Funcional', 'Fuerza', 'Pilates', 'Cyclo', 'Movilidad'] },
    { id: 'dur', label: 'Duración', type: 'dur' },
    { id: 'notas', label: 'Notas', type: 'text', placeholder: 'Ej: mucho brazo y espalda' }
  ],
  ent: [
    { id: 'deporte', label: 'Deporte', type: 'chips', options: ['Carrera', 'Bici'] },
    { id: 'tipo', label: 'Tipo', type: 'chips', options: ['base', 'series', 'tirada larga', 'técnica', 'rodaje suave', 'competición'] },
    { id: 'km', label: 'Distancia (km)', type: 'num', step: '0.01' },
    { id: 'dur', label: 'Duración', type: 'dur' },
    { id: 'desnivel', label: 'Desnivel (m)', type: 'num', step: '1' },
    { id: 'notas', label: 'Notas', type: 'text', placeholder: 'Ej: ritmo bajo' }
  ],
  bas: [
    { id: 'act', label: 'Actividad', type: 'chips', options: ['Caminar', 'Senderismo', 'Bici paseo'] },
    { id: 'lugar', label: 'Dónde', type: 'text', placeholder: 'Ej: por monte, por ciudad' },
    { id: 'km', label: 'Distancia (km)', type: 'num', step: '0.01' },
    { id: 'dur', label: 'Duración', type: 'dur' }
  ]
};

// ───────────────────────── Utilidades ─────────────────────────

const $ = sel => document.querySelector(sel);
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin almacenamiento */ }
  }
};

const pad = n => String(n).padStart(2, '0');
const isoDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseIso = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const addDays = (iso, n) => { const d = parseIso(iso); d.setDate(d.getDate() + n); return isoDate(d); };
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
/** "09:30" → "9:30", como lo escribes en el Sheet. */
const sheetTime = t => (t || '').replace(/^0(\d)/, '$1');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
/** Une en una línea: salto antes de minúscula → espacio; antes de mayúscula → ". " */
const clean = s => (s || '').trim()
  .replace(/[.,;]?\s*\n+\s*(?=\p{Ll})/gu, ' ')
  .replace(/\.?\s*\n+\s*/g, '. ')
  .replace(/\s{2,}/g, ' ');

function formatDur(h, m, style) {
  h = Number(h) || 0; m = Number(m) || 0;
  if (!h && !m) return '';
  if (style === 'clock') return `(${h}:${pad(m)})`;
  if (!h) return `${m}min`;
  return m ? `${h}h${pad(m)}min` : `${h}h`;
}
function formatKm(km, unit) {
  if (km === '' || km == null) return '';
  return `${String(km).replace(',', '.')}${unit}`;
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2400);
}

// ───────────────────────── Estado ─────────────────────────

const state = {
  date: isoDate(new Date()),
  settings: store.get('settings', { url: '', token: '' }),
  queue: store.get('queue', []),        // [{id, op:'add'|'set', date, slot, line|value, at}]
  syncing: false,
  history: store.get('history', null),   // sugerencias del histórico, por franja
  overrides: store.get('overrides', {}),  // correcciones de grupos del menú ideal
  config: store.get('config', null),      // listas de botones y diccionario (guardado en el script)
  configLoaded: !!store.get('config', null),
  scriptVersion: null,
  progress: { period: 'week', anchor: null },
  strava: store.get('strava', { status: null, pending: [], at: 0 }),
  view: store.get('view', 'register'),
  weekStart: null,
  lastError: ''
};

const dayCache = date => store.get('day:' + date, null);
const saveDayCache = (date, day) => store.set('day:' + date, day);

/** Contenido del día = lo último leído del Sheet + lo pendiente de enviar. */
function viewDay(date) {
  const cached = dayCache(date);
  const slots = Object.assign({}, cached ? cached.slots : {});
  const pending = {};
  for (const op of state.queue) {
    if (op.date !== date) continue;
    if (op.op === 'set') slots[op.slot] = op.value;
    else slots[op.slot] = slots[op.slot] ? `${slots[op.slot]}\n${op.line}` : op.line;
    pending[op.slot] = true;
  }
  return { slots, pending, menu: cached && cached.menu, known: !!cached };
}

// ───────────────────────── API (Apps Script) ─────────────────────────

async function api(payload) {
  const { url, token } = state.settings;
  if (!url) throw new Error('Falta configurar la URL en Ajustes');
  // text/plain evita la petición "preflight" de CORS que Apps Script no admite.
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token, ...payload }),
    redirect: 'follow'
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Error del servidor');
  return data;
}

const HISTORY_MAX_AGE = 6 * 60 * 60 * 1000;

/** Descarga las sugerencias del histórico (todas las temporadas). */
async function loadHistory(force) {
  if (!state.settings.url || !navigator.onLine) return;
  if (!force && Date.now() - store.get('historyAt', 0) < HISTORY_MAX_AGE) return;
  try {
    const { history } = await api({ action: 'history' });
    state.history = history;
    store.set('history', history);
    store.set('historyAt', Date.now());
    if ($('#entrySheet').open && form.slot && form.slot.kind === 'food') renderFoodSuggestions();
    if (state.view === 'eat') renderEat();
  } catch (err) {
    state.lastError = err.message;
    renderSync();
  }
}

async function refreshDay(date) {
  if (!state.settings.url || !navigator.onLine) return;
  try {
    const { day } = await api({ action: 'day', date });
    saveDayCache(date, day);
    if (date === state.date) render();
  } catch (err) {
    state.lastError = err.message;
    renderSync();
  }
}

function enqueue(op) {
  state.queue.push({ id: uid(), at: Date.now(), ...op });
  store.set('queue', state.queue);
  render();
  flush();
}

async function flush() {
  if (state.syncing || !state.queue.length || !navigator.onLine || !state.settings.url) { renderSync(); return; }
  state.syncing = true;
  renderSync();
  const touched = new Set();
  try {
    while (state.queue.length) {
      const op = state.queue[0];
      if (op.op === 'add') {
        const { results } = await api({ action: 'add', entries: [{ id: op.id, date: op.date, slot: op.slot, line: op.line }] });
        const r = results[0];
        if (!r.ok) throw new Error(r.error);
      } else if (op.op === 'stravaMark') {
        await api({ action: 'stravaMark', id: op.stravaId, status: op.status });
      } else if (op.op === 'config') {
        try {
          await api({ action: 'setConfig', name: op.name, value: op.value });
        } catch (err) {
          // Un script antiguo no conoce el ajuste: no bloquea el envío de las comidas.
          if (!/Ajuste desconocido/.test(err.message)) throw err;
          toast('Actualiza el script de Google para guardar ese ajuste');
        }
      } else if (op.op === 'groups') {
        await api({ action: 'setGroups', key: op.key, groups: op.groups });
      } else {
        await api({ action: 'set', date: op.date, slot: op.slot, value: op.value });
      }
      if (op.date) touched.add(op.date);
      state.queue.shift();
      store.set('queue', state.queue);
    }
    state.lastError = '';
  } catch (err) {
    state.lastError = err.message;
  } finally {
    state.syncing = false;
  }
  for (const d of touched) await refreshDay(d);
  if (touched.size) loadHistory(true);
  if (state.view === 'plan') renderPlan(); else render();
  if (state.view === 'config') renderConfig();
}

// ───────────────────────── Pantalla principal ─────────────────────────

const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function render() {
  if (state.view === 'plan') { renderPlan(); renderSync(); return; }
  if (state.view === 'config') { renderSync(); return; }
  if (state.view === 'eat') { renderEat(); renderSync(); return; }
  if (state.view === 'progress') { renderProgress(); renderSync(); return; }
  const d = parseIso(state.date);
  const isToday = state.date === isoDate(new Date());
  $('#dateText').textContent = `${isToday ? 'Hoy, ' : ''}${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  $('#dateInput').value = state.date;
  $('#goToday').hidden = isToday;

  const view = viewDay(state.date);
  const hint = view.menu && view.menu.training;
  $('#menuHint').hidden = !hint;
  $('#menuHint').textContent = hint ? `Plan del día: ${hint.replace(/\n/g, ' · ')}` : '';
  renderTodayPlan();
  renderStravaCard();

  document.querySelectorAll('.grid').forEach(grid => {
    grid.innerHTML = '';
    SLOTS.filter(s => s.group === grid.dataset.group).forEach(slot => {
      const content = view.slots[slot.key] || '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tile' + (content ? ' done' : '') + (view.pending[slot.key] ? ' pending' : '');
      btn.innerHTML = `<span class="tile-icon">${slot.icon}</span>
        <span class="tile-label"></span>
        <span class="tile-text"></span>`;
      btn.querySelector('.tile-label').textContent = slot.short || slot.label;
      btn.querySelector('.tile-text').textContent = content ? content.split('\n').join(' · ') : '';
      btn.addEventListener('click', () => openEntry(slot.key));
      grid.appendChild(btn);
    });
  });
  renderSync();
}

function renderSync() {
  const b = $('#syncBadge');
  const n = state.queue.length;
  let cls = 'ok', text = '✓';
  if (!state.settings.url) { cls = 'warn'; text = 'Configurar'; }
  else if (state.syncing) { cls = 'busy'; text = '↻'; }
  else if (n && !navigator.onLine) { cls = 'warn'; text = `${n} sin conexión`; }
  else if (n && state.lastError) { cls = 'err'; text = `${n} ⚠︎`; }
  else if (n) { cls = 'busy'; text = String(n); }
  else if (state.lastError) { cls = 'err'; text = '⚠︎'; }
  b.className = 'sync ' + cls;
  b.textContent = text;
  b.title = state.lastError || '';
  $('#pendingCount').textContent = n;
  $('#pendingList').innerHTML = '';
  state.queue.forEach(op => {
    const li = document.createElement('li');
    li.textContent = op.op === 'groups' ? `Corrección: ${op.key}` : op.op === 'config' ? `Ajuste: ${op.name}` : op.op === 'stravaMark' ? `Strava: actividad ${op.status === 'added' ? 'añadida' : 'descartada'}`
      : `${op.date} · ${SLOT[op.slot].short || SLOT[op.slot].label}: ${op.op === 'add' ? op.line : '(celda editada)'}`;
    $('#pendingList').appendChild(li);
  });
}

function setDate(iso) {
  state.date = iso;
  render();
  refreshDay(iso);
  loadWeek(mondayOf(iso));
}

// ───────────────────────── Hoja de registro ─────────────────────────

const form = { slot: null, mode: 'fields', values: {}, lineDirty: false, harvard: {} };

function openEntry(key) {
  const slot = SLOT[key];
  form.slot = slot;
  form.values = {};
  form.lineDirty = false;
  form.harvard = {};
  form.mode = store.get('mode:' + key, 'fields');

  $('#sheetTitle').textContent = `${slot.icon} ${slot.label}`;
  $('#timeInput').value = nowTime();
  $('#timeInput').hidden = slot.kind === 'note';

  const view = viewDay(state.date);
  const current = view.slots[key] || '';
  $('#currentBox').hidden = !current;
  $('#currentText').textContent = current;

  const isActivity = !!ACTIVITY_FIELDS[slot.kind];
  $('#modeSeg').hidden = !isActivity;
  $('#fieldsBox').innerHTML = '';
  $('#foodBox').hidden = slot.kind !== 'food';
  $('#foodText').value = '';
  $('#lineText').value = '';
  $('#lineText').placeholder = slot.kind === 'note' ? 'Escribe el comentario' : '';

  if (isActivity) buildActivityFields(slot.kind);
  form.planGroup = null;
  form.stravaId = null;
  if (slot.kind === 'food') { buildFoodBox(slot, view.menu); renderPlanBlock(); renderDetected(); }
  applyMode();
  updateLine();
  $('#entrySheet').showModal();
}

function applyMode() {
  const isActivity = !!ACTIVITY_FIELDS[form.slot.kind];
  document.querySelectorAll('#modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.mode === form.mode));
  $('#fieldsBox').hidden = !isActivity || form.mode !== 'fields';
  if (isActivity && form.mode === 'text') $('#lineText').focus();
}

function buildActivityFields(kind) {
  const box = $('#fieldsBox');
  const recentOther = store.get('other:' + kind, {});
  for (const f of ACTIVITY_FIELDS[kind]) {
    const wrap = document.createElement('div');
    wrap.className = 'field';
    const label = document.createElement('span');
    label.textContent = f.label;
    wrap.appendChild(label);

    if (f.type === 'chips') {
      const chips = document.createElement('div');
      chips.className = 'chips';
      const options = [...f.options, ...(recentOther[f.id] || []).filter(o => !f.options.includes(o))];
      const other = document.createElement('input');
      other.type = 'text';
      other.placeholder = 'Otro…';
      other.className = 'other';
      options.forEach(opt => {
        const c = document.createElement('button');
        c.type = 'button';
        c.className = 'chip';
        c.textContent = opt;
        c.addEventListener('click', () => {
          const on = form.values[f.id] !== opt;
          chips.querySelectorAll('.chip').forEach(x => x.classList.remove('on'));
          if (on) c.classList.add('on');
          form.values[f.id] = on ? opt : '';
          other.value = '';
          updateLine();
        });
        chips.appendChild(c);
      });
      other.addEventListener('input', () => {
        chips.querySelectorAll('.chip').forEach(x => x.classList.remove('on'));
        form.values[f.id] = other.value.trim();
        form.values['_other_' + f.id] = other.value.trim();
        updateLine();
      });
      chips.appendChild(other);
      wrap.appendChild(chips);
    } else if (f.type === 'dur') {
      const row = document.createElement('div');
      row.className = 'dur';
      row.innerHTML = `<input type="number" inputmode="numeric" min="0" placeholder="h" aria-label="Horas"><span>h</span>
        <input type="number" inputmode="numeric" min="0" max="59" placeholder="min" aria-label="Minutos"><span>min</span>`;
      const [h, m] = row.querySelectorAll('input');
      const upd = () => { form.values[f.id] = { h: h.value, m: m.value }; updateLine(); };
      h.addEventListener('input', upd);
      m.addEventListener('input', upd);
      wrap.appendChild(row);
    } else {
      const input = document.createElement('input');
      input.type = f.type === 'num' ? 'number' : 'text';
      if (f.type === 'num') { input.inputMode = 'decimal'; input.step = f.step; input.min = '0'; }
      if (f.placeholder) input.placeholder = f.placeholder;
      input.addEventListener('input', () => { form.values[f.id] = input.value; updateLine(); });
      wrap.appendChild(input);
    }
    box.appendChild(wrap);
  }
}

/** Compone la línea del Sheet a partir de los campos, imitando tu forma de escribir. */
function composeActivity(kind, v) {
  const dur = v.dur || {};
  const parts = [];
  if (kind === 'gym') {
    parts.push(v.tipo, formatDur(dur.h, dur.m), v.notas);
  } else if (kind === 'ent') {
    parts.push(v.deporte, v.tipo, formatKm(v.km, 'Km'), formatDur(dur.h, dur.m),
      v.desnivel ? `${v.desnivel}m desnivel` : '', v.notas);
  } else if (kind === 'bas') {
    parts.push(v.act, v.lugar, formatKm(v.km, 'km'), formatDur(dur.h, dur.m, 'clock'));
  }
  return parts.map(p => (p || '').toString().trim()).filter(Boolean).join(' ');
}

// ── Comidas: sugerencias del histórico, lugar, bebida y suplementos ──

/** Igual que itemKey del script: minúsculas, sin acentos, sin "1 "/"un " delante. */
const keyOf = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/\s+/g, ' ').trim().replace(/[.,;:]+$/, '').replace(/^(?:(?:y|e|con|1|un|una)\s+)+(?=\D)/, '').trim();
const capFirst = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const lowFirst = s => (s && /^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const listOf = s => String(s || '').split(/\s*,\s*/).map(x => x.trim()).filter(Boolean);
const ITEMS_SHOWN = 16;

/** Sugerencias de una categoría para la franja; si hay pocas, completa con las de todas. */
function suggestions(slotKey, cat, min = 6) {
  const h = state.history || {};
  const own = ((h[slotKey] || {})[cat] || []).map(r => r[0]);
  if (own.length >= min) return own;
  const seen = new Set(own.map(keyOf));
  return [...own, ...((h.ALL || {})[cat] || []).map(r => r[0]).filter(t => !seen.has(keyOf(t)))];
}

/** Añade o quita un elemento de una lista separada por comas (textarea o input). */
function toggleInList(el, label, { lower = false } = {}) {
  const items = listOf(el.value);
  const k = keyOf(label);
  const i = items.findIndex(x => keyOf(x) === k);
  if (i >= 0) items.splice(i, 1);
  else items.push(items.length || lower ? lowFirst(label) : label);
  el.value = items.join(', ');
  el.dispatchEvent(new Event('input'));
}

function makeChip(text, { on = false, cls = '', title = '', onClick, onHold } = {}) {
  const c = document.createElement('button');
  c.type = 'button';
  c.className = `chip ${cls}${on ? ' on' : ''}`;
  c.textContent = text;
  c.dataset.key = keyOf(text.replace(/^★\s*/, ''));
  if (title) c.title = title;
  c.addEventListener('click', onClick);
  if (onHold) c.addEventListener('contextmenu', e => { e.preventDefault(); onHold(); });
  return c;
}

function buildFoodBox(slot, menu) {
  const ideal = menu && menu[slot.key];
  form.idealText = ideal ? `Menú ideal: ${ideal.replace(/\n/g, ' · ')}` : '';
  $('#idealHint').hidden = !ideal;
  $('#idealHint').textContent = form.idealText;
  $('#foodText').value = '';
  $('#drinkText').value = '';
  $('#suppText').value = '';
  $('#drinkOther').value = '';
  $('#suppOther').value = '';
  $('#placeOther').value = '';
  $('#searchInput').value = '';
  form.place = '';
  form.showAllItems = false;
  form.harvardTouched = {};
  form.foodTab = 'hab';

  // Lugar (una opción), en una fila que se desliza
  const places = $('#placeChips');
  places.querySelectorAll('.chip').forEach(c => c.remove());
  const placeList = presetItems('LUGARES');
  placeList.forEach(p => {
    places.insertBefore(makeChip(p, {
      onClick: () => {
        form.place = keyOf(form.place) === keyOf(p) ? '' : p;
        $('#placeOther').value = '';
        refreshChips();
        updateLine();
      }
    }), $('#placeOther'));
  });

  renderFoodSuggestions();
  renderListChips('#drinkChips', '#drinkText', presetItems('BEBIDAS'), true);
  renderListChips('#suppChips', '#suppText', presetItems('SUPLEMENTOS'));
  setFoodTab('hab');

  const items = $('#harvardItems');
  items.innerHTML = '';
  HARVARD.forEach(h => {
    items.appendChild(makeChip(h.label, {
      onClick: e => {
        // Tocar corrige la valoración automática de ese punto.
        form.harvard[h.key] = !form.harvard[h.key];
        form.harvardTouched[h.key] = true;
        updateLine();
      }
    }));
    items.lastChild.dataset.h = h.key;
  });
}

/** Chips de bebida o suplementos en una fila: añaden/quitan del campo oculto. */
function renderListChips(boxSel, inputSel, list, lower = false) {
  const box = $(boxSel);
  box.querySelectorAll('.chip').forEach(c => c.remove());
  box.dataset.input = inputSel;
  box.dataset.lower = lower ? '1' : '';
  list.forEach(t => addListChip(box, t));
}

function addListChip(box, t) {
  const other = box.querySelector('.other');
  box.insertBefore(makeChip(t, { onClick: () => toggleInList($(box.dataset.input), t, { lower: !!box.dataset.lower }) }), other);
}

/** "Otra…": lo que escribes se convierte en un chip marcado. */
function addOtherToList(otherEl) {
  const box = otherEl.closest('.chips');
  const input = $(box.dataset.input);
  listOf(otherEl.value).forEach(t => {
    if (!listOf(input.value).some(x => keyOf(x) === keyOf(t))) toggleInList(input, t, { lower: !!box.dataset.lower });
  });
  otherEl.value = '';
}

/** Pestañas de sugerencias: Habituales, Menú ideal y Buscar. */
function setFoodTab(tab) {
  form.foodTab = tab;
  document.querySelectorAll('#foodTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#habPanel').hidden = tab === 'plan';
  $('#planBlock').hidden = tab !== 'plan';
  const search = $('#searchInput');
  search.hidden = tab !== 'search';
  if (tab !== 'search' && search.value) { search.value = ''; renderFoodSuggestions(); }
  if (tab === 'search') search.focus();
}

/** Combinaciones (favoritos ★, recientes y del histórico) y elementos sueltos. */
function renderFoodSuggestions() {
  const slot = form.slot;
  const q = keyOf($('#searchInput').value);
  const favs = store.get('fav:' + slot.key, []);
  const combos = [];
  const seen = new Set();
  const addCombo = (t, fav) => { const k = keyOf(t); if (!t || seen.has(k)) return; seen.add(k); combos.push({ t, fav }); };
  favs.forEach(t => addCombo(t, true));
  store.get('recent:' + slot.key, []).slice(0, 4).forEach(t => addCombo(t));
  suggestions(slot.key, 'combos', 0).forEach(t => addCombo(t));

  let items;
  if (q) {
    // Busca en todo el histórico (todas las franjas), elementos y combinaciones.
    const h = state.history || {};
    const pool = [...suggestions(slot.key, 'items', 0), ...((h.ALL || {}).items || []).map(r => r[0])];
    const s = new Set();
    items = pool.filter(t => { const k = keyOf(t); if (s.has(k) || !k.includes(q)) return false; s.add(k); return true; }).slice(0, 30);
  } else {
    items = presetItems(slot.key);
  }

  const comboBox = $('#comboChips');
  comboBox.innerHTML = '';
  const shownCombos = combos.filter(c => !q || keyOf(c.t).includes(q)).slice(0, q ? 10 : 4);
  shownCombos.forEach(({ t, fav }) => comboBox.appendChild(makeChip((fav ? '★ ' : '') + t, {
    cls: 'combo' + (fav ? ' fav' : ''),
    title: fav ? 'Mantén pulsado para quitar de favoritos' : '',
    onClick: () => {
      // Una combinación sustituye a lo escrito si estaba vacío; si no, añade sus elementos.
      listOf(t).forEach(x => { if (!listOf($('#foodText').value).some(y => keyOf(y) === keyOf(x))) toggleInList($('#foodText'), x); });
    },
    onHold: fav ? () => {
      if (!confirm(`¿Quitar "${t}" de favoritos?`)) return;
      store.set('fav:' + slot.key, store.get('fav:' + slot.key, []).filter(x => x !== t));
      renderFoodSuggestions();
    } : null
  })));
  $('#combosBlock').hidden = !shownCombos.length;

  const itemBox = $('#itemChips');
  itemBox.innerHTML = '';
  const limit = q || form.showAllItems ? items.length : ITEMS_SHOWN;
  items.slice(0, limit).forEach(t => itemBox.appendChild(makeChip(t, { onClick: () => toggleInList($('#foodText'), t) })));
  if (!q && items.length > ITEMS_SHOWN) {
    const more = makeChip(form.showAllItems ? 'Menos' : `Más (${items.length - ITEMS_SHOWN})`, {
      cls: 'more',
      onClick: () => { form.showAllItems = !form.showAllItems; renderFoodSuggestions(); }
    });
    itemBox.appendChild(more);
  }
  if (q && !items.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = 'Nada en el histórico. Escríbelo abajo.';
    itemBox.appendChild(p);
  }
  if (!state.history && !q) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = 'Cargando sugerencias del histórico…';
    itemBox.appendChild(p);
  }
  refreshChips();
}

/** Marca como activos los chips que ya están en el texto. */
function refreshChips() {
  const mark = (boxSel, value) => {
    const keys = new Set(listOf(value).map(keyOf));
    document.querySelectorAll(`${boxSel} .chip`).forEach(c => c.classList.toggle('on', keys.has(c.dataset.key)));
  };
  mark('#itemChips', $('#foodText').value);
  ['#drinkChips', '#suppChips'].forEach(sel => {
    const box = $(sel);
    const have = new Set([...box.querySelectorAll('.chip')].map(c => c.dataset.key));
    listOf($(box.dataset.input || '#none')?.value).forEach(t => { if (!have.has(keyOf(t))) addListChip(box, t); });
  });
  mark('#drinkChips', $('#drinkText').value);
  mark('#suppChips', $('#suppText').value);
  document.querySelectorAll('#placeChips .chip').forEach(c => c.classList.toggle('on', !!form.place && c.dataset.key === keyOf(form.place)));
  document.querySelectorAll('#comboChips .chip').forEach(c => {
    const food = new Set(listOf($('#foodText').value).map(keyOf));
    const parts = listOf(c.textContent.replace(/^★\s*/, '')).map(keyOf);
    c.classList.toggle('on', parts.length > 0 && parts.every(p => food.has(p)));
  });
}

/** "15:00 en casa. Paella con verduras, pan integral. Bebida: agua. Suplementos: Natalbel" */
function composeFood() {
  const strip = s => s.trim().replace(/[.,;\s]+$/, '');
  const parts = [];
  if (form.place) parts.push(lowFirst(strip(form.place)));
  const food = strip(clean($('#foodText').value));
  if (food) parts.push(capFirst(food));
  const drinks = strip($('#drinkText').value);
  if (drinks) parts.push(`Bebida: ${drinks}`);
  const supps = strip($('#suppText').value);
  if (supps) parts.push(`Suplementos: ${supps}`);
  if (!food && !drinks && !supps) return '';
  return parts.join('. ');
}

function applyHarvardAuto() {
  form.harvardAuto = harvardAuto($('#foodText').value, $('#drinkText').value);
  HARVARD.forEach(h => { if (!form.harvardTouched[h.key]) form.harvard[h.key] = form.harvardAuto[h.key]; });
}

/** "Cumple 3 de 5" con cada punto ✓/✗ y qué cambiar para cumplirlo. */
function renderHarvard() {
  const empty = !clean($('#foodText').value);
  const coreMiss = HARVARD.filter(h => HARVARD_CORE.includes(h.key) && !form.harvard[h.key]);
  const bad = unhealthyItems(`${$('#foodText').value}. ${$('#drinkText').value}`);
  const sum = $('#harvardSum');
  sum.textContent = empty ? '' : bad.length ? '⚠︎ No sano' : !coreMiss.length ? 'Hecho ✓' : `Falta ${coreMiss.map(h => h.label.toLowerCase()).join(' y ')}`;
  sum.className = 'harvard-score' + (empty ? '' : bad.length ? ' bad' : !coreMiss.length ? ' good' : coreMiss.length === 1 ? ' mid' : ' bad');
  $('#unhealthyWarn').hidden = !bad.length;
  $('#unhealthyWarn').textContent = bad.length ? `⚠︎ Cuenta como no sano (${bad.join(', ')}): esta comida saldrá en rojo en Progreso.` : '';
  [...$('#harvardItems').children].forEach(c => {
    const h = HARVARD.find(x => x.key === c.dataset.h);
    const yes = !!form.harvard[h.key];
    c.textContent = empty ? h.label : `${yes ? '✓' : '✗'} ${h.label}${form.harvardTouched[h.key] ? ' ✎' : ''}`;
    c.classList.toggle('on', !empty && yes);
    c.classList.toggle('no', !empty && !yes);
  });
  const tips = HARVARD.filter(h => !form.harvard[h.key]).map(h => form.harvardAuto.tips[h.key]);
  $('#harvardTips').textContent = empty
    ? 'Se valora solo con lo que pongas en la comida y la bebida. Lo básico: verdura, proteína e integral.'
    : tips.length ? `Para cumplirlo: ${tips.join(' · ')}.` : 'Las cantidades no se comprueban: verdura la mitad, proteína y cereal un cuarto cada uno.';
}

function updateLine() {
  const slot = form.slot;
  if (!form.lineDirty) {
    let body = '';
    if (slot.kind === 'food') body = composeFood();
    else if (ACTIVITY_FIELDS[slot.kind] && form.mode === 'fields') body = composeActivity(slot.kind, form.values);
    if (slot.kind !== 'note' && !(ACTIVITY_FIELDS[slot.kind] && form.mode === 'text')) {
      $('#lineText').value = body ? `${sheetTime($('#timeInput').value)} ${body}` : '';
    }
  }
  const lt = $('#lineText');
  lt.style.height = 'auto';
  lt.style.height = Math.min(lt.scrollHeight + 2, 96) + 'px';
  if (slot.kind === 'food') applyHarvardAuto();
  if (slot.kind === 'food') renderHarvard();
  // Comida o cena fuera de casa: recordatorio de no llenarse (7 de 10).
  const place = keyOf(form.place || '');
  $('#outsideTip').hidden = !(['COM', 'CEN'].includes(slot.key) && place && !/^en casa$|oficina|trabajo|^casa$/.test(place));
  const favs = store.get('fav:' + slot.key, []);
  const favText = slot.kind === 'food' ? clean($('#foodText').value) : '';
  $('#favBtn').hidden = slot.kind !== 'food';
  $('#favBtn').textContent = favText && favs.includes(favText) ? '★ Favorito' : '☆ Favorito';
  if (slot.kind === 'food') { refreshChips(); renderPlanBlock(); renderDetected(); }
}

function rememberRecent(slotKey, text) {
  if (!text) return;
  const list = store.get('recent:' + slotKey, []).filter(t => t !== text);
  list.unshift(text);
  store.set('recent:' + slotKey, list.slice(0, 20));
}

function rememberOtherOptions(kind) {
  const fields = ACTIVITY_FIELDS[kind];
  if (!fields) return;
  const saved = store.get('other:' + kind, {});
  for (const f of fields) {
    const v = form.values['_other_' + f.id];
    if (f.type === 'chips' && v && !f.options.includes(v)) {
      saved[f.id] = [v, ...(saved[f.id] || []).filter(x => x !== v)].slice(0, 4);
    }
  }
  store.set('other:' + kind, saved);
}

function saveEntry(e) {
  e.preventDefault();
  const slot = form.slot;
  let line = $('#lineText').value.replace(/\s*\n+\s*/g, ' ').trim();
  if (!line) { toast('Escribe algo primero'); return; }
  // Si la línea no empieza por hora, la añadimos (los comentarios van sin hora).
  if (slot.kind !== 'note' && !/^\d{1,2}[:.]\d{2}/.test(line) && $('#timeInput').value) {
    line = `${sheetTime($('#timeInput').value)} ${line}`;
  }
  enqueue({ op: 'add', date: state.date, slot: slot.key, line });
  if (form.stravaId) {
    // Después de la línea en la cola: si no llega a escribirse, la actividad no se da por añadida.
    state.strava.pending = (state.strava.pending || []).filter(x => x.id !== form.stravaId);
    store.set('strava', state.strava);
    state.queue.push({ id: uid(), at: Date.now(), op: 'stravaMark', stravaId: form.stravaId, status: 'added' });
    store.set('queue', state.queue);
    form.stravaId = null;
    render();
  }
  if (slot.kind === 'food') rememberRecent(slot.key, clean($('#foodText').value));
  rememberOtherOptions(slot.kind);
  if (ACTIVITY_FIELDS[slot.kind]) store.set('mode:' + slot.key, form.mode);
  $('#entrySheet').close();
  toast(navigator.onLine ? 'Guardado ✓' : 'Guardado en el móvil. Se enviará al volver la conexión');
}

// ───────────────────────── Editar celda ─────────────────────────

function openEditCell() {
  const slot = form.slot;
  $('#entrySheet').close();
  $('#editTitle').textContent = `Editar ${slot.label}`;
  $('#editText').value = viewDay(state.date).slots[slot.key] || '';
  $('#editSheet').showModal();
}

function saveEditCell(e) {
  e.preventDefault();
  const value = $('#editText').value.split('\n').map(l => l.trim()).filter(Boolean).join('\n');
  enqueue({ op: 'set', date: state.date, slot: form.slot.key, value });
  $('#editSheet').close();
  toast('Celda actualizada');
}

// ───────────────────────── Ajustes ─────────────────────────

function openSettings() {
  switchView('config');
  $('#cfgConnection').open = true;
}

function readSettingsForm() {
  return { url: $('#urlInput').value.trim(), token: $('#tokenInput').value.trim() };
}

/** URL para el atajo del iPhone: misma clave de solo lectura que calcula el script. */
async function reminderUrl() {
  const { url, token } = state.settings;
  if (!url || !token) throw new Error('Primero configura la URL y el token');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('aviso:' + token));
  const key = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 20);
  return `${url}${url.includes('?') ? '&' : '?'}action=aviso&key=${key}`;
}

async function copyReminderUrl() {
  try {
    const u = await reminderUrl();
    await navigator.clipboard.writeText(u);
    toast('URL del aviso copiada ✓');
  } catch (err) {
    toast(`Error: ${err.message}`);
  }
}

async function testConnection() {
  const prev = state.settings;
  state.settings = readSettingsForm();
  $('#settingsStatus').textContent = 'Probando…';
  try {
    const { sheets, version } = await api({ action: 'ping' });
    $('#settingsStatus').textContent = `Conectado ✓ Temporadas: ${sheets.map(s => `${s.name} (desde ${s.start})`).join(', ')}`;
    if (version) { state.scriptVersion = version; $('#scriptVersion').textContent = `Script de Google: versión ${version}`; }
  } catch (err) {
    $('#settingsStatus').textContent = `Error: ${err.message}`;
  } finally {
    state.settings = prev;
  }
}

function saveSettings(e) {
  e.preventDefault();
  state.settings = readSettingsForm();
  store.set('settings', state.settings);
  state.lastError = '';
  toast('Guardado ✓');
  refreshDay(state.date);
  loadConfig();
  syncStrava(true);
  loadHistory(true);
  loadWeek(mondayOf(state.date), true);
  flush();
}

// ───────────────────────── Menú ideal ─────────────────────────

const WEEK_MAX_AGE = 10 * 60 * 1000;
const groupLabel = g => `${GROUP[g].icon} ${GROUP[g].label}`;
const todayIso = () => isoDate(new Date());

/** Descarga 7 días + esquema + correcciones y los deja en caché. */
async function loadWeek(start, force) {
  if (!state.settings.url || !navigator.onLine) return;
  const at = store.get('weekAt:' + start, 0);
  if (!force && Date.now() - at < WEEK_MAX_AGE) return;
  try {
    const { week } = await api({ action: 'week', start });
    week.days.forEach(d => {
      if (d.error) return;
      const prev = dayCache(d.date) || {};
      saveDayCache(d.date, { ...prev, date: d.date, slots: d.slots });
    });
    if (week.scheme) store.set('scheme', week.scheme);
    state.overrides = week.overrides || {};
    store.set('overrides', state.overrides);
    store.set('weekAt:' + start, Date.now());
    if (state.view === 'plan') renderPlan();
    else if (state.view !== 'progress') render();
    if ($('#entrySheet').open && form.slot && form.slot.kind === 'food') { renderPlanBlock(); updateLine(); }
  } catch (err) {
    state.lastError = err.message;
    renderSync();
  }
}

function currentScheme() {
  const raw = store.get('scheme', null);
  return raw ? parseScheme(raw) : null;
}

/** Cumplimiento de la semana que empieza en `start`, con lo pendiente de enviar incluido. */
function computeWeek(start) {
  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(start, i);
    days.push({ date, slots: viewDay(date).slots });
  }
  return evaluateWeek(currentScheme(), days, state.overrides, todayIso());
}

// ── Pantalla "Menú ideal" ──

function weekLabel(start) {
  const a = parseIso(start);
  const b = parseIso(addDays(start, 6));
  return a.getMonth() === b.getMonth()
    ? `Semana ${a.getDate()}–${b.getDate()} ${MONTHS[b.getMonth()]}`
    : `Semana ${a.getDate()} ${MONTHS[a.getMonth()]}–${b.getDate()} ${MONTHS[b.getMonth()]}`;
}

function renderPlan() {
  const start = state.weekStart;
  const isThisWeek = start === mondayOf(todayIso());
  $('#dateText').textContent = weekLabel(start) + (isThisWeek ? ' ·' : '');
  $('#goToday').hidden = true;

  const scheme = currentScheme();
  $('#planStatus').textContent = scheme ? '' : (state.settings.url ? 'Cargando el esquema del Sheet…' : 'Configura la conexión en Ajustes.');
  if (!scheme) { $('#weekBars').innerHTML = ''; $('#dayCards').innerHTML = ''; $('#pendingCard').hidden = true; return; }
  const week = computeWeek(start);

  // Pendiente de días anteriores
  const pend = Object.entries(week.pending);
  $('#pendingCard').hidden = !pend.length || !isThisWeek;
  $('#pendingChips').innerHTML = '';
  pend.forEach(([g, n]) => $('#pendingChips').appendChild(makeChip(`${groupLabel(g)} ×${n}`, { cls: 'warn-chip', onClick: () => {} })));

  // Barras por grupo: hecho (hasta hoy) sobre objetivo de la semana
  const bars = $('#weekBars');
  bars.innerHTML = '';
  PLAN_GROUPS.forEach(({ key, derived }) => {
    const target = week.target[key] || 0;
    const actual = week.actual[key] || 0;
    if (!target && (!actual || derived)) return;
    const toDate = week.targetToDate[key] || 0;
    const ok = actual >= target;
    const behind = (week.actualToDate[key] || 0) < toDate;
    const row = document.createElement('div');
    row.className = 'bar-row';
    row.innerHTML = `<span class="bar-label"></span>
      <span class="bar"><span class="bar-fill"></span><span class="bar-mark"></span></span>
      <span class="bar-num"></span>`;
    row.querySelector('.bar-label').textContent = groupLabel(key);
    const pct = target ? Math.min(100, (actual / target) * 100) : 100;
    const fill = row.querySelector('.bar-fill');
    fill.style.width = pct + '%';
    fill.className = 'bar-fill ' + (ok ? 'ok' : behind ? 'behind' : 'on-track');
    // Marca: lo que debería llevar hasta hoy
    const expectedNow = toDate + ((week.days.find(d => d.status === 'today') || { target: {} }).target[key] || 0);
    const mark = row.querySelector('.bar-mark');
    if (target && expectedNow && expectedNow < target) mark.style.left = (expectedNow / target) * 100 + '%';
    else mark.hidden = true;
    row.querySelector('.bar-num').textContent = `${actual}/${target}${ok ? ' ✓' : ''}`;
    bars.appendChild(row);
  });

  // Tarjetas por día
  const cards = $('#dayCards');
  cards.innerHTML = '';
  week.days.forEach(day => cards.appendChild(dayCard(day)));
}

function dayCard(day) {
  const d = parseIso(day.date);
  const card = document.createElement('details');
  card.className = `card day-card ${day.status}`;
  if (day.status === 'today') card.open = true;
  const groups = PLAN_GROUPS.map(g => g.key).filter(g => day.target[g]);
  const met = groups.filter(g => (day.actual[g] || 0) >= day.target[g]).length;
  const summary = document.createElement('summary');
  const title = `${WEEKDAYS[d.getDay()]} ${d.getDate()}`;
  const score = day.status === 'future' ? '' : `${met}/${groups.length}`;
  summary.innerHTML = `<span class="day-title"></span><span class="day-train"></span><span class="day-score"></span>`;
  summary.querySelector('.day-title').textContent = title + (day.status === 'today' ? ' · hoy' : '');
  summary.querySelector('.day-train').textContent = (day.trained ? '🏃 ' : '') + (day.schemeTraining || '').replace(/\s*\n\s*/g, ' ');
  summary.querySelector('.day-score').textContent = score;
  summary.querySelector('.day-score').className = 'day-score ' + (day.status === 'future' ? '' : met === groups.length ? 'ok' : 'miss');
  card.appendChild(summary);

  const chips = document.createElement('div');
  chips.className = 'chips day-chips';
  groups.forEach(g => {
    const a = day.actual[g] || 0;
    const t = day.target[g];
    const cls = day.status === 'future' ? 'future' : a >= t ? 'ok' : 'miss';
    const c = document.createElement('span');
    c.className = 'gchip ' + cls;
    c.textContent = `${GROUP[g].icon} ${a}/${t}`;
    c.title = GROUP[g].label;
    chips.appendChild(c);
  });
  card.appendChild(chips);

  // Detalle por comida: qué tocaba y qué hubo
  const detail = document.createElement('div');
  detail.className = 'day-detail';
  FOOD_SLOT_KEYS.forEach(slot => {
    const exp = day.expectedSlots[slot];
    const meal = day.meals[slot];
    if (!exp && !meal) return;
    const row = document.createElement('div');
    row.className = 'meal-row';
    const head = document.createElement('div');
    head.className = 'meal-head';
    head.textContent = SLOT[slot].label + (exp && exp.training ? ' 🏃' : '');
    row.appendChild(head);
    if (exp) {
      const want = document.createElement('div');
      want.className = 'chips';
      exp.groups.forEach(({ g, note }) => {
        const has = meal && meal.groups.includes(g);
        const c = document.createElement('span');
        c.className = 'gchip ' + (day.status === 'future' ? 'future' : has ? 'ok' : 'miss');
        c.textContent = groupLabel(g) + (note ? ` (${note})` : '');
        want.appendChild(c);
      });
      if (exp.libre) { const c = document.createElement('span'); c.className = 'gchip future'; c.textContent = '✨ a elegir'; want.appendChild(c); }
      if (exp.during) { const c = document.createElement('span'); c.className = 'gchip ' + (meal ? 'ok' : day.status === 'future' ? 'future' : 'miss'); c.textContent = exp.note ? `💧 durante: ${exp.note}` : '💧 algo durante el entreno'; want.appendChild(c); }
      row.appendChild(want);
    }
    if (meal) {
      const ate = document.createElement('p');
      ate.className = 'meal-text';
      ate.textContent = viewDay(day.date).slots[slot].split('\n').join(' · ');
      row.appendChild(ate);
      const fix = document.createElement('button');
      fix.type = 'button';
      fix.className = 'link small';
      fix.textContent = `Detectado: ${meal.groups.filter(g => !GROUP[g].derived).map(g => GROUP[g].icon).join(' ') || 'nada'} · Corregir`;
      fix.addEventListener('click', () => openGroupsEditor(viewDay(day.date).slots[slot], () => renderPlan()));
      row.appendChild(fix);
    }
    detail.appendChild(row);
  });
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'ghost small-btn';
  go.textContent = 'Registrar este día';
  go.addEventListener('click', () => { switchView('register'); setDate(day.date); });
  detail.appendChild(go);
  card.appendChild(detail);
  return card;
}

function switchView(view) {
  state.view = view;
  store.set('view', view);
  $('#main').hidden = view !== 'register';
  $('#planView').hidden = view !== 'plan';
  $('#configView').hidden = view !== 'config';
  $('#eatView').hidden = view !== 'eat';
  $('#progressView').hidden = view !== 'progress';
  document.body.dataset.view = view;
  document.querySelectorAll('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  window.scrollTo(0, 0);
  if (view === 'plan') {
    if (!state.weekStart) state.weekStart = mondayOf(state.date);
    renderPlan();
    loadWeek(state.weekStart);
  } else if (view === 'progress') {
    if (!state.progress.anchor) state.progress.anchor = todayIso();
    $('#goToday').hidden = true;
    renderProgress();
    loadProgressData();
  } else if (view === 'eat') {
    renderEat();
    loadWeek(mondayOf(state.date));
    setEatTab(state.eatTab || 'today');
  } else if (view === 'config') {
    renderConfig();
    loadConfig();
    syncStrava(true);
  } else {
    render();
  }
}

// ── En el registro: qué toca según el menú ideal ──

/** Lo que falta hoy para esta franja (esquema + pendiente de la semana) y lo que ya cubre el texto. */
function renderPlanBlock() {
  const slot = form.slot;
  const gbox = $('#planGroupChips');
  form.wantedGroups = [];
  const showPlan = on => {
    gbox.hidden = !on;
    $('#planTabBtn').hidden = !on;
    $('#idealHint').hidden = on || !form.idealText;
    if (!on && form.foodTab === 'plan') setFoodTab('hab');
  };
  if (!slot || slot.kind !== 'food' || !currentScheme()) { showPlan(false); return; }
  const week = computeWeek(mondayOf(state.date));
  // Se calcula sin lo que estás escribiendo, y luego se marca lo que ya cubre.
  const wanted = suggestGroups(week, state.date, slot.key);
  form.wantedGroups = wanted.map(w => w.g);
  showPlan(!!wanted.length);
  if (!wanted.length) return;
  const typedText = clean($('#foodText').value);
  const typed = new Set(withDerived(classifyMeal(typedText, state.overrides).groups, typedText));
  gbox.innerHTML = '';
  wanted.forEach(w => {
    const label = groupLabel(w.g) + (w.note ? ` (${w.note})` : '') + (w.reason === 'pending' ? ` ×${w.count}` : '');
    const chip = makeChip(label, {
      cls: 'gsel' + (w.reason === 'pending' ? ' warn-chip' : '') + (form.planGroup === w.g ? ' sel' : ''),
      onClick: () => { form.planGroup = form.planGroup === w.g ? null : w.g; setFoodTab('plan'); renderPlanBlock(); }
    });
    chip.classList.add('small');
    chip.classList.toggle('on', typed.has(w.g));
    gbox.appendChild(chip);
  });

  // Ideas del histórico para los grupos que faltan (o el elegido)
  const need = form.planGroup ? [form.planGroup] : wanted.map(w => w.g).filter(g => !typed.has(g));
  const ideas = $('#planIdeaChips');
  ideas.innerHTML = '';
  const missingCount = wanted.filter(w => !typed.has(w.g)).length;
  $('#planTabBtn').textContent = missingCount ? `📋 Falta ${missingCount}` : '📋 Cumple ✓';
  $('#planHint').textContent = need.length
    ? `Ideas de tu histórico para: ${need.map(groupLabel).join(', ')}.` + (wanted.some(w => w.reason === 'pending') ? ' En naranja, lo pendiente de otros días de la semana (×veces).' : '')
    : 'Ya cubres lo que pide el menú ideal en esta comida.';
  if (!need.length) return;
  const h = state.history || {};
  const pool = [...((h[slot.key] || {}).items || []), ...((h.ALL || {}).items || [])].map(r => r[0]).concat(productsFor(slot.key));
  const seen = new Set();
  const typedKeys = new Set(listOf($('#foodText').value).map(keyOf));
  // Puntuación: lo pendiente de la semana vale el triple; cubrir varios grupos a la vez suma.
  const weight = g => (wanted.find(w => w.g === g && w.reason === 'pending') ? 3 : 1);
  const scored = [];
  pool.forEach((t, rank) => {
    const k = keyOf(t);
    if (seen.has(k) || typedKeys.has(k)) return;
    seen.add(k);
    const g = withDerived(classifyMeal(t, state.overrides).groups, t);
    const score = need.filter(n => g.includes(n)).reduce((a, n) => a + weight(n), 0);
    if (score) scored.push({ t, score, rank });
  });
  scored.sort((a, b) => b.score - a.score || a.rank - b.rank);
  scored.slice(0, form.planGroup ? 12 : 8)
    .forEach(({ t }) => ideas.appendChild(makeChip(t, { cls: 'idea', onClick: () => toggleInList($('#foodText'), t) })));
}

/** "Detectado: 🥦 Verdura · 🍞 CHO" debajo de lo que escribes. */
function renderDetected() {
  const text = clean($('#foodText').value);
  const line = $('#detectedLine');
  line.hidden = !text;
  if (!text) return;
  const g = classifyMeal(text, state.overrides).groups;
  // Los grupos del menú ideal ya se ven marcados arriba: aquí solo lo demás.
  const extra = g.filter(x => !(form.wantedGroups || []).includes(x) && !GROUP[x].derived);
  $('#detectedText').textContent = !g.length ? 'No reconozco ningún grupo.'
    : extra.length ? `${(form.wantedGroups || []).length ? 'También' : 'Detectado'}: ${extra.map(groupLabel).join(' · ')}` : '';
  $('#fixGroupsBtn').textContent = extra.length || !g.length ? 'Corregir' : '¿Grupos mal? Corregir';
}

// ── Corregir grupos ──

let groupsEdit = null;

function openGroupsEditor(text, after) {
  const pieces = classifyMeal(text, state.overrides).pieces;
  if (!pieces.length) { toast('No hay nada que corregir'); return; }
  groupsEdit = { pieces: pieces.map(p => ({ ...p, groups: [...p.groups], orig: [...p.groups] })), after };
  const list = $('#groupsList');
  list.innerHTML = '';
  groupsEdit.pieces.forEach(p => {
    const row = document.createElement('div');
    row.className = 'gedit-row';
    const t = document.createElement('div');
    t.className = 'gedit-text';
    t.textContent = p.text + (p.corrected ? ' ✎' : '');
    row.appendChild(t);
    const chips = document.createElement('div');
    chips.className = 'chips';
    GROUPS.forEach(({ key }) => {
      chips.appendChild(makeChip(groupLabel(key), {
        on: p.groups.includes(key),
        cls: 'small',
        onClick: e => {
          const i = p.groups.indexOf(key);
          if (i >= 0) p.groups.splice(i, 1); else p.groups.push(key);
          e.currentTarget.classList.toggle('on', i < 0);
        }
      }));
    });
    row.appendChild(chips);
    list.appendChild(row);
  });
  $('#groupsSheet').showModal();
}

function saveGroups(e) {
  e.preventDefault();
  const changed = groupsEdit.pieces.filter(p => [...p.groups].sort().join() !== [...p.orig].sort().join());
  changed.forEach(p => {
    state.overrides[p.key] = p.groups;
    state.queue.push({ id: uid(), at: Date.now(), op: 'groups', key: p.key, groups: p.groups });
  });
  store.set('overrides', state.overrides);
  store.set('queue', state.queue);
  $('#groupsSheet').close();
  if (changed.length) toast('Corregido ✓');
  if (groupsEdit.after) groupsEdit.after();
  flush();
}

/** Resumen de hoy en la pantalla de registro: lo que aún falta. */
function renderTodayPlan() {
  const btn = $('#todayPlan');
  if (!currentScheme()) { btn.hidden = true; return; }
  const week = computeWeek(mondayOf(state.date));
  const day = week.days.find(d => d.date === state.date);
  if (!day || day.status === 'future') { btn.hidden = true; return; }
  const missing = PLAN_GROUPS.map(g => g.key).filter(g => (day.target[g] || 0) > (day.actual[g] || 0));
  const pend = state.date === todayIso() ? Object.keys(week.pending).filter(g => !missing.includes(g)) : [];
  btn.hidden = false;
  if (!missing.length && !pend.length) { btn.textContent = '📋 Menú ideal de hoy cumplido ✓'; btn.className = 'today-plan ok'; return; }
  const parts = missing.map(g => `${GROUP[g].icon}${day.target[g] - (day.actual[g] || 0) > 1 ? '×' + (day.target[g] - (day.actual[g] || 0)) : ''}`);
  btn.textContent = `📋 Falta hoy: ${parts.join(' ')}` + (pend.length ? ` · pendiente: ${pend.map(g => GROUP[g].icon).join(' ')}` : '');
  btn.className = 'today-plan';
}

// ───────────────────────── Progreso (semana, mes, año) ─────────────────────────

const PROGRESS_SINCE_DEFAULT = '2026-11-17';   // inicio del esquema de menú ideal actual
const progressSince = () => store.get('progressSince', PROGRESS_SINCE_DEFAULT);
const MONTHS_LONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const LEVEL_TEXT = { good: 'bien', mid: 'regular', bad: 'mal', todo: 'pendiente', none: 'sin datos', off: 'antes del esquema actual' };

// Plato Harvard básico: verdura (o fruta), proteína y cereal integral. Aceite y agua no se pueden
// saber bien por el texto; las bebidas azucaradas ya restan como "no sano".
const HARVARD_CORE = ['verdura', 'proteína', 'integral'];

/** Plato Harvard básico de una celda del Sheet: parte que cumple (0..1). */
function harvardScore(text) {
  const drinks = (String(text).match(/bebidas?\s*:\s*([^.\n]*)/i) || [])[1] || '';
  const r = harvardAuto(text, drinks);
  return HARVARD_CORE.filter(k => r[k]).length / HARVARD_CORE.length;
}

/** Nota de cada día en [from, to] (ISO), con el esquema actual. */
function progressDays(from, to) {
  const scheme = currentScheme();
  const today = todayIso();
  const since = progressSince();
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const view = viewDay(d);
    if (d < since || d > today || !scheme) { out.push({ date: d, off: d < since, future: d > today, known: view.known }); continue; }
    const trained = !!((view.slots.ENT || '').trim() || (view.slots.GYM || '').trim());
    const ev = evaluateDay(scheme[weekdayIndex(d)], view.slots, state.overrides, trained);
    const sc = scoreDay(ev, view.slots, d === today ? 'today' : 'past', harvardScore);
    const cfg = state.config || {};
    applyLevelOverrides(sc, view.slots, d, cfg.LEVEL_DAYS, cfg.LEVEL_DISHES);
    applyPautas(sc, view.slots, state.overrides);
    const micro = microbiotaDay(view.slots, d === today ? 'today' : 'past', state.overrides);
    out.push({ date: d, known: view.known, slots: view.slots, ...sc, micro });
  }
  return out;
}

function progressRange() {
  const p = state.progress;
  const a = parseIso(p.anchor);
  if (p.period === 'week') { const from = mondayOf(p.anchor); return { from, to: addDays(from, 6) }; }
  if (p.period === 'month') {
    return { from: isoDate(new Date(a.getFullYear(), a.getMonth(), 1)), to: isoDate(new Date(a.getFullYear(), a.getMonth() + 1, 0)) };
  }
  return { from: `${a.getFullYear()}-01-01`, to: `${a.getFullYear()}-12-31` };
}

function progressLabel() {
  const p = state.progress;
  const a = parseIso(p.anchor);
  if (p.period === 'week') return weekLabel(mondayOf(p.anchor));
  if (p.period === 'month') return `${capFirst(MONTHS_LONG[a.getMonth()])} ${a.getFullYear()}`;
  return `Año ${a.getFullYear()}`;
}

function stepProgress(n) {
  const p = state.progress;
  const a = parseIso(p.anchor);
  if (p.period === 'week') p.anchor = addDays(p.anchor, 7 * n);
  else if (p.period === 'month') p.anchor = isoDate(new Date(a.getFullYear(), a.getMonth() + n, 1));
  else p.anchor = `${a.getFullYear() + n}-01-01`;
  renderProgress();
  loadProgressData();
}

/** Descarga las semanas que faltan (solo desde el inicio del esquema y hasta hoy). */
let progressLoading = false;
async function loadProgressData() {
  if (progressLoading || !state.settings.url) return;
  const { from, to } = progressRange();
  const start = from < progressSince() ? progressSince() : from;
  const end = to > todayIso() ? todayIso() : to;
  if (start > end) return;
  const recent = addDays(todayIso(), -14);
  const weeks = [];
  for (let m = mondayOf(start); m <= end; m = addDays(m, 7)) {
    const have = [0, 1, 2, 3, 4, 5, 6].every(i => dayCache(addDays(m, i)) || addDays(m, i) > todayIso());
    // Las semanas recientes se refrescan; las antiguas, solo si faltan días.
    if (!have || addDays(m, 6) >= recent) weeks.push(m);
  }
  if (!weeks.length) return;
  progressLoading = true;
  try {
    for (const m of weeks) {
      await loadWeek(m, !dayCache(m));
      if (state.view === 'progress') renderProgress();
    }
  } finally {
    progressLoading = false;
  }
}

function pcell(level, title, onClick) {
  const c = document.createElement(onClick ? 'button' : 'span');
  if (onClick) { c.type = 'button'; c.addEventListener('click', onClick); }
  c.className = 'pcell ' + level;
  c.title = title;
  c.setAttribute('aria-label', title);
  return c;
}

const pct = s => (s == null ? '' : `${Math.floor(s * 100 + 1e-9)} %`);
const avg = list => { const v = list.filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

/** Abre el Menú ideal de la semana de ese día. */
function openDayInPlan(date) {
  state.date = date;
  state.weekStart = mondayOf(date);
  switchView('plan');
}

function renderProgress() {
  const p = state.progress;
  $('#dateText').textContent = progressLabel();
  $('#dateInput').value = p.anchor;
  document.querySelectorAll('#progressSeg button').forEach(b => b.classList.toggle('on', b.dataset.p === p.period));
  $('#progressSince').value = progressSince();
  const card = $('#progressCard');
  card.innerHTML = '';
  if (!currentScheme()) {
    card.innerHTML = `<p class="hint">${state.settings.url ? 'Cargando el menú ideal…' : 'Configura la conexión en Ajustes.'}</p>`;
    return;
  }
  const { from, to } = progressRange();
  const days = progressDays(from, to);
  const dayTitle = d => {
    const x = parseIso(d.date);
    const when = `${WEEKDAYS[x.getDay()]} ${x.getDate()} ${MONTHS[x.getMonth()]}`;
    if (d.off) return `${when}: ${LEVEL_TEXT.off}`;
    if (d.future || !d.day) return `${when}: —`;
    if (d.day.pautas) return `${when}: bien por pautas básicas (menú ideal ${pct(d.day.menuScore)})`;
    return `${when}: ${LEVEL_TEXT[d.day.level]}${d.day.score != null ? ' · ' + pct(d.day.score) : ''}`;
  };
  const levelOfDay = d => (d.off ? 'off' : d.future || !d.day ? 'future' : !d.known && d.day.level === 'none' ? 'loading' : d.day.level);
  const scored = days.filter(d => d.day && d.day.score != null);
  const total = avg(scored.map(d => d.day.score));

  const head = document.createElement('div');
  head.className = 'progress-head';
  head.innerHTML = `<h2></h2><span class="pbadge"></span>`;
  head.querySelector('h2').textContent = progressLabel();
  const badge = head.querySelector('.pbadge');
  badge.textContent = total == null ? 'sin datos' : `${pct(total)} · ${LEVEL_TEXT[levelOf(total)]}`;
  badge.classList.add(total == null ? 'none' : levelOf(total));
  card.appendChild(head);

  if (p.period === 'year') {
    // 12 filas (meses) × 31 días: el color del día; a la derecha, la media del mes.
    const grid = document.createElement('div');
    grid.className = 'pgrid year';
    const y = parseIso(from).getFullYear();
    for (let m = 0; m < 12; m++) {
      const label = document.createElement('span');
      label.className = 'plabel';
      label.textContent = capFirst(MONTHS[m]);
      grid.appendChild(label);
      const strip = document.createElement('div');
      strip.className = 'pstrip';
      const monthDays = days.filter(d => parseIso(d.date).getMonth() === m && parseIso(d.date).getFullYear() === y);
      monthDays.forEach(d => strip.appendChild(pcell(levelOfDay(d), dayTitle(d), d.off || d.future ? null : () => openDayInPlan(d.date))));
      for (let i = monthDays.length; i < 31; i++) strip.appendChild(pcell('blank', ''));
      grid.appendChild(strip);
      const mAvg = avg(monthDays.filter(d => d.day).map(d => d.day.score));
      const v = document.createElement('span');
      v.className = 'pval ' + (mAvg == null ? '' : levelOf(mAvg));
      v.textContent = mAvg == null ? '' : pct(mAvg);
      grid.appendChild(v);
    }
    card.appendChild(grid);
    return;
  }

  // Semana y mes: una línea por comida, un cuadro por día; abajo, el día entero.
  const grid = document.createElement('div');
  grid.className = 'pgrid ' + p.period;
  grid.style.setProperty('--n', days.length);
  // Cabecera: inicial del día (semana) o número cada 5 días (mes)
  grid.appendChild(Object.assign(document.createElement('span'), { className: 'plabel' }));
  const hdr = document.createElement('div');
  hdr.className = 'pstrip phead';
  days.forEach((d, i) => {
    const x = parseIso(d.date);
    const t = document.createElement('span');
    t.textContent = p.period === 'week' ? `${WEEKDAYS[x.getDay()].charAt(0).toUpperCase()}${x.getDate()}` : (i === 0 || (i + 1) % 5 === 0 ? String(x.getDate()) : '');
    if (d.date === todayIso()) t.className = 'today';
    hdr.appendChild(t);
  });
  grid.appendChild(hdr);
  grid.appendChild(document.createElement('span'));

  const addRow = (labelText, cellOf, valueOf, cls = '') => {
    const label = document.createElement('span');
    label.className = 'plabel ' + cls;
    label.textContent = labelText;
    grid.appendChild(label);
    const strip = document.createElement('div');
    strip.className = 'pstrip ' + cls;
    days.forEach(d => strip.appendChild(cellOf(d)));
    grid.appendChild(strip);
    const v = valueOf();
    const val = document.createElement('span');
    val.className = 'pval ' + (v == null ? '' : levelOf(v));
    val.textContent = v == null ? '' : pct(v);
    grid.appendChild(val);
  };
  PROGRESS_ROWS.forEach(row => {
    // Post-entreno solo si algún día del periodo lo pedía o lo registraste.
    if (row.key === 'DE' && !days.some(d => d.rows && d.rows.DE.level !== 'none')) return;
    addRow(row.label, d => {
      if (!d.rows) return pcell(levelOfDay(d), dayTitle(d));
      const r = d.rows[row.key];
      const lvl = !d.known && r.level === 'none' ? 'loading' : r.level;
      let title = `${dayTitle(d).split(':')[0]} · ${row.label}: ${LEVEL_TEXT[r.level]}`;
      if (r.score != null) title += ` · ${pct(r.score)}`;
      if (r.missingGroups && r.missingGroups.length) title += ` · falta ${r.missingGroups.map(g => GROUP[g].label.toLowerCase()).join(', ')}`;
      if (r.harvard != null) title += ` · Harvard ${Math.round(r.harvard * 3)}/3`;
      if (r.unhealthy && r.unhealthy.length) title += ` · no sano: ${r.unhealthy.join(', ')}`;
      if (r.missing) title += ' · no registrado';
      if (row.key === 'ENT' && r.text) title += ` · ${r.text}`;
      if (r.manual) title += r.manual === 'day' ? ' · cambiado a mano' : ` · color de «${r.dish}»`;
      const cell = pcell(lvl, title, row.key === 'ENT' ? () => openDayInPlan(d.date) : () => openLevelSheet(d, row));
      if (r.manual) cell.classList.add('manual');
      return cell;
    }, () => row.key === 'ENT'
      ? null
      : avg(days.filter(d => d.rows && d.rows[row.key].score != null).map(d => d.rows[row.key].score)));
  });
  // Microbiota: indicador aparte, no cuenta en la nota del día.
  addRow('🦠 Microbiota', d => {
    if (!d.micro) return pcell(levelOfDay(d), dayTitle(d));
    const lvl = !d.known && d.micro.level === 'none' ? 'loading' : d.micro.level;
    return pcell(lvl, `${dayTitle(d).split(':')[0]} · Microbiota: ${LEVEL_TEXT[d.micro.level]}`, () => openMicroSheet(d));
  }, () => avg(days.filter(d => d.micro && d.micro.score != null).map(d => d.micro.score)), 'pmicro');
  addRow('Día', d => pcell(levelOfDay(d), dayTitle(d), d.off || d.future ? null : () => openDayInPlan(d.date)), () => total, 'pday');
  card.appendChild(grid);

  // Entrenos del periodo
  const trainedDays = days.filter(d => d.rows && d.rows.ENT.level === 'good').length;
  const counted = days.filter(d => d.rows).length;
  const foot = document.createElement('p');
  foot.className = 'hint';
  foot.textContent = counted ? `Entrenaste ${trainedDays} de ${counted} días. Toca una comida para cambiar su color, o el día para verlo en el Menú ideal. Con punto: color cambiado a mano.` : 'Aún no hay días valorados en este periodo.';
  card.appendChild(foot);
}

// ── Cambiar el color de una comida ──

const LEVEL_CHOICES = [
  ['auto', 'Automático'], ['good', '🟩 Bien'], ['mid', '🟨 Regular'], ['bad', '🟥 Mal'], ['none', '⬜ No cuenta']
];
let levelEdit = null;

function openLevelSheet(d, row) {
  const r = d.rows[row.key];
  const x = parseIso(d.date);
  const text = String((d.slots || {})[row.key] || '').trim();
  const cfg = state.config || {};
  const dayKey = `${d.date}|${row.key}`;
  const current = (cfg.LEVEL_DAYS || {})[dayKey] || 'auto';
  const rule = text ? dishRuleFor(text, cfg.LEVEL_DISHES) : null;
  levelEdit = { d, row, dayKey, choice: current, rule, text };
  $('#levelTitle').textContent = `${row.label} · ${WEEKDAYS[x.getDay()]} ${x.getDate()} ${MONTHS[x.getMonth()]}`;
  $('#levelText').textContent = text ? text.split('\n').join(' · ') : 'No hay nada registrado.';
  const auto = r.auto || r.level;
  const why = [];
  if (r.missing) why.push('tocaba y no está registrada');
  if (r.harvard != null && !r.missing) why.push(`Harvard ${Math.round(r.harvard * 3)}/3`);
  if (r.menu != null) why.push(`menú ideal ${Math.round(r.menu * 100)} %`);
  if (r.unhealthy && r.unhealthy.length) why.push(`no sano: ${r.unhealthy.join(', ')}`);
  $('#levelWhy').textContent = `Propuesto: ${LEVEL_TEXT[auto] || '—'}${why.length ? ' (' + why.join(' · ') + ')' : ''}.`;
  $('#levelRule').hidden = !rule;
  if (rule) $('#levelRuleText').textContent = `Este plato tiene color fijo: «${rule.dish}» → ${LEVEL_TEXT[rule.level]}.`;
  $('#levelRemember').checked = false;
  $('#levelRemember').disabled = !text;
  $('#levelDish').value = text ? dishKey(text) : '';
  $('#levelDish').hidden = true;
  const canSave = !state.scriptVersion || state.scriptVersion >= SCRIPT_REQUIRED;
  $('#levelOld').hidden = canSave;
  $('#levelSave').disabled = !canSave;
  renderLevelChoices();
  $('#levelSheet').showModal();
}

function renderLevelChoices() {
  const box = $('#levelChoices');
  box.innerHTML = '';
  LEVEL_CHOICES.forEach(([k, label]) => box.appendChild(makeChip(label, {
    on: levelEdit.choice === k,
    onClick: () => { levelEdit.choice = k; renderLevelChoices(); }
  })));
}

function saveLevel(e) {
  e.preventDefault();
  const cfg = state.config || {};
  const { dayKey, choice } = levelEdit;
  const days = { ...(cfg.LEVEL_DAYS || {}) };
  const dishes = { ...(cfg.LEVEL_DISHES || {}) };
  const remember = $('#levelRemember').checked && ['good', 'mid', 'bad', 'auto'].includes(choice);
  const dish = dishKey($('#levelDish').value);
  if (remember && dish) {
    // Color fijo para el plato: manda en todos los días (salvo los cambiados a mano ese día).
    if (choice === 'auto') delete dishes[dish]; else dishes[dish] = choice;
    delete days[dayKey];
    saveConfig('LEVEL_DISHES', dishes);
    toast(choice === 'auto' ? `«${dish}» vuelve al color automático` : `«${dish}» saldrá siempre ${LEVEL_TEXT[choice]}`);
  } else {
    if (choice === 'auto') delete days[dayKey]; else days[dayKey] = choice;
    // Solo se guardan los últimos 400 días (límite de tamaño del script).
    const oldest = addDays(todayIso(), -400);
    for (const k of Object.keys(days)) if (k.slice(0, 10) < oldest) delete days[k];
    toast('Color cambiado ✓');
  }
  saveConfig('LEVEL_DAYS', days);
  $('#levelSheet').close();
  renderProgress();
}

function removeDishRule() {
  const dishes = { ...((state.config || {}).LEVEL_DISHES || {}) };
  delete dishes[levelEdit.rule.dish];
  saveConfig('LEVEL_DISHES', dishes);
  toast(`«${levelEdit.rule.dish}» vuelve al color automático`);
  $('#levelSheet').close();
  renderProgress();
}

// ───────────────────────── Configuración guardada en el script ─────────────────────────

/** Descarga listas, diccionario y correcciones. */
async function loadConfig() {
  if (!state.settings.url || !navigator.onLine) return;
  try {
    const res = await api({ action: 'config' });
    // Lo que aún está en la cola manda sobre lo del servidor.
    const queued = Object.fromEntries(state.queue.filter(op => op.op === 'config').map(op => [op.name, op.value]));
    state.config = { ...res.config, ...queued };
    Object.keys(queued).forEach(k => { if (queued[k] === null) delete state.config[k]; });
    state.overrides = { ...res.overrides };
    state.queue.filter(op => op.op === 'groups').forEach(op => {
      if (op.groups === null) delete state.overrides[op.key]; else state.overrides[op.key] = op.groups;
    });
    state.scriptVersion = res.version;
    state.configLoaded = true;
    store.set('config', state.config);
    store.set('overrides', state.overrides);
    setCustomDictionary(state.config.DICT_CUSTOM);
    if (state.view === 'config') renderConfig(); else render();
  } catch (err) {
    state.lastError = err.message;
    renderSync();
  }
}

/** Guarda un ajuste (en el móvil al momento; en el script en cuanto haya conexión). */
function saveConfig(name, value) {
  state.config = state.config || {};
  if (value === null) delete state.config[name]; else state.config[name] = value;
  store.set('config', state.config);
  state.queue = state.queue.filter(op => !(op.op === 'config' && op.name === name));
  state.queue.push({ id: uid(), at: Date.now(), op: 'config', name, value });
  store.set('queue', state.queue);
  clearTimeout(saveConfig.timer);
  saveConfig.timer = setTimeout(flush, 800);   // agrupa varios cambios seguidos
  renderSync();
}

// ── Listas de botones (presets) ──

const AUTO_ADD_MIN = 3;   // veces en los últimos 30 días para añadirse sola
const PRESET_LISTS = [
  ...FOOD_SLOT_KEYS.map(k => ({ name: k, label: SLOT[k].short || SLOT[k].label, source: h => (h[k] || {}).items, seed: 16 })),
  { name: 'BEBIDAS', label: '💧 Bebida', source: h => (h.ALL || {}).bebidas, seed: 8, defaults: ['Agua'] },
  { name: 'SUPLEMENTOS', label: '💊 Suplementos', source: h => (h.ALL || {}).suplementos, seed: 6 },
  { name: 'LUGARES', label: '📍 Lugares', source: h => (h.ALL || {}).lugares, seed: 5, defaults: ['En casa', 'En la oficina', 'En restaurante'] }
];
const PRESET = Object.fromEntries(PRESET_LISTS.map(p => [p.name, p]));

/**
 * Botones de una lista, ordenados por uso. La primera vez se rellena con lo más usado del
 * histórico; después se añade solo lo que registres AUTO_ADD_MIN veces en 30 días
 * (salvo que lo hayas quitado).
 */
function presetItems(name) {
  const def = PRESET[name];
  const rows = (state.history && def.source(state.history)) || [];
  const cfgName = 'PRESETS_' + name;
  let cfg = state.config && state.config[cfgName];
  const dedupe = list => { const seen = new Set(); return list.filter(t => { const k = keyOf(t); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
  if (!cfg) {
    const seed = dedupe([...(def.defaults || []), ...rows.slice(0, def.seed).map(r => r[0])]);
    // Solo se guarda cuando ya sabemos lo que hay en el script (si no, se pisaría).
    if (!state.configLoaded || !state.history) return seed;
    cfg = { items: seed, hidden: [], auto: [] };
    saveConfig(cfgName, cfg);
  }
  const keys = new Set(cfg.items.map(keyOf));
  const hidden = new Set(cfg.hidden || []);
  const added = rows.filter(r => (r[2] || 0) >= AUTO_ADD_MIN && !keys.has(keyOf(r[0])) && !hidden.has(keyOf(r[0])));
  if (added.length && state.configLoaded) {
    cfg = { ...cfg, items: [...cfg.items, ...added.map(r => r[0])], auto: [...(cfg.auto || []), ...added.map(r => keyOf(r[0]))] };
    saveConfig(cfgName, cfg);
  }
  const rank = new Map(rows.map((r, i) => [keyOf(r[0]), i]));
  return cfg.items
    .map((t, i) => ({ t, r: rank.has(keyOf(t)) ? rank.get(keyOf(t)) : 1000 + i }))
    .sort((a, b) => a.r - b.r)
    .map(x => x.t);
}

function presetConfig(name) {
  presetItems(name);   // asegura que exista
  const c = state.config && state.config['PRESETS_' + name];
  return c ? { items: [...c.items], hidden: [...(c.hidden || [])], auto: [...(c.auto || [])] } : null;
}

function editPreset(name, fn) {
  const cfg = presetConfig(name);
  if (!cfg) { toast('Conéctate primero para cargar tus listas'); return; }
  fn(cfg);
  saveConfig('PRESETS_' + name, cfg);
  renderPresetEditor();
}

// ───────────────────────── Pantalla de Ajustes ─────────────────────────

function renderConfig() {
  $('#dateText').textContent = 'Ajustes';
  $('#urlInput').value = state.settings.url;
  $('#tokenInput').value = state.settings.token;
  $('#settingsStatus').textContent = state.lastError ? `Último error: ${state.lastError}` : '';
  $('#appVersion').textContent = `App: versión ${APP_VERSION}`;
  $('#scriptVersion').textContent = state.scriptVersion
    ? `Script de Google: versión ${state.scriptVersion}${state.scriptVersion < SCRIPT_REQUIRED ? ' ⚠︎ actualízalo (Implementar → Nueva versión)' : ''}`
    : 'Script de Google: sin datos (conéctate para comprobarlo)';
  renderSync();
  renderPresetEditor();
  renderDictEditor();
  renderStravaConfig();
}

function renderPresetEditor() {
  const name = state.presetTab || 'DES';
  const tabs = $('#presetTabs');
  tabs.innerHTML = '';
  PRESET_LISTS.forEach(p => tabs.appendChild(makeChip(p.label, {
    on: p.name === name, cls: 'small',
    onClick: () => { state.presetTab = p.name; renderPresetEditor(); }
  })));
  const cfg = presetConfig(name);
  const list = $('#presetList');
  list.innerHTML = '';
  const items = cfg ? presetItems(name) : presetItems(name);
  const auto = new Set(cfg ? cfg.auto : []);
  items.forEach(t => {
    const li = document.createElement('li');
    const input = document.createElement('input');
    input.type = 'text';
    input.value = t;
    input.setAttribute('aria-label', 'Editar');
    input.addEventListener('change', () => {
      const v = input.value.trim();
      if (!v || v === t) { input.value = t; return; }
      editPreset(name, c => {
        c.items = c.items.map(x => (x === t ? v : x));
        if (keyOf(v) !== keyOf(t) && !c.hidden.includes(keyOf(t))) c.hidden.push(keyOf(t));   // que no vuelva el nombre viejo
        c.hidden = c.hidden.filter(h => h !== keyOf(v));
      });
    });
    li.appendChild(input);
    if (auto.has(keyOf(t))) { const b = document.createElement('span'); b.className = 'badge'; b.textContent = 'auto'; b.title = 'Añadido solo por uso reciente'; li.appendChild(b); }
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'icon-btn small-x';
    del.textContent = '✕';
    del.setAttribute('aria-label', `Quitar ${t}`);
    del.addEventListener('click', () => editPreset(name, c => {
      c.items = c.items.filter(x => x !== t);
      if (!c.hidden.includes(keyOf(t))) c.hidden.push(keyOf(t));
    }));
    li.appendChild(del);
    list.appendChild(li);
  });
  if (!items.length) { const li = document.createElement('li'); li.className = 'hint'; li.textContent = 'Vacía. Añade algo abajo.'; list.appendChild(li); }

  const hidden = cfg ? cfg.hidden : [];
  $('#presetHiddenCount').textContent = hidden.length;
  $('#presetHiddenBox').hidden = !hidden.length;
  const hbox = $('#presetHidden');
  hbox.innerHTML = '';
  hidden.forEach(k => hbox.appendChild(makeChip(`↺ ${k}`, {
    cls: 'small', title: 'Volver a permitir',
    onClick: () => editPreset(name, c => { c.hidden = c.hidden.filter(h => h !== k); })
  })));
}

function addPreset(e) {
  e.preventDefault();
  const v = $('#presetAddInput').value.trim();
  if (!v) return;
  const name = state.presetTab || 'DES';
  editPreset(name, c => {
    if (!c.items.some(x => keyOf(x) === keyOf(v))) c.items.unshift(v);
    c.hidden = c.hidden.filter(h => h !== keyOf(v));
  });
  $('#presetAddInput').value = '';
}

function dictCustom() {
  const c = (state.config && state.config.DICT_CUSTOM) || {};
  return { add: { ...(c.add || {}) }, remove: { ...(c.remove || {}) } };
}

function saveDict(custom) {
  saveConfig('DICT_CUSTOM', custom);
  setCustomDictionary(custom);
  renderDictEditor();
}

function renderDictEditor() {
  const box = $('#dictGroups');
  const openGroups = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.g));
  box.innerHTML = '';
  GROUPS.forEach(({ key }) => {
    const words = dictionaryWords(key);
    const d = document.createElement('details');
    d.className = 'dict-group';
    d.dataset.g = key;
    d.open = openGroups.has(key);
    const sum = document.createElement('summary');
    sum.textContent = `${groupLabel(key)} (${words.length})`;
    d.appendChild(sum);
    const chips = document.createElement('div');
    chips.className = 'chips';
    words.forEach(({ word, custom }) => chips.appendChild(makeChip(`${custom ? '✎ ' : ''}${word} ✕`, {
      cls: 'small' + (custom ? ' custom' : ''),
      title: 'Quitar',
      onClick: () => {
        if (!confirm(`¿Quitar "${word}" de ${GROUP[key].label}?`)) return;
        const c = dictCustom();
        if (custom) c.add[key] = (c.add[key] || []).filter(w => keyOf(w) !== keyOf(word));
        else c.remove[key] = [...(c.remove[key] || []), word];
        saveDict(c);
      }
    })));
    d.appendChild(chips);
    const add = document.createElement('form');
    add.className = 'add-row';
    add.innerHTML = '<input type="text" placeholder="Añadir palabra…" autocomplete="off"><button type="submit" class="ghost">Añadir</button>';
    add.addEventListener('submit', e => {
      e.preventDefault();
      const v = add.querySelector('input').value.trim().toLowerCase();
      if (!v) return;
      const c = dictCustom();
      c.remove[key] = (c.remove[key] || []).filter(w => keyOf(w) !== keyOf(v));
      if (!dictionaryWords(key).some(w => keyOf(w.word) === keyOf(v))) c.add[key] = [...(c.add[key] || []), v];
      saveDict(c);
    });
    d.appendChild(add);
    const c = dictCustom();
    if ((c.add[key] || []).length || (c.remove[key] || []).length) {
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'link small';
      reset.textContent = 'Restablecer este grupo';
      reset.addEventListener('click', () => {
        if (!confirm(`¿Volver a las palabras originales de ${GROUP[key].label}?`)) return;
        const cc = dictCustom();
        delete cc.add[key];
        delete cc.remove[key];
        saveDict(cc);
      });
      d.appendChild(reset);
    }
    box.appendChild(d);
  });

  const list = $('#overrideList');
  list.innerHTML = '';
  const entries = Object.entries(state.overrides || {});
  if (!entries.length) { const li = document.createElement('li'); li.className = 'hint'; li.textContent = 'Aún no has corregido nada.'; list.appendChild(li); }
  entries.sort((a, b) => a[0].localeCompare(b[0])).forEach(([k, gs]) => {
    const li = document.createElement('li');
    const t = document.createElement('button');
    t.type = 'button';
    t.className = 'override-text';
    t.textContent = `${k} → ${gs.length ? gs.map(g => GROUP[g].icon).join(' ') : 'ningún grupo'}`;
    t.addEventListener('click', () => openGroupsEditor(k, renderDictEditor));
    li.appendChild(t);
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'icon-btn small-x';
    del.textContent = '✕';
    del.setAttribute('aria-label', `Borrar corrección ${k}`);
    del.addEventListener('click', () => {
      delete state.overrides[k];
      store.set('overrides', state.overrides);
      state.queue.push({ id: uid(), at: Date.now(), op: 'groups', key: k, groups: null });
      store.set('queue', state.queue);
      renderDictEditor();
      flush();
    });
    li.appendChild(del);
    list.appendChild(li);
  });
}

// ───────────────────────── ¿Qué como? ─────────────────────────

const EAT_SLOTS = ['DES', 'MM1', 'MM2', 'COM', 'MER', 'AE', 'DU', 'DE', 'CEN'];
const MAIN_SLOTS = ['DES', 'COM', 'MER', 'CEN'];

/** Platos candidatos para una comida: combinaciones, tu lista de botones y el histórico. */
function mealCandidates(slotKey) {
  const h = state.history || {};
  const texts = [];
  const seen = new Set();
  const add = (t, combo, product = false) => {
    const k = keyOf(t);
    if (!k || seen.has(k)) return;
    seen.add(k);
    texts.push({ text: t, combo, product });
  };
  store.get('fav:' + slotKey, []).forEach(t => add(t, listOf(t).length > 1));
  ((h[slotKey] || {}).combos || []).forEach(r => add(r[0], true));
  presetItems(slotKey).forEach(t => add(t, false));
  ((h[slotKey] || {}).items || []).forEach(r => add(r[0], false));
  ((h.ALL || {}).items || []).slice(0, 150).forEach(r => add(r[0], false));
  NUTRI.defaults.forEach(t => add(t, false));   // lo que recomienda la nutricionista, aunque no esté en el histórico
  productsFor(slotKey).forEach(t => add(t, false, true));   // productos de Mercadona recomendados
  if (slotKey === 'CEN') NUTRI.dinnerIdeas.forEach(t => add(t, true));   // cenas que recomienda la nutricionista
  // Propuestas cortas y realistas: nada de ensaladas de seis ingredientes ni platos de restaurante.
  return texts
    .filter(c => c.text.length <= 60 && listOf(c.text).length <= 3)
    .map(c => ({ ...c, groups: withDerived(classifyMeal(c.text, state.overrides).groups, c.text) }))
    .filter(c => c.groups.length);
}

function renderEat() {
  const d = parseIso(state.date);
  const isToday = state.date === todayIso();
  $('#dateText').textContent = `${isToday ? 'Hoy, ' : ''}${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  const cards = $('#eatCards');
  const done = $('#eatDone');
  cards.innerHTML = '';
  done.innerHTML = '';
  const xt = xmasTip(state.date);
  $('#xmasTip').textContent = xt;
  $('#xmasTip').hidden = !xt;
  if (!currentScheme()) {
    $('#eatIntro').textContent = state.settings.url ? 'Cargando tu menú ideal…' : 'Configura la conexión en Ajustes.';
    return;
  }
  const week = computeWeek(mondayOf(state.date));
  const day = week.days.find(x => x.date === state.date);
  const view = viewDay(state.date);
  const pend = Object.keys(week.pending);
  $('#eatIntro').textContent = pend.length
    ? `Propuestas con tus platos de siempre para cumplir el menú de hoy y recuperar lo pendiente de la semana: ${pend.map(groupLabel).join(', ')}.`
    : 'Propuestas con tus platos de siempre para cumplir el menú ideal de hoy.';

  state.eatVariant = state.eatVariant || {};
  // Contexto para las indicaciones de la nutricionista
  const schemeDay = currentScheme()[weekdayIndex(state.date)] || {};
  const trainText = [view.slots.ENT, view.slots.GYM].map(x => (x || '').trim()).filter(Boolean).join(' ');
  const trainingDay = !!(trainText || (schemeDay.training || '').trim());
  // Bici: lo registrado manda; si aún no hay entreno, lo que dice el esquema para hoy.
  const bikeDay = trainText ? BIKE_RE.test(view.slots.ENT || '') : BIKE_RE.test(schemeDay.training || '');
  const lastDinner = withDerived(classifyMeal(viewDay(addDays(state.date, -1)).slots.CEN || '', state.overrides).groups, '');
  const dinnerPrefer = lastDinner.includes('HUEVO') && !lastDinner.includes('PESCADO') ? 'PESCADO'
    : lastDinner.includes('PESCADO') && !lastDinner.includes('HUEVO') ? 'HUEVO' : null;
  const microToday = microbiotaDay(view.slots, 'today', state.overrides);
  renderMicroCard(microToday);
  let first = true;
  // Lo que ya cubren las propuestas anteriores del día (para no repetir plato ni lo pendiente).
  const plannedPending = new Set();
  const usedTexts = new Set();
  EAT_SLOTS.forEach(slot => {
    const exp = day && day.expectedSlots[slot];
    const has = (view.slots[slot] || '').trim();
    if (has) {
      if (exp || MAIN_SLOTS.includes(slot)) {
        const p = document.createElement('p');
        p.className = 'eat-done';
        p.textContent = `✓ ${SLOT[slot].label}: ${has.split('\n').join(' · ')}`;
        done.appendChild(p);
      }
      return;
    }
    const bikeDuring = slot === 'DU' && bikeDay;
    if (!exp && !MAIN_SLOTS.includes(slot) && !bikeDuring) return;
    let wanted = suggestGroups(week, state.date, slot)
      .filter(w => !(w.reason === 'pending' && plannedPending.has(w.g) && (w.count || 1) <= 1));
    // Cenas: huevo o pescado (alternando); otras proteínas pendientes, mejor en la comida.
    // Si el menú ideal ya pide una proteína para la cena, manda esa (así se alternan huevo y pescado).
    if (slot === 'CEN') {
      const schemeProtein = wanted.some(w => w.reason === 'scheme' && PROTEINS.includes(w.g));
      wanted = wanted.filter(w => w.reason !== 'pending' || !PROTEINS.includes(w.g) || (!schemeProtein && NUTRI.dinnerProteins.includes(w.g)));
    }
    const needs = wanted.map(w => ({ g: w.g, weight: (w.reason === 'pending' ? 3 : 1) + (slot === 'CEN' && w.g === dinnerPrefer ? 1 : 0) }));
    const fishNote = ((exp && exp.groups.find(x => x.g === 'PESCADO')) || {}).note || '';
    const micro = { pro: !microToday.pro.length, pre: MICRO_MAIN.includes(slot) && !microToday.pre[slot].length };
    const ctx = { slot, trainingDay, fishNote: /azul/.test(fishNote) ? 'azul' : /blanco/.test(fishNote) ? 'blanco' : '', dinnerPrefer, needed: new Set(wanted.map(w => w.g)), micro };
    const cands = applyNutriPrefs(mealCandidates(slot).filter(c => !usedTexts.has(keyOf(c.text))), ctx);
    const proposals = bikeDuring ? [{ parts: [NUTRI.bikeDuring.food], drinks: NUTRI.bikeDuring.drinks, covers: [], later: [], missing: [] }]
      : needs.length ? proposeMeals(needs, cands) : [];
    const v = (state.eatVariant[slot] || 0) % Math.max(1, proposals.length);
    const prop = proposals[v];
    if (prop) {
      prop.parts.forEach(t => { if (classifyMeal(t, state.overrides).groups.some(g => ['PESCADO', 'CARNE', 'HUEVO', 'LEGUMBRE'].includes(g))) usedTexts.add(keyOf(t)); });
      wanted.filter(w => w.reason === 'pending' && prop.covers.includes(w.g)).forEach(w => plannedPending.add(w.g));
    }

    const card = document.createElement('section');
    card.className = 'card eat-card' + (first ? ' next' : '');
    first = false;
    const head = document.createElement('div');
    head.className = 'eat-head';
    head.innerHTML = '<h3></h3><span class="hint"></span>';
    head.querySelector('h3').textContent = `${SLOT[slot].icon} ${SLOT[slot].label}`;
    head.querySelector('.hint').textContent = bikeDuring ? '🚴 bici' : exp && exp.training ? '🏃 hoy entrenas' : exp && exp.libre ? '✨ con algo a elegir' : '';
    card.appendChild(head);

    const want = document.createElement('div');
    want.className = 'chips';
    wanted.forEach(w => {
      const c = document.createElement('span');
      c.className = 'gchip ' + (prop && prop.covers.includes(w.g) ? 'ok' : prop && prop.later.includes(w.g) ? 'future' : 'miss');
      c.textContent = groupLabel(w.g) + (w.reason === 'pending' ? ' · pendiente' : '') + (w.note ? ` (${w.note})` : '');
      want.appendChild(c);
    });
    if (exp && exp.during && !bikeDuring) { const c = document.createElement('span'); c.className = 'gchip future'; c.textContent = exp.note ? `💧 durante: ${exp.note}` : '💧 algo durante el entreno'; want.appendChild(c); }
    card.appendChild(want);

    const body = document.createElement('div');
    body.className = 'eat-proposal';
    if (prop) {
      const text = capFirst(prop.parts.map((t, i) => (i ? lowFirst(t) : t)).join(', ')) + (prop.drinks ? `. Bebida: ${prop.drinks}` : '');
      body.innerHTML = '<p class="eat-text"></p>';
      body.querySelector('.eat-text').textContent = text;
      if (bikeDuring) {
        const m = document.createElement('p');
        m.className = 'hint';
        m.textContent = `${capFirst(NUTRI.bikeDuring.note)}: 1 guayaba, bebida isotónica y agua.`;
        body.appendChild(m);
      }
      const tips = [];
      if (ctx.fishNote === 'azul' && wanted.some(w => w.g === 'PESCADO')) tips.push('pescado azul: salmón, boquerones o sardinillas');
      if (ctx.fishNote === 'blanco' && wanted.some(w => w.g === 'PESCADO')) tips.push('pescado blanco: merluza, bacalao, rape, lubina…');
      if (wanted.some(w => w.g === 'FS')) tips.push('frutos secos: nueces, avellanas o almendras');
      if (wanted.some(w => w.g === 'FRUTA')) tips.push(trainingDay ? 'hoy entrenas: el plátano va bien' : 'sin entreno: mejor otra fruta que el plátano');
      if (slot === 'CEN') tips.push('cena: ensalada de pimiento rojo con patata y boquerones o sardinillas, o crema de verduras con 2 huevos duros y pan integral; nada de yogur con avena');
      if (['COM', 'CEN'].includes(slot)) tips.push('si comes fuera, para en un 7 de 10');
      if (slot === 'CEN' && dinnerPrefer) tips.push(`ayer cenaste ${dinnerPrefer === 'PESCADO' ? 'huevo' : 'pescado'}: hoy toca ${dinnerPrefer === 'PESCADO' ? 'pescado' : 'huevo'}`);
      if (tips.length) {
        const m = document.createElement('p');
        m.className = 'hint nutri-tip';
        m.textContent = `👩‍⚕️ ${capFirst(tips.join(' · '))}.`;
        body.appendChild(m);
      }
      if (prop.later.length) {
        const m = document.createElement('p');
        m.className = 'hint';
        m.textContent = `${prop.later.map(groupLabel).join(', ')}: para otra comida (un solo plato de proteína por comida).`;
        body.appendChild(m);
      }
      if (prop.missing.length) {
        const m = document.createElement('p');
        m.className = 'hint';
        m.textContent = `No encuentro en tu histórico nada para: ${prop.missing.map(groupLabel).join(', ')}. Añádelo tú.`;
        body.appendChild(m);
      }
      const actions = document.createElement('div');
      actions.className = 'actions';
      if (proposals.length > 1) {
        const other = document.createElement('button');
        other.type = 'button';
        other.className = 'ghost';
        other.textContent = `Otra idea (${v + 1}/${proposals.length})`;
        other.addEventListener('click', () => { state.eatVariant[slot] = v + 1; renderEat(); });
        actions.appendChild(other);
      }
      const reg = document.createElement('button');
      reg.type = 'button';
      reg.className = 'primary';
      reg.textContent = 'Registrar esto';
      reg.addEventListener('click', () => registerProposal(slot, prop.parts, prop.drinks));
      actions.appendChild(reg);
      body.appendChild(actions);
    } else {
      body.innerHTML = `<p class="hint">${wanted.length ? 'Aún no tengo platos en tu histórico para proponerte algo.' : 'El menú ideal no pide nada concreto: lo que te apetezca.'}</p>`;
      const reg = document.createElement('button');
      reg.type = 'button';
      reg.className = 'ghost';
      reg.textContent = 'Registrar';
      reg.addEventListener('click', () => { switchView('register'); openEntry(slot); });
      body.appendChild(reg);
    }
    card.appendChild(body);
    cards.appendChild(card);
  });
  if (!cards.children.length) {
    const p = document.createElement('p');
    p.className = 'card';
    p.textContent = '🎉 Ya has registrado todas las comidas de hoy.';
    cards.appendChild(p);
  }
}

/** Abre el registro de esa comida con la propuesta ya escrita, para ajustarla y guardar. */
function registerProposal(slot, parts, drinks) {
  switchView('register');
  openEntry(slot);
  const ta = $('#foodText');
  ta.value = capFirst(parts.map((t, i) => (i ? lowFirst(t) : t)).join(', '));
  ta.dispatchEvent(new Event('input'));
  if (drinks) {
    const d = $('#drinkText');
    d.value = drinks;
    d.dispatchEvent(new Event('input'));
  }
}

// ───────────────────────── Strava ─────────────────────────

const STRAVA_MIN_GAP = 5 * 60 * 1000;

/** Pide al script las actividades nuevas (y con "escribir solo", las escribe). */
async function syncStrava(force) {
  if (!state.settings.url || !navigator.onLine) return;
  const s = state.strava;
  if (s.status && !s.status.connected && !force) return;
  if (!force && Date.now() - (s.at || 0) < STRAVA_MIN_GAP) return;
  try {
    const res = await api({ action: 'stravaSync' });
    const resolved = new Set(state.queue.filter(op => op.op === 'stravaMark').map(op => op.stravaId));
    state.strava = { status: res.strava, pending: res.pending.filter(e => !resolved.has(e.id)), at: Date.now() };
    store.set('strava', state.strava);
    if (res.written.length) {
      toast(`Strava: añadido ${res.written.map(e => e.line.replace(/^\d{1,2}:\d{2}\s*/, '')).join(' · ')}`);
      for (const d of new Set(res.written.map(e => e.date))) await refreshDay(d);
    }
    if (state.view === 'config') renderStravaConfig();
    else render();
  } catch (err) {
    state.lastError = err.message;
    renderSync();
  }
}

function renderStravaCard() {
  const card = $('#stravaCard');
  const list = $('#stravaList');
  const pending = (state.strava.pending || []);
  card.hidden = !pending.length;
  list.innerHTML = '';
  pending.forEach(e => {
    const row = document.createElement('div');
    row.className = 'strava-item';
    const d = parseIso(e.date);
    const title = document.createElement('p');
    title.className = 'strava-line';
    title.textContent = e.line;
    const meta = document.createElement('p');
    meta.className = 'hint';
    meta.textContent = `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} · ${SLOT[e.slot].label}${e.name ? ' · «' + e.name + '»' : ''}`;
    row.append(title, meta);
    if (e.existing) {
      const ex = document.createElement('p');
      ex.className = 'hint';
      ex.textContent = `Ya tienes en el Sheet: ${e.existing.split('\n').join(' · ')}`;
      row.appendChild(ex);
    }
    if (e.error) {
      const er = document.createElement('p');
      er.className = 'hint';
      er.textContent = `⚠︎ ${e.error}`;
      row.appendChild(er);
    }
    const actions = document.createElement('div');
    actions.className = 'actions';
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'ghost';
    dismiss.textContent = 'Descartar';
    dismiss.addEventListener('click', () => resolveStrava(e.id, 'dismissed'));
    const review = document.createElement('button');
    review.type = 'button';
    review.className = 'primary';
    review.textContent = 'Revisar y añadir';
    review.disabled = !!e.error;
    review.addEventListener('click', () => reviewStrava(e));
    actions.append(dismiss, review);
    row.appendChild(actions);
    list.appendChild(row);
  });
}

/** Abre el registro de esa actividad con la línea ya escrita, para añadir "base", "ritmo bajo"… */
function reviewStrava(e) {
  if (state.view !== 'register') switchView('register');
  setDate(e.date);
  openEntry(e.slot);
  form.stravaId = e.id;
  form.mode = 'text';
  applyMode();
  $('#timeInput').value = e.time.padStart(5, '0');
  $('#lineText').value = e.line;
  form.lineDirty = true;
  updateLine();
}

function resolveStrava(id, status) {
  state.strava.pending = (state.strava.pending || []).filter(e => e.id !== id);
  store.set('strava', state.strava);
  state.queue.push({ id: uid(), at: Date.now(), op: 'stravaMark', stravaId: id, status });
  store.set('queue', state.queue);
  render();
  flush();
}

function renderStravaConfig() {
  const st = state.strava.status;
  $('#stravaSetup').hidden = !st || st.configured;
  $('#stravaStatus').textContent = !st ? 'Comprobando…'
    : !st.configured ? 'Sin configurar.'
      : st.connected ? `✓ Conectado${st.athlete ? ' como ' + st.athlete : ''}.` : 'No conectado.';
  $('#stravaAuto').checked = !!(state.config && state.config.STRAVA_SETTINGS && state.config.STRAVA_SETTINGS.auto);
  $('#stravaAuto').disabled = !st || !st.connected;
  $('#stravaConnectBtn').hidden = !st || !st.configured;
  $('#stravaConnectBtn').textContent = st && st.connected ? 'Reconectar' : 'Conectar con Strava';
  $('#stravaDisconnectBtn').hidden = !st || !st.connected;
}

async function connectStrava() {
  try {
    const { url } = await api({ action: 'stravaAuthUrl', redirect: state.settings.url });
    // En el iPhone se abre en Safari; al terminar, vuelve a la app.
    window.open(url, '_blank') || (location.href = url);
    toast('Autoriza en Strava y vuelve a la app');
  } catch (err) {
    toast(`Error: ${err.message}`);
  }
}

async function disconnectStrava() {
  if (!confirm('¿Desconectar Strava? Dejará de proponerte actividades.')) return;
  try {
    const res = await api({ action: 'stravaDisconnect' });
    state.strava = { status: res.strava, pending: [], at: Date.now() };
    store.set('strava', state.strava);
    renderStravaConfig();
  } catch (err) {
    toast(`Error: ${err.message}`);
  }
}

// ───────────────────────── Revisar un producto ─────────────────────────
// Código de barras (cámara, foto o a mano) → Open Food Facts → lista de la nutricionista.

const ZXING_URL = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
const ZXING_SRI = 'sha384-BzBxP10ZE72aitqj5UMmUsbKFliP/DZqA8Wq+BNNhlIJDGoEd1tpkMYXOg9+n6sB';
const OFF_URL = 'https://world.openfoodfacts.org/api/v2/product/';
const scan = { reader: null, zxing: null };

function loadZxing() {
  if (window.ZXing) return Promise.resolve(window.ZXing);
  if (!scan.zxing) {
    scan.zxing = new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = ZXING_URL;
      s.integrity = ZXING_SRI;
      s.crossOrigin = 'anonymous';
      s.onload = () => ok(window.ZXing);
      s.onerror = () => { scan.zxing = null; s.remove(); ko(new Error('No se pudo cargar el lector de códigos. ¿Hay conexión?')); };
      document.head.appendChild(s);
    });
  }
  return scan.zxing;
}

async function barcodeReader(tryHarder) {
  const Z = await loadZxing();
  const hints = new Map();
  hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]);
  if (tryHarder) hints.set(Z.DecodeHintType.TRY_HARDER, true);
  return new Z.BrowserMultiFormatReader(hints);
}

function openScan() {
  $('#scanResult').innerHTML = '';
  $('#scanCode').value = '';
  $('#scanIngr').value = '';
  $('#scanManual').open = false;
  $('#scanSheet').showModal();
}

function stopScan() {
  if (scan.reader) { try { scan.reader.reset(); } catch (e) { /* ya parado */ } scan.reader = null; }
  $('#scanVideoBox').hidden = true;
}

async function scanWithCamera() {
  stopScan();
  scanMessage('unknown', 'Abriendo la cámara…');
  try {
    const reader = await barcodeReader(false);
    scan.reader = reader;
    $('#scanVideoBox').hidden = false;
    await reader.decodeFromConstraints({ audio: false, video: { facingMode: 'environment' } }, $('#scanVideo'), res => {
      if (!res || scan.reader !== reader) return;
      stopScan();
      if (navigator.vibrate) navigator.vibrate(60);
      lookupBarcode(res.getText());
    });
    $('#scanResult').innerHTML = '';
  } catch (e) {
    stopScan();
    scanMessage('unknown', e && e.name === 'NotAllowedError'
      ? 'Sin permiso para usar la cámara. Prueba con "Foto del código" o escribe el número.'
      : (e && e.message) || 'No se pudo abrir la cámara.');
  }
}

async function scanFromPhoto(file) {
  if (!file) return;
  stopScan();
  scanMessage('unknown', 'Leyendo la foto…');
  const url = URL.createObjectURL(file);
  try {
    const reader = await barcodeReader(true);
    const res = await reader.decodeFromImageUrl(url);
    lookupBarcode(res.getText());
  } catch (e) {
    scanMessage('unknown', /cargar el lector/.test(e && e.message) ? e.message
      : 'No he podido leer el código en la foto. Acércate más, con buena luz, o escribe el número.');
  } finally {
    URL.revokeObjectURL(url);
    $('#scanPhoto').value = '';
  }
}

async function lookupBarcode(raw) {
  const code = String(raw || '').replace(/\D/g, '');
  if (code.length < 8) { scanMessage('unknown', 'El código tiene 8 o 13 cifras (los números bajo las barras).'); return; }
  $('#scanCode').value = code;
  scanMessage('unknown', `Buscando ${code}…`);
  let product = null;
  try {
    const fields = 'product_name,product_name_es,brands,ingredients_text_es,ingredients_text,additives_tags,image_front_small_url';
    const res = await fetch(`${OFF_URL}${code}.json?fields=${fields}`);
    const j = await res.json().catch(() => ({}));
    product = j && j.status === 1 ? j.product : null;
  } catch (e) {
    scanMessage('unknown', 'Sin conexión: no puedo buscar el producto. Puedes pegar los ingredientes abajo.');
    $('#scanManual').open = true;
    return;
  }
  if (!product) {
    scanMessage('unknown', `No encuentro el ${code} en Open Food Facts. Escribe o pega los ingredientes de la etiqueta abajo.`);
    $('#scanManual').open = true;
    return;
  }
  const esText = product.ingredients_text_es || '';
  const text = esText || product.ingredients_text || '';
  renderScanResult({
    name: product.product_name_es || product.product_name || `Producto ${code}`,
    brands: product.brands || '',
    img: product.image_front_small_url || '',
    text,
    otherLang: !esText && !!text,
    result: analyzeIngredients(text, product.additives_tags || [])
  });
  if (!text) $('#scanManual').open = true;
}

function reviewTypedIngredients() {
  const text = $('#scanIngr').value.trim();
  if (!text) { toast('Escribe o pega los ingredientes'); return; }
  renderScanResult({ name: 'Ingredientes escritos', brands: '', img: '', text, result: analyzeIngredients(text) });
}

const SCAN_VERDICT = {
  ok: '✅ Bien: nada de la lista a evitar',
  warn: '⚠️ Con moderación: tiene algo a limitar',
  bad: '❌ Mejor evitarlo',
  unknown: '❓ Sin lista de ingredientes: revisa la etiqueta'
};
const SCAN_LEVEL = { bad: 'EVITAR', limit: 'LIMITAR', info: 'OJO' };

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function scanMessage(kind, text) {
  const box = $('#scanResult');
  box.innerHTML = '';
  box.appendChild(el('p', `scan-verdict ${kind}`, text));
}

function renderScanResult({ name, brands, img, text, otherLang, result }) {
  const box = $('#scanResult');
  box.innerHTML = '';
  const head = el('div', 'scan-prod');
  if (img) { const i = el('img'); i.src = img; i.alt = ''; head.appendChild(i); }
  const t = el('div');
  t.appendChild(el('b', null, name));
  if (brands) t.appendChild(el('span', null, brands));
  head.appendChild(t);
  box.appendChild(head);
  box.appendChild(el('p', `scan-verdict ${result.verdict}`, SCAN_VERDICT[result.verdict]));
  if (result.hits.length) {
    const ul = el('ul', 'scan-hits');
    result.hits.forEach(h => {
      const li = el('li', h.level);
      li.appendChild(el('span', 'lv', SCAN_LEVEL[h.level]));
      li.appendChild(document.createTextNode(h.label));
      li.appendChild(el('small', null, h.terms.join(', ')));
      ul.appendChild(li);
    });
    box.appendChild(ul);
  }
  if (result.noText && result.hits.length) box.appendChild(el('p', 'hint', 'Solo conozco sus aditivos: falta la lista de ingredientes. Revisa la etiqueta (azúcares, harinas, aceites).'));
  if (otherLang) box.appendChild(el('p', 'hint', 'Los ingredientes están en otro idioma: puede que se escape algo. Revisa la etiqueta.'));
  if (text) {
    const d = el('details', 'scan-ingr');
    d.appendChild(el('summary', null, 'Ingredientes'));
    d.appendChild(el('p', null, text));
    box.appendChild(d);
  }
}

// Consejos de Navidad de la nutricionista (del 1 de diciembre al 6 de enero).
const XMAS_TIPS = [
  'No te saltes comidas "para compensar": llegarías a la comida especial con más hambre y ansiedad.',
  'Aprovecha entrantes que no comes a diario: marisco, cardo, sopas de verduras, setas o queso.',
  'Come con consciencia: no hace falta dejar el plato reluciente. Para en un 7 de 10.',
  'No te olvides de la fruta y la verdura estos días.',
  'Limita el alcohol y prioriza el agua.',
  'Ten opciones rápidas: conservas, bolsas de ensalada o platos en el congelador.',
  'Muévete aunque no haya gym ni bici: pasea, sube escaleras, juega un partido…',
  'Con muchos eventos, en la mayoría elige algo sano: ensalada con pescado a la plancha y pan integral.',
  '2 o 3 comidas especiales no pasan nada: flexibilidad y sin culpa.'
];

function xmasTip(iso) {
  const d = parseIso(iso);
  const m = d.getMonth();
  if (!(m === 11 || (m === 0 && d.getDate() <= 6))) return '';
  const n = Math.floor(d.getTime() / 86400000);
  return `🎄 ${XMAS_TIPS[n % XMAS_TIPS.length]}`;
}

// ───────────────────────── Arranque ─────────────────────────

// ───────────────────────── Microbiota ─────────────────────────

const MICRO_IDEAS = {
  pro: 'Un yogur natural o kéfir (desayuno, merienda o postre), o pepinillos, aceitunas o chucrut con la comida.',
  COM: 'En la comida: legumbre, cebolla, ajo, puerro, alcachofa, espárragos, setas o arroz; o patata o arroz cocidos el día antes y enfriados.',
  CEN: 'En la cena: puerro, cebolla, espárragos, alcachofa o setas con el huevo o el pescado; o patata cocida y enfriada.'
};

/** Líneas de resumen de la microbiota de un día (para la tarjeta de Hoy y la hoja de Progreso). */
function microLines(m) {
  const lines = [];
  lines.push(`${m.pro.length ? '✅' : '⬜'} Probiótico${m.pro.length ? ': ' + m.pro.join(', ') : ''}`);
  MICRO_MAIN.forEach(k => {
    const p = m.pre[k];
    lines.push(`${p.length ? '✅' : '⬜'} Prebiótico en la ${k === 'COM' ? 'comida' : 'cena'}${p.length ? ': ' + p.map(x => x.words.join(', ')).join(', ') : ''}`);
  });
  if (m.harm.length) lines.push(`⚠️ Perjudica: ${m.harm.join(', ')}`);
  return lines;
}

function renderMicroCard(m) {
  const box = $('#eatMicro');
  box.innerHTML = '';
  const card = el('details', 'card micro-card ' + m.level);
  card.open = m.level !== 'good';
  card.appendChild(el('summary', '', m.level === 'good'
    ? '🦠 Microbiota: objetivo de hoy cumplido'
    : `🦠 Microbiota: falta ${m.missing.join(', ')}`));
  const ul = el('ul', 'micro-lines');
  microLines(m).forEach(t => ul.appendChild(el('li', '', t)));
  card.appendChild(ul);
  const ideas = [];
  if (!m.pro.length) ideas.push(MICRO_IDEAS.pro);
  MICRO_MAIN.forEach(k => { if (!m.pre[k].length) ideas.push(MICRO_IDEAS[k]); });
  ideas.forEach(t => card.appendChild(el('p', 'hint', '💡 ' + t)));
  box.appendChild(card);
}

function openMicroSheet(d) {
  const x = parseIso(d.date);
  $('#microTitle').textContent = `🦠 Microbiota · ${WEEKDAYS[x.getDay()]} ${x.getDate()} ${MONTHS[x.getMonth()]}`;
  const ul = $('#microDetail');
  ul.innerHTML = '';
  microLines(d.micro).forEach(t => ul.appendChild(el('li', '', t)));
  $('#microLevel').textContent = `Valoración: ${LEVEL_TEXT[d.micro.level]}. Objetivo: un probiótico al día y algún prebiótico en comida y cena.`;
  $('#microSheet').showModal();
}

/** Consejos de microbiota de una receta, sacados de sus ingredientes. */
function recipeMicro(r) {
  const text = r.ing.map(i => i[0]).join(', ');
  const pre = microPrebiotics(text);
  const pro = microProbiotics(text);
  const tips = [];
  if (r.micro) tips.push(r.micro);
  if (/\b(patata|arroz|avena|lenteja|garbanzo|alubia)/.test(normText(text)) && !/enfri|dia antes|frio/.test(normText(r.steps.join(' ')))) {
    tips.push('Almidón resistente: cuece la patata, el arroz o la legumbre el día antes y guárdala en la nevera; fría o recalentada tiene más fibra fermentable.');
  }
  if (!pro.length) tips.push('Probiótico: acompaña con pepinillos, aceitunas o chucrut, o toma un yogur natural o kéfir de postre.');
  if (r.red) tips.push('Lleva carne roja: el documento de microbiota pide moderarla. Mejor una vez por semana como mucho.');
  return { pre, pro, tips };
}

function renderRecipeMicro(r) {
  const m = recipeMicro(r);
  $('#rcMicroPre').textContent = m.pre.length
    ? `Prebióticos: ${m.pre.map(p => `${p.words.join(', ')} (${p.label})`).join(' · ')}`
    : 'Sin prebióticos destacados.';
  $('#rcMicroPro').textContent = m.pro.length ? `Probióticos: ${m.pro.join(', ')}` : '';
  $('#rcMicroPro').hidden = !m.pro.length;
  const ul = $('#rcMicroTips');
  ul.innerHTML = '';
  m.tips.forEach(t => ul.appendChild(el('li', '', t)));
}

// ───────────────────────── Planificador semanal y recetas ─────────────────────────

const wpPrefs = () => ({ ...WP_DEFAULT_PREFS, ...store.get('wp:prefs', {}) });
const WP_TIMES = [10, 20, 30, 60, 999];
const wpTimeLabel = t => (t >= 999 ? 'Sin límite' : t >= 60 ? 'Hasta 1 hora' : `Hasta ${t} minutos`);
const SLOT_NAME = { COM: 'Comida', CEN: 'Cena' };
const WD_LONG = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

/** Plan de la semana que empieza en `start`; si no existe, se propone y se guarda. */
function weekPlan(start) {
  let plan = store.get('wp:plan:' + start, null);
  if (!plan || !Array.isArray(plan.days) || plan.days.length !== 7) {
    plan = generateWeek(currentScheme(), wpPrefs(), start);
    store.set('wp:plan:' + start, plan);
  }
  return plan;
}

const saveWeekPlan = (start, plan) => store.set('wp:plan:' + start, plan);

function setEatTab(tab) {
  state.eatTab = tab;
  store.set('eatTab', tab);
  document.querySelectorAll('#eatSeg button').forEach(b => b.classList.toggle('on', b.dataset.e === tab));
  $('#eatToday').hidden = tab !== 'today';
  $('#eatWeek').hidden = tab !== 'week';
  $('#eatShop').hidden = tab !== 'shop';
  $('#eatIdeas').hidden = tab !== 'ideas';
  // El domingo ya se planifica (y se compra) para la semana que empieza.
  if (!state.wpStart) state.wpStart = weekdayIndex(todayIso()) === 6 ? addDays(mondayOf(todayIso()), 7) : mondayOf(todayIso());
  if (tab === 'week') renderWeekPlan();
  else if (tab === 'shop') renderShop();
  else if (tab === 'ideas') renderIdeas();
  window.scrollTo(0, 0);
}

function timeBadge(r) {
  const total = r.time >= 60 ? `${Math.floor(r.time / 60)} h${r.time % 60 ? ` ${r.time % 60}'` : ''}` : `${r.time}'`;
  return `⏱ ${total}${r.active && r.active < r.time ? ` (tú ${r.active}')` : ''}`;
}
const groupIcons = r => r.groups.filter(g => GROUP[g]).map(g => GROUP[g].icon).join('') + (r.tmx ? ' · Thermomix' : '') + (r.af ? ' · Freidora' : '');
const TMX_LABELS = ['No usarla', 'A veces', 'Siempre que se pueda'];

function renderWeekPlan() {
  const start = state.wpStart;
  const plan = weekPlan(start);
  const prefs = wpPrefs();
  const needs = planNeeds(currentScheme());
  const today = todayIso();
  $('#wpLabel').textContent = weekLabel(start);
  $('#wpPrefsSummary').textContent = `⚙︎ Entre semana: ${wpTimeLabel(prefs.maxWeekday).toLowerCase()} · finde: ${wpTimeLabel(prefs.maxWeekend).toLowerCase()} · ${prefs.adults} adulto${prefs.adults == 1 ? '' : 's'}${+prefs.babies ? ` + ${prefs.babies} bebé${prefs.babies == 1 ? '' : 's'}` : ''}${+prefs.tmx ? ` · Thermomix: ${wpTimeLabel(prefs.maxTmx).toLowerCase()}` : ''}${+prefs.af ? ' · freidora de aire' : ''}`;
  $('#wpIntro').textContent = currentScheme()
    ? 'Comida y cena según el esquema de tu menú ideal y el tiempo que tienes. Toca un plato para ver la receta o cambiarlo.'
    : 'Sin esquema cargado: reparto estándar (legumbre, pescado y carne en comidas; pescado y huevo en cenas).';
  const box = $('#wpDays');
  box.innerHTML = '';
  plan.days.forEach((day, d) => {
    const date = addDays(start, d);
    const card = el('section', 'card wp-day' + (date === today ? ' next' : '') + (date < today ? ' past' : ''));
    const dt = parseIso(date);
    card.appendChild(el('h3', 'wp-day-title', `${WD_LONG[d]} ${dt.getDate()}`));
    PLAN_SLOTS.forEach(slot => {
      const r = RECIPE[day[slot]];
      const row = el('button', 'wp-meal');
      row.type = 'button';
      const need = needs[d][slot];
      const over = r && r.time > maxTimeFor(d, prefs, r);
      row.innerHTML = '';
      row.appendChild(el('span', 'wp-slot', SLOT_NAME[slot]));
      row.appendChild(el('span', 'wp-name', r ? r.name : '—'));
      const meta = el('span', 'wp-meta', r ? `${timeBadge(r)} · ${r.level === 1 ? 'fácil' : 'media'} · ${groupIcons(r)}` : '');
      if (over) meta.classList.add('warn');
      row.appendChild(meta);
      if (need.fromScheme && need.prot.length) row.title = `El menú ideal pide: ${need.prot.map(groupLabel).join(', ')}`;
      row.addEventListener('click', () => r && openRecipe(r.id, { start, d, slot }));
      card.appendChild(row);
    });
    box.appendChild(card);
  });
}

function regenWeek() {
  const start = state.wpStart;
  const old = weekPlan(start);
  const today = todayIso();
  const keep = {};
  old.days.forEach((day, d) => { if (addDays(start, d) < today) keep[d] = day; });
  const plan = generateWeek(currentScheme(), wpPrefs(), `${start}#${Date.now()}`, keep);
  saveWeekPlan(start, plan);
  store.set('wp:bought:' + start, []);
  renderWeekPlan();
  toast('Nueva propuesta para la semana');
}

function renderWpPrefs() {
  const p = wpPrefs();
  for (const [id, val] of [['#wpMaxWeekday', p.maxWeekday], ['#wpMaxWeekend', p.maxWeekend], ['#wpMaxTmx', p.maxTmx]]) {
    const sel = $(id);
    sel.innerHTML = '';
    WP_TIMES.forEach(t => { const o = el('option', '', wpTimeLabel(t)); o.value = t; o.selected = t === +val; sel.appendChild(o); });
  }
  const tsel = $('#wpTmx');
  tsel.innerHTML = '';
  TMX_LABELS.forEach((t, i) => { const o = el('option', '', t); o.value = i; o.selected = i === +p.tmx; tsel.appendChild(o); });
  const asel = $('#wpAf');
  asel.innerHTML = '';
  TMX_LABELS.forEach((t, i) => { const o = el('option', '', t); o.value = i; o.selected = i === +p.af; asel.appendChild(o); });
  $('#wpAdults').value = p.adults;
  $('#wpBabies').value = p.babies;
}

function saveWpPrefs() {
  const p = {
    maxWeekday: +$('#wpMaxWeekday').value, maxWeekend: +$('#wpMaxWeekend').value, maxTmx: +$('#wpMaxTmx').value,
    adults: Math.max(1, +$('#wpAdults').value || 1), babies: Math.max(0, +$('#wpBabies').value || 0),
    tmx: +$('#wpTmx').value || 0, af: +$('#wpAf').value || 0
  };
  const old = wpPrefs();
  store.set('wp:prefs', p);
  // Si cambia el tiempo, se vuelve a proponer lo que queda de semana.
  if (p.maxWeekday !== old.maxWeekday || p.maxWeekend !== old.maxWeekend || p.maxTmx !== +old.maxTmx || p.tmx !== +old.tmx || p.af !== +old.af) regenWeek();
  else renderWeekPlan();
}

// ── Lista de la compra ──

function renderShop() {
  const start = state.wpStart;
  const plan = weekPlan(start);
  const today = todayIso();
  const fromToday = (state.shopFrom || 'today') === 'today';
  document.querySelectorAll('#shopSeg button').forEach(b => b.classList.toggle('on', (b.dataset.from === 'today') === fromToday));
  let from = 0;
  if (fromToday && today >= start) from = Math.min(7, Math.round((parseIso(today) - parseIso(start)) / 864e5));
  const sections = shoppingList(plan, wpPrefs(), from);
  const bought = new Set(store.get('wp:bought:' + start, []));
  const n = sections.filter(s => s.key !== 'desp').reduce((a, s) => a + s.items.length, 0);
  $('#shopIntro').textContent = from >= 7 ? 'La semana ya ha terminado: pasa a la siguiente en Semana.'
    : `${weekLabel(start)}: ${n} productos para ${servingsFactor(wpPrefs()).toLocaleString('es')} raciones por comida. Toca para tachar lo que ya tienes en el carro.`;
  const box = $('#shopList');
  box.innerHTML = '';
  const showMerc = typeof MERCADONA !== 'undefined' && store.get('wp:merc', true);
  $('#shopMerc').checked = showMerc;
  let total = 0, left = 0;
  sections.forEach(s => {
    const card = el(s.key === 'desp' ? 'details' : 'section', 'card shop-sec');
    card.appendChild(el(s.key === 'desp' ? 'summary' : 'h3', 'shop-title', s.label));
    s.items.forEach(it => {
      const row = el('label', 'shop-item' + (bought.has(it.key) ? ' done' : ''));
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = bought.has(it.key);
      cb.addEventListener('change', () => {
        cb.checked ? bought.add(it.key) : bought.delete(it.key);
        store.set('wp:bought:' + start, [...bought]);
        row.classList.toggle('done', cb.checked);
      });
      row.appendChild(cb);
      row.appendChild(el('span', 'shop-name', it.name));
      if (it.text) row.appendChild(el('span', 'shop-qty', it.text));
      row.title = it.recipes.join(' · ');
      card.appendChild(row);
      if (!showMerc) return;
      const m = mercadonaPick(it);
      card.appendChild(mercRow(m, row, s.key));
      if (m && m.pick && s.key !== 'desp') { total += m.pick.cost; if (!bought.has(it.key)) left += m.pick.cost; }
    });
    box.appendChild(card);
  });
  const sum = $('#shopTotal');
  sum.hidden = !showMerc || from >= 7;
  if (showMerc) {
    sum.textContent = `🛒 Mercadona ≈ ${euro(total)}${left < total - 0.01 ? ` · te queda ≈ ${euro(left)}` : ''} (sin la despensa). Precios aproximados de la web del ${fmtShortDate(MERCADONA.date)}.`;
  }
  state.shopSections = sections;
}

const euro = n => n.toLocaleString('es', { style: 'currency', currency: 'EUR' });
const fmtShortDate = iso => { const x = parseIso(iso); return `${x.getDate()} ${MONTHS[x.getMonth()]}`; };
const VERDICT_CHIP = { ok: ['✅', 'Etiqueta bien'], unknown: ['', ''], warn: ['⚠️', 'Con pegas'] };

/** Producto de Mercadona debajo de un artículo de la lista: foto, nombre, cuántos, precio y etiqueta. */
function mercRow(m, row, sec) {
  const box = el('div', 'merc');
  if (row.classList.contains('done')) box.classList.add('done');
  row.querySelector('input').addEventListener('change', e => box.classList.toggle('done', e.target.checked));
  if (!m) { box.appendChild(el('span', 'merc-none', 'No lo encuentro en la web de Mercadona')); return box; }
  if (!m.pick) {
    box.classList.add('bad');
    box.appendChild(el('span', 'merc-none', `⛔ Ninguno recomendable en Mercadona: ${m.discarded.map(d => `${d.p.name} (${d.check.hits.filter(h => h.level !== 'info').flatMap(h => h.terms).slice(0, 3).join(', ')})`).join('; ')}`));
    return box;
  }
  const { p, packs, cost, check } = m.pick;
  const a = document.createElement('a');
  a.className = 'merc-link';
  a.href = p.url; a.target = '_blank'; a.rel = 'noopener';
  if (p.img) { const img = document.createElement('img'); img.src = p.img; img.alt = ''; img.loading = 'lazy'; img.width = 48; img.height = 48; a.appendChild(img); }
  const txt = el('span', 'merc-txt');
  txt.appendChild(el('span', 'merc-name', p.name));
  const size = p.units ? `${p.units} ud` : p.size ? (p.fmt === 'ud' ? `${p.size} ud` : `${p.size < 1 ? Math.round(p.size * 1000) + (p.fmt === 'l' ? ' ml' : ' g') : p.size.toLocaleString('es') + ' ' + p.fmt}`) : '';
  txt.appendChild(el('span', 'merc-price', `${packs > 1 ? packs + ' × ' : ''}${euro(p.price)}${size ? ` (${p.approx ? '~' : ''}${size})` : ''}${packs > 1 ? ` ≈ ${euro(cost)}` : ''}`));
  const [ic, lbl] = VERDICT_CHIP[check.verdict];
  const bits = [];
  if (ic && !(['fruta', 'pesc', 'carn'].includes(sec) && check.verdict === 'ok')) bits.push(`${ic} ${lbl}${check.verdict === 'warn' ? ': ' + check.hits.filter(h => h.level !== 'info').flatMap(h => h.terms).slice(0, 3).join(', ') : ''}`);
  if (check.verdict === 'unknown' && !['fruta', 'pesc', 'carn'].includes(sec)) bits.push('ℹ️ La web no da los ingredientes: míralos en el envase');
  if (m.note) bits.push(m.note);
  if (m.discarded.length) {
    const why = d => d.check.hits.filter(h => h.level !== 'info').flatMap(h => h.terms).slice(0, 2).join(', ');
    bits.push(`⛔ Descartado: ${[...new Set(m.discarded.map(d => `${d.p.name} (${why(d)})`))].join(', ')}`);
  }
  if (bits.length) txt.appendChild(el('span', 'merc-check ' + check.verdict, bits.join(' · ')));
  a.appendChild(txt);
  box.appendChild(a);
  return box;
}

async function shareShop() {
  const start = state.wpStart;
  const bought = new Set(store.get('wp:bought:' + start, []));
  const text = `🛒 Compra ${weekLabel(start).toLowerCase()}\n\n${shoppingText(state.shopSections || [], bought)}`;
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('Lista copiada'); } catch { toast('No se pudo copiar'); }
}

// ── Recetas (ideas) ──

function renderIdeas() {
  const f = state.ideaFilter = state.ideaFilter || { time: 999, slot: '', prot: '', tool: '' };
  const chipRow = (box, options, key) => {
    const b = $(box);
    b.innerHTML = '';
    options.forEach(([val, label]) => b.appendChild(makeChip(label, { on: f[key] === val, onClick: () => { f[key] = val; renderIdeas(); } })));
  };
  chipRow('#ideaTime', [[999, 'Todas'], ...TIME_BUCKETS.slice(0, -1).map(b => [b.max, b.label])], 'time');
  chipRow('#ideaSlot', [['', 'Comida y cena'], ['COM', 'Comida'], ['CEN', 'Cena']], 'slot');
  chipRow('#ideaProt', [['', 'Todas'], ...MAIN_PROTEINS.map(g => [g, groupLabel(g)])], 'prot');
  chipRow('#ideaTmx', [['', 'Todas'], ['tmx', 'Thermomix'], ['af', 'Freidora de aire'], ['none', 'Sin aparato']], 'tool');
  const query = $('#ideaSearch').value.trim();
  const terms = searchTerms(query);
  const found = {};
  const list = RECIPES.filter(r => (found[r.id] = recipeSearch(r, terms)) !== null)
    .filter(r => r.time <= f.time && (!f.slot || r.slots.includes(f.slot)) && (!f.prot || r.groups.includes(f.prot))
    && (!f.tool || (f.tool === 'none' ? !r.tmx && !r.af : !!r[f.tool])))
    .sort((a, b) => a.time - b.time || a.name.localeCompare(b.name, 'es'));
  const box = $('#ideaList');
  box.innerHTML = '';
  if (terms.length) box.appendChild(el('p', 'hint eat-intro', list.length ? `${list.length} ${list.length === 1 ? 'receta' : 'recetas'} con «${query}».` : ''));
  if (!list.length) box.appendChild(el('p', 'hint eat-intro', terms.length ? 'Ninguna receta lleva todo eso. Prueba con menos ingredientes o quita filtros.' : 'Ninguna receta con esos filtros.'));
  list.forEach(r => {
    const row = el('button', 'card wp-meal idea');
    row.type = 'button';
    row.appendChild(el('span', 'wp-slot', PLAN_SLOTS.filter(s => r.slots.includes(s)).map(s => SLOT_NAME[s]).join(' · ')));
    row.appendChild(el('span', 'wp-name', r.name));
    row.appendChild(el('span', 'wp-meta', `${timeBadge(r)} · ${r.level === 1 ? 'fácil' : 'media'} · ${groupIcons(r)}`));
    if (found[r.id] && found[r.id].length) row.appendChild(el('span', 'wp-meta idea-found', `Lleva: ${found[r.id].join(', ')}`));
    row.addEventListener('click', () => openRecipe(r.id, null));
    box.appendChild(row);
  });
}

// ── Ficha de receta ──

/** ctx: {start, d, slot} si se abre desde el plan; null desde Recetas. */
function openRecipe(id, ctx) {
  const r = RECIPE[id];
  if (!r) return;
  const prefs = wpPrefs();
  const factor = servingsFactor(prefs);
  $('#rcTitle').textContent = r.name;
  const badges = $('#rcBadges');
  badges.innerHTML = '';
  [timeBadge(r), r.level === 1 ? 'Fácil' : 'Media', ...PLAN_SLOTS.filter(s => r.slots.includes(s)).map(s => SLOT_NAME[s]), ...r.groups.filter(g => GROUP[g]).map(groupLabel)]
    .forEach(t => badges.appendChild(el('span', 'chip static', t)));
  if (r.tmx) badges.appendChild(el('span', 'chip static tmx', r.varoma ? 'Thermomix TM21 + Varoma' : 'Thermomix TM21'));
  if (r.af) badges.appendChild(el('span', 'chip static tmx', 'Freidora de aire'));
  if (r.nutri && r.af) badges.appendChild(el('span', 'chip static', 'De tu nutricionista'));
  const hg = recipeMercury(r);
  if (hg) badges.appendChild(el('span', 'chip static hg ' + hg.key, `🐟 ${capFirst(hg.label)}`));
  $('#rcTmx').hidden = !r.tmx && !r.af;
  $('#rcTmxTitle').textContent = r.tmx ? 'Con tu Thermomix TM21' : 'En la freidora de aire';
  const tn = $('#rcTmxNotes');
  tn.innerHTML = '';
  (r.tmx ? TMX_NOTES : r.af ? AF_NOTES : []).forEach(t => tn.appendChild(el('li', '', t)));
  $('#rcTip').textContent = r.tip ? `💡 ${r.tip}` : '';
  $('#rcTip').hidden = !r.tip;
  $('#rcIngTitle').textContent = `Ingredientes (${factor.toLocaleString('es')} raciones)`;
  const ing = $('#rcIng');
  ing.innerHTML = '';
  scaledIngredients(r, factor).forEach(i => {
    const li = el('li', i.qty ? '' : 'pantry');
    li.appendChild(el('span', '', i.name));
    li.appendChild(el('span', 'rc-qty', i.text));
    ing.appendChild(li);
  });
  const steps = $('#rcSteps');
  steps.innerHTML = '';
  r.steps.forEach(s => steps.appendChild(el('li', '', s)));
  renderRecipeMicro(r);
  $('#rcBaby').textContent = r.baby || '';
  const rules = $('#rcBabyRules');
  rules.innerHTML = '';
  BABY_RULES.forEach(t => rules.appendChild(el('li', '', t)));

  // Cambiar por otra (desde el plan) o poner en el plan (desde Recetas)
  $('#rcSwap').hidden = !ctx;
  $('#rcPlace').hidden = !!ctx;
  const reg = $('#rcRegister');
  reg.hidden = true;
  if (ctx) {
    const plan = weekPlan(ctx.start);
    const used = new Set(plan.days.flatMap(x => PLAN_SLOTS.map(s => x[s])));
    const need = planNeeds(currentScheme())[ctx.d][ctx.slot];
    const alts = $('#rcAlts');
    alts.innerHTML = '';
    const caps = capCounts(plan.days.flatMap((x, dd) => PLAN_SLOTS.filter(sl => !(dd === ctx.d && sl === ctx.slot)).map(sl => x[sl])));
    candidatesFor(ctx.d, ctx.slot, need, prefs, used, null, caps).filter(x => x.id !== id).slice(0, 8).forEach(x => {
      alts.appendChild(makeChip(`${x.name} · ${x.time}'`, {
        cls: 'combo', onClick: () => {
          plan.days[ctx.d][ctx.slot] = x.id;
          saveWeekPlan(ctx.start, plan);
          renderWeekPlan();
          openRecipe(x.id, ctx);
        }
      }));
    });
    const date = addDays(ctx.start, ctx.d);
    if (date === todayIso()) {
      reg.hidden = false;
      reg.textContent = `Apuntar en ${SLOT_NAME[ctx.slot]} de hoy`;
      reg.onclick = () => { $('#recipeSheet').close(); registerProposal(ctx.slot, [r.name]); };
    }
  } else {
    const sel = $('#rcPlaceSel');
    sel.innerHTML = '';
    const start = state.wpStart;
    for (let d = 0; d < 7; d++) r.slots.forEach(slot => {
      const o = el('option', '', `${WD_LONG[d]} ${parseIso(addDays(start, d)).getDate()} · ${SLOT_NAME[slot]}`);
      o.value = `${d}|${slot}`;
      sel.appendChild(o);
    });
    $('#rcPlaceBtn').onclick = () => {
      const [d, slot] = sel.value.split('|');
      const plan = weekPlan(start);
      plan.days[+d][slot] = r.id;
      saveWeekPlan(start, plan);
      $('#recipeSheet').close();
      toast(`Puesta en ${WD_LONG[+d].toLowerCase()} (${SLOT_NAME[slot].toLowerCase()})`);
    };
  }
  const sheet = $('#recipeSheet');
  if (!sheet.open) sheet.showModal();
  sheet.querySelector('form').scrollTop = 0;
  sheet.scrollTop = 0;
}

function initWeekPlanner() {
  document.querySelectorAll('#eatSeg button').forEach(b => b.addEventListener('click', () => setEatTab(b.dataset.e)));
  $('#wpPrev').addEventListener('click', () => { state.wpStart = addDays(state.wpStart, -7); renderWeekPlan(); });
  $('#wpNext').addEventListener('click', () => { state.wpStart = addDays(state.wpStart, 7); renderWeekPlan(); });
  $('#wpRegen').addEventListener('click', regenWeek);
  $('#wpToShop').addEventListener('click', () => setEatTab('shop'));
  renderWpPrefs();
  ['#wpMaxWeekday', '#wpMaxWeekend', '#wpTmx', '#wpMaxTmx', '#wpAf', '#wpAdults', '#wpBabies'].forEach(id => $(id).addEventListener('change', saveWpPrefs));
  document.querySelectorAll('#shopSeg button').forEach(b => b.addEventListener('click', () => { state.shopFrom = b.dataset.from; renderShop(); }));
  $('#shopShare').addEventListener('click', shareShop);
  $('#ideaSearch').addEventListener('input', () => renderIdeas());
  $('#shopMerc').addEventListener('change', e => { store.set('wp:merc', e.target.checked); renderShop(); });
  $('#shopReset').addEventListener('click', () => { store.set('wp:bought:' + state.wpStart, []); renderShop(); });
  state.eatTab = store.get('eatTab', 'today');
}

function init() {
  initWeekPlanner();
  const step = n => {
    if (state.view === 'plan') { state.weekStart = addDays(state.weekStart, 7 * n); renderPlan(); loadWeek(state.weekStart); }
    else if (state.view === 'progress') stepProgress(n);
    else setDate(addDays(state.date, n));
  };
  $('#prevDay').addEventListener('click', () => step(-1));
  $('#nextDay').addEventListener('click', () => step(1));
  document.querySelectorAll('.tabbar button').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.view === 'plan') state.weekStart = mondayOf(state.date);
    switchView(b.dataset.view);
  }));
  document.querySelectorAll('#progressSeg button').forEach(b => b.addEventListener('click', () => {
    state.progress.period = b.dataset.p;
    renderProgress();
    loadProgressData();
  }));
  $('#levelForm').addEventListener('submit', saveLevel);
  $('#levelRemember').addEventListener('change', e => { $('#levelDish').hidden = !e.target.checked; });
  $('#levelRuleRemove').addEventListener('click', removeDishRule);
  $('#levelOpenDay').addEventListener('click', () => { $('#levelSheet').close(); openDayInPlan(levelEdit.d.date); });
  $('#progressSince').addEventListener('change', e => {
    if (!e.target.value) return;
    store.set('progressSince', e.target.value);
    renderProgress();
    loadProgressData();
  });
  $('#fixGroupsBtn').addEventListener('click', () => openGroupsEditor(clean($('#foodText').value), () => { renderDetected(); renderPlanBlock(); }));
  $('#groupsForm').addEventListener('submit', saveGroups);
  $('#presetAddForm').addEventListener('submit', addPreset);
  $('#reloadBtn').addEventListener('click', () => location.reload());
  $('#stravaConnectBtn').addEventListener('click', connectStrava);
  $('#stravaDisconnectBtn').addEventListener('click', disconnectStrava);
  $('#stravaAuto').addEventListener('change', e => {
    saveConfig('STRAVA_SETTINGS', { auto: e.target.checked });
    toast(e.target.checked ? 'Las actividades se escribirán solas' : 'Te propondré cada actividad');
  });
  $('#goToday').addEventListener('click', () => setDate(isoDate(new Date())));
  $('#dateInput').addEventListener('change', e => {
    if (!e.target.value) return;
    if (state.view === 'plan') { state.weekStart = mondayOf(e.target.value); state.date = e.target.value; renderPlan(); loadWeek(state.weekStart); }
    else if (state.view === 'progress') { state.progress.anchor = e.target.value; renderProgress(); loadProgressData(); }
    else setDate(e.target.value);
  });
  $('#dateLabel').addEventListener('click', () => {
    const input = $('#dateInput');
    if (input.showPicker) { try { input.showPicker(); return; } catch { /* iOS */ } }
    input.focus();
  });
  $('#syncBadge').addEventListener('click', () => (state.queue.length && navigator.onLine ? flush() : openSettings()));
  $('#openSettings').addEventListener('click', openSettings);

  document.querySelectorAll('dialog [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  document.querySelectorAll('#modeSeg button').forEach(b => b.addEventListener('click', () => {
    form.mode = b.dataset.mode;
    form.lineDirty = false;
    applyMode();
    updateLine();
  }));
  $('#timeInput').addEventListener('input', () => {
    // Cambiar la hora reescribe la hora al principio de la línea, aunque la hayas editado.
    const t = sheetTime($('#timeInput').value);
    const line = $('#lineText').value;
    if (form.lineDirty && /^\d{1,2}[:.]\d{2}\s/.test(line)) $('#lineText').value = line.replace(/^\d{1,2}[:.]\d{2}/, t);
    else updateLine();
  });
  $('#foodText').addEventListener('input', () => { form.lineDirty = false; updateLine(); });
  $('#lineText').addEventListener('input', () => { form.lineDirty = true; updateLine(); });
  $('#searchInput').addEventListener('input', renderFoodSuggestions);
  $('#suppText').addEventListener('input', () => { form.lineDirty = false; updateLine(); });
  $('#drinkText').addEventListener('input', () => {
    form.lineDirty = false;
    updateLine();
  });
  document.querySelectorAll('#foodTabs button').forEach(b => b.addEventListener('click', () => setFoodTab(b.dataset.tab)));
  ['#drinkOther', '#suppOther'].forEach(sel => {
    const el = $(sel);
    el.addEventListener('change', () => addOtherToList(el));
    el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addOtherToList(el); } });
  });
  $('#placeOther').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
  $('#placeOther').addEventListener('input', () => {
    form.place = $('#placeOther').value.trim();
    form.lineDirty = false;
    updateLine();
  });
  $('#searchInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
  $('#favBtn').addEventListener('click', () => {
    const key = form.slot.key;
    const text = clean($('#foodText').value);
    if (!text) { toast('Escribe la comida primero'); return; }
    const favs = store.get('fav:' + key, []);
    store.set('fav:' + key, favs.includes(text) ? favs.filter(f => f !== text) : [text, ...favs].slice(0, 12));
    toast(favs.includes(text) ? 'Quitado de favoritos' : 'Añadido a favoritos ★');
    renderFoodSuggestions();
    updateLine();
  });
  $('#entryForm').addEventListener('submit', saveEntry);
  $('#editCellBtn').addEventListener('click', openEditCell);
  $('#scanOpen').addEventListener('click', openScan);
  $('#scanCamBtn').addEventListener('click', scanWithCamera);
  $('#scanPhoto').addEventListener('change', e => scanFromPhoto(e.target.files[0]));
  $('#scanCodeBtn').addEventListener('click', () => lookupBarcode($('#scanCode').value));
  $('#scanCode').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); lookupBarcode($('#scanCode').value); } });
  $('#scanIngrBtn').addEventListener('click', reviewTypedIngredients);
  $('#scanSheet').addEventListener('close', stopScan);
  $('#editForm').addEventListener('submit', saveEditCell);
  $('#settingsForm').addEventListener('submit', saveSettings);
  $('#testBtn').addEventListener('click', testConnection);
  $('#copyReminderBtn').addEventListener('click', copyReminderUrl);
  $('#clearQueueBtn').addEventListener('click', () => {
    if (!confirm('¿Descartar todo lo pendiente de enviar? No se podrá recuperar.')) return;
    state.queue = [];
    store.set('queue', state.queue);
    render();
  });

  window.addEventListener('online', () => { flush(); refreshDay(state.date); });
  window.addEventListener('offline', renderSync);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    // Al volver a la app otro día, salta a hoy.
    const last = store.get('lastOpen', state.date);
    const today = isoDate(new Date());
    if (last !== today && state.date === last) state.date = today;
    store.set('lastOpen', today);
    render();
    flush();
    refreshDay(state.date);
    loadWeek(mondayOf(state.date));
    syncStrava(state.view === 'config');   // al volver de autorizar en Strava, se actualiza
  });

  store.set('lastOpen', state.date);
  state.weekStart = mondayOf(state.date);
  setCustomDictionary(state.config && state.config.DICT_CUSTOM);
  switchView(state.view);
  loadConfig();
  if (!state.settings.url) openSettings();
  refreshDay(state.date);
  loadHistory();
  loadWeek(state.weekStart);
  flush();
  syncStrava();

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

init();
