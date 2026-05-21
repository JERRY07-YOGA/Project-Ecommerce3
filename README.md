# ElectroMart

ElectroMart is a premium Amazon + Flipkart inspired ecommerce platform built with:

- Vanilla HTML, CSS, and JavaScript
- Swiper.js
- Remix Icons
- Node.js + Express
- Supabase products, auth, orders, cart, and wishlist sync

## Quick Start

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and add your Supabase credentials if you want live backend sync.

3. Start the app:

```bash
npm run dev
```

4. Open `http://localhost:4000`

## Demo Credentials

If Supabase is not configured, the app runs in seeded demo mode with a fully working local backend:

- Email: `admin@electromart.dev`
- Password: `Admin@123`

## Supabase Setup

Run the SQL in [server/config/schema.sql](server/config/schema.sql) inside your Supabase SQL editor, then insert your product catalog or use the demo seed structure as a reference.
