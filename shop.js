/* Shop: one shared variant (size, colour, quantity), every selector, the cart, FAQ and navigation. */
(function () {
  'use strict';
  const C = window.SHOP, W = window.WORDS, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => `${C.currency}${n.toLocaleString('en-SG')}`, size = id => C.sizes.find(s => s.id === id), colour = id => C.colours.find(c => c.id === id);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; if (calm) document.documentElement.classList.add('calm');
  const S = { size: C.defaultSize, colour: C.defaultColour, qty: 1, lang: C.language }, subs = [];
  const t = k => W[S.lang][k] ?? W.en[k], L = v => typeof v === 'string' ? v : v[S.lang] || v.en;
  const price = (s, c) => Shopify.price(s, c) ?? size(s).price;
  const Shop = window.Shop = { t, L, C, price, S, $, $$, esc, money, size, colour, calm, on: f => subs.push(f), set(p) { Object.assign(S, p); subs.forEach(f => f(S, p)); } };
  const press = (els, id) => els.forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));

  $$('[data-brand]').forEach(e => e.textContent = C.brand); $('[data-top-size]').textContent = C.sizes[C.sizes.length - 1].label;

  /* selectors */
  $('.dots').innerHTML = C.colours.map(c => `<button data-id="${c.id}" aria-label="${c.name.en}"><i style="background:${c.fur}"></i></button>`).join('');
  $('.bubbles').innerHTML = C.sizes.map(s => { return `<button data-id="${s.id}" style="--k:${s.id / 2.5}">${s.label}</button>`; }).join('');
  $('.sizes').innerHTML = C.sizes.map(s => `<button data-id="${s.id}">${s.label}</button>`).join('');
  $('.furs').innerHTML = C.colours.map(c => `<button data-id="${c.id}" style="--p:${c.panel}" aria-label="${c.name.en}"><img src="img/sw-${c.id}.webp" alt="" width="240" height="240" loading="lazy"></button>`).join('');
  const colBtns = $$('.dots button,.furs button'), sizeBtns = $$('.bubbles button,.sizes button');
  colBtns.forEach(b => b.onclick = () => Shop.set({ colour: b.dataset.id })); sizeBtns.forEach(b => b.onclick = () => Shop.set({ size: b.dataset.id }));
  $('#qDown').onclick = () => Shop.set({ qty: Math.max(1, S.qty - 1) }); $('#qUp').onclick = () => Shop.set({ qty: Math.min(C.maxQty, S.qty + 1) });
  Shop.on(() => {
    const s = size(S.size), c = colour(S.colour); press(colBtns, c.id); press(sizeBtns, s.id);
    $('.sz-info').innerHTML = `<strong>${L(s.words)}</strong><p>${esc(L(s.line))}</p><p>${money(price(s.id, c.id))}</p>`;
    $('[data-size]').textContent = L(s.words); $('[data-colour]').textContent = L(c.name); $('[data-total]').textContent = money(price(s.id, c.id) * S.qty); $('#qty').textContent = S.qty;
    const f = $('#choose .frame'); f.style.setProperty('--tint', c.panel); f.style.setProperty('--cink', c.ink);
  });

  /* features */
  $('.bento').innerHTML = [
    ['f_soft', 'Super soft and fluffy', 'Dense, tufted fur from ear to paw. Press your face in.', '#d9b98f', 'Close-up of golden brown teddy fur'],
    ['f_pack', 'Packed small', 'Vacuum-packed into one box, so a giant fits through your door.', '#f5b45f', 'Teddy peeking out of an open delivery box'],
    ['f_hug', 'A giant hug', 'Arms wide enough to wrap around you.', '#aebb8c', 'White teddy with arms held open'],
    ['f_face', 'A face you talk to', 'Shiny eyes, a stitched smile and a ribbon at the neck.', '#f3a7b5', 'Close-up of the teddy face and ribbon'],
    ['f_gift', 'Ready to gift', 'Birthdays, anniversaries, or a plain Tuesday.', '#8e2436', 'Pink teddy holding a wrapped present'],
    ['f_range', 'Four sizes, six colours', 'From 1.5 metres to 2.5 metres. Mix and match.', '#fbe3cf', 'Four teddies in a row, from 1.5 to 2.5 metres']
  ].map(([f, h, p, c, a]) => `<button class="card" style="--c:${c}"><img src="img/${f}.webp" alt="${a}" loading="lazy"><div><h3>${h}</h3><p>${p}</p></div></button>`).join('');
  $$('.card').forEach(b => b.addEventListener('click', e => Shop.hearts && Shop.hearts(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 7)));

  /* rooms */
  $('.reel').innerHTML = [
    ['bedroom', 'Sunday in bed', '1.8', 'cream-white', 'Cream teddy sitting on a double bed'], ['living', 'Movie night', '2.0', 'classic-brown', 'Brown teddy filling a sofa'], ['birthday', 'Birthday morning', '2.0', 'baby-pink', 'Pink teddy in a party hat with balloons and cake'],
    ['romantic', 'A big yes', '1.5', 'soft-beige', 'Beige teddy holding a heart among candles and petals'], ['reading', 'One more chapter', '2.5', 'pastel-grey', 'Grey teddy reading a book beside a shelf']
  ].map(([f, h, s, c, a]) => `<figure class="room"><img src="img/${f}.webp" alt="${a}" loading="lazy"><figcaption><div><h3>${h}</h3><p></p></div><button class="btn pink" data-s="${s}" data-c="${c}">Pick this one</button></figcaption></figure>`).join('');
  $$('.room .btn').forEach(b => b.onclick = () => { Shop.set({ size: b.dataset.s, colour: b.dataset.c }); go('#choose'); });
  const reel = $('.reel'), rooms = $$('.room'), hop = d => { const m = reel.scrollLeft + reel.clientWidth / 2; let i = 0, b = 1e9; rooms.forEach((r, k) => { const q = Math.abs(r.offsetLeft + r.offsetWidth / 2 - m); if (q < b) { b = q; i = k; } }); const r = rooms[(i + d + rooms.length) % rooms.length]; reel.scrollTo({ left: r.offsetLeft + r.offsetWidth / 2 - reel.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' }); };
  $('#rPrev').onclick = () => hop(-1); $('#rNext').onclick = () => hop(1); reel.onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); hop(e.key === 'ArrowRight' ? 1 : -1); } };

  /* faq */
  const list = a => a.length > 1 ? a.slice(0, -1).join(W[S.lang].sep || ', ') + t('list') + a[a.length - 1] : a[0];
  function drawFaq() { $('.qas').innerHTML = C.faq.map((f, i) => `<div class="qa"><button aria-expanded="false" aria-controls="a${i}"><span>${esc(L(f.q))}</span><svg class="paw"><use href="#paw"/></svg></button><div id="a${i}"><p>${esc(L(f.a).replace('{sizes}', t('sizesA').replace('{x}', list(C.sizes.map(s => L(s.words))))).replace('{colours}', t('coloursA').replace('{x}', list(C.colours.map(c => tidy(L(c.name)))))))}</p></div></div>`).join('');
  $$('.qa').forEach(q => $('button', q).onclick = () => { const o = !q.classList.contains('open'); $$('.qa').forEach(e => { const y = e === q && o; e.classList.toggle('open', y); $('button', e).setAttribute('aria-expanded', y); }); }); }

  /* cart, remembered in this browser */
  let cart = []; try { cart = (JSON.parse(localStorage.getItem('teddy-cart')) || []).filter(i => size(i.size) && colour(i.colour) && i.qty > 0); } catch (e) { }
  const drawer = $('#drawer'), shade = $('#shade'), foot = $('footer', drawer); let last;
  function draw() {
    try { localStorage.setItem('teddy-cart', JSON.stringify(cart)); } catch (e) { }
    const n = cart.reduce((a, i) => a + i.qty, 0), sum = cart.reduce((a, i) => a + i.qty * price(i.size, i.colour), 0); $('#count').textContent = n; $('#cartBtn').classList.toggle('has', n > 0); $('#cartBtn').setAttribute('aria-label', `Open cart, ${n} ${n === 1 ? 'teddy' : 'teddies'}`);
    $('#items').innerHTML = cart.length ? cart.map((i, k) => { const s = size(i.size), c = colour(i.colour); return `<div class="item"><img src="img/sw-${c.id}.webp" alt="" style="background:${c.panel}"><div><b>${tidy(L(c.name))}</b>${L(s.words)}, ${money(price(s.id, c.id) * i.qty)}<div class="row"><div class="qty"><button data-k="${k}" data-d="-1" aria-label="One less">−</button><output>${i.qty}</output><button data-k="${k}" data-d="1" aria-label="One more">+</button></div><button class="rm" data-k="${k}" data-d="0">${t('remove')}</button></div></div></div>`; }).join('') : `<div class="empty"><img src="img/sw-${S.colour}.webp" alt=""><p>${t('empty')}</p><button class="btn" id="fill">${t('chooseBtn')}</button></div>`;
    foot.hidden = !cart.length; foot.style.display = cart.length ? '' : 'none';
    foot.innerHTML = `<div class="row"><span>${t('total')}</span><span class="price">${money(sum)}</span></div><p>${t('ship')}</p><button class="btn jam" id="pay">${t('pay')}</button><p id="payMsg" role="status"></p>`;
    const fill = $('#fill'); if (fill) fill.onclick = () => { shut(); go('#choose'); };
    $('#pay').onclick = checkout;
  }
  /* checkout: Shopify opens its own secure page, asks for the address, and adds the delivery fee for that country */
  async function checkout() {
    const b = $('#pay'), msg = $('#payMsg'); b.disabled = true; msg.textContent = t('paying');
    try { location.href = await Shopify.checkout(cart, S.lang); }
    catch (e) { b.disabled = false; const i = e.soldOut; msg.textContent = i ? t('sold').replace('{x}', `${tidy(L(colour(i.colour).name))} ${size(i.size).label}`) : t('payOff'); }
  }
  addEventListener('pageshow', e => { if (e.persisted) draw(); });
  $('#items').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const i = cart[b.dataset.k], d = +b.dataset.d; i.qty = d ? Math.min(C.maxQty, i.qty + d) : 0; cart = cart.filter(x => x.qty > 0); draw(); });
  const open = () => { last = document.activeElement; drawer.classList.add('open'); shade.classList.add('open'); $('#dClose').focus({ preventScroll: true }); }, shut = () => { drawer.classList.remove('open'); shade.classList.remove('open'); last && last.focus({ preventScroll: true }); };
  $('#cartBtn').onclick = open; $('#dClose').onclick = shut; shade.onclick = shut;
  drawer.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = $$('button', drawer).filter(b => b.offsetParent), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } });
  function add() { const i = cart.find(x => x.size === S.size && x.colour === S.colour); i ? i.qty = Math.min(C.maxQty, i.qty + S.qty) : cart.push({ size: S.size, colour: S.colour, qty: S.qty }); draw(); }
  Shop.add = (from, then) => {
    const btn = $('#cartBtn'), end = () => { add(); btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); then && then(); };
    if (calm || !window.gsap) return end();
    const a = from.getBoundingClientRect(), b = btn.getBoundingClientRect(), f = new Image(); f.src = `img/sw-${S.colour}.webp`; f.className = 'fly'; f.alt = ''; document.body.append(f);
    const x0 = a.left + a.width / 2 - 60, y0 = a.top - 70, x1 = b.left + 10, y1 = b.top - 34;
    gsap.timeline({ onComplete() { f.remove(); end(); } }).set(f, { x: x0, y: y0, scale: 0 }).to(f, { scale: 1.1, duration: .3, ease: 'back.out(3)' }).to(f, { scaleY: .8, scaleX: 1.25, duration: .12 })
      .to(f, { x: x0 + (x1 - x0) * .5, duration: .42, ease: 'none' }).to(f, { y: Math.min(y0, y1) + Math.abs(y0 - y1) * .28 - 60, scaleY: 1.2, scaleX: .9, duration: .21, ease: 'power2.out' }, '<').to(f, { y: (y0 + y1) / 2 + 40, scaleY: .75, scaleX: 1.2, rotation: 14, duration: .21, ease: 'power2.in' }, '>')
      .to(f, { x: x1, duration: .48, ease: 'none' }).to(f, { y: Math.max(-90, y1 - 40), scaleX: .7, scaleY: .8, rotation: -18, duration: .28, ease: 'power2.out' }, '<').to(f, { y: y1, scale: .22, rotation: 0, duration: .2, ease: 'power2.in' }, '>');
  };
  $('#add').onclick = e => Shop.add(e.currentTarget); $('#buy').onclick = () => { add(); open(); };

  /* navigation */
  const menu = $('#menu'), burger = $('#burger'), tog = o => { menu.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };
  burger.onclick = () => tog(true); $('.chip', menu).onclick = () => tog(false);
  let tw; function go(h, dur = 1.1) { const e = $(h); if (!e) return; tog(false); const y = e.getBoundingClientRect().top + scrollY; if (tw) tw.kill(); if (calm || !window.gsap) return scrollTo(0, y); const o = { y: scrollY }; Shop.auto = true; tw = gsap.to(o, { y, duration: dur, ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y), onComplete: () => Shop.auto = false }); }
  Shop.go = go; ['wheel', 'touchstart'].forEach(v => addEventListener(v, () => { if (tw) { tw.kill(); Shop.auto = false; } if (Shop.ride) { Shop.ride.kill(); Shop.ride = null; Shop.auto = false; } }, { passive: true }));
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); if (Shop.ride) { Shop.ride.kill(); Shop.ride = null; } go(a.getAttribute('href')); }));
  addEventListener('keydown', e => { if (e.key === 'Escape') { tog(false); if (drawer.classList.contains('open')) shut(); } });
  const links = $$('.links a'), spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(l => l.classList.toggle('on', l.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-49% 0px -49% 0px' }); $$('main section').forEach(s => spy.observe(s));

  /* language: English first, then whatever the visitor picks from the globe */
  const tidy = Shop.tidy = s => S.lang === 'zh' ? s.replace(/ /g, '') : s;
  $$('.langs').forEach(e => { e.setAttribute('role', 'group'); e.innerHTML = Object.entries(LANGS).map(([k, v]) => `<button data-l="${k}" lang="${k}">${v}</button>`).join(''); });
  $$('.langs button').forEach(b => b.onclick = () => { try { localStorage.setItem('teddy-lang', b.dataset.l); } catch (e) { } pop(false); langBtn.focus(); Shop.set({ lang: b.dataset.l }); });
  const langBtn = $('#langBtn'), pop = o => { langBtn.parentNode.classList.toggle('open', o); langBtn.setAttribute('aria-expanded', o); };
  langBtn.onclick = () => pop(!langBtn.parentNode.classList.contains('open')); addEventListener('pointerdown', e => { if (!e.target.closest('.lang')) pop(false); }); addEventListener('keydown', e => { if (e.key === 'Escape') pop(false); });
  function words() {
    document.documentElement.lang = S.lang === 'zh' ? 'zh-Hans' : S.lang; $$('[data-t]').forEach(e => { e.innerHTML = t(e.dataset.t); if (e.dataset.w) e.dataset.w = t(e.dataset.t); });
    langBtn.setAttribute('aria-label', t('lang')); $('.langs').setAttribute('aria-label', t('lang')); $$('.langs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === S.lang));
    $$('.dots button,.furs button').forEach(b => b.setAttribute('aria-label', tidy(L(colour(b.dataset.id).name))));
    $$('.card').forEach((c, i) => { const f = t('features')[i]; $('h3', c).textContent = f[0]; $('p', c).textContent = f[1]; });
    rooms.forEach((r, i) => { const b = $('.btn', r); $('h3', r).textContent = t('rooms')[i]; $('p', r).textContent = t('standing').replace('{c}', tidy(L(colour(b.dataset.c).name))).replace('{s}', L(size(b.dataset.s).words)); b.textContent = t('pick'); });
    drawFaq(); draw(); drawContact();
  }
  /* contact */
  const mail = (C.contact || {}).email || '', form = $('#note'), st = $('#cSt'), dropB = $('#cTopic'), dropL = $('.drop ul'); let topic = 0;
  const dropOpen = o => { dropB.parentNode.classList.toggle('open', o); dropB.setAttribute('aria-expanded', o); if (o) { dropL.children[topic].focus(); } };
  const dropPick = i => { topic = i; $('#cTopicV').textContent = t('topics')[i]; [...dropL.children].forEach((e, k) => e.setAttribute('aria-selected', k === i)); };
  function drawContact() { dropL.innerHTML = t('topics').map(x => `<li role="option" tabindex="-1">${x}</li>`).join(''); dropPick(topic); st.textContent = ''; const a = $('.mail'); a.hidden = !mail; a.textContent = mail; a.href = 'mailto:' + mail; }
  dropB.onclick = () => dropOpen(!dropB.parentNode.classList.contains('open')); dropB.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); dropOpen(true); } };
  dropL.onclick = e => { const i = [...dropL.children].indexOf(e.target.closest('li')); if (i >= 0) { dropPick(i); dropOpen(false); dropB.focus(); } };
  dropL.onkeydown = e => { const n = dropL.children.length, i = [...dropL.children].indexOf(document.activeElement), to = { ArrowDown: (i + 1) % n, ArrowUp: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key]; if (to != null) { e.preventDefault(); dropL.children[to].focus(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dropPick(i); dropOpen(false); dropB.focus(); } else if (e.key === 'Escape' || e.key === 'Tab') { dropOpen(false); dropB.focus(); } };
  addEventListener('pointerdown', e => { if (!e.target.closest('.drop')) dropOpen(false); });
  form.addEventListener('submit', e => {
    e.preventDefault(); const n = $('#cName'), m = $('#cMsg'), bad = !n.value.trim() ? n : !m.value.trim() ? m : null;
    if (bad) { st.textContent = t('need'); return bad.focus(); }
    if (!mail) return st.textContent = t('msgOff');
    const a = document.createElement('a'); a.href = `mailto:${mail}?subject=${encodeURIComponent(C.brand + ': ' + t('topics')[topic])}&body=${encodeURIComponent(m.value.trim() + '\n\n' + n.value.trim())}`; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); st.textContent = t('sent');
  });
  Shop.on((s, p) => { if (p.lang) words(); $('[data-colour]').textContent = tidy(L(colour(s.colour).name)); });
  let start = C.language; try { const l = localStorage.getItem('teddy-lang'); if (WORDS[l]) start = l; } catch (e) { }
  Shop.set({ lang: start });

  /* live prices from Shopify, and an empty cart after a finished order */
  Shopify.load().then(ok => { if (ok) { Shop.set({}); draw(); } });
  Shopify.finished(cart).then(done => { if (done) { cart = []; draw(); } });
})();
