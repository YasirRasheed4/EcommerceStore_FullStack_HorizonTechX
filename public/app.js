const STEPS = ['Placed', 'Processing', 'Shipped', 'Delivered'];
const STEP_ICON = ['check', 'refresh', 'truck', 'package'];
const TONES = { Electronics: ['#dbe4ff', '#a9bcff'], Fashion: ['#ffe0e6', '#ffb3c2'], Home: ['#fff0c2', '#ffd966'], Stationery: ['#d6f5e3', '#9be3bb'] };
const AUTH = { logo: `${icon('package', 26)} ShopEase`, headline: 'Everyday tech and essentials, delivered.', sub: 'Create an account to check out and follow every order from shop to doorstep.',
  points: ['Cash on delivery on every order', 'Live order tracking', 'Cancel any time before it ships'], back: true };

let products = [], ui = { q: '', cat: '', sort: '' };
let cart = (() => { try { return JSON.parse(localStorage.getItem('cart') || '{}'); } catch { return {}; } })();
const rs = n => 'Rs ' + n.toLocaleString('en-PK');
const route = () => location.hash.slice(1).split('/');
const cartRows = () => Object.entries(cart).map(([id, qty]) => ({ p: products.find(p => p.id === +id), qty })).filter(r => r.p);
const cartCount = () => cartRows().reduce((s, r) => s + r.qty, 0);
const tile = (p, cls = '') => { const [a, b] = TONES[p.category] || ['#e5e7eb', '#cbd5e1']; return `<div class="tile ${cls}" style="--a:${a};--b:${b}"><span>${p.icon}</span></div>`; };

function saveCart() {
  try { localStorage.setItem('cart', JSON.stringify(cart)); } catch {}
  nav(); drawCart();
}
function addToCart(id) {
  const p = products.find(p => p.id === id);
  if ((cart[id] || 0) >= p.stock) return toast(`Only ${p.stock} of ${p.name} in stock`);
  cart[id] = (cart[id] || 0) + 1; saveCart(); toast(`${p.name} added to your cart`);
}
function setQty(id, d) {
  const p = products.find(p => p.id === id);
  cart[id] = Math.min((cart[id] || 0) + d, p.stock);
  if (cart[id] < 1) delete cart[id];
  saveCart(); if (route()[0] === 'checkout') render();
}
function removeItem(id) { delete cart[id]; saveCart(); if (route()[0] === 'checkout') render(); }
const openCart = () => { drawCart(); document.body.classList.add('cart-open'); };
const closeCart = () => document.body.classList.remove('cart-open');

function nav() {
  const [v] = route(), n = cartCount();
  leaveAuth();
  $('#nav').innerHTML = `<div class="topbar">Cash on delivery on every order</div><div class="navbar">
    <a class="brand" href="#"><i>${icon('package', 20)}</i> ShopEase</a>
    <form class="search" id="gs" role="search">${icon('search', 16)}<input id="gq" type="search" placeholder="Search products" aria-label="Search products" value="${esc(ui.q)}"></form>
    <nav class="links"><a href="#" class="${v === '' || v === 'product' ? 'on' : ''}">Shop</a><a href="#orders" class="${v === 'orders' ? 'on' : ''}">My orders</a></nav>
    <button class="iconbtn cartbtn" onclick="openCart()" aria-label="Open cart, ${n} items">${icon('cart', 22)}${n ? `<i>${n}</i>` : ''}</button>
    ${me ? `<div class="user">${avatar(me.name, 34)}<button class="btn ghost sm" onclick="logout()">Sign out</button></div>` : '<a class="btn sm" href="#login">Sign in</a>'}</div>`;
  $('#gq').oninput = e => { ui.q = e.target.value; if ($('#pgrid')) drawGrid(); };
  $('#gs').onsubmit = e => { e.preventDefault(); ui.q = $('#gq').value; if ($('#pgrid')) drawGrid(); else location.hash = ''; };
}
function foot() { $('#foot').innerHTML = '&copy; 2026 ShopEase. Built for the Horizon TechX Full Stack Internship.'; }

function drawCart() {
  const rows = cartRows(), total = rows.reduce((s, r) => s + r.p.price * r.qty, 0);
  $('#drawer').innerHTML = `<div class="dhead"><h3>Your cart (${cartCount()})</h3><button class="iconbtn" onclick="closeCart()" aria-label="Close cart">${icon('x', 20)}</button></div>
    <div class="dbody">${rows.length ? rows.map(({ p, qty }) => `<div class="line">${tile(p, 'sm')}<div><b>${esc(p.name)}</b><div class="muted sm">${rs(p.price)}</div>
      <div class="qty"><button onclick="setQty(${p.id},-1)" aria-label="One less">${icon('minus', 14)}</button><span>${qty}</span><button onclick="setQty(${p.id},1)" aria-label="One more">${icon('plus', 14)}</button></div></div>
      <div style="text-align:right"><b>${rs(p.price * qty)}</b><br><button class="iconbtn" onclick="removeItem(${p.id})" aria-label="Remove ${esc(p.name)}">${icon('trash', 16)}</button></div></div>`).join('')
      : `<div class="empty"><h3>Your cart is empty</h3><p>Add something you like and it will show up here.</p></div>`}</div>
    ${rows.length ? `<div class="dfoot"><div class="sumline"><span>Subtotal</span><b>${rs(total)}</b></div><a class="btn lg block" href="#checkout" onclick="closeCart()">Go to checkout</a></div>` : ''}`;
}

