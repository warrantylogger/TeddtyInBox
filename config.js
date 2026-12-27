/* ============================================================
   Shop settings. Prices live in prices.js, and Shopify prices replace them once your store is connected.
   ============================================================ */
window.SHOP = {
  brand: 'Pomfy',                 // logo, box print and footer
  currency: PRICES.symbol,

  language: 'en',                 // first language every visitor sees: en, zh or ms. The globe icon changes it.

  // SHOPIFY: takes the order, the payment and the delivery fee. Steps are in README.md.
  shopify: {
    store: '',                    // your store address, for example 'my-store.myshopify.com'
    product: 'giant-teddy',       // the product's URL handle in Shopify
    token: ''                     // leave empty. Only needed if Shopify asks for a PUBLIC Storefront token.
  },

  contact: { email: '' },         // messages from the contact form go here. The address shows on the page once you add it.

  sizes: [
    { id: '1.5', label: '1.5 m', words: { en: '1.5 metres', zh: '1.5 米', ms: '1.5 meter' }, line: { en: 'Shoulder height for many adults.', zh: '差不多到大人的肩膀。', ms: 'Paras bahu ramai orang dewasa.' } },
    { id: '1.8', label: '1.8 m', words: { en: '1.8 metres', zh: '1.8 米', ms: '1.8 meter' }, line: { en: 'Eye to eye with a tall grown-up.', zh: '和高个子大人面对面。', ms: 'Sama tinggi dengan orang dewasa yang tinggi.' } },
    { id: '2.0', label: '2 m',   words: { en: '2 metres',   zh: '2 米',   ms: '2 meter' },   line: { en: 'About the height of a doorway.', zh: '大约一扇门那么高。', ms: 'Lebih kurang setinggi pintu.' } },
    { id: '2.5', label: '2.5 m', words: { en: '2.5 metres', zh: '2.5 米', ms: '2.5 meter' }, line: { en: 'Measure your ceiling first.', zh: '先量一量天花板。', ms: 'Ukur siling anda dahulu.' } }
  ],
  // fur = main colour, patch = muzzle, ears and paw pads, panel = background, ink = text on that background
  colours: [
    { id: 'classic-brown',   name: { en: 'Classic Brown',   zh: '经典 棕色',   ms: 'Coklat Klasik' }, fur: '#b27a4b', patch: '#ecd3b0', panel: '#f3a7b5', ink: '#5b1e26', line: { en: 'The teddy you drew as a kid, at full size.', zh: '小时候画的那只泰迪熊，变成真的了。', ms: 'Teddy yang anda lukis semasa kecil, dalam saiz sebenar.' } },
    { id: 'cream-white',     name: { en: 'Cream White',     zh: '奶油 白色',   ms: 'Putih Krim' },    fur: '#fff1d6', patch: '#fffaf0', panel: '#f5b45f', ink: '#5b1e26', line: { en: 'Soft as oat milk. Bright in any room.', zh: '像燕麦奶一样柔和，照亮每个房间。', ms: 'Lembut seperti susu oat. Ceria di setiap bilik.' } },
    { id: 'soft-beige',      name: { en: 'Soft Beige',      zh: '柔和 米色',   ms: 'Beige Lembut' },  fur: '#d9b98f', patch: '#f3e2c8', panel: '#a33a4d', ink: '#e4f3b5', line: { en: 'Warm sand tones for a calm corner.', zh: '暖暖的沙色，适合安静的角落。', ms: 'Warna pasir hangat untuk sudut yang tenang.' } },
    { id: 'baby-pink',       name: { en: 'Baby Pink',       zh: '宝宝 粉色',   ms: 'Pink Lembut' },   fur: '#f0a9b4', patch: '#fbdfe0', panel: '#e4f3b5', ink: '#5b1e26', line: { en: 'Blush from ear to paw.', zh: '从耳朵粉到脚掌。', ms: 'Merah jambu dari telinga ke tapak kaki.' } },
    { id: 'chocolate-brown', name: { en: 'Chocolate Brown', zh: '巧克力 棕色', ms: 'Coklat Koko' },   fur: '#6a3d26', patch: '#c79a72', panel: '#f7cfa4', ink: '#5b1e26', line: { en: 'Dark cocoa fur with caramel paws.', zh: '浓浓可可色，配焦糖小脚掌。', ms: 'Bulu koko pekat dengan tapak kaki karamel.' } },
    { id: 'pastel-grey',     name: { en: 'Pastel Grey',     zh: '淡雅 灰色',   ms: 'Kelabu Pastel' }, fur: '#a3a1ab', patch: '#dedbe0', panel: '#aebb8c', ink: '#5b1e26', line: { en: 'A quiet grey for a tidy home.', zh: '安静的灰，适合整洁的家。', ms: 'Kelabu tenang untuk rumah yang kemas.' } }
  ],
  defaultSize: '2.0',
  defaultColour: 'classic-brown',
  maxQty: 10,

  faq: [
    { q: { en: 'How is the teddy bear vacuum-packed?', zh: '泰迪熊是怎么真空压缩的？', ms: 'Bagaimana teddy dibungkus vakum?' }, a: { en: 'We press the air out, seal your teddy in a clear bag, and pack the bag in one box.', zh: '我们把空气压出，将泰迪熊封进透明袋，再装进一个箱子。', ms: 'Kami keluarkan udara, tutup teddy dalam beg lutsinar, dan masukkan beg ke dalam satu kotak.' } },
    { q: { en: 'How do I unpack my teddy bear?', zh: '怎么拆开泰迪熊？', ms: 'Bagaimana saya buka bungkusan teddy?' }, a: { en: 'Open the box, lift out the sealed bag, and cut along the edge away from the fur. Pull your teddy free, shake each arm and leg, then pat the body.', zh: '打开箱子，取出密封袋，沿着远离毛绒的边缘剪开。拉出泰迪熊，抖一抖手脚，再拍拍身体。', ms: 'Buka kotak, angkat beg, dan gunting di tepi yang jauh dari bulu. Tarik teddy keluar, goncang tangan dan kaki, kemudian tepuk badannya.' } },
    { q: { en: 'How long does it take to become fully fluffy?', zh: '多久才会完全蓬松？', ms: 'Berapa lama untuk gebu sepenuhnya?' }, a: { en: 'Bigger teddies take longer. Shake the arms and legs, pat the body, and let him rest in an open room while the fur rises.', zh: '越大的泰迪熊需要越久。抖一抖手脚，拍拍身体，再放在通风的房间里，让绒毛慢慢蓬起来。', ms: 'Teddy yang lebih besar perlu lebih lama. Goncang tangan dan kaki, tepuk badannya, dan biarkan dia berehat di bilik terbuka sementara bulunya mengembang.' } },
    { q: { en: 'What sizes are available?', zh: '有哪些尺寸？', ms: 'Apakah saiz yang ada?' }, a: '{sizes}' },
    { q: { en: 'What colours are available?', zh: '有哪些颜色？', ms: 'Apakah warna yang ada?' }, a: '{colours}' },
    { q: { en: 'How do I clean my teddy bear?', zh: '怎么清洁泰迪熊？', ms: 'Bagaimana saya cuci teddy?' }, a: { en: 'Follow the care label on your teddy. For a small mark, send us a message first and we will guide you.', zh: '请按照泰迪熊身上的洗护标签清洁。如果只是小污渍，先留言给我们，我们会教你处理。', ms: 'Ikut label penjagaan pada teddy. Untuk kesan kotor kecil, hantar mesej kepada kami dahulu dan kami akan bantu.' } },
    { q: { en: 'How is the teddy bear delivered?', zh: '泰迪熊怎么送到我家？', ms: 'Bagaimana teddy dihantar?' }, a: { en: 'Your teddy arrives vacuum-packed in one box. Your delivery fee shows at checkout, based on your country and address.', zh: '泰迪熊真空压缩后装在一个箱子里送达。运费会在结账时按你的国家和地址计算。', ms: 'Teddy tiba dibungkus vakum dalam satu kotak. Caj penghantaran dikira semasa bayaran, ikut negara dan alamat anda.' } }
  ]
};
for (const s of SHOP.sizes) s.price = PRICES.sizes[s.id];
