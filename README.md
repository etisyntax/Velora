# VELORA

A premium fashion online store for young adults: clothing, footwear and accessories, with a full admin dashboard for products, stock, orders and promotions.

## Features

**Storefront (built)**
- Homepage with campaign banner, categories, new arrivals and promo strip, all driven by the database
- Catalogue with filters for category, size, colour, stock and sale, plus sorting
- Product pages with image gallery, colour and size selection, and live stock per variant
- Sold out sizes cannot be selected, and the bag never holds more than the stock available
- Bag with live stock refresh and promo codes checked securely by the database
- Customer accounts, wishlist saved across devices, and order tracking timeline
- Reviews limited to verified buyers

- Motion throughout: scroll reveals, sticky header, slide out bag, image swap on hover

**Admin dashboard (built)**
- Role based access: admins sign in through the normal form and land in the dashboard
- Overview with revenue, orders, average order, weekly revenue chart, top sellers and low stock alerts
- Products with image upload, colours, sizes and a stock grid per variant
- Orders with delivery status updates that customers see in their tracking timeline
- Discount codes with limits, dates and first order rules
- Customers with order counts and spend
- Homepage banners with scheduling, promo strip and featured products

**Checkout (built)**
- Paystack payments (test mode) with server side verification in a Supabase Edge Function
- Prices, promo codes and stock are checked by the database at checkout, and stock is held while the customer pays
- Unpaid orders release their stock automatically after 30 minutes

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite |
| Styling | Tailwind CSS 4 |
| Routing | React Router |
| Backend and database | Supabase (PostgreSQL) |
| Authentication | Supabase Auth |
| Images | Supabase Storage |
| Payments | Paystack |

## How the data is protected

Every table uses Row Level Security. Shoppers only see active products, customers only see their own orders and wishlist, discount codes are readable by admins only (shoppers check a code through a secure database function), and only verified buyers can leave reviews.

## Running locally

```bash
npm install
npm run dev
```

The database setup scripts live in `supabase/` and are run in order in the Supabase SQL editor.
