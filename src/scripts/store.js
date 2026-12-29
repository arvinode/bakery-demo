const store = JSON.parse(document.getElementById('store').textContent);
const $ = (id) => document.getElementById(id);
const KEY = 'box:' + store.shop;
const rupees = (n) => '₹' + n.toLocaleString('en-IN');
const byId = Object.fromEntries(store.products.map((p) => [p.id, p]));

// Small helper: el('p', { class: 'x' }, 'text', child)
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((k) => k != null && k !== false));
  return n;
}

/* ---------- saved box ---------- */
let state = { items: [], form: {} };
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
if (!Array.isArray(state.items)) state.items = [];
// Prices always come from the current store, never from an old saved box.
const priceOf = (i) => byId[i.id]?.options.find((o) => o.label === i.size)?.price;
state.items = state.items.filter((i) => byId[i.id]?.inStock && priceOf(i) && i.qty > 0);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

/* ---------- dialogs ---------- */
const product = $('product'), box = $('box');
for (const d of [product, box]) {
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
}
document.querySelectorAll('[data-open-box]').forEach((b) => b.addEventListener('click', () => { drawBox(); box.showModal(); }));

/* ---------- category filter ---------- */
const filters = document.querySelectorAll('[data-filter]');
filters.forEach((b) => b.addEventListener('click', () => {
  filters.forEach((x) => x.setAttribute('aria-pressed', x === b));
  document.querySelectorAll('[data-category]').forEach((li) => { li.hidden = !!b.dataset.filter && li.dataset.category !== b.dataset.filter; });
}));

/* ---------- product window ---------- */
const choice = (legend, name, list) => el('fieldset', { class: 'chips' }, el('legend', {}, legend),
  ...list.map((v, i) => el('label', {}, el('input', { type: 'radio', name, value: v.value, checked: i === 0 }), el('span', {}, v.label, v.extra && el('small', {}, v.extra)))));

function stepper(qty, name, change) {
  const out = el('output', {}, String(qty));
  const set = (d) => { const n = change(d); if (n != null) out.textContent = n; };
  return el('div', { class: 'qty' },
    el('button', { type: 'button', 'aria-label': `One less ${name}`, onclick: () => set(-1) }, '−'), out,
    el('button', { type: 'button', 'aria-label': `One more ${name}`, onclick: () => set(1) }, '+'));
}

function openProduct(p) {
  let qty = 1;
  const pics = el('div', { class: 'pics' }, ...p.photos.map((x, i) => el('img', { src: x.src, srcset: x.srcset, sizes: '(max-width: 800px) 100vw, 440px', width: x.width, height: x.height, alt: p.photos.length > 1 ? `${p.name}, photo ${i + 1}` : p.name })));
  const add = el('button', { class: 'btn wide', type: 'submit', disabled: !p.inStock || !store.open });
  const form = el('form', {},
    el('h2', { id: 'p-name' }, p.name),
    el('p', {}, p.description),
    choice('Size', 'size', p.options.map((o) => ({ value: o.label, label: o.label, extra: rupees(o.price) }))),
    p.flavours.length > 0 && choice('Flavour', 'flavour', p.flavours.map((f) => ({ value: f, label: f }))),
    p.eggless && choice('Egg or eggless', 'egg', [{ value: 'With egg', label: 'With egg' }, { value: 'Eggless', label: 'Eggless' }]),
    p.message && el('label', {}, 'Message on the cake (optional)', el('input', { id: 'p-message', name: 'message', maxlength: 40, placeholder: 'Happy Birthday Anu' })),
    el('p', { class: 'hint' }, p.notice ? `Order at least ${p.notice} ${p.notice === 1 ? 'day' : 'days'} before.` : 'Available the same day.'),
    el('div', { class: 'addrow' }, stepper(1, p.name, (d) => { qty = Math.min(20, Math.max(1, qty + d)); label(); return qty; }), add));
  const label = () => {
    const size = new FormData(form).get('size');
    add.textContent = !store.open ? 'Not taking orders now' : !p.inStock ? 'Sold out' : `Add to box, ${rupees(p.options.find((o) => o.label === size).price * qty)}`;
  };
  form.addEventListener('change', label);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const item = { id: p.id, size: f.get('size'), flavour: f.get('flavour') || '', egg: f.get('egg') || '', message: (f.get('message') || '').trim() };
    const same = state.items.find((i) => ['id', 'size', 'flavour', 'egg', 'message'].every((k) => i[k] === item[k]));
    if (same) same.qty = Math.min(20, same.qty + qty); else state.items.push({ ...item, qty });
    $('b-sent').hidden = true;
    save(); badges(); product.close();
  });
  label();
  $('p-body').replaceChildren(pics, form);
  product.showModal();
  product.scrollTop = 0;
}
document.querySelectorAll('[data-product]').forEach((b) => b.addEventListener('click', () => openProduct(byId[b.dataset.product])));

