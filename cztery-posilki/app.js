{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (n, d = 0) => Number(n).toLocaleString('pl-PL', { maximumFractionDigits: d, useGrouping: 'always' });
const plural = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;

/* ---------- ikony ---------- */
const P = {
  day: 'M4 9h16M7 3v4M17 3v4M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM9 14.5l2 2 4-4',
  book: 'M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13',
  cart: 'M4 8h16l-1.5 11h-13zM8.5 8a3.5 3.5 0 0 1 7 0M9 12v3M15 12v3',
  up: 'M4 19h16M5 15l4.5-5 3.5 3 6-7M15 6h4v4',
  ok: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7',
  swap: 'M4 9h14l-4-4M20 15H6l4 4', heart: 'M12 20C5 15.5 3.5 12 3.5 9a4.3 4.3 0 0 1 8.5-1.3A4.3 4.3 0 0 1 20.5 9c0 3-1.5 6.5-8.5 11z',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', down: 'M6 9l6 6 6-6', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', pen: 'M5 19l1-4L16 5l3 3L9 18z',
  miska: 'M3 11h18c0 5-3.5 8-9 8s-9-3-9-8zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4', szklanka: 'M7 5h10l-1.2 15H8.2zM7.5 10h9M13 5l2-3',
  chleb: 'M6 10c-3-1-2-5 2-5h8c4 0 5 4 2 5v9H6zM9 13h6M9 16h4', wrap: 'M7 21L4 8c3-4 11-5 16-1L11 21zM5 11c4-3 9-3 13-1', patelnia: 'M10 5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 14.5L21 20M10 9a2.5 2.5 0 1 0 0 5',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

/* ---------- daty ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dt = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const add = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const dow = s => (dt(s).getDay() + 6) % 7;
const monday = s => add(s, -dow(s));
const DOW = ['pon', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'];
const fmt = (s, o) => dt(s).toLocaleDateString('pl-PL', o);
const cap = s => s[0].toUpperCase() + s.slice(1);

/* ---------- model ---------- */
const TIMES = [[6, 9], [10, 13], [14, 17], [18, 21]];
const hrs = i => `${TIMES[i][0]}:00–${TIMES[i][1]}:00`;
const settings = () => Store.get('ustawienia');
const custom = () => Store.get('przepisy');
const favs = () => Store.get('ulubione');
const day = d => Store.get('d-' + d);
const patch = (d, fn) => { const v = structuredClone(day(d)); fn(v); Store.set('d-' + d, v); };
const has = id => !!(MEALS[id] || custom()[id]);
const EMPTY = { n: 'Wolne miejsce', slot: 1, k: 0, B: 0, W: 0, T: 0, i: [], s: [], ic: 'plus' };
const meal = id => {
  if (!id) return EMPTY;
  const m = MEALS[id], c = custom()[id];
  if (!m && !c) return { n: GONE[id] || 'Usunięty przepis', slot: 1, k: 0, B: 0, W: 0, T: 0, i: [], s: [], ic: 'miska', gone: 1 };
  return c ? { ...m, ...c } : m;
};
const allIds = () => [...Object.keys(MEALS), ...Object.keys(custom()).filter(k => !MEALS[k])];
const START = { '2026-12-28': 1 };   // od tego poniedziałku leci Dieta 1, potem 2, 3, 1...
function weekDiet(mon) {
  const a = settings().anchors || START, ks = Object.keys(a).sort();
  const k = ks.filter(x => x <= mon).pop() || ks[0];
  const w = Math.round((dt(mon) - dt(k)) / 6048e5);
  return (((a[k] - 1 + w) % 3) + 3) % 3 + 1;
}
const own = id => !MEALS[id] && !!custom()[id];
/* Wolne miejsca w jadłospisie wypełnia ustawienia.fill: {"dieta-dzień-posiłek": id dania} */
const planMeals = (D, n) => DIETS[D - 1].days[n - 1].m.map((id, s) => { const f = settings().fill?.[`${D}-${n}-${s}`]; return id || (has(f) ? f : null); });
function planOf(d) {
  const src = day(d).src;
  const [D, n] = src ? src.split('-').map(Number) : [weekDiet(monday(d)), dow(d) + 1];
  const x = DIETS[D - 1].days[n - 1];
  return { D, n, diet: DIETS[D - 1], ...x, m: planMeals(D, n), free: x.m.map(id => !id) };
}
const mealId = (d, s) => { const v = day(d), w = v.swap?.[s]; return v.eat?.[s]?.m ?? (has(w) ? w : planOf(d).m[s]); };
const kcalOf = (d, s) => { const id = mealId(d, s); return day(d).eat?.[s]?.k ?? (id ? meal(id).k : planOf(d).t[s].k); };
const isEaten = (d, s) => !!day(d).eat?.[s];
const eatenN = d => Object.keys(day(d).eat || {}).length;
function totals(d) {
  const T = { k: 0, B: 0, W: 0, T: 0 }, E = { k: 0, B: 0, W: 0, T: 0 }; let est = false;
  for (let s = 0; s < 4; s++) {
    const id = mealId(d, s), e = day(d).eat?.[s], m = e || (id ? meal(id) : planOf(d).t[s]);
    if (!id || meal(id).est) est = true;
    for (const k in T) { T[k] += m[k]; if (e) E[k] += e[k]; }
  }
  (day(d).extra || []).forEach(x => { E.k += x.k; });
  return { T, E, est };
}
function eat(d, s, on) {
  const id = mealId(d, s), m = meal(id);
  patch(d, v => {
    v.eat = v.eat || {};
    if (on) v.eat[s] = { m: id, k: m.k, B: m.B, W: m.W, T: m.T, t: Date.now() }; else { delete v.eat[s]; if (id !== planOf(d).m[s]) (v.swap = v.swap || {})[s] = id; }
  });
}
function setMeal(d, s, id) {
  const was = isEaten(d, s);
  patch(d, v => { v.swap = v.swap || {}; if (id === planOf(d).m[s]) delete v.swap[s]; else v.swap[s] = id; if (was) delete v.eat[s]; });
  if (was) eat(d, s, true);
}
function assign(d, s, id, once) {
  const p = planOf(d);
  if (!p.free[s] || once) return setMeal(d, s, id);
  const was = isEaten(d, s), f = { ...settings().fill, [`${p.D}-${p.n}-${s}`]: id };
  Store.set('ustawienia', { ...settings(), fill: f });
  if (was || day(d).swap?.[s]) patch(d, v => { if (v.swap) delete v.swap[s]; if (was) delete v.eat[s]; });
  if (was) eat(d, s, true);
}
const grams = a => { const m = [...a.matchAll(/([\d.,]+)\s*(kg|g|ml|l)(?![\p{L}])/gu)].pop(); return m ? parseFloat(m[1].replace(',', '.')) * (/^(kg|l)$/.test(m[2]) ? 1000 : 1) : 0; };
const dietsOf = id => DIETS.filter(D => D.days.some((x, i) => planMeals(D.n, i + 1).includes(id))).map(D => D.n);

/* ---------- stan ekranu ---------- */
let ui = { date: today(), month: today().slice(0, 7), slotF: 0, q: '', ctx: null, sheet: null, por: 1, chk: {}, sub: {}, seen: today() };
let drafts = {};
let lastTab = 'dzis', depth = 0;
const TABS = [['dzis', 'Dziś', 'day'], ['przepisy', 'Przepisy', 'book'], ['zakupy', 'Zakupy', 'cart'], ['postepy', 'Postępy', 'up']];
const dv = (id, def = '') => esc(drafts[id] ?? def);

/* ---------- kawałki ---------- */
const pic = m => m.img ? `<span class="pic"><img src="img/${m.pid}.webp" alt="" width="412" height="412" loading="lazy"></span>` : `<span class="pic"><span class="ph">${ic(m.ic || 'miska')}</span></span>`;
const M = id => ({ ...meal(id), pid: id });
const col = m => `--c:var(--s${m.slot})`;
const disc = m => `<span class="disc" style="${col(m)}">${pic(m)}</span>`;
function ring(d) {
  const e = day(d).eat || {}; let o = '';
  for (let s = 0; s < 4; s++) o += `<circle cx="20" cy="20" r="17.500" pathLength="100" fill="none" stroke="${e[s] ? 'var(--go)' : 'var(--ring,var(--track))'}" stroke-width="3" stroke-linecap="round" stroke-dasharray="17 83" stroke-dashoffset="${-(s * 25 + 4)}"/>`;
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${o}</svg>`;
}
const chk = (a, v, on, label) => `<button class="chk" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!on}" aria-label="${esc(label)}">${ic('ok')}</button>`;
const bar = (v, max) => `<div class="bar"><i style="width:${Math.min(100, max ? v / max * 100 : 0)}%"></i></div>`;
const seg = (a, opts, cur, label) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, t]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${v == cur}">${t}</button>`).join('')}</div>`;

/* ---------- Dziś ---------- */
function vToday() {
  const d = ui.date, now = today(), p = planOf(d), v = day(d), { T, E, est } = totals(d), mon = monday(d);
  const next = d === now ? [0, 1, 2, 3].find(s => !isEaten(d, s)) : undefined;
  const h = new Date().getHours();
  let hero = '';
  if (next !== undefined) {
    const id = mealId(d, next), m = M(id), lead = `<b>${h < TIMES[next][0] ? 'Następny' : h < TIMES[next][1] ? 'Teraz' : id ? 'Czeka na odhaczenie' : 'Czeka na wybór'}</b><br>posiłek ${next + 1}, ${hrs(next)}`;
    hero = !id ? `<section class="hero"><div><p>${lead}</p><h2>Wybierz danie</h2><p class="num">w planie ok. ${nf(p.t[next].k)} kcal</p>
      <div class="row"><button class="btn" data-a="choose" data-v="${next}">${ic('plus')}Wybierz lub dodaj</button></div></div>${pic(m)}</section>`
      : `<section class="hero"><div><p>${lead}</p><h2>${esc(m.n)}</h2><p class="num">${nf(m.k)} kcal</p>
      <div class="row"><button class="btn" data-a="eat" data-v="${next}">${ic('ok')}Zjedzone</button><button class="btn txt" data-a="open" data-v="${id}" data-s="${next}">Przepis</button></div></div>${pic(m)}</section>`;
  } else if (d === now) hero = `<div class="done"><span class="dot">${ring(d)}<b>4/4</b></span><div><h2>Komplet na dziś</h2><p class="dim">Wszystkie posiłki odhaczone.</p></div></div>`;
  const left = T.k - E.k, wv = v.water || 0, goal = p.diet.water;
  return `<div class="top"><div class="w">
    <header><div><h1>${d === now ? 'Dziś' : cap(fmt(d, { weekday: 'long' }))}, ${fmt(d, { day: 'numeric', month: 'long' })}</h1>
      <button class="plan" data-a="sheet" data-v="plan">Dieta ${p.D}, dzień ${p.n}${ic('down')}</button></div>
      <button class="ic" data-a="week" data-v="-7" aria-label="Poprzedni tydzień">${ic('left')}</button><button class="ic" data-a="week" data-v="7" aria-label="Następny tydzień">${ic('right')}</button></header>
    <div class="week">${DOW.map((n, i) => { const x = add(mon, i); return `<button data-a="day" data-v="${x}" class="${x === now ? 'today' : ''}" ${x === d ? 'aria-current="date"' : ''} aria-label="${fmt(x, { weekday: 'long', day: 'numeric', month: 'long' })}, zjedzone ${eatenN(x)} z 4">${n}<span class="dot" style="--ring:color-mix(in srgb,var(--go) 22%,transparent)">${ring(x)}<b class="num">${dt(x).getDate()}</b></span></button>`; }).join('')}</div>
    ${d !== now ? `<p style="padding-bottom:12px"><button class="btn alt" data-a="day" data-v="${now}">Wróć do dziś</button></p>` : ''}${hero}</div></div>
  <div class="w day"><div class="stack">
    <section><div class="row sp" style="align-items:end;margin-bottom:10px"><p><span class="big">${nf(E.k)}</span> <span class="dim">z ${nf(T.k)} kcal</span></p><p class="num ${left < 0 ? 'err' : 'dim'}">${left < 0 ? `${nf(-left)} ponad plan` : left ? `zostało ${nf(left)}` : 'plan domknięty'}</p></div>${bar(E.k, T.k)}
      <div class="macro num">${[['Białko', 'B'], ['Węgle', 'W'], ['Tłuszcz', 'T']].map(([n, k]) => `<div>${n}<br><b>${nf(E[k])}</b> <span class="dim">z ${est ? 'ok. ' : ''}${nf(T[k])} g</span>${bar(E[k], T[k])}</div>`).join('')}</div></section>
    <section><h2>Cztery posiłki</h2><ul class="meals">${[0, 1, 2, 3].map(s => { const id = mealId(d, s), m = M(id), e = isEaten(d, s), sw = id !== p.m[s]; return !id ? `<li><button class="open" data-a="choose" data-v="${s}">${disc({ ...m, slot: s + 1 })}<span><span class="dim sm">Posiłek ${s + 1}, ${hrs(s)}</span><b>Wybierz danie</b><span class="dim sm num">w planie ok. ${nf(p.t[s].k)} kcal</span></span></button></li>` : `<li class="${e ? 'eaten' : ''}"><button class="open" data-a="open" data-v="${id}" data-s="${s}">${disc({ ...m, slot: s + 1 })}<span><span class="dim sm">Posiłek ${s + 1}, ${hrs(s)}</span><b>${esc(m.n)}</b><span class="dim sm num">${nf(m.k)} kcal${sw ? ', zamieniony' : ''}</span></span></button>${chk('eat', s, e, `Posiłek ${s + 1} zjedzony`)}</li>`; }).join('')}</ul>
      ${p.f ? `<p class="dim sm" style="margin-top:10px">Plan dnia ma też ${p.f} g błonnika, ${nf(p.ca)} mg wapnia i ${nf(p.mg)} mg magnezu.</p>` : ''}</section></div>
  <div class="stack">
    <section class="water" style="--h:${Math.min(100, wv / goal * 100)}%"><h3>Woda</h3><p class="num" style="margin-top:6px"><span class="big">${nf(wv / 1000, 2)}</span> z ${nf(goal / 1000, 1)} l</p>
      <div class="row"><button class="btn" data-a="water" data-v="250">+ 250 ml</button><button class="btn" data-a="water" data-v="500">+ 500 ml</button>${wv ? `<button class="ic" data-a="water" data-v="-250" aria-label="Odejmij 250 ml">${ic('minus')}</button>` : ''}</div></section>
    <section><h3>Poza planem</h3>${(v.extra || []).map(x => `<div class="li"><span>${esc(x.n)}</span><span class="num dim">${nf(x.k)} kcal</span><button class="ic" data-a="delx" data-v="${esc(x.id)}" aria-label="Usuń ${esc(x.n)}">${ic('x')}</button></div>`).join('')}
      <form class="inl" data-f="extra"><input id="xn" placeholder="Co zjedzone?" aria-label="Nazwa" value="${dv('xn')}" autocomplete="off"><input id="xk" inputmode="numeric" placeholder="kcal" aria-label="Kalorie" value="${dv('xk')}" autocomplete="off"><button class="btn alt">Dodaj</button></form></section>
    <section><h3><label for="note-${d}" style="font:inherit">Notatka dnia</label></h3><textarea id="note-${d}" data-note="${d}" style="margin-top:10px" placeholder="Samopoczucie, głód, trening">${dv('note-' + d, v.note)}</textarea></section>
  </div></div>`;
}

/* ---------- Przepisy ---------- */
function found() {
  const q = ui.q.trim().toLowerCase(), f = favs();
  return allIds().filter(id => { const m = meal(id);
    if (ui.slotF >= 1 && ui.slotF <= 4 && m.slot != ui.slotF) return false;
    if (ui.slotF == 5 && !f[id]) return false;
    if (ui.slotF == 6 && !own(id)) return false;
    return !q || q.split(/\s+/).every(w => (m.n + ' ' + m.i.map(x => x.n).join(' ')).toLowerCase().includes(w)); });
}
function grid() {
  const l = found();
  return l.length ? `<p class="dim sm">${l.length} ${plural(l.length, 'danie', 'dania', 'dań')}</p><div class="grid">${l.map(id => { const m = M(id), D = dietsOf(id); return `<button class="card" data-a="open" data-v="${id}"><span class="tile" style="${col(m)}">${pic(m)}</span>${favs()[id] ? `<span class="heart" title="Ulubiony">${ic('heart')}</span>` : ''}<span><span class="name">${esc(m.n)}</span><span class="dim sm num">${nf(m.k)} kcal, ${[own(id) ? 'własny' : '', D.length ? 'dieta ' + D.join(' i ') : ''].filter(Boolean).join(', ')}</span>${m.i.length ? '' : '<br><span class="tag">Bez składników</span>'}</span></button>`; }).join('')}</div>`
    : ui.slotF == 6 && !ui.q ? `<div class="note"><p>Nie masz jeszcze własnych przepisów. Dodany przepis możesz odhaczać, wstawiać do planu i kupować z listy tak jak pozostałe.</p><button class="btn" data-a="edit" data-v="">${ic('plus')}Dodaj przepis</button></div>`
    : `<p class="dim">${ui.slotF == 5 && !ui.q ? 'Nie masz jeszcze ulubionych. Dotknij serca w przepisie.' : 'Nic nie pasuje. Spróbuj innego składnika lub zmień filtr.'}</p>`;
}
const subnav = c => seg('go', [['przepisy', 'Przepisy'], ['zamienniki', 'Zamienniki']], c, 'Dział');
function vRecipes() {
  return `<div class="top"><div class="w"><header><h1>Przepisy</h1><button class="btn" data-a="edit" data-v="">${ic('plus')}Dodaj przepis</button></header></div></div>
  <div class="w page">${subnav('przepisy')}<input id="q" type="search" placeholder="Szukaj dania lub składnika" aria-label="Szukaj" value="${esc(ui.q)}">
  ${seg('slotF', [[0, 'Wszystkie'], [1, 'Posiłek 1'], [2, 'Posiłek 2'], [3, 'Posiłek 3'], [4, 'Posiłek 4'], [5, 'Ulubione'], [6, 'Własne']], ui.slotF, 'Filtr')}<div id="grid" class="page" style="padding:0">${grid()}</div></div>`;
}
function vSwaps() {
  let k = '';
  return `<div class="top"><div class="w"><header><h1>Zamienniki</h1></header></div></div><div class="w page">${subnav('zamienniki')}<p class="dim">Produkty w jednej grupie możesz wymieniać między sobą.</p><div>${GROUPS.map(g => { const h = g.k !== k ? `<h3 style="margin:22px 0 4px">${k = g.k}</h3>` : ''; return `${h}<details><summary>${g.n}</summary>${g.x ? `<p style="padding-bottom:8px">${g.x}</p>` : ''}<div class="chips">${g.i.map(x => `<span>${x}</span>`).join('')}</div></details>`; }).join('')}</div></div>`;
}

/* ---------- Przepis ---------- */
function amount(x, f) {
  if (f === 1) return x.a;
  const n = v => nf(v, 2);
  return x.a.replace(/\d+(?:[.,]\d+)?/g, t => n(parseFloat(t.replace(',', '.')) * f));
}
function vRecipe(id) {
  const m = M(id), c = ui.ctx, on = c && isEaten(c.d, c.s), k = ui.chk[id] || {}, f = ui.por, D = dietsOf(id);
  if (m.gone) return `<div class="w page"><h1>Nie ma takiego przepisu</h1><button class="btn" data-a="back">Wróć</button></div>`;
  const link = t => esc(t).replace(/https:\/\/[^\s]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
  return `<div class="top" style="${col(m)}"><div class="w"><header><button class="ic" data-a="back" aria-label="Wróć">${ic('left')}</button><span class="row" style="gap:0"><button class="ic" data-a="edit" data-v="${id}" aria-label="Edytuj przepis">${ic('pen')}</button><button class="ic ${favs()[id] ? 'heart' : ''}" data-a="fav" data-v="${id}" aria-pressed="${!!favs()[id]}" aria-label="Ulubiony">${ic('heart')}</button></span></header><div class="rh">${pic(m)}</div></div></div>
  <div class="w rb"><div><h1>${esc(m.n)}</h1><p class="dim" style="margin-top:8px">Posiłek ${m.slot}, ${hrs(m.slot - 1)}${own(id) ? ', własny przepis' : ''}${D.length ? `, dieta ${D.join(' i ')}` : ''}</p></div>
  <div class="mk num">${[['kcal', 'k'], ['białko', 'B'], ['węgle', 'W'], ['tłuszcz', 'T']].map(([n, x]) => `<div><b>${m.est && x !== 'k' ? '~' : ''}${nf(m[x])}${x === 'k' ? '' : ' g'}</b>${n}</div>`).join('')}</div>
  ${m.est ? '<p class="dim sm">Makro z „~” to szacunek z sumy całego dnia. PDF Diety 3 podaje dla dania tylko kalorie.</p>' : ''}
  ${m.src && !custom()[id] ? `<p class="dim sm">PDF Diety 3 nie ma tego przepisu. Pochodzi z Twojej aplikacji Moja dieta, gdzie to danie ma ${nf(m.src)} kcal${m.scaled ? '; ilości przeliczone na ' + nf(m.k) + ' kcal' : ''}.</p>` : ''}
  ${m.i.length || m.s.length ? `<div class="sub"><section><div class="row sp" style="margin-bottom:8px"><h3 style="margin:0">Składniki</h3><div class="stp"><button class="ic" data-a="por" data-v="-1" aria-label="Mniej porcji">${ic('minus')}</button><span class="num">${f} ${plural(f, 'porcja', 'porcje', 'porcji')}</span><button class="ic" data-a="por" data-v="1" aria-label="Więcej porcji">${ic('plus')}</button></div></div>
    ${m.i.map((x, j) => { const g = GROUP_OF[x.n]; return `<div class="it ${k['i' + j] ? 'on' : ''}">${chk('tick', id + '|i' + j, k['i' + j], x.n)}<span class="t">${esc(x.n)}${x.u ? ` <span class="dim sm">${esc(x.u)}</span>` : ''}</span><span class="a num">${esc(amount(x, f))}</span>${g !== undefined ? `<button class="ic" data-a="subs" data-v="${j}" aria-expanded="${ui.sub[id] === j}" aria-label="Zamienniki: ${esc(x.n)}">${ic('swap')}</button>` : '<span style="width:44px;flex:none"></span>'}</div>${ui.sub[id] === j ? `<div class="swp"><p class="dim" style="padding:8px 0">${GROUPS[g].x || 'Możesz użyć zamiast tego:'}</p><div class="chips">${GROUPS[g].i.map(t => `<span>${t}</span>`).join('')}</div></div>` : ''}`; }).join('')}</section>
    <section><h3>Przygotowanie</h3>${m.s.map((t, j) => `<div class="step ${k['s' + j] ? 'on' : ''}" role="button" tabindex="0" data-a="tick" data-v="${id}|s${j}" aria-pressed="${!!k['s' + j]}"><span>${k['s' + j] ? ic('ok') : j + 1}</span><span>${link(t)}</span></div>`).join('')}</section></div>`
    : `<div class="note"><p>Ten przepis nie ma jeszcze składników ani kroków. Dopisz składniki, a trafią też na listę zakupów.</p><button class="btn" data-a="edit" data-v="${id}">Uzupełnij przepis</button></div>`}</div>
  <div class="cta"><div class="w">${c ? `<button class="btn alt" data-a="sheet" data-v="swap">${ic('swap')}Zamień</button><button class="btn" data-a="eatc">${ic('ok')}${on ? 'Cofnij zjedzone' : 'Zjedzone'}</button>` : `<button class="btn" data-a="sheet" data-v="put">Wstaw do planu</button>`}</div></div>`;
}

/* ---------- Zakupy ---------- */
const PCS = { Jajka: 56, Banan: 120, 'Jabłko': 150, Pomidor: 160, 'Ogórek': 150, 'Papryka czerwona': 170, 'Papryka zielona': 170, Cebula: 80, 'Cebula czerwona': 80, Tortilla: 60, 'Tortilla pełnoziarnista': 60, Cytryna: 80, Marchew: 80, Kiwi: 75, Awokado: 140, 'Bułka grahamka': 70 };
const PACK = { 'Jogurt skyr': 150, Mozzarella: 120, 'Mozzarella light': 120, 'Pomidory z puszki': 400, 'Mleczko kokosowe': 400, 'Serek wiejski light': 150, 'Serek homogenizowany naturalny': 150 };
function shop() {
  const z = { n: 3, ppl: 1, got: {}, own: [], ...Store.get('zakupy') }, t = today();
  if (!z.from || add(z.from, z.n - 1) < t) { z.from = t; z.got = {}; }
  return z;
}
const saveShop = fn => { const z = structuredClone(shop()); fn(z); Store.set('zakupy', z); };
function list(z) {
  const A = {}; let miss = [], free = 0;
  for (let i = 0; i < z.n; i++) for (let s = 0; s < 4; s++) {
    const d = add(z.from, i); if (isEaten(d, s)) continue;
    const id = mealId(d, s), m = meal(id); if (!id) { free++; continue; } if (!m.i.length) { miss.push(m.n); continue; }
    m.i.forEach(x => { if (x.n === 'Woda' || x.n === 'Kostki lodu') return; const o = A[x.n] = A[x.n] || { g: 0, raw: [] }; if (x.g) o.g += x.g * z.ppl; else o.raw.push(x.a); });
  }
  const C = {};
  Object.entries(A).forEach(([n, o]) => { const c = CAT_OF[n] ?? 99; (C[c] = C[c] || []).push([n, o]); });
  return { cats: Object.keys(C).map(Number).sort((a, b) => a - b).map(c => [c, CATS[c] || 'Inne', C[c].sort((a, b) => a[0].localeCompare(b[0], 'pl'))]), miss, free };
}
function qty(n, o) {
  const g = o.g < 1000 ? nf(o.g < 20 ? o.g : Math.round(o.g), o.g < 20 ? 1 : 0) + ' g' : nf(o.g / 1000, 2) + ' kg';
  const p = PCS[n] ? `${nf(Math.ceil(o.g / PCS[n] - .05))} szt., ` : PACK[n] ? `${nf(Math.ceil(o.g / PACK[n] - .05))} op., ` : '';
  return (o.g ? p + g : '') + (o.raw.length ? (o.g ? ' + ' : '') + o.raw.join(' + ') : '');
}
function vShop() {
  const z = shop(), { cats, miss, free } = list(z), base = CATS.length - 1;
  const row = ([n, o]) => `<div class="it ${z.got[n] ? 'on' : ''}">${chk('got', n, z.got[n], n)}<span class="t">${esc(n)}</span><span class="a num">${esc(qty(n, o))}</span></div>`;
  const main = cats.filter(c => c[0] !== base), b = cats.find(c => c[0] === base), all = main.flatMap(c => c[2]), left = all.filter(([n]) => !z.got[n]).length + z.own.filter(x => !x.ok).length;
  return `<div class="top"><div class="w"><header><h1>Zakupy</h1><button class="btn txt" data-a="copylist">Kopiuj listę</button></header></div></div><div class="w page">
    <div class="row sp"><label for="zf" style="flex:1 1 150px">Od dnia<input id="zf" type="date" value="${z.from}" min="${today()}"></label><div style="flex:3 1 280px"><p style="font-weight:600;font-size:15px;margin-bottom:2px">Na ile dni</p>${seg('zn', [1, 2, 3, 4, 5, 7].map(n => [n, n]), z.n, 'Liczba dni')}</div><div style="flex:2 1 200px"><p style="font-weight:600;font-size:15px;margin-bottom:2px">Dla ilu osób</p>${seg('zp', [1, 2, 3, 4].map(n => [n, n]), z.ppl, 'Liczba osób')}</div></div>
    <p class="dim">${fmt(z.from, { weekday: 'short', day: 'numeric', month: 'short' })}${z.n > 1 ? ' – ' + fmt(add(z.from, z.n - 1), { weekday: 'short', day: 'numeric', month: 'short' }) : ''}, do kupienia: ${left}. Zjedzone posiłki są pominięte.</p>
    ${free ? `<div class="note"><p><b>${free} ${plural(free, 'posiłek czeka', 'posiłki czekają', 'posiłków czeka')} na wybór dania</b>, więc lista ich nie obejmuje. Dania wybierzesz na ekranie Dziś.</p></div>` : ''}
    ${miss.length ? `<div class="note"><p><b>Tych dań lista nie obejmuje, bo nie mają składników:</b> ${esc([...new Set(miss)].join(', '))}.</p><button class="btn alt" data-a="missing">Pokaż własne przepisy</button></div>` : ''}
    <form class="inl" style="margin:0" data-f="own"><input id="zo" placeholder="Dopisz coś do listy" aria-label="Produkt" value="${dv('zo')}" autocomplete="off"><button class="btn alt">Dodaj</button></form>
    <div class="shop cols">${z.own.length ? `<section><h3>Dopisane</h3>${z.own.map(x => `<div class="it ${x.ok ? 'on' : ''}">${chk('ownok', x.id, x.ok, x.n)}<span class="t">${esc(x.n)}</span><button class="ic" data-a="owndel" data-v="${esc(x.id)}" aria-label="Usuń ${esc(x.n)}">${ic('x')}</button></div>`).join('')}</section>` : ''}
    ${main.map(c => `<section><h3>${c[1]}</h3>${c[2].map(row).join('')}</section>`).join('')}</div>
    ${b ? `<details data-d="base" ${ui.base ? 'open' : ''}><summary>${b[1]} (${b[2].length})</summary>${b[2].map(row).join('')}</details>` : ''}
    ${Object.keys(z.got).length ? `<p><button class="btn txt" data-a="zclear">Odznacz wszystko</button></p>` : ''}</div>`;
}

/* ---------- Postępy ---------- */
const weights = () => Store.keys().filter(k => /^d-\d/.test(k) && Store.get(k).w).map(k => [k.slice(2), Store.get(k).w]).sort((a, b) => a[0] < b[0] ? -1 : 1);
function stats() {
  const t = today(), used = Store.keys().filter(k => /^d-\d/.test(k) && k.slice(2) <= t && (Object.keys(Store.get(k).eat || {}).length || Store.get(k).water)).map(k => k.slice(2)).sort();
  if (!used.length) return null;
  const from = used[0] > add(t, -29) ? used[0] : add(t, -29); let n = 0, e = 0, w = 0, ws = 0;
  for (let d = from; d <= t; d = add(d, 1)) { n++; e += eatenN(d); if (day(d).water) { w += day(d).water; ws++; } }
  let st = 0, d = eatenN(t) === 4 ? t : add(t, -1); while (eatenN(d) === 4) { st++; d = add(d, -1); }
  return { n, e, pct: Math.round(e / (n * 4) * 100), st, w: ws ? w / ws / 1000 : 0 };
}
function vProgress() {
  const [y, mo] = ui.month.split('-').map(Number), first = `${ui.month}-01`, days = new Date(y, mo, 0).getDate(), s = stats(), W = weights(), t = today(), goal = settings().goal;
  const dl = W.length > 1 ? W.at(-1)[1] - W[0][1] : 0;
  return `<div class="top"><div class="w"><header><h1>Postępy</h1><button class="ic" data-a="go" data-v="ustawienia" aria-label="Ustawienia">${ic('gear')}</button></header></div></div><div class="w day"><div class="stack">
    <section>${s ? `<div class="stats"><div><span class="big">${s.st}</span><p>${plural(s.st, 'dzień', 'dni', 'dni')} z kompletem z rzędu</p></div><div><span class="big">${s.pct}%</span><p>posiłków z planu, ostatnie ${s.n} ${plural(s.n, 'dzień', 'dni', 'dni')}</p></div><div><span class="big">${nf(s.w, 1)} l</span><p>wody średnio dziennie</p></div></div>` : '<p class="dim">Odhacz pierwszy posiłek, a zobaczysz tu serię dni, realizację planu i średnią ilość wody.</p>'}</section>
    <section><div class="row sp" style="flex-wrap:nowrap"><h2>${cap(dt(first).toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' }))}</h2><span class="row" style="gap:0;flex-wrap:nowrap"><button class="ic" data-a="month" data-v="-1" aria-label="Poprzedni miesiąc">${ic('left')}</button><button class="ic" data-a="month" data-v="1" aria-label="Następny miesiąc">${ic('right')}</button></span></div>
      <div class="month" style="margin-top:8px">${DOW.map(x => `<span>${x}</span>`).join('')}${'<i></i>'.repeat(dow(first))}${Array.from({ length: days }, (_, i) => { const d = `${ui.month}-${pad(i + 1)}`; return `<button data-a="goday" data-v="${d}" class="${d === t ? 'today' : d > t ? 'fut' : ''}" aria-label="${fmt(d, { day: 'numeric', month: 'long' })}, zjedzone ${eatenN(d)} z 4"><span class="dot">${ring(d)}<b class="num">${i + 1}</b></span></button>`; }).join('')}</div>
      <p class="dim sm" style="margin-top:8px">Każda ćwiartka obwódki to jeden zjedzony posiłek.</p></section></div>
  <div class="stack"><section><h2>Waga</h2>${W.length ? `<p style="margin-top:10px"><span class="big">${nf(W.at(-1)[1], 1)} kg</span> <span class="dim">${W.length > 1 ? `${dl > 0 ? '+' : dl < 0 ? '−' : ''}${nf(Math.abs(dl), 1)} kg od ${fmt(W[0][0], { day: 'numeric', month: 'short' })}` : fmt(W[0][0], { day: 'numeric', month: 'long' })}</span></p>` : '<p class="dim" style="margin-top:8px">Najlepiej ważyć się rano, o stałej porze.</p>'}
    ${W.length > 1 ? '<div class="chart" id="chart"><svg role="img" aria-label="Wykres wagi w czasie"></svg></div>' : ''}
    <form class="inl" data-f="weight"><input id="wk" inputmode="decimal" placeholder="Waga dziś, kg" aria-label="Waga w kilogramach" value="${dv('wk')}" autocomplete="off"><button class="btn alt">Zapisz</button></form>
    ${W.length ? `<details style="margin-top:10px"><summary>Wszystkie pomiary (${W.length})</summary>${[...W].reverse().map(([d, w]) => `<div class="li"><span>${fmt(d, { day: 'numeric', month: 'long', year: 'numeric' })}</span><span class="num">${nf(w, 1)} kg</span><button class="ic" data-a="delw" data-v="${d}" aria-label="Usuń pomiar">${ic('x')}</button></div>`).join('')}</details>` : ''}
    <label for="goal" style="margin-top:16px">Cel, kg<input id="goal" data-goal inputmode="decimal" value="${dv('goal', goal ? nf(goal, 1) : '')}" placeholder="np. 82" autocomplete="off"></label></section></div></div>`;
}
function chart() {
  const box = $('#chart'); if (!box) return;
  const svg = box.querySelector('svg'), W = weights(), goal = settings().goal, w = svg.clientWidth, h = 210, L = 38, R = 46, T = 30, B = 26;
  if (!w) return;
  const vs = W.map(x => x[1]).concat(goal || []), step = [.5, 1, 2, 5, 10, 20, 50].find(s => (Math.max(...vs) - Math.min(...vs)) / s <= 4) || 100;
  let lo = Math.floor(Math.min(...vs) / step) * step, hi = Math.ceil(Math.max(...vs) / step) * step; if (lo === hi) { lo -= step; hi += step; }
  const t0 = +dt(W[0][0]), t1 = +dt(W.at(-1)[0]), X = d => L + (dt(d) - t0) / (t1 - t0) * (w - L - R), Y = v => T + (hi - v) / (hi - lo) * (h - T - B);
  let g = ''; for (let v = lo; v <= hi + 1e-9; v += step) g += `<line x1="${L}" x2="${w - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 5}" text-anchor="end">${nf(v, 1)}</text>`;
  if (goal) g += `<line x1="${L}" x2="${w - R}" y1="${Y(goal)}" y2="${Y(goal)}" stroke="var(--dim)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${w - R + 6}" y="${Y(goal) + (Math.abs(Y(goal) - Y(W.at(-1)[1])) < 16 ? (goal < W.at(-1)[1] ? 20 : -10) : 5)}">cel ${nf(goal, 1)}</text>`;
  const pts = W.map(([d, v]) => [X(d), Y(v)]), e = pts.at(-1), day2 = d => fmt(d, { day: 'numeric', month: 'short' });
  svg.innerHTML = `<g fill="var(--dim)" font-size="13" style="font-variant-numeric:tabular-nums">${g}<text x="${L}" y="${h - 4}">${day2(W[0][0])}</text><text x="${w - R}" y="${h - 4}" text-anchor="end">${day2(W.at(-1)[0])}</text></g><polyline points="${pts.map(p => p.join()).join(' ')}" fill="none" stroke="var(--go)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${e[0]}" cy="${e[1]}" r="5" fill="var(--go)" stroke="var(--bg)" stroke-width="2"/><circle id="cd" r="5" fill="var(--go)" stroke="var(--bg)" stroke-width="2" visibility="hidden"/>`;
  const hide = () => { box.querySelector('.tip')?.remove(); svg.querySelector('#cd')?.setAttribute('visibility', 'hidden'); };
  svg.onpointermove = ev => {
    const x = ev.clientX - svg.getBoundingClientRect().left, i = pts.reduce((b, p, j) => Math.abs(p[0] - x) < Math.abs(pts[b][0] - x) ? j : b, 0);
    let tip = box.querySelector('.tip'); if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; box.append(tip); }
    tip.textContent = `${day2(W[i][0])}: ${nf(W[i][1], 1)} kg`; tip.style.left = Math.max(60, Math.min(w - 60, pts[i][0])) + 'px';
    const c = svg.querySelector('#cd'); c.setAttribute('cx', pts[i][0]); c.setAttribute('cy', pts[i][1]); c.setAttribute('visibility', 'visible');
  };
  svg.onpointerleave = hide;
}

/* ---------- Ustawienia ---------- */
function vSettings() {
  const st = { sync: 'Dane zapisują się na Twoim koncie i są takie same na każdym urządzeniu.', local: 'Dane zapisują się tylko w tej przeglądarce. Rób kopię, zanim zmienisz telefon.', error: 'Brak połączenia z zapisem na koncie. Zmiany są na razie tylko na tym urządzeniu.' }[Store.status()];
  return `<div class="top"><div class="w"><header style="justify-content:flex-start"><button class="ic" data-a="go" data-v="postepy" aria-label="Wróć">${ic('left')}</button><h1>Ustawienia</h1></header></div></div><div class="w page" style="max-width:680px">
    <section><h2>Jadłospis</h2><p class="dim" style="margin:8px 0 12px">Diety zmieniają się co tydzień: 1, 2, 3 i od nowa. Wybierz, która jest w tym tygodniu, a kolejne ułożą się po niej.</p>${seg('anchor', [[1, 'Dieta 1'], [2, 'Dieta 2'], [3, 'Dieta 3']], weekDiet(monday(today())), 'Dieta w tym tygodniu')}</section>
    <section><h2>Zapis danych</h2><p style="margin-top:8px" class="${Store.status() === 'error' ? 'err' : ''}">${st}</p></section>
    <section style="display:grid;gap:12px"><h2>Kopia zapasowa</h2><p class="dim">Skopiuj kod i zachowaj go, np. w notatkach. Wklejony tutaj przywróci wszystko.</p><button class="btn alt" data-a="export" style="justify-self:start">Kopiuj kopię</button>
    <form data-f="import" style="display:grid;gap:10px;justify-items:start"><label for="imp" style="width:100%">Wklej kopię<textarea id="imp">${dv('imp')}</textarea></label><button class="btn alt">Przywróć</button></form></section></div>`;
}

/* ---------- arkusze ---------- */
const head = t => `<header><h2>${t}</h2><button class="ic" data-a="close" aria-label="Zamknij">${ic('x')}</button></header>`;
const SHEETS = {
  plan() {
    const p = planOf(ui.date), wk = weekDiet(monday(ui.date)), sd = ui.sheet.D || p.D, src = day(ui.date).src;
    return `${head('Jadłospis')}<div><p style="font-weight:600">Cały ten tydzień</p>${seg('anchorw', [[1, 'Dieta 1'], [2, 'Dieta 2'], [3, 'Dieta 3']], wk, 'Dieta tygodnia')}<p class="dim sm">Następne tygodnie przesuną się razem z tym.</p>
    <p style="font-weight:600;margin-top:10px">Tylko ${fmt(ui.date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>${seg('sd', [[1, 'Dieta 1'], [2, 'Dieta 2'], [3, 'Dieta 3']], sd, 'Dieta dnia')}<div>${DIETS[sd - 1].days.map((x, i) => `<button class="opt pl" data-a="src" data-v="${sd}-${i + 1}" aria-pressed="${p.D === sd && p.n === i + 1}"><span><span class="name">Dzień ${i + 1}${p.D === sd && p.n === i + 1 ? ', wybrany' : ''}</span><span class="dim sm">${(l => { const f = l.filter(q => !q).length; return l.filter(Boolean).map(q => esc(meal(q).n)).concat(f ? `${f} ${plural(f, 'wolne miejsce', 'wolne miejsca', 'wolnych miejsc')}` : []).join(' · '); })(planMeals(sd, i + 1))}</span></span><span class="num sm">${nf(x.k)} kcal</span></button>`).join('')}</div>${src ? '<button class="btn alt" data-a="src" data-v="">Wróć do planu tygodnia</button>' : ''}</div>`;
  },
  swap() {
    const { d, s } = ui.ctx, cur = mealId(d, s), p = planOf(d), base = p.m[s], k = kcalOf(d, s), all = ui.sheet.all, free = p.free[s];
    const ids = allIds().filter(id => all || meal(id).slot === s + 1).sort((a, b) => (b === base) - (a === base) || (!!favs()[b]) - (!!favs()[a]) || own(b) - own(a) || Math.abs(meal(a).k - k) - Math.abs(meal(b).k - k));
    return `${head(cur ? `Zamień posiłek ${s + 1}` : `Wybierz posiłek ${s + 1}`)}<div><button class="btn alt" data-a="edit" data-v="" data-put="1">${ic('plus')}Dodaj własny przepis</button>
      ${free ? `<div><p class="dim sm" style="margin-bottom:4px">Plan nie ma tu dania. Gdzie wstawić wybrane?</p>${seg('once', [[0, `Zawsze: dieta ${p.D}, dzień ${p.n}`], [1, 'Tylko ten dzień']], ui.sheet.once ? 1 : 0, 'Gdzie wstawić')}</div>` : ''}${seg('swall', [[0, `Posiłki ${s + 1}`], [1, 'Wszystkie']], all ? 1 : 0, 'Zakres')}<div>${ids.map(id => { const m = M(id), x = m.k - k; return `<button class="opt" data-a="pick" data-v="${id}" aria-pressed="${id === cur}">${disc(m)}<span><span class="name">${esc(m.n)}</span><span class="dim sm">${id === cur ? 'teraz w planie' : id === base ? 'oryginał z planu' : favs()[id] ? 'ulubiony' : own(id) ? 'własny' : ''}</span></span><span class="num sm" style="text-align:end">${nf(m.k)} kcal<br><span class="dim">${x ? (x > 0 ? '+' : '−') + nf(Math.abs(x)) : 'tyle samo'}</span></span></button>`; }).join('')}</div>${free && cur && !isEaten(d, s) ? '<button class="btn txt" data-a="unfill">Opróżnij to miejsce</button>' : ''}</div>`;
  },
  put() {
    const m = meal(ui.sheet.id), sl = ui.sheet.s ?? m.slot - 1;
    return `${head('Wstaw do planu')}<div><p>${esc(m.n)}, ${nf(m.k)} kcal</p>${seg('puts', [0, 1, 2, 3].map(i => [i, `Posiłek ${i + 1}`]), sl, 'Posiłek')}<div>${Array.from({ length: 10 }, (_, i) => { const d = add(today(), i), q = mealId(d, sl), c = meal(q); return `<button class="opt pl" data-a="putd" data-v="${d}" ${isEaten(d, sl) ? 'disabled' : ''}><span><span class="name">${i ? cap(fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })) : 'Dziś'}</span><span class="dim sm">${isEaten(d, sl) ? 'już zjedzone: ' : q ? 'zamiast: ' : ''}${esc(c.n)}</span></span><span class="num sm">${q ? '' : 'ok. '}${nf(kcalOf(d, sl))} kcal</span></button>`; }).join('')}</div></div>`;
  },
  edit() {
    const id = ui.sheet.id, m = id ? meal(id) : { n: '', slot: 1, k: '', B: '', W: '', T: '', i: [], s: [] }, x = 'e-' + (id || 'new') + '-';
    const f = (k, l, mode) => `<label for="${x}${k}">${l}<input id="${x}${k}" inputmode="${mode || 'decimal'}" value="${dv(x + k, m[k])}" autocomplete="off"></label>`;
    const L = ui.sheet.L ||= drafts[x + 'L'] || (m.i.length ? m.i.map(q => ({ n: q.n, a: q.a })) : [0, 1, 2].map(() => ({ n: '', a: '' })));
    return `${head(id ? 'Edytuj przepis' : 'Własny przepis')}<div><form data-f="edit" style="display:grid;gap:14px">${f('n', 'Nazwa', 'text')}
      <label for="${x}slot">Posiłek<select id="${x}slot">${[1, 2, 3, 4].map(i => `<option value="${i}" ${(drafts[x + 'slot'] ?? m.slot) == i ? 'selected' : ''}>Posiłek ${i}, ${hrs(i - 1)}</option>`).join('')}</select></label>
      <div class="four">${f('k', 'kcal')}${f('B', 'Białko')}${f('W', 'Węgle')}${f('T', 'Tłuszcz')}</div>
      <fieldset><legend>Składniki</legend>${L.map((q, j) => `<div class="ing"><input id="${x}n${j}" data-ing="${j}" data-k="n" list="prod" enterkeyhint="next" autocomplete="off" placeholder="Składnik" aria-label="Składnik ${j + 1}" value="${esc(q.n)}"><input id="${x}a${j}" data-ing="${j}" data-k="a" enterkeyhint="next" autocomplete="off" placeholder="np. 120 g" aria-label="Ilość, składnik ${j + 1}" value="${esc(q.a)}"><button type="button" class="ic" data-a="ingdel" data-v="${j}" aria-label="Usuń składnik ${j + 1}">${ic('x')}</button></div>`).join('')}
      <button type="button" class="btn txt" data-a="ingadd">${ic('plus')}Składnik</button><datalist id="prod">${Object.keys(CAT_OF).map(n => `<option value="${esc(n)}">`).join('')}</datalist><p class="dim sm">Całą listę możesz wkleić w pierwsze pole. Podaj gramy, a lista zakupów je zsumuje.</p></fieldset>
      <label for="${x}s">Przygotowanie, każdy krok w nowej linii<textarea id="${x}s" rows="6">${dv(x + 's', m.s.join('\n'))}</textarea></label>
      <p class="err" id="eerr" role="alert"></p><button class="btn">Zapisz przepis</button></form>
      ${id && custom()[id] ? `<button class="btn txt" data-a="resetr" data-v="${id}">${MEALS[id] ? 'Przywróć wersję z planu' : 'Usuń przepis'}</button>` : ''}</div>`;
  },
};

