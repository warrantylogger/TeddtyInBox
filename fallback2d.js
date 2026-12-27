/* Teddy2D: light stand-in for devices without WebGL2. Same render() call as Teddy3D, drawn with ready-made pictures. */
(function () {
  'use strict';
  function create(imgs) {
    const px = (s, w, h) => { const u = h / s.view, cy = s.view * (s.ground - .5); return { u, X: x => w / 2 + x * u, Y: y => h / 2 - (y - cy) * u }; };
    return {
      tier: '2d', renderer: null, dispose() {},
      render(out, w, h, s) {
        const d = Math.min(devicePixelRatio || 1, 1.5); if (out.width !== (w * d | 0) || out.height !== (h * d | 0)) { out.width = w * d; out.height = h * d; }
        const c = out.getContext('2d'), P = px(s, w, h); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
        const blob = (x, r) => { c.fillStyle = 'rgba(60,14,22,.22)'; c.beginPath(); c.ellipse(P.X(x), P.Y(0), r * P.u, r * .2 * P.u, 0, 0, 7); c.fill(); };
        const box = back => { const b = s.box; if (!b) return; const k = b.scale * P.u; c.save(); c.translate(P.X(b.x || 0), P.Y(b.y || 0)); c.rotate(-(b.rz || 0)); c.scale(b.sx || 1, b.sy || 1);
          if (back) { c.fillStyle = '#a8764a'; c.fillRect(-k / 2, -k * .82, k, k * .4); } else { c.fillStyle = '#cf9c69'; c.beginPath(); c.roundRect(-k / 2, -k * .74, k, k * .74, k * .04); c.fill(); c.fillStyle = '#8e2436'; c.font = `${k * .3}px sans-serif`; c.textAlign = 'center'; c.fillText('♥', 0, -k * .26); c.fillStyle = '#dcae7d'; for (const q of [-1, 1]) { c.save(); c.translate(q * k / 2, -k * .74); c.rotate(q * (b.open || 0) * 3.6); c.fillRect(q > 0 ? -k / 2 : 0, -k * .03, k / 2, k * .05); c.restore(); } } c.restore(); };
        if (s.box) { blob(s.box.x || 0, .7 * s.box.scale); box(true); }
        const b = s.bear; if (b) {
          const im = !b.sit && b.colour === 'classic-brown' ? imgs.hero : imgs[b.colour], up = im === imgs.hero, H = (up ? 2.32 : 2.13) * b.scale * P.u, W = H * im.width / im.height;
          if (!b.noShadow) blob(b.x || 0, .75 * b.scale);
          c.save(); c.translate(P.X(b.x || 0), P.Y((b.y || 0) + (up || b.sit ? 0 : -.215 * b.scale))); c.rotate(-(b.rz || 0) + (b.head ? -b.head[2] * .3 : 0)); c.scale((b.sx || 1), (b.sy || 1)); const cy = (up ? .96 : .78) * b.scale * P.u; if (im.complete) c.drawImage(im, -W / 2, -cy - H / 2, W, H); c.restore();
        }
        box(false);
      }
    };
  }
  window.Teddy2D = { create };
})();
