let products = [], filter = { q: '', cat: '' };
let cart = JSON.parse(localStorage.getItem('cart') || '{}'); // { productId: qty }
const rs = n => 'Rs ' + n.toLocaleString();
const saveCart = () => { localStorage.setItem('cart', JSON.stringify(cart)); nav(); };

function nav() {
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  $('#nav').innerHTML = `<b>🛍️ ShopEase</b><a href="#">Shop</a><a href="#cart">Cart (${count})</a>
    <a href="#orders">My orders</a>${me ? `<span class="muted">Hi, ${esc(me.name)}</span><button class="ghost" onclick="logout()">Log out</button>` : '<a href="#login">Log in</a>'}`;
}
function addToCart(id) {
  const p = products.find(p => p.id === id);
  if ((cart[id] || 0) >= p.stock) return toast('No more stock available');
  cart[id] = (cart[id] || 0) + 1; saveCart(); toast(p.name + ' added to cart');
}
function setQty(id, d) {
  const p = products.find(p => p.id === id);
  cart[id] = Math.min(cart[id] + d, p.stock);
  if (cart[id] < 1) delete cart[id];
  saveCart(); render();
}
const addBtn = p => `<button onclick="addToCart(${p.id})" ${p.stock ? '' : 'disabled'}>${p.stock ? 'Add to cart' : 'Sold out'}</button>`;

function drawGrid() {
  const list = products.filter(p => (!filter.cat || p.category === filter.cat) && p.name.toLowerCase().includes(filter.q.toLowerCase()));
  $('#grid').innerHTML = list.map(p => `<div class="card"><a href="#product/${p.id}"><div class="icon">${p.icon}</div><b>${esc(p.name)}</b></a>
    <div class="muted">${esc(p.category)}</div><p><b>${rs(p.price)}</b></p>${addBtn(p)}</div>`).join('') || '<p class="muted">No products match.</p>';
}

const views = {
  '': () => {
    const cats = [...new Set(products.map(p => p.category))];
    $('#app').innerHTML = `<div class="row filters"><input id="q" placeholder="Search products" value="${esc(filter.q)}">
      <select id="cat"><option value="">All categories</option>${cats.map(c => `<option ${c === filter.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></div><div class="grid" id="grid"></div>`;
    $('#q').oninput = e => { filter.q = e.target.value; drawGrid(); };
    $('#cat').onchange = e => { filter.cat = e.target.value; drawGrid(); };
    drawGrid();
  },
  product: id => {
    const p = products.find(p => p.id === +id);
    $('#app').innerHTML = p ? `<div class="card"><a href="#">← Back to shop</a><div class="icon big">${p.icon}</div><h2>${esc(p.name)}</h2>
      <p>${esc(p.description)}</p><p><b>${rs(p.price)}</b> · <span class="muted">${p.stock} in stock</span></p>${addBtn(p)}</div>` : '<p>Product not found.</p>';
  },
  cart: () => {
    const rows = Object.entries(cart).map(([id, qty]) => ({ p: products.find(p => p.id === +id), qty })).filter(r => r.p);
    if (!rows.length) return $('#app').innerHTML = '<div class="card">Your cart is empty. <a href="#">Browse products</a></div>';
    const total = rows.reduce((s, r) => s + r.p.price * r.qty, 0);
    $('#app').innerHTML = `<div class="card"><h2>Your cart</h2>${rows.map(({ p, qty }) => `<div class="row line"><span>${p.icon} ${esc(p.name)}</span>
      <span class="row"><button class="ghost" aria-label="Decrease" onclick="setQty(${p.id},-1)">−</button>${qty}<button class="ghost" aria-label="Increase" onclick="setQty(${p.id},1)">+</button><b>${rs(p.price * qty)}</b></span></div>`).join('')}
      <h3>Total: ${rs(total)}</h3></div>` + (me ? `<form class="card" id="checkout"><h3>Checkout (cash on delivery)</h3>
      <input name="address" placeholder="Delivery address" required><input name="phone" placeholder="Phone number" required><button>Place order</button></form>`
      : '<div class="card"><a href="#login">Log in</a> to place your order.</div>');
    if (me) $('#checkout').onsubmit = async e => {
      e.preventDefault();
      const items = rows.map(r => ({ productId: r.p.id, qty: r.qty }));
      const o = await api('/orders', 'POST', { ...formData(e.target), items });
      cart = {}; saveCart(); products = await api('/products');
      toast(`Order #${o.id} placed`); location.hash = 'orders';
    };
  },
  orders: async () => {
    if (!me) return authView('Log in to see orders');
    const orders = await api('/orders');
    if (location.hash !== '#orders') return;
    const steps = ['Placed', 'Processing', 'Shipped', 'Delivered'];
    $('#app').innerHTML = '<h2>My orders</h2>' + (orders.map(o => `<div class="card"><div class="row line"><b>Order #${o.id}</b><span>${new Date(o.created).toLocaleString()}</span></div>
      <div class="track">${o.status === 'Cancelled' ? '<span class="cancel">Cancelled</span>' : steps.map((s, i) => `<span class="${i <= steps.indexOf(o.status) ? 'done' : ''}">${s}</span>`).join('')}</div>
      ${o.items.map(i => `<div>${i.qty} × ${esc(i.name)} <span class="muted">${rs(i.price)}</span></div>`).join('')}
      <p><b>Total ${rs(o.total)}</b><br><span class="muted">${esc(o.address)} · ${esc(o.phone)}</span></p>
      ${['Placed', 'Processing'].includes(o.status) ? `<button class="ghost" onclick="cancelOrder(${o.id})">Cancel order</button>` : ''}</div>`).join('') || '<p class="muted">No orders yet.</p>');
  },
  login: () => me ? (location.hash = '') : authView('Welcome to ShopEase')
};
async function cancelOrder(id) { await api(`/orders/${id}/cancel`, 'POST'); products = await api('/products'); render(); }
function render() { nav(); const [v, arg] = location.hash.slice(1).split('/'); (views[v] || views[''])(arg); }
async function boot() { me = (await api('/me')).user; products = await api('/products'); render(); }
window.onhashchange = render;
setInterval(() => location.hash === '#orders' && me && views.orders(), 10000);
boot();