const card = p => `<article class="pcard"><a class="pimg" href="#product/${p.id}">${tile(p)}
  ${p.stock === 0 ? '<span class="badge out">Sold out</span>' : p.stock <= 10 ? `<span class="badge">Only ${p.stock} left</span>` : ''}</a>
  <div class="pbody"><span class="muted sm">${esc(p.category)}</span><a class="pname" href="#product/${p.id}">${esc(p.name)}</a>
  <div class="pfoot"><b>${rs(p.price)}</b><button class="btn sm" onclick="addToCart(${p.id})" ${p.stock ? '' : 'disabled'}>${p.stock ? icon('plus', 14) + ' Add' : 'Sold out'}</button></div></div></article>`;

function drawGrid() {
  let list = products.filter(p => (!ui.cat || p.category === ui.cat) && (p.name + ' ' + p.category).toLowerCase().includes(ui.q.toLowerCase()));
  if (ui.sort === 'low') list.sort((a, b) => a.price - b.price);
  if (ui.sort === 'high') list.sort((a, b) => b.price - a.price);
  $('#pgrid').innerHTML = list.map(card).join('') || `<div class="empty" style="grid-column:1/-1"><h3>No products found</h3><p>Try a different search or category.</p></div>`;
  $('#count').textContent = list.length + (list.length === 1 ? ' product' : ' products');
}

