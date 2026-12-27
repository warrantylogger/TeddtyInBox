# Giant teddy shop

Open `index.html` in a browser to look around. No build step. Checkout starts working once your Shopify store is connected and the site is hosted (see Go live).

| File | What to edit |
| --- | --- |
| `prices.js` | Prices in SGD. Shopify prices replace them once your store is connected. |
| `config.js` | Brand, first language, Shopify store, contact email, sizes, colours, FAQ answers |
| `lang.js` | All page words in English, Chinese and Malay |
| `shopify.js` | Sends the cart to Shopify checkout and reads live prices |
| `shopify-products.csv` | Import file: one product with all 24 size and colour variants |
| `index.html` | Section order and headings |
| `styles.css` | Colours (top of file), spacing, phone layouts |
| `shop.js` | Selectors, cart, FAQ, navigation |
| `stages.js` | What the teddy does in each section, step by step |
| `teddy3d.js` | Live 3D fur, box and bag |
| `teddy-model.js` | Teddy shape. Swap for a scan or model of your real product. |
| `fallback2d.js` | Picture version for devices without WebGL2 |
| `img/` | Rendered teddy pictures (WebP) |

## Check before you open the shop
1. Brand name, `Pomfy`, in `config.js`
2. The four prices in `prices.js`. Shopify prices replace them once your store is connected.
3. The six fur colours in `config.js`
4. The FAQ answers in `config.js`. Add your tested fluff-up time and care steps.
5. `contact.email` in `config.js`. The contact form needs an address before it sends.
6. The teddy. The shape, ribbon and face are an original design until you supply product photos or a 3D model.

Libraries: Three.js 0.160.1, GSAP and ScrollTrigger 3.12.5, in `vendor/`. Fonts: Bagel Fat One, Nunito, DM Mono, ZCOOL KuaiLe (SIL Open Font License).

## Go live with Shopify

1. Import the product. In Shopify admin, open Products, click Import, and add `shopify-products.csv`. It creates one draft product, "Giant Teddy", with 24 variants (4 sizes x 6 colours).
2. Set real prices, weights and stock on the variants. Then set the product to Active and tick the Online Store sales channel.
3. Set delivery fees. Open Settings, then Shipping and delivery, then your shipping profile. Add one zone per country or group of countries. Add a flat rate, or rates by package weight if bigger teddies cost more to send. Each country must also be in an active market under Markets. Customers in any other country see no delivery option.
4. Set the store currency to SGD. To charge every country in SGD, keep local currencies off in Markets.
5. In `config.js`, set `shopify.store` to your `something.myshopify.com` address.
6. Upload this folder to any web host. Cloudflare Pages, Netlify and Vercel accept a dragged folder.
7. Remove the password page in Shopify under Online Store, Preferences. Then place a test order to one address in each delivery country.

Checkout languages: add Chinese and Malay under Settings, Languages in Shopify. Until then the Shopify page stays in your store's main language.

If you rename a size or colour in Shopify, use the same words in `config.js`. The page matches variants by these words, for example "2 m" and "Baby Pink".

If Shopify refuses the connection, create a public Storefront token and paste it into `shopify.token`. Never paste an Admin API key.
