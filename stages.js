/* Stages: what the teddy does in each section. Every stage returns a plain state object that Teddy3D (or Teddy2D) draws. */
(function () {
  'use strict';
  const { $, $$, C, S, calm, colour, size, money, esc, t: tr, L, tidy } = Shop, T = window.THREE, PI = Math.PI;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, seg = (p, a, b) => clamp((p - a) / (b - a)), ez = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3, bump = (p, a, b) => Math.sin(PI * seg(p, a, b));
  const back = t => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; }, mixv = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const bounce = t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375; };

  const put = (e, k, v) => { const c = e._c || (e._c = {}); if (c[k] !== v) { c[k] = v; k[0] === '-' ? e.style.setProperty(k, v) : e.style[k] = v; } }, box$ = new Map(), dims = new ResizeObserver(es => es.forEach(e => { const q = box$.get(e.target); q.w = e.target.offsetWidth; q.h = e.target.offsetHeight; })), dim = e => { let q = box$.get(e); if (!q) { box$.set(e, q = { w: e.offsetWidth, h: e.offsetHeight }); dims.observe(e); } return q; };

  /* fur colour, shared and eased so every stage matches */
  const lin = h => T ? new T.Color(h) : { set() { }, lerp() { }, copy() { } }, fur = { base: lin(colour(S.colour).fur), patch: lin(colour(S.colour).patch) }, goal = { base: lin(colour(S.colour).fur), patch: lin(colour(S.colour).patch) };
  let sizeNow = +S.size, spin = 0;
  Shop.on((s, p) => { goal.base.set(colour(s.colour).fur); goal.patch.set(colour(s.colour).patch); if (p.colour) spin = 1; if (p.size) boop = 1; });

  /* pointer */
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 }; let boop = 0;
  addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const headOf = (k = 1) => [ptr.sy * .20 * k, ptr.sx * .42 * k, -ptr.sx * .05 * k];
  Shop.hearts = (x, y, n = 5) => { if (calm || !window.gsap) return; for (let i = 0; i < n; i++) { const h = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); h.setAttribute('class', 'heart'); h.setAttribute('viewBox', '0 0 32 29'); h.innerHTML = '<use href="#heart"/>'; document.body.append(h); gsap.fromTo(h, { x: x - 13, y: y - 12, scale: 0 }, { x: x - 13 + (Math.random() - .5) * 190, y: y - 70 - Math.random() * 130, scale: .5 + Math.random() * .9, rotation: (Math.random() - .5) * 80, duration: .9 + Math.random() * .5, ease: 'back.out(1.6)', onComplete: () => h.remove() }); gsap.to(h, { opacity: 0, duration: .4, delay: .85 }); } };

  const DOWN = { al: [0, .15, .42], ar: [0, -.15, -.42] }, SIT = { ll: [-1.3, -.1, 0], lr: [-1.3, .1, 0], al: [0, .55, .42], ar: [0, -.55, -.42] };
  const waveArm = (t, k = 1) => [0, -.12, lerp(-.42, 1.0 + .24 * Math.sin(t * 7.2), k)];
  const bearOf = (t, o) => { const b = boop, w = Math.cos((1 - b) * 26) * b * b; return Object.assign({ x: 0, y: 0, z: 0, scale: 1, base: fur.base, patch: fur.patch, colour: S.colour, breath: .009 + .009 * Math.sin(t * 1.9), swx: .16 * Math.sin(t * 1.3), head: headOf(), ...DOWN }, o, { sx: (o.sx || 1) * (1 + .07 * w), sy: (o.sy || 1) * (1 - .10 * w) }); };

  /* ---------------- 1. hero: wave, hop, dive, lid shut, fall to the next page ---------------- */
  const wa = $('.word.a'), wb = $('.word.b'), heroUI = $('.hero-ui'), sheet = $('#home .sheet'), calls = $$('.call');
  function hero(p, t, w, h) {
    const a = w / h, view = Math.max(w < 820 ? (w > 560 && a < 1.2 ? 4.2 : 3.5) : 2.95, 2.12 / a), vw = view * a, small = w < 820 && a < 1.2, G = small ? .765 : .80, bk = small ? .62 : .78, bx = small ? -vw * .29 : -Math.min(vw * .375, 1.95), bz = small ? .75 : .42;
    const gate = calm ? 1 : clamp(Math.sin(t * 1.05 + .5) * 3 + 1.1), idle = 1 - ez(seg(p, .02, .08));
    let b = { ar: waveArm(calm ? .2 : t, gate * idle), head: mixv([0, 0, 0], headOf(), idle).map((v, i) => v + (i === 2 ? .07 * gate * idle : 0)) };
    b.y = calm ? 0 : Math.abs(Math.sin(t * 3.6)) * .035 * gate * idle; b.sy = 1 - (calm ? 0 : .018 * Math.abs(Math.cos(t * 3.6)) * gate * idle);
    // look at the box and crouch
    const look = ez(seg(p, .04, .13)), q = ez(seg(p, .10, .17)) * (1 - ez(seg(p, .18, .215)));
    b.ry = -.62 * look; b.head = mixv(b.head, [.2, -.2, 0], look * (1 - seg(p, .3, .4))); b.sy *= 1 - .20 * q; b.sx = 1 + .11 * q; b.al = mixv(DOWN.al, [.7, .2, .25], q); if (idle < 1) b.ar = mixv(b.ar, [.7, -.2, -.25], q);
    // jump
    const j = seg(p, .19, .47), top = bk * .74 + .05, air = Math.sin(PI * j);
    if (j > 0) {
      const e = ez(j); b.x = lerp(0, bx, e); b.z = lerp(0, bz, e); b.scale = lerp(1, bk * .56, ez(seg(p, .23, .45))); b.y = lerp(0, top, e) + air * view * .075; b.ry = lerp(-.62, 0, e); b.rz = air * .16;
      b.sy = 1 + .16 * bump(p, .19, .30); b.sx = 1 - .07 * bump(p, .19, .30);
      b.al = mixv([.7, .2, .25], [0, .1, -1.25], out(seg(p, .19, .27))); b.ar = mixv([.7, -.2, -.25], [0, -.1, 1.25], out(seg(p, .19, .27))); const tuck = -.9 * air; b.ll = [tuck, -.15, 0]; b.lr = [tuck * .75, .15, 0]; b.fur = 1 + .25 * air;
    }
    // drop in, peek and wave once more, duck
    const d = ez(seg(p, .47, .54)), peek = ez(seg(p, .56, .60)) * (1 - ez(seg(p, .67, .71)));
    if (d > 0) { const bs = bk * .56; b.y = lerp(top, .02, d); b.sy = lerp(1, .60, d) + .22 * peek; b.sx = lerp(1, 1.12, d); b.al = mixv([0, .1, -1.25], [0, .6, .5], d); b.ar = mixv([0, -.1, 1.25], [0, -.6, -.5], d); if (peek > 0) { b.y = .02 + peek * bk * .30; b.ar = mixv([0, -.6, -.5], [0, -.2, 1.25 + .22 * Math.sin(t * 9)], peek); b.head = [-.05, 0, .12 * peek]; } b.noShadow = true; b.scale = bs; b.shadow = 0; }
    const shut = ez(seg(p, .70, .765)), gone = p > .775;
    // box
    const m = ez(seg(p, .84, .91)), f = seg(p, .91, 1), hitc = bump(p, .475, .56), wob = bump(p, .765, .85);
    const box = { x: lerp(bx, 0, m), z: bz, scale: bk * lerp(1, small ? 1.15 : 1.25, m), y: bump(p, .84, .91) * .5 - f * f * view * 1.15, open: ez(seg(p, .03, .14)) * (1 - shut), sy: 1 - .16 * hitc - .10 * bump(p, .745, .80) + .06 * bump(p, .54, .6), sx: 1 + .07 * hitc, rz: calm ? 0 : Math.sin(p * 330) * .055 * wob + f * .5 + .02 * Math.sin(t * 1.4) * (p < .02 ? 1 : 0), ry: .28 * (1 - m) };
    const away = ez(seg(p, .80, .95)); put(wa, 'transform', `translateX(${-away * 115}%)`); put(wb, 'transform', `translateX(${away * 125}%)`); const ui = 1 - ez(seg(p, .02, .10)); calls.forEach(c => { put(c, 'opacity', ui); put(c, 'transform', `scaleX(${ui})`); });
    const lower = ez(seg(p, .82, .95)); put(heroUI, 'transform', `translateY(${lower * 130}%)`); put(sheet, 'transform', `translateY(${lower * 130}%)`);
    return { view, ground: G, pitch: .13, bear: gone ? null : bearOf(t, b), box };
  }

  /* ---------------- 2. unboxing ---------------- */
  const AT = [0, .10, .19, .29, .43, .54, .70, .87, 1];
  const cap = $('.steps p'), uh = $('#unboxing h2'); let step = -1;
  function unbox(p, t, w, h) {
    if (calm) p = 1;
    const a = w / h, small = w < 820 && a < 1.2, view = Math.max(small ? (w > 560 ? 4 : 3.5) : 3.02, 2.15 / a), vw = view * a, G = small ? .76 : .775, X = 1.0;
    let i = 0; while (i < 7 && p >= AT[i + 1]) i++; if (i !== step) { step = i; cap.textContent = tr('steps')[i]; }
    const land = seg(p, 0, .085), aside = ez(seg(p, .42, .56)), bk = small ? .95 : 1.06;
    const box = { x: lerp(0, small ? -vw * .30 : -Math.min(vw * .34, 1.75), aside), z: lerp(.25, small ? -.7 : -.3, aside), y: (1 - bounce(land)) * view * 1.05 + Math.abs(Math.sin(p * 230)) * .06 * bump(p, .10, .19), scale: bk * lerp(1, small ? .7 : .72, aside), open: ez(seg(p, .185, .28)), sy: 1 - .14 * bump(p, .028, .06) - .05 * bump(p, .075, .10) + .04 * Math.sin(p * 460) * bump(p, .10, .19), rz: calm ? 0 : Math.sin(p * 400) * .06 * bump(p, .10, .185), ry: lerp(0, .5, aside) };
    let bear = null, bag = null;
    if (p > .20) {
      const up = ez(seg(p, .285, .40)), g = seg(p, .54, .86), e = ez(g), puls = Math.sin(g * PI * 7) * .045 * (1 - g) * (g > 0 ? 1 : 0), k = lerp(.52, X, e) * (1 + puls);
      const yc = lerp(.30, small ? 1.45 : 1.40, up) - .12 * ez(seg(p, .43, .52)) + .02 * Math.sin(t * 2) * up * (1 - e), hop = Math.abs(Math.sin(seg(p, .89, .985) * PI * 2)) * .14, sy = lerp(.62, 1, e), tada = ez(seg(p, .86, .93));
      const fluff = ez(seg(p, .62, .87)), fold = 1 - ez(seg(p, .56, .76)), yaw = up * (1 - e) * .55 * Math.sin(p * 30);
      bear = bearOf(t, { scale: k, sy: sy * (1 - .05 * Math.cos(seg(p, .89, .985) * PI * 4) * bump(p, .88, .99)), sx: lerp(1.16, 1, e), sz: lerp(.30, 1, e), y: lerp(yc - .95 * k * sy, 0, ez(seg(p, .56, .84))) + hop, z: lerp(.25, .1, e), ry: yaw, pack: 1 - ez(seg(p, .54, .74)), fur: lerp(.12, 1, fluff) + .22 * bump(p, .74, .92), breath: (.009 + .009 * Math.sin(t * 1.9)) * e + .05 * bump(p, .60, .84), head: mixv([.12, 0, 0], headOf(.8), tada), ll: [-2.0 * fold, -.1 * fold, 0], lr: [-2.0 * fold, .1 * fold, 0], al: mixv([0, 1.15, .55].map(v => v * fold + 0), DOWN.al, 1 - fold), ar: mixv([0, -1.15, -.55].map(v => v * fold), DOWN.ar, 1 - fold), noShadow: p < .56, shadow: ez(seg(p, .56, .8)) });
      bear.ar = mixv(bear.ar, waveArm(calm ? .2 : t, 1), tada); bear.al = mixv(bear.al, [0, .1, -.55], bump(p, .86, 1));
      const peel = ez(seg(p, .435, .54)); bag = { x: 0, y: yc - peel * peel * .9, z: .25, ry: yaw, w: .98, h: .92, d: 1.0, peel, op: 1 - seg(p, .50, .56) };
    }
    put(uh, 'transform', `translateY(${lerp(0, -4, ez(seg(p, .5, .9)))}%)`);
    return { view, ground: G, pitch: .16, bear, box, bag };
  }

  /* ---------------- 3. colour panels ---------------- */
  const P = $('.panels'), track = $('.track'), rev = $('#reveal'), N = C.colours.length, slip = $('.slip'), side = $('.side'), big = $$('.rbig b');
  const title = c => L(c.name).split(' ').map(w => `<span>${[...w].map((l, i) => `<i style="transition-delay:${i * 35}ms">${esc(l)}</i>`).join('')}</span>`).join('');
  track.innerHTML = C.colours.map(c => `<div class="panel" style="background:${c.panel};color:${c.ink}"><h3>${title(c)}</h3><img src="img/sw-${c.id}.webp" alt="" draggable="false"></div>`).join('');
  const panels = [...track.children]; let pos = C.colours.findIndex(c => c.id === S.colour), want = pos, openT = 0, open = false, revSpin = 0;
  const wrap = d => ((d + N / 2) % N + N) % N - N / 2, idx = () => ((Math.round(want) % N) + N) % N;
  function goPanel(n) { want = n; const c = C.colours[idx()]; if (c.id !== S.colour) Shop.set({ colour: c.id }); }
  function detail() {
    const c = C.colours[idx()], s = size(S.size), w = L(c.name).split(' '); big[0].textContent = w[0]; big[1].textContent = w.slice(1).join(' ');
    slip.innerHTML = `<h3>${tr('slip')}</h3><dl><div><dt>${tr('fur')}</dt><dd>${tidy(L(c.name))}</dd></div><div><dt>${tr('eyes')}</dt><dd>${tr('eyesV')}</dd></div><div><dt>${tr('ribbon')}</dt><dd>${tr('ribbonV')}</dd></div><hr><div><dt>${tr('sizes')}</dt><dd>${C.sizes.map(x => +x.id).join(' / ')} m</dd></div><div><dt>${tr('arrives')}</dt><dd>${tr('arrivesV')}</dd></div><hr><div><dt>${s.label}</dt><dd>${money(Shop.price(s.id, c.id))}</dd></div></dl>`;
    side.innerHTML = `<svg class="badge" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="59" fill="#5b1e26"/><path id="ring" d="M60 60m-43 0a43 43 0 1 1 86 0a43 43 0 1 1-86 0" fill="none"/><text fill="#e4f3b5" style="font:15.500px 'Bagel Fat One','ZCOOL KuaiLe'"><textPath href="#ring" textLength="264">${tr('badge')}</textPath></text><svg x="38" y="38" width="44" height="44"><use href="#paw" fill="#e4f3b5"/></svg></svg><p>${esc(L(c.line))}</p><strong>${money(Shop.price(s.id, c.id))}</strong><button class="btn">${tr('pickThis')}</button>`;
    $('.btn', side).onclick = () => Shop.go('#choose');
  }
  const setOpen = o => { if (o === open) return; open = o; P.classList.toggle('open', o); if (o) { detail(); revSpin = 1; $('#close').focus({ preventScroll: true }); } else P.focus({ preventScroll: true }); };
  rev.onclick = () => setOpen(true); $('#close').onclick = () => setOpen(false); $('#pPrev').onclick = () => goPanel(Math.round(want) - 1); $('#pNext').onclick = () => goPanel(Math.round(want) + 1);
  P.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') goPanel(Math.round(want) - 1); if (e.key === 'ArrowRight') goPanel(Math.round(want) + 1); if (e.key === 'Escape') setOpen(false); });
  Shop.on((s, p) => { if (p.colour) want = Math.round(want) + Math.round(wrap(C.colours.findIndex(c => c.id === s.colour) - Math.round(want))); if (p.lang) { step = -1; panels.forEach((e, i) => e.firstChild.innerHTML = title(C.colours[i])); } if (open && (p.size || p.colour || p.lang)) detail(); });
  let drag = null; const cur = { x: null, y: 0, rx: 0, ry: 0 };
  P.addEventListener('pointerdown', e => { if (open || e.target.closest('button')) return; drag = { x: e.clientX, w: want, m: 0 }; P.setPointerCapture(e.pointerId); });
  P.addEventListener('pointermove', e => { const r = P.getBoundingClientRect(); if (e.pointerType === 'mouse') { cur.x = e.clientX - r.left; cur.y = e.clientY - r.top; } if (drag) { drag.m = e.clientX - drag.x; if (Math.abs(drag.m) > 6) P.classList.add('drag'); want = drag.w - drag.m / (r.width * (r.width < 820 && r.width < r.height * 1.2 ? .78 : .47)); } });
  const drop = e => { if (!drag) return; const m = drag.m; drag = null; P.classList.remove('drag'); if (Math.abs(m) < 7) { const r = P.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; if (x < .25) goPanel(Math.round(want) - 1); else if (x > .75) goPanel(Math.round(want) + 1); else { boop = 1; Shop.hearts(e.clientX, e.clientY); } } else goPanel(Math.abs(m) > 45 ? Math.round(want - Math.sign(m) * .35) : Math.round(want)); };
  P.addEventListener('pointerup', drop); P.addEventListener('pointercancel', drop); P.addEventListener('pointerleave', () => cur.x = null);
  function panelStage(p, t, w, h, dt) {
    pos = calm ? want : lerp(pos, want, 1 - Math.exp(-dt * 7)); openT = calm ? +open : lerp(openT, +open, 1 - Math.exp(-dt * 5.5)); if (Math.abs(openT - open) < .002) openT = +open; revSpin = Math.max(0, revSpin - dt * .75);
    const a = w / h, small = w < 820 && a < 1.2, pw = w * (small ? .78 : .47), view = Math.max(small ? 3.55 : 3.16, 1.72 / a), G = small ? .78 : .85, u = h / view, sg = small ? .565 : .565; const img = 2.13 * u, cy = h * G - sg * u, near = ((Math.round(pos) % N) + N) % N;
    panels.forEach((e, i) => {
      const d = wrap(i - pos), W = Math.round(lerp(pw, i === near ? w : pw, openT)), x = w / 2 + d * pw - W / 2 + (i === near ? 0 : Math.sign(d) * openT * (w - pw) / 2), off = x > w || x + W < 0, pic = e.lastChild, o = ez(seg(Math.abs(d), .30, .62));
      put(e, 'visibility', off ? 'hidden' : 'visible'); put(e, 'transform', `translateX(${x.toFixed(1)}px)`); put(e, 'width', W + 1 + 'px'); put(e, 'zIndex', i === near ? 1 : 0); const on = i === near && !open && Math.abs(d) < .3; if (e._on !== on) { e._on = on; e.classList.toggle('on', on); }
      put(pic, 'height', img + 'px'); put(pic, 'width', img + 'px'); put(pic, 'top', cy - img / 2 + 'px'); put(pic, 'opacity', o); put(e, '--gy', h * G + 'px'); put(e, '--sw', 1.7 * u + 'px'); put(e, '--so', o); put(e.firstChild, 'opacity', 1 - openT);
    });
    put(P, '--ink', C.colours[near].ink);
    // the button follows the cursor inside the centre panel
    const { w: bw, h: bh } = dim(rev), inC = cur.x != null && Math.abs(cur.x - w / 2) < pw / 2 && cur.y > h * .3 && cur.y < h * .9, tx = (inC ? clamp(cur.x, w / 2 - pw / 2 + bw / 2 + 10, w / 2 + pw / 2 - bw / 2 - 10) : w / 2) - bw / 2, ty = (inC ? clamp(cur.y, h * .45, h * .9) : h * (small ? .80 : .885)) - bh / 2; const kf = calm ? 1 : 1 - Math.exp(-dt * 9); if (!cur.init) { cur.rx = tx; cur.ry = ty; cur.init = 1; } cur.rx = lerp(cur.rx, tx, kf); cur.ry = lerp(cur.ry, ty, kf); put(rev, 'translate', `${cur.rx.toFixed(1)}px ${cur.ry.toFixed(1)}px`);
    const o = ez(openT), rs = ez(1 - revSpin), k = lerp(1, small ? .86 : 1.1, o), away = Math.abs(pos - Math.round(want)), arms = o * (1 - .0);
    return { view, ground: lerp(G, small ? .705 : .955, o), pitch: .1, bear: bearOf(t, { sit: 1, scale: k, y: -.215 * k + bump(1 - revSpin, 0, .7) * .28 * (revSpin > 0 ? 1 : 0), ry: (drag ? (want - drag.w) * -1.2 : 0) + (spin > 0 ? (1 - ez(1 - spin)) * PI * 2 : 0) + (revSpin > 0 ? rs * PI * 2 : 0), ll: SIT.ll, lr: SIT.lr, al: mixv(SIT.al, [0, .45, -.25 + .08 * Math.sin(t * 3)], arms), ar: mixv(SIT.ar, [0, -.45, .25 + .08 * Math.sin(t * 3)], arms), fur: 1 + .2 * bump(1 - revSpin, 0, 1) * (revSpin > 0 ? 1 : 0) }) };
  }

  /* ---------------- 4. sizes, true to scale ---------------- */
  const rule = $('.rule'), topL = $('.top'), hum = $('.human'), chair = $('.chair'), tags = $$('.tag'); let rk = 0;
  function sizes(p, t, w, h, dt) {
    sizeNow = calm ? +S.size : lerp(sizeNow, +S.size, 1 - Math.exp(-dt * 6)); const small = w < 560, tall = 2.96, u = small ? Math.min(h * .87 / tall, (w - 66) / 2.9) : h * .87 / tall, g = .91;
    if (rk !== h) { rk = h; rule.style.height = 2.5 * u + 'px'; rule.innerHTML = Array.from({ length: 11 }, (_, i) => i / 4).map(v => `<span class="${v % .5 ? '' : 'm'}" style="bottom:${v * u - 1}px">${v % .5 || !v ? '' : `<b>${v} m</b>`}</span>`).join(''); hum.style.height = 1.7 * u + 'px'; chair.style.height = .95 * u + 'px'; }
    const hx = small ? 82 : w * .16, cx = w - .5 * u - 26, wide = w > 640; put(hum, 'left', hx + 'px'); put(chair, 'left', cx - .5 * u + 'px'); put(chair, 'display', wide ? 'block' : 'none'); put(tags[0], 'left', hx + .3 * u + 'px'); put(tags[1], 'left', cx + 'px'); put(tags[1], 'display', wide ? '' : 'none');
    put(topL, 'transform', `translateY(${(-(sizeNow * u)).toFixed(1)}px)`); const lab = sizeNow.toFixed(sizeNow % .5 < .02 || Math.abs(sizeNow - S.size) < .02 ? 1 : 2) + ' m'; if (lab !== topL._t) topL.firstChild.textContent = topL._t = lab;
    const bx = (small ? w - 1.02 * u - 2 : w > 640 ? w * .53 : w * .62) - w / 2, k = sizeNow / 1.9, mv = clamp(Math.abs(sizeNow - S.size) * 2);
    return { view: h / u, ground: g, pitch: .03, bear: bearOf(t, { scale: k, x: bx / u, sy: 1 + .05 * Math.sin(t * 16) * mv, ar: waveArm(t, clamp(Math.sin(t * .8) * 3 - 1.4) * (small ? 0 : 1)), y: mv * .06 }) };
  }

  /* ---------------- 7. customise ---------------- */
  const cz = $('.cz-stage'); let yaw = -.25, vy = 0, cd = null; const pts = new Map();
  cz.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); cd = { x: e.clientX, m: 0 }; cz.setPointerCapture(e.pointerId); });
  cz.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e); const d = e.clientX - cd.x; cd.x = e.clientX; cd.m += Math.abs(d); vy = d * .011; yaw += vy; });
  const cu = e => { if (pts.delete(e.pointerId) && cd && cd.m < 6) { boop = 1; Shop.hearts(e.clientX, e.clientY); } }; cz.addEventListener('pointerup', cu); cz.addEventListener('pointercancel', cu);
  function custom(p, t, w, h, dt) {
    if (!pts.size) { vy *= Math.exp(-dt * 3); yaw += vy; if (!calm && Math.abs(vy) < .001) yaw = lerp(yaw, Math.round(yaw / (2 * PI)) * 2 * PI + Math.sin(t * .5) * .3, dt * .5); }
    sizeNow = calm ? +S.size : lerp(sizeNow, +S.size, 1 - Math.exp(-dt * 6));
    const k = lerp(.80, 1.04, (sizeNow - 1.5) / 1), a = w / h, view = Math.max(2.62, 1.95 / a), ty = view * .35;
    return { view, ground: .5 + ty / view, pitch: .08, bear: bearOf(t, { sit: 1, scale: k, y: -.215 * k, ry: yaw + (spin > 0 ? (1 - ez(1 - spin)) * PI * 2 : 0), ...SIT, ...{ ll: SIT.ll, lr: SIT.lr } }) };
  }

  /* ---------------- 9. goodbye ---------------- */
  const hill = $('.hill'); function bye(p, t, w, h) { const a = w / h, view = Math.max(2.5, 2.0 / a); return { view, ground: (h - dim(hill).h) / h + .72 / view, pitch: .04, bear: bearOf(t, { scale: 1, y: 0, ar: waveArm(calm ? .2 : t, 1), head: [0, ptr.sx * .3, .08 + .05 * Math.sin(t * 3.6)] }) }; }

  /* ================= run ================= */
  const st = [['#home', hero], ['#unboxing', unbox], ['#teddy', panelStage], ['#sizes', sizes], ['#choose', custom], ['#bye', bye]].map(([s, f]) => { const sec = $(s), cv = $('canvas.stage', sec); return { id: s, sec, cv, f, p: 0, sp: 0, on: false, first: true }; });
  st.forEach(s => { if (s.id !== '#teddy' && s.id !== '#choose') { const host = s.cv; host.addEventListener('pointerdown', e => { boop = 1; Shop.hearts(e.clientX, e.clientY); }); } });
  const io = new IntersectionObserver(es => es.forEach(e => { const s = st.find(q => q.cv === e.target); s.on = e.isIntersecting; }), { rootMargin: '60px' }); st.forEach(s => io.observe(s.cv));

  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    if (!calm) for (const s of st.slice(0, 2)) ScrollTrigger.create({ trigger: s.sec, start: 'top top', end: 'bottom bottom', onUpdate: q => { s.p = q.progress; }, snap: s.id === '#home' ? { snapTo: (v, q) => Shop.auto ? v : v < .035 ? 0 : v > .97 ? 1 : q && q.direction < 0 ? 0 : 1, duration: { min: .5, max: 4 }, delay: .15, ease: 'none' } : undefined });
    if (!calm) { // soft arrivals: each frame settles into place, headings slide with the scroll
$$('#sizes .frame,#features .frame,#rooms .frame,#choose .frame,#faq .frame').forEach(f => gsap.fromTo(f, { y: 70 }, { y: 0, ease: 'none', scrollTrigger: { trigger: f.parentNode, start: 'top 100%', end: 'top 45%', scrub: true } }));
      gsap.fromTo('.bubbles button', { y: 60 }, { y: 0, stagger: .08, ease: 'back.out(2.4)', duration: .7, clearProps: 'transform', scrollTrigger: { trigger: '.bubbles', start: 'top 88%' } });
      gsap.fromTo('footer .big', { yPercent: 40 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#bye', start: 'top bottom', end: 'bottom bottom', scrub: .4 } });
    }
  }
  // the button plays the whole story: hop, travel, unbox
  $('#hop').onclick = () => {
    if (calm || !window.gsap) return Shop.go('#unboxing'); const H = $('#home'), U = $('#unboxing'), y1 = H.offsetTop + H.offsetHeight - innerHeight, y2 = U.offsetTop, y3 = y2 + U.offsetHeight - innerHeight, o = { y: scrollY }, set = () => scrollTo(0, o.y); Shop.auto = true;
    Shop.ride = gsap.timeline({ onComplete: () => { Shop.ride = null; Shop.auto = false; } }).to(o, { y: y1, duration: 6.2, ease: 'none', onUpdate: set }).to(o, { y: y2, duration: .75, ease: 'power2.inOut', onUpdate: set }).to(o, { y: y3, duration: 11, ease: 'none', onUpdate: set });
  };

  let E = null, now = 0, last = 0, slow = 0, seen = 0;
  const gpuName = () => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return null; const x = g.getExtension('WEBGL_debug_renderer_info'), n = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; const l = g.getExtension('WEBGL_lose_context'); l && l.loseContext(); return n || 'gpu'; } catch (e) { return null; } };
  const flat = () => { const im = { hero: new Image() }; im.hero.src = 'img/hero.webp'; C.colours.forEach(c => { im[c.id] = new Image(); im[c.id].src = `img/sw-${c.id}.webp`; }); return Teddy2D.create(im); };
  function boot(tier) { try { return Teddy3D.create({ tier, brand: C.brand }); } catch (e) { console.warn('3D is off, using pictures:', e.message); return flat(); } }
  function pick() {
    const g = gpuName(); if (!g || !window.Teddy3D || (/swiftshader|llvmpipe|software|basic render/i.test(g) && !window.FORCE_3D)) return flat();
    const e = boot(matchMedia('(pointer:coarse)').matches || innerWidth < 820 ? 'lo' : 'hi'); if (!e.draw) return e;
    e.canvas.className = 'stage'; e.canvas.style.pointerEvents = 'none'; e.canvas.setAttribute('aria-hidden', 'true');
    e.canvas.addEventListener('webglcontextlost', () => { e.canvas.remove(); if (host) put(host.cv, 'opacity', 1); host = null; E = flat(); });
    // try the real scene and keep the best quality this device draws in under half a frame
    if (!window.FORCE_3D) { const { w, h } = dim(st[0].cv), s = st[0].f(0, 0, w, h, .016); let ms = 99; for (const q of [1, .75, .5, .25, 0]) { e.quality(q); ms = e.cost(w, h, s); if (ms < 7) break; } if (ms > 45) { e.dispose(); return flat(); } }
    return e;
  }
  function ease(dt) { const k = calm ? 1 : 1 - Math.exp(-dt * 5); ptr.sx = lerp(ptr.sx, ptr.x, k); ptr.sy = lerp(ptr.sy, ptr.y, k); if (T) { fur.base.lerp(goal.base, 1 - Math.exp(-dt * 5)); fur.patch.lerp(goal.patch, 1 - Math.exp(-dt * 5)); } boop = Math.max(0, boop - dt * 1.1); spin = calm ? 0 : Math.max(0, spin - dt * .95); }
  function pose(s, dt) { const { w, h } = dim(s.cv); if (!w || !h) return null; s.sp = Shop.auto || calm ? s.p : lerp(s.sp, s.p, 1 - Math.exp(-dt * 9)); if (Math.abs(s.sp - s.p) < .0004) s.sp = s.p; return { w, h, s: s.f(s.sp, now, w, h, dt) }; }
  /* The live 3D canvas sits inside the section that fills most of the screen. Other sections in view show a still of their teddy. */
  let host = null;
  function still(s, d) { E.draw(d.w, d.h, d.s); E.snap(s.cv); s.fresh = true; }
  function paint(vis, dt) {
    if (!vis.length) return; const seen$ = s => { const r = s.cv.getBoundingClientRect(); return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) + (s === host ? 40 : 0); };
    const best = vis.length > 1 && E.draw ? vis.map(s => [seen$(s), s]).sort((a, b) => b[0] - a[0])[0][1] : vis[0], ds = vis.map(s => pose(s, dt));
    if (!E.draw) return vis.forEach((s, i) => ds[i] && E.render(s.cv, ds[i].w, ds[i].h, ds[i].s));
    vis.forEach((s, i) => { if (s !== best && ds[i] && (!s.fresh || s === host)) still(s, ds[i]); });
    if (best !== host) { if (host) put(host.cv, 'opacity', 1); host = best; best.cv.after(E.canvas); put(best.cv, 'opacity', 0); }
    best.fresh = false; const d = ds[vis.indexOf(best)]; if (d) E.draw(d.w, d.h, d.s);
  }
  Shop.on(() => st.forEach(s => s.fresh = false));
  // if frames still run late, thin the fur a little. No rebuild, no pause.
  function watch(ms) { if (!E.draw) return; seen++; slow = lerp(slow || ms, ms, .1); if (seen < 40 || slow < 21 || E.q <= 0) return; seen = 0; slow = 0; E.quality(E.q - .2); }
  let running = true; document.addEventListener('visibilitychange', () => { last = 0; });
  function loop(ts) { if (!running) return; requestAnimationFrame(loop); const raw = last ? ts - last : 16; last = ts; const dt = Math.min(.05, raw / 1000), vis = st.filter(s => s.on); now += dt; ease(dt); paint(vis, dt); if (vis.length && raw < 400) watch(raw); }

  /* loading: a box shakes, opens, teddy pops up */
  const bar = $('.lbar i'), box = $('.lbox'), load = $('#load'), tick = () => new Promise(r => setTimeout(r, 30));
  (async () => {
    try { await Promise.race([document.fonts.load('40px "Bagel Fat One"'), new Promise(r => setTimeout(r, 1500))]); } catch (e) { }
    bar.style.width = '40%'; await tick(); E = pick(); bar.style.width = '75%'; await tick();
    st[0].on = true; paint([st[0]], .016); bar.style.width = '100%';
    Shop.debug = { st, step(id, p, t) { running = false; now = t || 0; const s = st.find(q => q.id === id); s.p = s.sp = p; ease(1); const { w, h } = dim(s.cv); for (let i = 0; i < 30; i++) s.f(p, now, w, h, .05); paint([s], .05); }, get E() { return E; }, stop() { running = false; }, setOpen, want: goPanel };
    if (!window.HOLD) requestAnimationFrame(loop);
    await new Promise(r => setTimeout(r, calm ? 0 : 350)); box.classList.remove('shake'); box.classList.add('open'); await new Promise(r => setTimeout(r, calm ? 0 : 750)); load.classList.add('bye'); if (window.ScrollTrigger) ScrollTrigger.refresh(); setTimeout(() => load.remove(), 900);
  })();
})();