const views = {
  '': () => {
    const cats = [...new Set(products.map(p => p.category))];
    $('#app').innerHTML = `<section class="hero"><div><span class="pill">${products.length} products in stock</span><h1>Everyday tech and essentials, delivered.</h1>
      <p>Headphones, watches, bags and more. Pay cash on delivery and follow every order until it arrives.</p>
      <button class="btn lg" onclick="document.getElementById('shop').scrollIntoView({behavior:'smooth'})">Start shopping</button></div>
      <div class="hero-art" aria-hidden="true">${products.slice(0, 4).map(p => tile(p)).join('')}</div></section>
      <section class="perks"><div class="perk">${icon('truck', 28)}<div><b>Cash on delivery</b><span class="muted sm">Pay when your order arrives</span></div></div>
      <div class="perk">${icon('package', 28)}<div><b>Live order tracking</b><span class="muted sm">See every stage of delivery</span></div></div>
      <div class="perk">${icon('shield', 28)}<div><b>Secure accounts</b><span class="muted sm">Passwords are hashed, never stored</span></div></div></section>
      <section id="shop"><div class="head"><div><h2>All products</h2><span class="muted sm" id="count"></span></div>
      <div class="row wrap"><div class="chips">${['', ...cats].map(c => `<button class="chip ${ui.cat === c ? 'on' : ''}" data-c="${esc(c)}">${c || 'All'}</button>`).join('')}</div>
      <select class="sort" id="sort" aria-label="Sort products"><option value="">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></div></div>
      <div class="pgrid" id="pgrid"></div></section>`;
    $('#sort').value = ui.sort;
    $('#sort').onchange = e => { ui.sort = e.target.value; drawGrid(); };
    document.querySelectorAll('.chip').forEach(b => b.onclick = () => { ui.cat = b.dataset.c; document.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); drawGrid(); });
    drawGrid();
  },
  product: id => {
    const p = products.find(p => p.id === +id);
    if (!p) return $('#app').innerHTML = `<div class="empty"><h3>Product not found</h3><a class="btn" href="#">Back to shop</a></div>`;
    const more = products.filter(x => x.id !== p.id && x.category === p.category).slice(0, 4);
    $('#app').innerHTML = `<a class="back" href="#">&larr; Back to shop</a><div class="pdp">${tile(p, 'lg')}<div><span class="muted">${esc(p.category)}</span><h1>${esc(p.name)}</h1>
      <p class="muted">${esc(p.description)}</p><div class="price">${rs(p.price)}</div>
      <p class="stock ${p.stock === 0 ? 'none' : p.stock <= 10 ? 'low' : ''}">${p.stock === 0 ? 'Sold out' : p.stock <= 10 ? `Only ${p.stock} left in stock` : 'In stock'}</p><br><br>
      <button class="btn lg" onclick="addToCart(${p.id})" ${p.stock ? '' : 'disabled'}>${icon('cart', 18)} Add to cart</button></div></div>
      ${more.length ? `<div class="head"><h2>More in ${esc(p.category)}</h2></div><div class="pgrid">${more.map(card).join('')}</div>` : ''}`;
    scrollTo(0, 0);
  },
  checkout: () => {
    const rows = cartRows();
    if (!rows.length) return $('#app').innerHTML = `<div class="empty"><h3>Your cart is empty</h3><p>Add a few products before checking out.</p><a class="btn" href="#">Browse products</a></div>`;
    if (!me) return authView(AUTH);
    const total = rows.reduce((s, r) => s + r.p.price * r.qty, 0);
    $('#app').innerHTML = `<div class="co"><form class="panel" id="checkout"><h2>Delivery details</h2>
      <label>Full name<input value="${esc(me.name)}" disabled></label>
      <label>Delivery address<textarea name="address" rows="3" required minlength="5" maxlength="200" placeholder="House, street, area, city"></textarea></label>
      <label>Phone number<input name="phone" required inputmode="tel" placeholder="03XX XXXXXXX"></label>
      <div class="pay">${icon('truck', 22)} Cash on delivery <span class="muted sm" style="margin-left:auto">Pay when it arrives</span></div>
      <button class="btn lg block" id="place">Place order &middot; ${rs(total)}</button></form>
      <div class="panel sum"><h2>Order summary</h2>${rows.map(({ p, qty }) => `<div class="line" style="grid-template-columns:56px 1fr auto">${tile(p, 'sm')}<div><b>${esc(p.name)}</b>
        <div class="qty"><button type="button" onclick="setQty(${p.id},-1)" aria-label="One less">${icon('minus', 14)}</button><span>${qty}</span><button type="button" onclick="setQty(${p.id},1)" aria-label="One more">${icon('plus', 14)}</button></div></div><b>${rs(p.price * qty)}</b></div>`).join('')}
      <div class="sumline total"><span>Total</span><span>${rs(total)}</span></div></div></div>`;
    $('#checkout').onsubmit = async e => {
      e.preventDefault();
      $('#place').disabled = true;
      try {
        const o = await api('/orders', 'POST', { ...formData(e.target), items: rows.map(r => ({ productId: r.p.id, qty: r.qty })) });
        cart = {}; saveCart(); products = await api('/products');
        toast(`Order #${o.id} placed. Pay cash when it arrives.`); location.hash = 'orders';
      } catch { $('#place').disabled = false; products = await api('/products'); }
    };
  },
  orders: async () => {
    if (!me) return authView(AUTH);
    const orders = await api('/orders');
    if (route()[0] !== 'orders') return;
    $('#app').innerHTML = `<div class="head"><h2>My orders</h2></div>` + (orders.map(o => {
      const idx = STEPS.indexOf(o.status);
      return `<article class="order"><div class="row between wrap"><div><b>Order #${o.id}</b><div class="muted sm">${new Date(o.created).toLocaleString()}</div></div><span class="status ${o.status}">${o.status}</span></div>
      ${o.status === 'Cancelled' ? '' : `<ol class="steps">${STEPS.map((s, i) => `<li class="${i < idx ? 'done' : i === idx ? (idx === 3 ? 'done' : 'now') : ''}"><span>${icon(STEP_ICON[i], 18)}</span>${s}</li>`).join('')}</ol>`}
      <div>${o.items.map(i => `<div class="oitem"><span>${i.qty} &times; ${esc(i.name)}</span><span class="muted">${rs(i.price * i.qty)}</span></div>`).join('')}</div>
      <div class="row between wrap"><div class="muted sm">${esc(o.address)} &middot; ${esc(o.phone)}</div><b>Total ${rs(o.total)}</b></div>
      ${['Placed', 'Processing'].includes(o.status) ? `<div><button class="btn danger sm" onclick="cancelOrder(${o.id})">Cancel order</button></div>` : ''}</article>`;
    }).join('') || `<div class="empty"><h3>No orders yet</h3><p>Your orders will appear here once you check out.</p><a class="btn" href="#">Start shopping</a></div>`);
  },
  login: () => me ? (location.hash = '') : authView(AUTH)
};
async function cancelOrder(id) {
  if (!confirm('Cancel this order?')) return;
  await api(`/orders/${id}/cancel`, 'POST'); products = await api('/products'); toast('Order cancelled'); render();
}
function render() {
  closeCart(); nav(); foot();
  const [v, arg] = route();
  if (v === 'login' && !me) return authView(AUTH);
  (views[v] || views[''])(arg);
  if (v !== 'product') scrollTo(0, 0);
}
async function boot() { me = (await api('/me')).user; products = await api('/products'); render(); }
window.onhashchange = render;
setInterval(() => route()[0] === 'orders' && me && views.orders(), 10000);
boot();
