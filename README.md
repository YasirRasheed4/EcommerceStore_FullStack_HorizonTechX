# ShopEase: E-Commerce Store

An online store with a cart, checkout and order tracking.

Built for the Horizon TechX Full Stack Development Internship.

## Features
- Product listing, search, category filter and details page
- Shopping cart
- User registration and login
- Order placement (cash on delivery), tracking and cancellation
- Database for users, products, orders and order items

## Screenshots

**Home**

![Home](screenshots/home.png)

**Product page**

![Product page](screenshots/product.png)

**Cart drawer**

![Cart drawer](screenshots/cart.png)

**Checkout**

![Checkout](screenshots/checkout.png)

**Order tracking**

![Order tracking](screenshots/orders.png)

## Tech stack
HTML, CSS, JavaScript · Node.js, Express · SQLite (Node's built-in `node:sqlite`)

## Run locally
Requires Node.js 22.13 or newer.

```bash
npm install
npm start
```
Open http://localhost:3000

## Test
```bash
npm test
```

## Structure
- `server.js`: REST API and database tables
- `auth.js`: registration, login, sessions (scrypt hashes, HttpOnly cookie)
- `public/`: frontend
- `test/`: API tests

## Note
Order progress is simulated: each order advances one stage per minute. Online payment is not included.
