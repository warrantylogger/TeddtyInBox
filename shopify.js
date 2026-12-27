/* Shopify: reads live prices, builds a Shopify cart, and returns the address of Shopify's checkout page.
   Uses the Storefront API. Nothing secret belongs in this file or in config.js. */
(function () {
  'use strict';
  const C = window.SHOP, K = C.shopify || {}, on = /^[a-z0-9-]+\.myshopify\.com$/.test(K.store || ''), LANG = { en: 'EN', zh: 'ZH_CN', ms: 'MS' };
  const same = s => String(s).toLowerCase().replace(/\s+/g, ''), key = (s, c) => s + '|' + c; let variants = null;
  async function ask(query, variables) {
    if (!on) throw new Error('Add your Shopify store to config.js');
    const headers = { 'content-type': 'application/json' }; if (K.token) headers['X-Shopify-Storefront-Access-Token'] = K.token;
    const r = await fetch(`https://${K.store}/api/2026-10/graphql.json`, { method: 'POST', headers, body: JSON.stringify({ query, variables }) }), d = await r.json();
    if (!r.ok || d.errors) throw new Error(d.errors ? JSON.stringify(d.errors) : r.status); return d.data;
  }
  // match Shopify variants to our sizes and colours by their option names, for example "2 m" and "Baby Pink"
  async function read() {
    const { product } = await ask(`query($h: String!) @inContext(country: SG) { product(handle: $h) { variants(first: 50) { nodes { id availableForSale price { amount currencyCode } selectedOptions { value } } } } }`, { h: K.product });
    if (!product) throw new Error(`No product called "${K.product}" in Shopify`);
    const m = new Map();
    for (const v of product.variants.nodes) {
      const o = v.selectedOptions.map(x => same(x.value)), s = C.sizes.find(x => o.includes(same(x.label))), c = C.colours.find(x => o.includes(same(x.name.en)));
      if (s && c) m.set(key(s.id, c.id), { id: v.id, ok: v.availableForSale, price: v.price.currencyCode === 'SGD' ? +v.price.amount : null });
    }
    return variants = m;
  }
  const save = v => { try { v ? localStorage.setItem('teddy-order', JSON.stringify(v)) : localStorage.removeItem('teddy-order'); } catch (e) { } };
  const S = window.Shopify = {
    live: false,
    price: (s, c) => { const v = variants && variants.get(key(s, c)); return v && v.price != null ? v.price : null; },
    async load() { if (!on) return false; try { await read(); S.live = variants.size > 0 && [...variants.values()].every(v => v.price != null); return S.live; } catch (e) { console.warn('Shopify:', e.message); return false; } },
    async checkout(cart, lang) {
      await read();
      const lines = cart.map(i => { const v = variants.get(key(i.size, i.colour)); if (!v) throw new Error(`Shopify has no ${i.size} m ${i.colour}`); if (!v.ok) throw Object.assign(new Error('Sold out'), { soldOut: i }); return { merchandiseId: v.id, quantity: i.qty }; });
      const { cartCreate: r } = await ask(`mutation($input: CartInput!, $l: LanguageCode) @inContext(country: SG, language: $l) { cartCreate(input: $input) { cart { id checkoutUrl } userErrors { message } } }`, { input: { lines, buyerIdentity: { countryCode: 'SG' } }, l: LANG[lang] || 'EN' });
      if (!r.cart || !/^https:\/\//.test(r.cart.checkoutUrl)) throw new Error(r.userErrors.map(e => e.message).join(', ') || 'No checkout address');
      save({ id: r.cart.id, cart: JSON.stringify(cart) }); return r.cart.checkoutUrl;
    },
    // Shopify removes a cart once it is paid. If ours is gone and nothing changed here, the order went through.
    async finished(cart) {
      let o; try { o = JSON.parse(localStorage.getItem('teddy-order')); } catch (e) { } if (!on || !o) return false;
      try { const d = await ask(`query($id: ID!) { cart(id: $id) { id } }`, { id: o.id }); if (d.cart) return false; save(null); return o.cart === JSON.stringify(cart); } catch (e) { return false; }
    }
  };
})();
