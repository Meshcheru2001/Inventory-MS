# Inventory Management System

A web based inventory management system for tracking products, categories, suppliers, stock, orders, and sales summaries. It includes a React frontend, an Express and MongoDB API, and M-Pesa payment integration.

## Features

### Admin dashboard

- View total products, total stock, orders placed today, and revenue
- Monitor low-stock and out-of-stock products
- See the highest-selling product
- Add, search, edit, and remove products, including category and supplier assignment
- Create and manage product categories
- Add and manage suppliers and their contact details
- Manage user accounts and roles
- Review orders and payment status
- View and update the admin profile

### User dashboard

- Browse and search available products
- Filter products by category and view price and stock
- Place orders for available stock
- View orders and payment status
- Pay through the M-Pesa integration
- View and update the user profile

### General

- Sign in with role-based access to the admin or user dashboard
- Track product descriptions, prices, categories, suppliers, and stock quantities
- Store inventory and order data in MongoDB

## Requirements

- Node.js 20 or later
- MongoDB database

## Setup

### 1. Configure the backend

Create `server/.env` and set the following variables:

```env
PORT=3000
MONGO_DB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret

# Required only when using M-Pesa payments
MPESA_CONSUMER_KEY=
MPESA_CONSUMER_SECRET=
MPESA_SHORTCODE=
MPESA_PASSKEY=
MPESA_ENV=sandbox
MPESA_BASE_URL=
CALLBACK_URL=

# Used only by the admin password reset script
ADMIN_EMAIL=
ADMIN_NEW_PASSWORD=
```

Keep real credentials in your local `.env` file. Do not commit them to GitHub.

Install backend dependencies and start the API:

```powershell
cd server
npm install
npm start
```

The API listens on the port configured by `PORT` (3000 by default). The frontend currently connects to `http://localhost:3000/api`.

### 2. Start the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite in your browser.

## Admin password reset

`server/seed.js` resets the password for an existing user whose email matches `ADMIN_EMAIL`. Set `ADMIN_EMAIL` and `ADMIN_NEW_PASSWORD` in `server/.env`, then run:

```powershell
cd server
node seed.js
```

The script updates an existing account; it does not create an admin user.

## Repository description

> Inventory management system for products, categories, suppliers, stock, orders, sales summaries, and M-Pesa payments.