/* ---------- box ---------- */
const total = () => state.items.reduce((t, i) => t + priceOf(i) * i.qty, 0);
const details = (i) => [i.size, i.flavour, i.egg].filter(Boolean).join(', ');

function badges() {
  const n = state.items.reduce((t, i) => t + i.qty, 0);
  document.querySelectorAll('[data-count]').forEach((c) => { c.textContent = n; });
  document.querySelector('[data-bar]').textContent = `${n} ${n === 1 ? 'item' : 'items'}, ${rupees(total())}`;
  document.querySelector('.bar').hidden = !n;
}

const pad = (n) => String(n).padStart(2, '0');
function firstDate() {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(0, ...state.items.map((i) => byId[i.id].notice)));
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const nice = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); };

function drawBox() {
  const has = state.items.length > 0;
  $('b-empty').hidden = has; $('b-form').hidden = !has;
  if (!has) return;
  $('b-items').replaceChildren(...state.items.map((i) => {
    const p = byId[i.id];
    return el('li', {},
      p.photos[0] ? el('img', { src: p.photos[0].src, srcset: p.photos[0].srcset, sizes: '64px', alt: '', width: 64, height: 64 }) : null,
      el('div', {}, el('strong', {}, p.name), el('span', {}, details(i)), i.message ? el('span', {}, `“${i.message}”`) : null, el('b', {}, rupees(priceOf(i) * i.qty))),
      stepper(i.qty, p.name, (d) => {
        i.qty = Math.min(20, i.qty + d);
        if (i.qty < 1) state.items.splice(state.items.indexOf(i), 1);
        save(); badges(); drawBox();
      }));
  }));
  $('b-total').textContent = rupees(total());
  const min = firstDate();
  $('f-date').min = min;
  $('f-notice').textContent = `Earliest for this box: ${nice(min)}`;
  refresh();
}

const form = $('b-form');
const read = () => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));

function orderText() {
  const f = read();
  const lines = [`*${store.demo ? 'Demo order' : 'New order'}: ${store.shop}*`, ''];
  state.items.forEach((i, n) => {
    lines.push(`${n + 1}. *${byId[i.id].name}*`, `   ${details(i)}`);
    if (i.message) lines.push(`   Message on cake: ${i.message}`);
    lines.push(`   ${i.qty} x ${rupees(priceOf(i))} = ${rupees(priceOf(i) * i.qty)}`);
  });
  lines.push('', `*Total: ${rupees(total())}*${f.way === 'Pickup' ? '' : ' + delivery charge'}`, '', `Name: ${f.name}`, `Date: ${f.date ? nice(f.date) : ''}`, f.way === 'Pickup' ? 'Pickup' : `Home delivery: ${f.address}`);
  if (f.note) lines.push(`Note: ${f.note}`);
  return lines.join('\n');
}
function refresh() {
  $('f-where').hidden = read().way === 'Pickup';
  $('b-send').href = `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(orderText())}`;
}
function check() {
  const f = read(), min = firstDate();
  const bad = {
    name: !f.name,
    address: f.way !== 'Pickup' && !f.address,
    date: !f.date || f.date < min,
  };
  $('e-date').textContent = f.date ? `Choose ${nice(min)} or later.` : 'Choose the date you need it.';
  for (const k in bad) {
    $('e-' + k).hidden = !bad[k];
    $('f-' + k).setAttribute('aria-invalid', bad[k]);
    $('f-' + k).setAttribute('aria-describedby', 'e-' + k);
  }
  const first = ['name', 'address', 'date'].find((k) => bad[k]);
  if (first) $('f-' + first).focus();
  return !first;
}
form.addEventListener('input', (e) => {
  state.form = read(); save(); refresh();
  const shown = $('e-' + e.target.name);
  if (shown) { shown.hidden = true; e.target.removeAttribute('aria-invalid'); }
});
form.addEventListener('submit', (e) => { e.preventDefault(); $('b-send').click(); });
$('b-send').addEventListener('click', (e) => {
  refresh();
  if (!store.open || !check()) return e.preventDefault();
  $('b-sent').hidden = false;
});
$('b-clear').addEventListener('click', () => {
  state.items = []; state.form = { name: state.form.name, address: state.form.address, way: state.form.way };
  $('f-date').value = ''; $('f-note').value = ''; $('b-sent').hidden = true;
  save(); badges(); drawBox();
});

// Put back what the customer typed last time.
for (const [k, v] of Object.entries(state.form || {})) {
  const f = form.elements[k];
  if (f && typeof v === 'string') f.value = v;
}
badges();
