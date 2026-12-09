const express = require('express');
const { DatabaseSync } = require('node:sqlite');
const setupAuth = require('./auth');

const app = express();
const db = new DatabaseSync(process.env.DB_FILE || 'store.db');
app.use(express.json({ limit: '20kb' }), express.static(__dirname + '/public'));
const auth = setupAuth(app, db);

db.exec(`CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY, name TEXT, category TEXT, price INTEGER, stock INTEGER, icon TEXT, description TEXT);
  CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, user_id INTEGER, total INTEGER, address TEXT, phone TEXT, created INTEGER, cancelled INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS order_items(order_id INTEGER, product_id INTEGER, name TEXT, price INTEGER, qty INTEGER);`);

if (!db.prepare('SELECT 1 FROM products').get()) {
  const add = db.prepare('INSERT INTO products(name,category,price,stock,icon,description) VALUES (?,?,?,?,?,?)');
  [['Wireless Headphones','Electronics',4500,15,'🎧','Over-ear Bluetooth headphones with 30 hours of battery.'],
   ['Smart Watch','Electronics',6999,10,'⌚','Fitness tracking, notifications and a bright display.'],
   ['Mechanical Keyboard','Electronics',5200,8,'⌨️','Tactile switches and white backlight.'],
   ['Running Shoes','Fashion',3800,20,'👟','Lightweight shoes with a cushioned sole.'],
   ['Backpack','Fashion',2500,25,'🎒','Water-resistant, fits a 15.6 inch laptop.'],
   ['Sunglasses','Fashion',1200,30,'🕶️','UV400 protection with a classic frame.'],
   ['Coffee Mug','Home',650,50,'☕','Ceramic mug, 350 ml.'],
   ['Desk Lamp','Home',1800,12,'💡','LED lamp with three brightness levels.'],
   ['Notebook Set','Stationery',450,60,'📒','Pack of three ruled notebooks.']].forEach(p => add.run(...p));
}

// Delivery progress is simulated from the order's age (one step every STEP_MS).
const STEPS = ['Placed', 'Processing', 'Shipped', 'Delivered'];
const STEP_MS = Number(process.env.STEP_MS) || 60000;
const statusOf = o => o.cancelled ? 'Cancelled' : STEPS[Math.min(3, Math.floor((Date.now() - o.created) / STEP_MS))];

app.get('/api/products', (req, res) => res.json(db.prepare('SELECT * FROM products ORDER BY id').all()));
app.get('/api/products/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE id=?').get(req.params.id);
  p ? res.json(p) : res.status(404).json({ error: 'Product not found' });
});

app.post('/api/orders', auth.required, (req, res) => {
  const address = String(req.body.address || '').trim().slice(0, 200);
  const phone = String(req.body.phone || '').trim();
  const items = req.body.items;
  if (address.length < 5) return res.status(400).json({ error: 'Enter a delivery address' });
  if (!/^[0-9+\- ]{7,20}$/.test(phone)) return res.status(400).json({ error: 'Enter a valid phone number' });
  if (!Array.isArray(items) || !items.length || items.length > 50) return res.status(400).json({ error: 'Your cart is empty' });

  db.exec('BEGIN');
  try {
    const r = db.prepare('INSERT INTO orders(user_id,total,address,phone,created) VALUES (?,0,?,?,?)').run(req.user.id, address, phone, Date.now());
    const id = Number(r.lastInsertRowid);
    let total = 0;
    for (const { productId, qty } of items) {
      // Price and stock always come from the database, never from the browser.
      const p = Number.isInteger(productId) && db.prepare('SELECT * FROM products WHERE id=?').get(productId);
      if (!p || !Number.isInteger(qty) || qty < 1) throw new Error('Invalid item in cart');
      const taken = db.prepare('UPDATE products SET stock=stock-? WHERE id=? AND stock>=?').run(qty, p.id, qty);
      if (!taken.changes) throw new Error(`Not enough stock for ${p.name}`);
      db.prepare('INSERT INTO order_items VALUES (?,?,?,?,?)').run(id, p.id, p.name, p.price, qty);
      total += p.price * qty;
    }
    db.prepare('UPDATE orders SET total=? WHERE id=?').run(total, id);
    db.exec('COMMIT');
    res.status(201).json({ id, total });
  } catch (e) {
    db.exec('ROLLBACK');
    res.status(400).json({ error: e.message });
  }
});

app.get('/api/orders', auth.required, (req, res) => {
  const items = db.prepare('SELECT name,price,qty FROM order_items WHERE order_id=?');
  res.json(db.prepare('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC').all(req.user.id)
    .map(o => ({ ...o, status: statusOf(o), items: items.all(o.id) })));
});

app.post('/api/orders/:id/cancel', auth.required, (req, res) => {
  const o = db.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!o) return res.status(404).json({ error: 'Order not found' });
  if (!['Placed', 'Processing'].includes(statusOf(o))) return res.status(400).json({ error: 'This order can no longer be cancelled' });
  db.prepare('UPDATE orders SET cancelled=1 WHERE id=?').run(o.id);
  for (const i of db.prepare('SELECT * FROM order_items WHERE order_id=?').all(o.id))
    db.prepare('UPDATE products SET stock=stock+? WHERE id=?').run(i.qty, i.product_id);
  res.json({ ok: true });
});

if (require.main === module) app.listen(process.env.PORT || 3000, () => console.log(`ShopEase running at http://localhost:${process.env.PORT || 3000}`));
module.exports = app;
