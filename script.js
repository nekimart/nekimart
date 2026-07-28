// ============ STATE ============
let cart = JSON.parse(localStorage.getItem('openshop_cart') || '[]');
let activeCategory = 'সব';
let searchQuery = '';
let selectedSize = null;
let _db = null;
// PRODUCTS আসে products.js থেকে (স্ট্যাটিক ফলব্যাক তালিকা)। Firebase কনফিগার করা থাকলে
// নিচের loadLiveProducts() ফাংশন লাইভ ডাটা দিয়ে এটা রিপ্লেস করে দেয়।

function firebaseIsConfigured(){
  return typeof FIREBASE_CONFIG !== 'undefined' && FIREBASE_CONFIG.apiKey && !FIREBASE_CONFIG.apiKey.includes('আপনার');
}

function getDb(){
  if(!firebaseIsConfigured()) return null;
  try{
    if(typeof firebase === 'undefined') return null; // SDK ব্লক হয়ে থাকলে/লোড না হলে গ্রেসফুলি ফলব্যাক
    if(!_db){
      if(!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      _db = firebase.firestore();
    }
    return _db;
  }catch(err){
    console.warn('Firebase চালু করা যায়নি, স্ট্যাটিক ডেটা ব্যবহার হচ্ছে:', err.message);
    return null;
  }
}

async function loadLiveProducts(){
  const db = getDb();
  if(!db) return; // no Firebase set up yet — keep using products.js
  try{
    const snap = await db.collection('products').orderBy('updatedAt', 'desc').get();
    if(!snap.empty){
      PRODUCTS = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
  }catch(err){
    console.warn('Firestore থেকে প্রোডাক্ট লোড করা যায়নি, স্ট্যাটিক তালিকা ব্যবহার হচ্ছে:', err.message);
  }
}

// ============ SITE SETTINGS (cover photo, logo, texts, contact info) ============
function syncWhatsappLinks(){
  const num = window.WHATSAPP_NUMBER_OVERRIDE || WHATSAPP_NUMBER;
  const waFloat = document.getElementById('waFloat');
  if(waFloat) waFloat.href = 'https://wa.me/' + num;
  const footerWa = document.getElementById('footerWhatsapp');
  if(footerWa) footerWa.href = 'https://wa.me/' + num;
}

async function loadSiteSettings(){
  // আগে ডিফল্ট নম্বর দিয়ে ফ্লোটিং/ফুটার হোয়াটসঅ্যাপ বাটন সিঙ্ক করে দিই —
  // Firestore থেকে সেটিংস লোড না হলে বা এখনো সেভ না করা থাকলেও বাটনটা যেন কাজ করে
  syncWhatsappLinks();
  const db = getDb();
  if(!db) return;
  try{
    const doc = await db.collection('settings').doc('main').get();
    if(!doc.exists) return;
    const s = doc.data();
    if(s.coverImage){
      document.querySelector('.hero').style.backgroundImage = `url('${s.coverImage}')`;
    }
    if(s.logoImage){
      const logo = document.getElementById('headerLogo');
      if(logo) logo.src = s.logoImage;
    }
    if(s.heroEyebrow) document.getElementById('heroEyebrow').textContent = s.heroEyebrow;
    if(s.heroTitle) document.getElementById('heroTitle').innerHTML = s.heroTitle;
    if(s.heroDesc) document.getElementById('heroDesc').textContent = s.heroDesc;
    if(s.address) document.getElementById('footerAddress').textContent = s.address;
    if(s.phone){
      const el = document.getElementById('footerPhone');
      if(el){ el.textContent = s.phone; el.href = 'tel:+' + s.phone.replace(/\D/g,''); }
    }
    if(s.email){
      const el = document.getElementById('footerEmail');
      if(el){ el.textContent = s.email; el.href = 'mailto:' + s.email; }
    }
    if(s.facebookLink){
      const el = document.getElementById('fbLink');
      if(el) el.href = s.facebookLink;
    }
    if(s.whatsapp){
      window.WHATSAPP_NUMBER_OVERRIDE = s.whatsapp.replace(/\D/g,'');
    }
    syncWhatsappLinks();
    // ---- সাইটের নাম (হেডার, ফুটার, ব্রাউজার ট্যাব) ----
    if(s.siteName && s.siteName.trim()){
      const nameHeader = document.getElementById('brandNameHeader');
      const nameFooter = document.getElementById('brandNameFooter');
      if(nameHeader) nameHeader.textContent = s.siteName;
      if(nameFooter) nameFooter.textContent = s.siteName;
      document.title = document.title.replace(/^[^|]+/, s.siteName + ' ');
    }
    // ---- ডিজাইন কাস্টমাইজেশন: সাইজ ও লেআউট (অ্যাডমিন প্যানেলের স্লাইডার থেকে) ----
    const sizeVarMap = {
      sLogoSize: '--logo-size', sContainerWidth: '--container-width', sCardRadius: '--radius',
      sBtnRadius: '--btn-radius', sHeroPad: '--hero-extra-pad', sBodyFontSize: '--body-font-size',
      sProductNameSize: '--product-name-size', sPriceSize: '--price-size', sSectionTitleSize: '--section-title-size'
    };
    const rootStyle = document.documentElement.style;
    Object.keys(sizeVarMap).forEach(key => {
      if(s[key] !== undefined && s[key] !== null && s[key] !== ''){
        rootStyle.setProperty(sizeVarMap[key], s[key] + 'px');
      }
    });
    // ---- সাইটের সব টেক্সট (হেডার, নেভ, ট্রাস্ট বার, সেকশন হেডিং, ফুটার, কার্ট, ইত্যাদি) ----
    // key -> element id ম্যাপিং। শুধু যেগুলো অ্যাডমিন প্যানেলে ভরা আছে সেগুলোই বদলাবে,
    // বাকি সব ডিফল্ট (হার্ডকোডেড) লেখা যেমন আছে তেমনই থেকে যাবে।
    const textFieldMap = {
      brandTagline: 'brandTagline', footerTagline: 'footerTagline',
      navProducts: 'navProducts', navCategories: 'navCategories', navAbout: 'navAbout', navContact: 'navContact',
      trustBar1: 'trustBar1', trustBar2: 'trustBar2', trustBar3: 'trustBar3',
      productsTitle: 'productsTitle', productsDesc: 'productsDesc', emptyStateText: 'emptyState',
      aboutTitle: 'aboutTitle',
      about1Title: 'about1Title', about1Desc: 'about1Desc',
      about2Title: 'about2Title', about2Desc: 'about2Desc',
      about3Title: 'about3Title', about3Desc: 'about3Desc',
      footerContactTitle: 'footerContactTitle', footerHoursTitle: 'footerHoursTitle',
      footerHoursText: 'footerHoursText', footerHotline: 'footerHotline', copyrightText: 'copyrightText',
      cartTitle: 'cartTitle', cartNote: 'cartNote', checkoutBtnText: 'checkoutBtn',
      orderConfirmTitle: 'orderConfirmTitle', orderConfirmDesc: 'orderConfirmDesc',
      bnHome: 'bnHome', bnCategories: 'bnCategories', bnSearch: 'bnSearch', bnCart: 'bnCart', bnProfile: 'bnProfile'
    };
    Object.keys(textFieldMap).forEach(key => {
      if(s[key] && s[key].trim()){
        const el = document.getElementById(textFieldMap[key]);
        if(el) el.textContent = s[key];
      }
    });
    if(s.searchPlaceholder && s.searchPlaceholder.trim() && searchInput){
      searchInput.placeholder = s.searchPlaceholder;
    }
    // ---- Theme colors (admin customizable) ----
    if(s.primaryColor || s.accentColor){
      const root = document.documentElement.style;
      if(s.primaryColor){ root.setProperty('--teal', s.primaryColor); root.setProperty('--teal-dark', s.primaryColor); }
      if(s.accentColor){ root.setProperty('--amber', s.accentColor); root.setProperty('--coral', s.accentColor); }
    }
    // ---- Offer banner strip ----
    const bannerEl = document.getElementById('offerBanner');
    if(bannerEl){
      if(s.offerBannerText && s.offerBannerText.trim()){
        bannerEl.textContent = s.offerBannerText;
        bannerEl.classList.remove('hidden');
      } else {
        bannerEl.classList.add('hidden');
      }
    }
  }catch(err){
    console.warn('সাইট সেটিংস লোড করা যায়নি:', err.message);
  }
}

// ============ ANALYTICS EVENTS (visits & product views, shown in admin panel) ============
function logEvent(type, extra){
  const db = getDb();
  if(!db) return;
  db.collection('events').add({
    type,
    ...extra,
    ts: Date.now(),
    day: new Date().toISOString().slice(0,10)
  }).catch(() => {}); // fail silently — never block the shopper's experience
}

// ============ ELEMENTS ============
const catPills = document.getElementById('catPills');
const productGrid = document.getElementById('productGrid');
const productModal = document.getElementById('productModal');
const modalContent = document.getElementById('modalContent');
const modalClose = document.getElementById('modalClose');
const cartBtn = document.getElementById('cartBtn');
const cartDrawer = document.getElementById('cartDrawer');
const cartOverlay = document.getElementById('cartOverlay');
const cartClose = document.getElementById('cartClose');
const cartItemsEl = document.getElementById('cartItems');
const cartCountEl = document.getElementById('cartCount');
const cartSubtotalEl = document.getElementById('cartSubtotal');
const checkoutBtn = document.getElementById('checkoutBtn');
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');
const searchInput = document.getElementById('searchInput');

document.getElementById('year').textContent = new Date().getFullYear();

let searchDebounceTimer = null;
const searchClearBtn = document.getElementById('searchClearBtn');
searchInput.addEventListener('input', () => {
  if(searchClearBtn) searchClearBtn.classList.toggle('hidden', !searchInput.value);
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    searchQuery = searchInput.value;
    renderProducts();
  }, 180);
});
if(searchClearBtn){
  searchClearBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    searchClearBtn.classList.add('hidden');
    renderProducts();
    searchInput.focus();
  });
}