/* ---------- renderowanie ---------- */
const VIEWS = { dzis: vToday, przepisy: vRecipes, zamienniki: vSwaps, zakupy: vShop, postepy: vProgress, ustawienia: vSettings };
const TAB = { zamienniki: 'przepisy', ustawienia: 'postepy' };
const route = () => { const h = location.hash.slice(1); return h.startsWith('przepis-') ? { r: h.slice(8), v: lastTab } : { v: VIEWS[h] ? h : 'dzis' }; };
let pending = false, shown = '';
function keepScroll(root, fn) { const pos = [...root.querySelectorAll('.seg')].map(e => e.scrollLeft); fn(); root.querySelectorAll('.seg').forEach((e, i) => { if (pos[i]) e.scrollLeft = pos[i]; }); }
function render() {
  const a = document.activeElement, key = a?.id ? '#' + CSS.escape(a.id) : a?.dataset?.a ? `[data-a="${a.dataset.a}"]${a.dataset.v !== undefined ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : '';
  const R = route(), box = $('#recipe'), sh = $('#sheet');
  const host = a && a !== document.body ? a.closest('#sheet,#recipe,#app,#tabs') : null;
  if (!R.r) lastTab = R.v;
  keepScroll($('#app'), () => { $('#app').innerHTML = VIEWS[R.v](); });
  $('#tabs').innerHTML = TABS.map(([v, n, i]) => `<a href="#${v}" ${(TAB[R.v] || R.v) === v ? 'aria-current="page"' : ''}>${ic(i)}${n}</a>`).join('');
  box.hidden = !R.r; document.documentElement.style.overflow = R.r ? 'hidden' : '';
  $('#app').inert = $('#tabs').inert = !!R.r;
  if (R.r) { const t = shown === R.r ? box.scrollTop : 0; box.innerHTML = vRecipe(R.r); box.scrollTop = t; } else box.innerHTML = '';
  shown = R.r || '';
  if (ui.sheet) { const old = sh.querySelector(':scope>div')?.scrollTop, same = sh.dataset.t === ui.sheet.t; keepScroll(sh, () => { sh.innerHTML = SHEETS[ui.sheet.t](); }); sh.dataset.t = ui.sheet.t; if (!sh.open) sh.showModal(); if (same && old) sh.querySelector(':scope>div').scrollTop = old; }
  else if (sh.open) sh.close();
  if (key && host) { const e = host.querySelector(key); if (e && e !== document.activeElement) e.focus({ preventScroll: true }); }
  chart(); pending = false;
}
const typing = () => document.activeElement?.matches?.('input,textarea,select');
const remote = () => { if (typing()) pending = true; else render(); };
let tt; const toast = s => { $('#toast').textContent = s; clearTimeout(tt); tt = setTimeout(() => { $('#toast').textContent = ''; }, 2600); };
async function copy(text, ok) { try { await navigator.clipboard.writeText(text); toast(ok); } catch { toast('Przeglądarka zablokowała kopiowanie'); } }
const num = s => { const n = parseFloat(String(s).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : NaN; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

/* ---------- akcje ---------- */
const anchor = (mon, D) => { const s = structuredClone(settings()), a = s.anchors || { ...START }; for (const k in a) if (k > mon) delete a[k]; a[mon] = +D; s.anchors = a; Store.set('ustawienia', s); };
const xk = () => `e-${ui.sheet.id || 'new'}-`;
const keepL = () => { drafts[xk() + 'L'] = ui.sheet.L; };
const focusIng = (j, k) => document.getElementById(xk() + k + j)?.focus();
/* "Jajka | 2 sztuki", "Jajka 112 g" albo "200 g mąki" */
function parseIng(l) {
  l = l.trim().replace(/^[-•*]\s*/, '');
  const p = l.split(/\s*[|\t]\s*/); if (p.length > 1) return { n: p[0], a: p.slice(1).join(' ') };
  let q = l.match(/^([\d½¼¾][\d.,/½¼¾-]*\s*(?:(?:kg|g|ml|l|szt\.?|sztuk[ai]?|łyż\p{L}*|szklan\p{L}*|garś\p{L}*|plast\p{L}*)(?!\p{L}))?)\s+(.+)$/u); if (q) return { n: cap(q[2]), a: q[1] };
  q = l.match(/^(\D*?)[\s,:–-]+((?:ok\.\s*)?[\d½¼¾].*)$/); return q && q[1] ? { n: q[1], a: q[2] } : { n: l, a: '' };
}
const A = {
  day(v) { ui.date = v; }, week(v) { ui.date = add(ui.date, +v); },
  goday(v) { ui.date = v; go('dzis'); return 1; },
  go(v) { go(v); return 1; },
  month(v) { const [y, m] = ui.month.split('-').map(Number); ui.month = iso(new Date(y, m - 1 + +v, 1, 12)).slice(0, 7); },
  eat(v) { const on = !isEaten(ui.date, v); eat(ui.date, +v, on); if (on && eatenN(ui.date) === 4) toast('Komplet: 4 z 4 posiłków'); },
  eatc() { const c = ui.ctx, on = !isEaten(c.d, c.s); eat(c.d, c.s, on); if (on) { toast('Odhaczone'); A.back(); return 1; } },
  open(v, b) { ui.ctx = b.dataset.s !== undefined ? { d: ui.date, s: +b.dataset.s } : null; ui.por = 1; depth++; location.hash = 'przepis-' + v; return 1; },
  back() { if (depth > 0) { depth--; history.back(); } else go(lastTab); return 1; },
  water(v) { patch(ui.date, d => { d.water = Math.max(0, (d.water || 0) + +v); }); },
  delx(v) { patch(ui.date, d => { d.extra = d.extra.filter(x => x.id !== v); }); },
  delw(v) { patch(v, d => { delete d.w; }); },
  choose(v) { ui.ctx = { d: ui.date, s: +v }; ui.sheet = { t: 'swap' }; }, once(v) { ui.sheet.once = +v; },
  unfill() {
    const { d, s } = ui.ctx, p = planOf(d), f = { ...settings().fill }, k = `${p.D}-${p.n}-${s}`;
    if (day(d).swap?.[s]) patch(d, v => { delete v.swap[s]; }); else { delete f[k]; Store.set('ustawienia', { ...settings(), fill: f }); }
    ui.sheet = null; toast('Miejsce jest znów wolne'); if (route().r) { A.back(); return 1; }
  },
  ingadd() { ui.sheet.L.push({ n: '', a: '' }); keepL(); render(); focusIng(ui.sheet.L.length - 1, 'n'); return 1; },
  ingdel(v) { ui.sheet.L.splice(+v, 1); if (!ui.sheet.L.length) ui.sheet.L.push({ n: '', a: '' }); keepL(); },
  slotF(v) { ui.slotF = +v; }, missing() { ui.slotF = 6; ui.q = ''; go('przepisy'); return 1; },
  fav(v) { const f = { ...favs() }; if (f[v]) delete f[v]; else f[v] = 1; Store.set('ulubione', f); },
  por(v) { ui.por = Math.max(1, Math.min(8, ui.por + +v)); },
  tick(v) { const [id, k] = v.split('|'); const c = ui.chk[id] = ui.chk[id] || {}; c[k] = !c[k]; },
  subs(v) { const id = route().r; ui.sub[id] = ui.sub[id] === +v ? null : +v; },
  sheet(v) { ui.sheet = { t: v, id: route().r }; }, close() { ui.sheet = null; },
  edit(v, b) { const put = b.dataset.put ? { ...ui.ctx, once: ui.sheet?.once } : null; if (put) drafts['e-new-slot'] = String(put.s + 1); ui.sheet = { t: 'edit', id: v, put }; },
  sd(v) { ui.sheet.D = +v; }, swall(v) { ui.sheet.all = +v; }, puts(v) { ui.sheet.s = +v; },
  anchor(v) { anchor(monday(today()), v); }, anchorw(v) { anchor(monday(ui.date), v); ui.sheet.D = 0; },
  src(v) { patch(ui.date, d => { if (v) d.src = v; else delete d.src; delete d.swap; }); ui.sheet = null; toast(v ? 'Zmieniony jadłospis dnia' : 'Przywrócony plan tygodnia'); },
  pick(v) { const { d, s } = ui.ctx, was = mealId(d, s); assign(d, s, v, ui.sheet.once); ui.sheet = null; toast(was ? 'Posiłek zamieniony' : 'Danie wstawione'); if (route().r && route().r !== v) { ui.por = 1; history.replaceState(null, '', '#przepis-' + v); } },
  putd(v) { const m = ui.sheet.id, s = ui.sheet.s ?? meal(m).slot - 1; setMeal(v, s, m); ui.sheet = null; toast(`Wstawione: ${v === today() ? 'dziś' : fmt(v, { weekday: 'long' })}, posiłek ${s + 1}`); },
  resetr(v) { const c = structuredClone(custom()); delete c[v]; Store.set('przepisy', c); for (const k in drafts) if (k.startsWith(`e-${v}-`)) delete drafts[k]; ui.sheet = null; if (!MEALS[v]) { toast('Przepis usunięty'); A.back(); return 1; } toast('Przywrócona wersja z planu'); },
  zn(v) { saveShop(z => { z.n = +v; }); }, zp(v) { saveShop(z => { z.ppl = +v; }); },
  got(v) { saveShop(z => { if (z.got[v]) delete z.got[v]; else z.got[v] = 1; }); },
  ownok(v) { saveShop(z => { const x = z.own.find(x => x.id === v); x.ok = !x.ok; }); }, owndel(v) { saveShop(z => { z.own = z.own.filter(x => x.id !== v); }); },
  zclear() { saveShop(z => { z.got = {}; }); },
  copylist() { const z = shop(); copy(list(z).cats.filter(c => c[0] !== CATS.length - 1).map(c => c[1] + '\n' + c[2].filter(([n]) => !z.got[n]).map(([n, o]) => `- ${n}: ${qty(n, o)}`).join('\n')).concat(z.own.some(x => !x.ok) ? 'Dopisane\n' + z.own.filter(x => !x.ok).map(x => '- ' + x.n).join('\n') : []).join('\n\n'), 'Lista skopiowana'); return 1; },
  export() { copy(Store.export(), 'Kopia w schowku'); return 1; },
};
function go(v) { depth = 0; if (location.hash === '#' + v) render(); else location.hash = v; }
const val = id => (document.getElementById(id)?.value ?? '').trim();
const F = {
  extra() { const n = val('xn'), k = num(val('xk')); if (!n || !(k >= 0)) return toast('Podaj nazwę i kalorie'); patch(ui.date, d => { (d.extra = d.extra || []).push({ id: uid(), n, k: Math.round(k) }); }); delete drafts.xn; delete drafts.xk; render(); },
  own() { const n = val('zo'); if (!n) return; saveShop(z => { z.own.push({ id: uid(), n }); }); delete drafts.zo; render(); },
  weight() { const w = num(val('wk')); if (!(w > 25 && w < 350)) return toast('Podaj wagę w kilogramach'); patch(today(), d => { d.w = Math.round(w * 10) / 10; }); delete drafts.wk; render(); },
  import() { try { const n = Store.import(val('imp')); delete drafts.imp; render(); toast(`Wczytane z kopii: ${n} ${plural(n, 'wpis', 'wpisy', 'wpisów')}`); } catch { toast('To nie wygląda na kopię z tej aplikacji'); } },
  edit() {
    const id = ui.sheet.id, x = 'e-' + (id || 'new') + '-', g = k => val(x + k), n = g('n'), put = ui.sheet.put;
    const k = num(g('k')) || 4 * (num(g('B')) || 0) + 4 * (num(g('W')) || 0) + 9 * (num(g('T')) || 0);
    if (!n || !(k > 0)) { $('#eerr').textContent = n ? 'Podaj kalorie albo makro.' : 'Podaj nazwę dania.'; document.getElementById(x + (n ? 'k' : 'n')).focus(); return; }
    const m = id ? meal(id) : {}, key = id || 'w' + uid();
    const i = ui.sheet.L.filter(q => q.n.trim()).map(q => { const nm = q.n.trim(), am = q.a.trim(), old = m.i?.find(o => o.n === nm && o.a === am); return old || { n: nm, a: am, g: grams(am) }; });
    const o = { n, slot: +g('slot'), k: Math.round(k), i, s: g('s').split('\n').map(l => l.trim().replace(/^\d+[.)]\s+/, '')).filter(Boolean) };
    let ch = false; for (const q of ['B', 'W', 'T']) { o[q] = Math.round(num(g(q)) || 0); if (o[q] !== m[q]) ch = true; }
    if (ch) o.est = 0;
    if (!id) o.ic = 'miska';
    Store.set('przepisy', { ...custom(), [key]: o });
    for (const q in drafts) if (q.startsWith(x)) delete drafts[q];
    ui.sheet = null; toast(put ? 'Przepis zapisany i wstawiony' : 'Przepis zapisany');
    if (put) { assign(put.d, put.s, key, put.once); if (route().r) { ui.por = 1; history.replaceState(null, '', '#przepis-' + key); } render(); }
    else if (id) render(); else { ui.ctx = null; depth++; location.hash = 'przepis-' + key; }
  },
};

/* ---------- zdarzenia ---------- */
document.addEventListener('click', e => {
  if (e.target.closest('a[href^="http"]')) return;
  const b = e.target.closest('[data-a]');
  if (b) { if (!A[b.dataset.a](b.dataset.v, b)) render(); return; }
  if (e.target.id === 'sheet') { ui.sheet = null; render(); }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.step')) { e.preventDefault(); e.target.click(); }
  const g = e.target.dataset?.ing;
  if (e.key === 'Enter' && g !== undefined) { e.preventDefault(); if (e.target.dataset.k === 'n') focusIng(g, 'a'); else if (ui.sheet.L[+g + 1]) focusIng(+g + 1, 'n'); else A.ingadd(); }
  if (e.key === 'Escape' && route().r && !ui.sheet) A.back();
});
document.addEventListener('submit', e => { e.preventDefault(); F[e.target.dataset.f]?.(); });
document.addEventListener('paste', e => {
  const t = e.target, x = e.clipboardData?.getData('text') || '';
  if (t.dataset?.k !== 'n' || t.dataset.ing === undefined || !/\n/.test(x.trim())) return;
  e.preventDefault();
  const L = ui.sheet.L, j = +t.dataset.ing; L.splice(j, 1, ...x.split(/\r?\n/).filter(l => l.trim()).map(parseIng));
  ui.sheet.L = L.filter((q, i) => q.n || q.a || i < j); keepL(); render();
});
let nt;
const saveNote = t => { const d = t.dataset.note; if ((day(d).note || '') !== t.value) patch(d, v => { v.note = t.value; }); delete drafts[t.id]; };
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { ui.q = t.value; $('#grid').innerHTML = grid(); return; }
  if (t.dataset.ing !== undefined) { ui.sheet.L[t.dataset.ing][t.dataset.k] = t.value; keepL(); }
  else if (t.id) drafts[t.id] = t.value;
  if (t.dataset.note) { clearTimeout(nt); nt = setTimeout(() => saveNote(t), 800); }
  self.claude?.hot?.snapshot?.(snap);
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.note) { clearTimeout(nt); saveNote(t); }
  if (t.id === 'zf') { delete drafts.zf; if (t.value >= today()) { saveShop(z => { z.from = t.value; }); render(); } }
  if ('goal' in t.dataset) { const g = num(t.value); Store.set('ustawienia', { ...settings(), goal: g > 25 && g < 350 ? g : null }); delete drafts.goal; chart(); }
});
document.addEventListener('focusout', () => setTimeout(() => { if (pending && !typing()) render(); }, 60));
document.addEventListener('toggle', e => { if (e.target.dataset?.d === 'base') ui.base = e.target.open; }, true);
$('#sheet').addEventListener('cancel', e => { e.preventDefault(); ui.sheet = null; render(); });
addEventListener('hashchange', () => { ui.sheet = null; const r = route().r; if (!r) { ui.ctx = null; if (!shown) scrollTo(0, 0); } render(); });
const tick = () => { if (document.visibilityState !== 'visible') return; const t = today(); if (ui.seen !== t) { if (ui.date === ui.seen) ui.date = t; ui.seen = t; } remote(); };
document.addEventListener('visibilitychange', tick); setInterval(tick, 300000);
const ro = new ResizeObserver(() => chart()); ro.observe($('#app'));
const snap = () => ({ ui: { ...ui }, drafts });

/* ---------- start ---------- */
function start(d) {
  if (d?.ui) { ui = { ...ui, ...d.ui }; drafts = d.drafts || {}; }
  Store.listen(remote); render(); Store.connect();
}
const hot = self.claude?.hot;
hot?.snapshot?.(snap);
if (hot?.ready) hot.ready(start); else start(hot?.data);

// Poza Claude (np. GitHub Pages): instalacja i praca offline
if (!self.claude && 'serviceWorker' in navigator && /^http/.test(location.protocol) && window.top === window) {
  document.head.insertAdjacentHTML('beforeend', '<link rel="manifest" href="manifest.webmanifest">');
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
}