// ============ HELPERS ============
// ছবি না থাকলে/লোড না হলে এই প্লেসহোল্ডারটা দেখাবে — ভাঙা ছবির আইকনের বদলে
const PLACEHOLDER_IMG = "data:image/svg+xml;utf8," + encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><rect width='200' height='200' fill='#eef3f0'/><path d='M55 130l30-38 22 26 20-24 30 36H55z' fill='#c7d6cf'/><circle cx='75' cy='75' r='14' fill='#c7d6cf'/></svg>`
);
function formatTaka(n){ return '৳ ' + n.toLocaleString('en-BD'); }
function saveCart(){ localStorage.setItem('openshop_cart', JSON.stringify(cart)); renderCartCount(); }
function getFirstImage(p){ return (p.images && p.images.length) ? p.images[0] : (p.image || PLACEHOLDER_IMG); }
function getAllImages(p){ const imgs = (p.images && p.images.length) ? p.images : (p.image ? [p.image] : []); return imgs.length ? imgs : [PLACEHOLDER_IMG]; }
function imgFallbackAttr(){ return `onerror="this.onerror=null;this.src='${PLACEHOLDER_IMG}'"`; }

// ============ CATEGORIES ============
function renderCategories(){
  const cats = ['সব', ...new Set(PRODUCTS.map(p => p.category).filter(Boolean))];
  catPills.innerHTML = cats.map(c =>
    `<button class="cat-pill ${c === activeCategory ? 'active' : ''}" data-cat="${c}">${c}</button>`
  ).join('');
  catPills.querySelectorAll('.cat-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      renderCategories();
      renderProducts();
    });
  });
}

// ============ PRODUCTS ============
function renderProducts(){
  let list = activeCategory === 'সব' ? PRODUCTS : PRODUCTS.filter(p => p.category === activeCategory);
  if(searchQuery.trim()){
    const q = searchQuery.trim().toLowerCase();
    list = list.filter(p => (p.name||'').toLowerCase().includes(q) || (p.category||'').toLowerCase().includes(q));
  }
  const emptyState = document.getElementById('emptyState');
  if(list.length === 0){
    productGrid.innerHTML = '';
    if(emptyState) emptyState.classList.remove('hidden');
    return;
  }
  if(emptyState) emptyState.classList.add('hidden');
  productGrid.innerHTML = list.map(p => {
    const imgs = getAllImages(p);
    const hasMultiplePhotos = imgs.length > 1;
    return `
    <div class="product-card" data-id="${p.id}">
      <div class="product-thumb">
        ${p.oldPrice ? `<span class="product-badge">-${Math.round((1 - p.price/p.oldPrice)*100)}% অফার</span>` : ''}
        <img src="${imgs[0]}" alt="${p.name}" loading="lazy" ${imgFallbackAttr()}>
        ${hasMultiplePhotos ? `<img src="${imgs[1]}" alt="${p.name} আরও ছবি" class="thumb-img-alt" loading="lazy" ${imgFallbackAttr()}>` : ''}
        ${hasMultiplePhotos ? `
          <span class="photo-count-badge">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h2l1.5-2h9L18 5h2a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm8 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/></svg>
            ${imgs.length}
          </span>` : ''}
      </div>
      <div class="product-body">
        <span class="product-cat">${p.category}</span>
        <span class="product-name">${p.name}</span>
        <div class="product-price">
          <span class="price-now">${formatTaka(p.price)}</span>
          ${p.oldPrice ? `<span class="price-old">${formatTaka(p.oldPrice)}</span>` : ''}
        </div>
        <button class="add-btn" data-id="${p.id}">কার্টে যোগ করুন</button>
      </div>
    </div>
  `;
  }).join('');

  productGrid.querySelectorAll('.product-thumb, .product-name').forEach(el => {
    el.addEventListener('click', (e) => {
      const id = e.target.closest('.product-card').dataset.id;
      openModal(id);
    });
  });
  productGrid.querySelectorAll('.add-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      addToCart(btn.dataset.id, null, 1);
    });
  });
}

// ============ MODAL ============
function openModal(id){
  const p = PRODUCTS.find(x => x.id === id);
  if(!p) return;
  logEvent('product_view', { productId: id, productName: p.name });
  selectedSize = p.sizes && p.sizes.length ? p.sizes[0] : null;
  const images = getAllImages(p);
  modalContent.innerHTML = `
    <div class="modal-gallery">
      <img src="${images[0]}" alt="${p.name}" id="modalMainImg" ${imgFallbackAttr()}>
      ${images.length > 1 ? `
        <div class="modal-thumbs">
          ${images.map((im, idx) => `<img src="${im}" class="${idx===0?'active':''}" data-idx="${idx}" alt="${p.name} ছবি ${idx+1}" ${imgFallbackAttr()}>`).join('')}
        </div>` : ''}
    </div>
    <div class="modal-info">
      <span class="product-cat">${p.category}</span>
      <h2>${p.name}</h2>
      <p>${p.description || ''}</p>
      <div class="product-price">
        <span class="price-now">${formatTaka(p.price)}</span>
        ${p.oldPrice ? `<span class="price-old">${formatTaka(p.oldPrice)}</span>` : ''}
      </div>
      ${p.sizes && p.sizes.length ? `
        <div>
          <strong style="font-size:13px;">ভ্যারিয়েন্ট বাছাই করুন:</strong>
          <div class="size-row" id="sizeRow">
            ${p.sizes.map((s,i) => `<span class="size-chip ${i===0?'selected':''}" data-size="${s}">${s}</span>`).join('')}
          </div>
        </div>` : ''}
      <button class="btn btn-primary btn-block" id="modalAddBtn">কার্টে যোগ করুন</button>
    </div>
  `;
  productModal.classList.add('open');
  updateBodyScrollLock();

  const modalMainImg = document.getElementById('modalMainImg');
  document.querySelectorAll('.modal-thumbs img').forEach(thumb => {
    thumb.addEventListener('click', () => {
      modalMainImg.src = thumb.src;
      document.querySelectorAll('.modal-thumbs img').forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
    });
  });

  const sizeRow = document.getElementById('sizeRow');
  if(sizeRow){
    sizeRow.querySelectorAll('.size-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        sizeRow.querySelectorAll('.size-chip').forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedSize = chip.dataset.size;
      });
    });
  }
  document.getElementById('modalAddBtn').addEventListener('click', () => {
    addToCart(id, selectedSize, 1);
    closeModal();
    openCart();
  });
}
// ============ কোনো মডাল/ড্রয়ার খোলা থাকলে পেছনের পেজ স্ক্রল লক করে দেয় (মোবাইলে স্মুথ ফিল দেয়) ============
function updateBodyScrollLock(){
  const anyOpen = [productModal, orderConfirmModal, cartDrawer, profileDrawer]
    .some(el => el && el.classList.contains('open'));
  document.body.style.overflow = anyOpen ? 'hidden' : '';
}

function closeModal(){ productModal.classList.remove('open'); updateBodyScrollLock(); }
modalClose.addEventListener('click', closeModal);
productModal.addEventListener('click', (e) => { if(e.target === productModal) closeModal(); });

// ============ CART ============
function addToCart(id, size, qty){
  const p = PRODUCTS.find(x => x.id === id);
  if(!p) return;
  const key = id + '|' + (size || '');
  const existing = cart.find(i => i.key === key);
  if(existing){
    existing.qty += qty;
  } else {
    cart.push({ key, id, size, qty, name: p.name, price: p.price, image: getFirstImage(p) });
  }
  saveCart();
  renderCart();
}
function updateQty(key, delta){
  const item = cart.find(i => i.key === key);
  if(!item) return;
  item.qty += delta;
  if(item.qty <= 0) cart = cart.filter(i => i.key !== key);
  saveCart();
  renderCart();
}
function removeItem(key){
  cart = cart.filter(i => i.key !== key);
  saveCart();
  renderCart();
}
function renderCartCount(){
  const count = cart.reduce((s,i) => s + i.qty, 0);
  cartCountEl.textContent = count;
  const bnCount = document.getElementById('bnCartCount');
  if(bnCount){
    bnCount.textContent = count;
    bnCount.classList.toggle('hidden', count === 0);
  }
}
function renderCart(){
  if(cart.length === 0){
    cartItemsEl.innerHTML = `<div class="empty-cart">আপনার কার্ট খালি<br>প্রোডাক্ট যোগ করুন</div>`;
  } else {
    cartItemsEl.innerHTML = cart.map(i => `
      <div class="cart-item">
        <img src="${i.image || PLACEHOLDER_IMG}" alt="${i.name}" ${imgFallbackAttr()}>
        <div class="cart-item-info">
          <h4>${i.name}</h4>
          <div class="cart-item-meta">${i.size ? 'ভ্যারিয়েন্ট: ' + i.size + ' • ' : ''}${formatTaka(i.price)}</div>
          <div class="qty-row">
            <button class="qty-btn" data-key="${i.key}" data-d="-1">−</button>
            <span>${i.qty}</span>
            <button class="qty-btn" data-key="${i.key}" data-d="1">+</button>
            <button class="remove-btn" data-key="${i.key}">সরান</button>
          </div>
        </div>
      </div>
    `).join('');
    cartItemsEl.querySelectorAll('.qty-btn').forEach(btn => {
      btn.addEventListener('click', () => updateQty(btn.dataset.key, parseInt(btn.dataset.d)));
    });
    cartItemsEl.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', () => removeItem(btn.dataset.key));
    });
  }
  const subtotal = cart.reduce((s,i) => s + i.price * i.qty, 0);
  cartSubtotalEl.textContent = formatTaka(subtotal);
  renderCartCount();
}

function openCart(){
  cartDrawer.classList.add('open');
  cartOverlay.classList.add('open');
  updateBodyScrollLock();
  clearCheckoutError();
  // আগে যে নম্বর দিয়ে অর্ডার/ট্র্যাক করা হয়েছে, সেটা থাকলে ফোন ফিল্ডে আগে থেকেই বসিয়ে দিচ্ছি
  const savedPhone = localStorage.getItem('openshop_profile_phone');
  const leadPhoneEl = document.getElementById('leadPhone');
  if(savedPhone && leadPhoneEl && !leadPhoneEl.value) leadPhoneEl.value = savedPhone;
}
function closeCart(){ cartDrawer.classList.remove('open'); cartOverlay.classList.remove('open'); updateBodyScrollLock(); }
cartBtn.addEventListener('click', () => { renderCart(); openCart(); });
cartClose.addEventListener('click', closeCart);
cartOverlay.addEventListener('click', () => { closeCart(); closeProfile(); });

// ============ ORDER ID GENERATOR ============
function generateOrderId(){
  const rand = Math.floor(100000 + Math.random()*900000);
  return 'OS' + rand;
}

// ============ HELPER: cart-এর প্রোডাক্ট ছবিগুলো File আকারে আনা (নেটিভ শেয়ারে পাঠানোর জন্য) ============
async function buildOrderImageFiles(items){
  const files = [];
  const seen = new Set();
  for(const i of items){
    const url = i.image;
    if(!url || seen.has(url)) continue;
    seen.add(url);
    try{
      const res = await fetch(url, { mode: 'cors' });
      if(!res.ok) continue;
      const blob = await res.blob();
      if(!blob.type.startsWith('image/')) continue;
      const ext = (blob.type.split('/')[1] || 'jpg').split('+')[0];
      const safeName = (i.name || 'product').replace(/[^a-zA-Z0-9\u0980-\u09FF]/g, '_').slice(0, 30);
      files.push(new File([blob], `${safeName}.${ext}`, { type: blob.type }));
    }catch(err){
      console.warn('এই ছবিটা শেয়ারে যোগ করা যায়নি (CORS/নেটওয়ার্ক সমস্যা):', url, err.message);
    }
  }
  return files;
}

// ============ অর্ডার-সম্পন্ন মডাল (কপি-করা-যায় এমন অর্ডার আইডি + ঐচ্ছিক ছবি-শেয়ার বাটন) ============
const orderConfirmModal = document.getElementById('orderConfirmModal');
const orderIdField = document.getElementById('orderIdField');
const copyOrderIdBtn = document.getElementById('copyOrderIdBtn');
const reopenWaBtn = document.getElementById('reopenWaBtn');
const shareWithImagesBtn = document.getElementById('shareWithImagesBtn');
const orderConfirmClose = document.getElementById('orderConfirmClose');
let lastOrder = null; // { orderId, waUrl, msg, cartSnapshot }

function openOrderConfirmModal(orderId, waUrl, msg, cartSnapshot){
  lastOrder = { orderId, waUrl, msg, cartSnapshot };
  orderIdField.value = orderId;
  copyOrderIdBtn.textContent = 'কপি করুন';
  shareWithImagesBtn.classList.toggle('hidden', !navigator.share);
  shareWithImagesBtn.textContent = '📸 ছবিসহ শেয়ার করুন (ঐচ্ছিক)';
  shareWithImagesBtn.disabled = false;
  orderConfirmModal.classList.add('open');
  updateBodyScrollLock();
}
function closeOrderConfirmModal(){ orderConfirmModal.classList.remove('open'); updateBodyScrollLock(); }
orderConfirmClose.addEventListener('click', closeOrderConfirmModal);
orderConfirmModal.addEventListener('click', (e) => { if(e.target === orderConfirmModal) closeOrderConfirmModal(); });

copyOrderIdBtn.addEventListener('click', async () => {
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      await navigator.clipboard.writeText(orderIdField.value);
    } else {
      orderIdField.removeAttribute('readonly');
      orderIdField.select();
      document.execCommand('copy');
      orderIdField.setAttribute('readonly', 'true');
    }
    copyOrderIdBtn.textContent = 'কপি হয়েছে ✅';
    setTimeout(() => { copyOrderIdBtn.textContent = 'কপি করুন'; }, 1800);
  }catch(err){
    orderIdField.removeAttribute('readonly');
    orderIdField.select();
    alert('অটো-কপি কাজ করেনি, উপরে নম্বরটা সিলেক্ট করে ম্যানুয়ালি কপি করুন।');
  }
});

reopenWaBtn.addEventListener('click', () => {
  if(lastOrder) window.open(lastOrder.waUrl, '_blank');
});

// এটা আলাদা, একদম তাজা (fresh) ক্লিকের ওপর চলে — তাই ছবি fetch করার async কাজ থাকলেও
// ব্রাউজার এটাকে ব্লক করে না (WhatsApp টেক্সট অর্ডার ততক্ষণে আগেই পাঠানো হয়ে গেছে)
shareWithImagesBtn.addEventListener('click', async () => {
  if(!lastOrder || !navigator.share) return;
  shareWithImagesBtn.disabled = true;
  shareWithImagesBtn.textContent = 'ছবি প্রস্তুত হচ্ছে...';
  try{
    const files = await buildOrderImageFiles(lastOrder.cartSnapshot);
    const shareData = { title: 'Neki Mart অর্ডার #' + lastOrder.orderId, text: lastOrder.msg };
    if(files.length && (!navigator.canShare || navigator.canShare({ files }))){
      shareData.files = files;
    }
    await navigator.share(shareData);
  }catch(err){
    if(err.name !== 'AbortError'){
      alert('এই ব্রাউজারে ছবিসহ শেয়ার করা গেল না। WhatsApp চ্যাটে অর্ডারের মেসেজটা তো চলে গেছে, চাইলে ছবি ম্যানুয়ালি অ্যাটাচ করে পাঠাতে পারেন।');
    }
  }
  shareWithImagesBtn.disabled = false;
  shareWithImagesBtn.textContent = '📸 ছবিসহ শেয়ার করুন (ঐচ্ছিক)';
});

// ============ জেলা → উপজেলা (দারাজ-স্টাইল লোকেশন সিলেক্টর) ============
const leadDistrictEl = document.getElementById('leadDistrict');
const leadUpazilaEl = document.getElementById('leadUpazila');
if(leadDistrictEl && typeof BD_LOCATIONS !== 'undefined'){
  Object.keys(BD_LOCATIONS).sort((a,b) => a.localeCompare(b, 'bn')).forEach(district => {
    const opt = document.createElement('option');
    opt.value = district;
    opt.textContent = district;
    leadDistrictEl.appendChild(opt);
  });
  leadDistrictEl.addEventListener('change', () => {
    const district = leadDistrictEl.value;
    leadUpazilaEl.innerHTML = '<option value="">উপজেলা নির্বাচন করুন *</option>';
    if(district && BD_LOCATIONS[district]){
      leadUpazilaEl.disabled = false;
      BD_LOCATIONS[district].forEach(upazila => {
        const opt = document.createElement('option');
        opt.value = upazila;
        opt.textContent = upazila;
        leadUpazilaEl.appendChild(opt);
      });
    } else {
      leadUpazilaEl.disabled = true;
    }
    leadDistrictEl.classList.remove('invalid');
  });
  leadUpazilaEl.addEventListener('change', () => leadUpazilaEl.classList.remove('invalid'));
}

// ============ ছোট টোস্ট নোটিফিকেশন (অর্ডার-কনফার্ম মডালের পাশাপাশি, তাৎক্ষণিক ভিজ্যুয়াল কনফার্মেশনের জন্য) ============
const toastHost = document.getElementById('toastHost');
function showSiteToast(text, icon){
  if(!toastHost) return;
  const toast = document.createElement('div');
  toast.className = 'site-toast';
  toast.innerHTML = `<span class="toast-icon">${icon || '✅'}</span><span>${text}</span>`;
  toastHost.appendChild(toast);
  setTimeout(() => toast.remove(), 4200);
}

// ============ CHECKOUT VIA WHATSAPP (ছবিসহ, + order created for tracking) ============
// ============ চেকআউট এরর দেখানো (alert() না ব্যবহার করে — অনেক ইন-অ্যাপ ব্রাউজারে/এমবেডেড ভিউতে alert() নীরবে ব্লক হয়ে যায়, ইউজার তখন বুঝতেই পারে না কী ভুল হলো) ============
const checkoutErrorEl = document.getElementById('checkoutError');
function showCheckoutError(msg, fieldId){
  checkoutErrorEl.textContent = msg;
  checkoutErrorEl.classList.remove('hidden');
  document.querySelectorAll('.lead-input.invalid').forEach(el => el.classList.remove('invalid'));
  const field = fieldId ? document.getElementById(fieldId) : null;
  if(field){
    field.classList.add('invalid');
    field.focus();
    field.scrollIntoView({ behavior:'smooth', block:'center' });
  }
}
function clearCheckoutError(){
  checkoutErrorEl.classList.add('hidden');
  checkoutErrorEl.textContent = '';
  document.querySelectorAll('.lead-input.invalid').forEach(el => el.classList.remove('invalid'));
}
['leadName','leadPhone','leadAddress','leadDistrict','leadUpazila'].forEach(id => {
  const el = document.getElementById(id);
  if(el) el.addEventListener('input', () => el.classList.remove('invalid'));
});

checkoutBtn.addEventListener('click', () => {
  clearCheckoutError();
  if(cart.length === 0){ showCheckoutError('আপনার কার্ট খালি — অর্ডার করার আগে প্রোডাক্ট যোগ করুন।'); return; }
  const leadName = document.getElementById('leadName').value.trim();
  const leadPhone = document.getElementById('leadPhone').value.trim();
  const leadDistrict = document.getElementById('leadDistrict').value.trim();
  const leadUpazila = document.getElementById('leadUpazila').value.trim();
  const leadAddressDetail = document.getElementById('leadAddress').value.trim();
  const subtotal = cart.reduce((s,i) => s + i.price*i.qty, 0);

  if(!isValidLeadName(leadName)){ showCheckoutError('অনুগ্রহ করে আপনার সঠিক নাম দিন (শুধু অক্ষর, অন্তত ২ অক্ষর — সংখ্যা বা ভুয়া লেখা চলবে না)।', 'leadName'); return; }
  if(!isValidBDPhone(leadPhone)){ showCheckoutError('অনুগ্রহ করে সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন 01712345678)। ভুল/ভুয়া নম্বর দিয়ে অর্ডার করা যাবে না।', 'leadPhone'); return; }
  if(!leadDistrict){ showCheckoutError('অনুগ্রহ করে আপনার জেলা নির্বাচন করুন — এই জায়গাটি খালি।', 'leadDistrict'); return; }
  if(!leadUpazila){ showCheckoutError('অনুগ্রহ করে আপনার উপজেলা নির্বাচন করুন — এই জায়গাটি খালি।', 'leadUpazila'); return; }
  if(!isValidLeadAddress(leadAddressDetail)){ showCheckoutError('অনুগ্রহ করে বাসা/রোড/গ্রামের নাম দিন — অন্তত ৬ অক্ষর, শুধু সংখ্যা/সিম্বল দিয়ে হবে না।', 'leadAddress'); return; }
  const leadAddress = `${leadAddressDetail}, ${leadUpazila}, ${leadDistrict}`;

  // ফোন নম্বরটা সাথে সাথেই সেভ করে দিচ্ছি — এতে পরে "প্রোফাইল"-এ গেলে
  // ইউজারকে আর কিছু টাইপ করতে হবে না, অটোমেটিক তার অর্ডারগুলো দেখতে পাবে (Firestore সেভ সফল হোক বা না হোক)
  localStorage.setItem('openshop_profile_phone', normalizePhone(leadPhone));

  const orderId = generateOrderId();
  const cartSnapshot = cart.map(i => ({ ...i }));

  let msg = `আসসালামু আলাইকুম, আমি Neki Mart থেকে অর্ডার করতে চাই:\n`;
  msg += `অর্ডার আইডি: ${orderId}\n\n`;
  if(leadName) msg += `নাম: ${leadName}\n`;
  msg += `ফোন: ${leadPhone}\n`;
  if(leadAddress) msg += `ঠিকানা: ${leadAddress}\n`;
  msg += '\n';
  cart.forEach((i, idx) => {
    msg += `${idx+1}. ${i.name}${i.size ? ' (ভ্যারিয়েন্ট: '+i.size+')' : ''} — ${i.qty} পিস — ${formatTaka(i.price*i.qty)}\n`;
  });
  msg += `\nসর্বমোট: ${formatTaka(subtotal)}`;

  // প্রোডাক্টের ছবির লিংকও মেসেজে জুড়ে দিচ্ছি
  const uniqueImages = [...new Set(cart.map(i => i.image).filter(Boolean))];
  if(uniqueImages.length){
    msg += `\n\nপ্রোডাক্টের ছবি:\n` + uniqueImages.map((u, idx) => `${idx+1}. ${u}`).join('\n');
  }

  const waNumber = window.WHATSAPP_NUMBER_OVERRIDE || WHATSAPP_NUMBER;
  const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;

  // ⚠️ গুরুত্বপূর্ণ: এই window.open ক্লিক হ্যান্ডলারের একদম শুরুতেই, কোনো await এর আগেই কল হচ্ছে —
  // মাঝে Firestore সেভ বা ছবি fetch করার মতো async কাজ করলে ব্রাউজার এই ক্লিককে
  // আর "ইউজারের অ্যাকশন" হিসেবে গণ্য করে না, ফলে WhatsApp/পপআপ ব্লক হয়ে যায় (আগের বাগ)।
  window.open(waUrl, '_blank');

  // বাকি কাজ (Firestore-এ অর্ডার সেভ) এখন ব্যাকগ্রাউন্ডে হবে — WhatsApp খোলার সাথে এর সম্পর্ক নেই
  const db = getDb();
  if(db){
    db.collection('orders').add({
      orderId,
      name: leadName || null,
      phone: normalizePhone(leadPhone),
      address: leadAddress || null,
      items: cartSnapshot.map(i => ({ name: i.name, size: i.size, qty: i.qty, price: i.price, image: i.image })),
      subtotal,
      status: 'pending',
      ts: Date.now(),
      day: new Date().toISOString().slice(0,10)
    }).catch(err => console.warn('অর্ডার সেভ করা যায়নি:', err.message));
  }

  openOrderConfirmModal(orderId, waUrl, msg, cartSnapshot);
  showSiteToast(`অর্ডার সম্পন্ন হয়েছে! অর্ডার আইডি: ${orderId}`);
  cart = [];
  saveCart();
  renderCart();
  closeCart();
  clearCheckoutError();
});

// ============ PROFILE / ORDER TRACKING DRAWER ============
const profileDrawer = document.getElementById('profileDrawer');
const profileBody = document.getElementById('profileBody');
const profileClose = document.getElementById('profileClose');

const STATUS_LABELS = {
  pending: 'অপেক্ষমাণ', confirmed: 'নিশ্চিত হয়েছে', processing: 'প্রস্তুত হচ্ছে',
  shipped: 'পাঠানো হয়েছে', delivered: 'ডেলিভারি সম্পন্ন', cancelled: 'বাতিল হয়েছে'
};

function openProfile(){ profileDrawer.classList.add('open'); cartOverlay.classList.add('open'); updateBodyScrollLock(); renderProfile(); }
function closeProfile(){ profileDrawer.classList.remove('open'); cartOverlay.classList.remove('open'); updateBodyScrollLock(); }
profileClose.addEventListener('click', closeProfile);

function orderCardHtml(o){
  const st = o.status || 'pending';
  const date = new Date(o.ts).toLocaleDateString('bn-BD');
  const items = (o.items || []).map(i => `${i.name} x${i.qty}`).join(', ');
  return `
    <div class="order-card">
      <div class="oid">অর্ডার #${o.orderId || ''}</div>
      <span class="order-status-badge status-${st}">${STATUS_LABELS[st] || st}</span>
      <div class="order-items-mini">${items}</div>
      <div class="order-items-mini">তারিখ: ${date} • সর্বমোট: ${formatTaka(o.subtotal||0)}</div>
    </div>`;
}

function normalizePhone(p){ return (p || '').replace(/\D/g, ''); }

// ============ অর্ডার ফর্ম যাচাই (ভুয়া/উল্টাপাল্টা তথ্য দিয়ে অর্ডার আটকাতে) ============
// সঠিক বাংলাদেশি মোবাইল নম্বর কিনা চেক করে (+৮৮ সহ বা ছাড়া, ০১[৩-৯] দিয়ে শুরু ১১ ডিজিট)
function isValidBDPhone(phone){
  const digits = normalizePhone(phone);
  const local = digits.startsWith('88') ? digits.slice(2) : digits;
  return /^01[3-9]\d{8}$/.test(local);
}
// নাম শুধু অক্ষর/স্পেস/ডট/হাইফেন দিয়ে হতে হবে, অন্তত ২ অক্ষর — খালি সংখ্যা বা এলোমেলো ক্যারেক্টার আটকাবে
function isValidLeadName(name){
  const trimmed = (name || '').trim();
  if(trimmed.length < 2 || trimmed.length > 60) return false;
  return /^[A-Za-z\u0980-\u09FF][A-Za-z\u0980-\u09FF .'-]*$/.test(trimmed);
}
// ঠিকানায় অন্তত ৬ অক্ষর ও কমপক্ষে একটা প্রকৃত অক্ষর থাকতে হবে (শুধু সংখ্যা/সিম্বল হলে বাতিল)
function isValidLeadAddress(address){
  const trimmed = (address || '').trim();
  if(trimmed.length < 6 || trimmed.length > 200) return false;
  return /[A-Za-z\u0980-\u09FF]/.test(trimmed);
}

async function fetchOrdersByPhone(phone){
  const db = getDb();
  if(!db) return [];
  const cleanPhone = normalizePhone(phone);
  try{
    // এখানে ইচ্ছাকৃতভাবে orderBy ব্যবহার করা হয়নি — where + orderBy একসাথে ব্যবহার করলে
    // Firestore-এ একটা আলাদা কম্পোজিট ইনডেক্স বানাতে হয় (Firebase Console থেকে),
    // যেটা এখনো তৈরি না থাকায় আগে কোয়েরি চুপচাপ ফেইল করে "কোনো অর্ডার নেই" দেখাচ্ছিল।
    // তাই এখন সব রেজাল্ট আগে আনা হচ্ছে, তারপর তারিখ অনুযায়ী সাজানো হচ্ছে জাভাস্ক্রিপ্টে।
    const snap = await db.collection('orders').where('phone', '==', cleanPhone).limit(30).get();
    return snap.docs.map(d => d.data()).sort((a, b) => (b.ts||0) - (a.ts||0));
  }catch(err){ console.warn(err.message); return []; }
}
async function fetchOrderById(orderId){
  const db = getDb();
  if(!db) return [];
  try{
    const snap = await db.collection('orders').where('orderId', '==', orderId.trim().toUpperCase()).limit(1).get();
    return snap.docs.map(d => d.data());
  }catch(err){ console.warn(err.message); return []; }
}

function renderProfile(){
  const savedPhone = localStorage.getItem('openshop_profile_phone');
  if(savedPhone){
    profileBody.innerHTML = `<p style="font-size:13px; color:#66756f;">ফোন নম্বর: <b>${savedPhone}</b></p><div id="ordersList"><p class="msg">লোড হচ্ছে...</p></div><button class="profile-logout" id="profileLogoutBtn">ভিন্ন নম্বর দিয়ে দেখুন</button>`;
    document.getElementById('profileLogoutBtn').addEventListener('click', () => {
      localStorage.removeItem('openshop_profile_phone');
      renderProfile();
    });
    fetchOrdersByPhone(savedPhone).then(orders => {
      const el = document.getElementById('ordersList');
      if(!el) return;
      el.innerHTML = orders.length ? orders.map(orderCardHtml).join('') : '<p style="font-size:13px; color:#8a9791;">এই নম্বরে কোনো অর্ডার পাওয়া যায়নি।</p>';
    });
  } else {
    profileBody.innerHTML = `
      <div class="profile-guest">
        <div class="avatar-ph">👤</div>
        <p>আপনার ফোন নম্বর দিয়ে অর্ডার ট্র্যাক করুন, অথবা সরাসরি অর্ডার আইডি দিয়ে খুঁজুন।</p>
      </div>
      <div class="track-form">
        <input type="tel" id="trackPhone" placeholder="ফোন নম্বর দিয়ে খুঁজুন" class="lead-input">
        <button class="btn btn-primary btn-block" id="trackPhoneBtn">ফোন নম্বর দিয়ে দেখুন</button>
      </div>
      <div class="track-form">
        <input type="text" id="trackOrderId" placeholder="অর্ডার আইডি (যেমন OS123456)" class="lead-input">
        <button class="btn btn-ghost btn-block" id="trackOrderBtn" style="border-color:var(--teal); color:var(--teal);">অর্ডার আইডি দিয়ে খুঁজুন</button>
      </div>
      <div id="trackResult"></div>
    `;
    document.getElementById('trackPhoneBtn').addEventListener('click', async () => {
      const phone = document.getElementById('trackPhone').value.trim();
      if(!phone) return;
      localStorage.setItem('openshop_profile_phone', normalizePhone(phone));
      renderProfile();
    });
    document.getElementById('trackOrderBtn').addEventListener('click', async () => {
      const oid = document.getElementById('trackOrderId').value.trim();
      const resEl = document.getElementById('trackResult');
      if(!oid) return;
      resEl.innerHTML = '<p class="msg">খোঁজা হচ্ছে...</p>';
      const orders = await fetchOrderById(oid);
      resEl.innerHTML = orders.length ? orders.map(orderCardHtml).join('') : '<p style="font-size:13px; color:#8a9791;">এই আইডিতে কোনো অর্ডার পাওয়া যায়নি।</p>';
    });
  }
}

// ============ BOTTOM NAV ============
document.querySelectorAll('.bn-item').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.bn-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const target = btn.dataset.bn;
    if(target === 'home'){ window.scrollTo({top:0, behavior:'smooth'}); }
    else if(target === 'categories'){ document.getElementById('categories').scrollIntoView({behavior:'smooth'}); }
    else if(target === 'search'){ document.getElementById('categories').scrollIntoView({behavior:'smooth'}); searchInput.focus(); }
    else if(target === 'cart'){ renderCart(); openCart(); }
    else if(target === 'profile'){ openProfile(); }
  });
});

// ============ Esc কী চাপলে খোলা মডাল/ড্রয়ার বন্ধ হয়ে যাবে ============
document.addEventListener('keydown', (e) => {
  if(e.key !== 'Escape') return;
  if(orderConfirmModal.classList.contains('open')) closeOrderConfirmModal();
  else if(productModal.classList.contains('open')) closeModal();
  else if(cartDrawer.classList.contains('open')) closeCart();
  else if(profileDrawer.classList.contains('open')) closeProfile();
});

// ============ MOBILE MENU ============
menuToggle.addEventListener('click', () => mainNav.classList.toggle('open'));
mainNav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mainNav.classList.remove('open')));

// ============ INSTALL AS APP (PWA) ============
if('serviceWorker' in navigator){
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

// ============ INIT ============
(async function init(){
  await loadLiveProducts();
  await loadSiteSettings();
  renderCategories();
  renderProducts();
  renderCart();
  logEvent('pageview', { path: window.location.pathname });
})();
