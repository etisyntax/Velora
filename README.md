# VELORA

![VELORA](public/og-image.png)

A premium fashion online store for clothing, footwear and accessories, with a full admin dashboard for products, stock, orders and promotions. Built mobile first, with real payments in Paystack test mode.

**Live site:** [velora-hq.vercel.app](https://velora-hq.vercel.app)

## Try it

1. Create an account. The confirm password field and the Show button help you get it right first time.
2. Add something to your bag. Try the promo code **VELORA10** for 10% off.
3. Check out and pay with the Paystack test card:

| Field | Value |
| --- | --- |
| Card number | 4084 0840 8408 4081 |
| Expiry | Any date in the future |
| CVV | 408 |
| PIN | 0000 |
| OTP | 123456 |

No real money moves. After payment you land on the order page, and the order shows up with a tracking timeline in your account.

## Features

**Storefront**
- Homepage with campaign banner, category tiles, new arrivals, featured pieces and a promo strip, all managed from the admin
- 135 products across outerwear, knitwear, shirts and tops, trousers, dresses, footwear and accessories
- Catalogue arranged by department, with tabs and counts, plus filters for size, colour, stock and sale, and sorting
- Product pages with a gallery, colour and size selection, and live stock for every variant
- Sold out sizes can't be selected, and the bag never holds more than the stock available
- Bag drawer with a progress bar towards free delivery, live stock refresh and promo codes
- Customer accounts, a wishlist saved across devices, and an order tracking timeline
- Reviews limited to customers who bought the item

**Checkout and payments**
- Paystack inline payments in test mode
- Every payment is verified on the server by a Supabase Edge Function, using the secret key, before the order is marked as paid
- Prices, promo codes, delivery fees and stock are all worked out by the database, never trusted from the browser
- Stock is held while the customer pays and released automatically if they close the payment window or leave it unpaid for 30 minutes
- Standard delivery at ₦3,500, free over ₦100,000, or express at ₦5,000

**Admin dashboard**
- Admins sign in through the normal form and are taken straight to the dashboard, based on their role
- Overview with revenue, orders and average order for today, 7 days or 30 days, a daily revenue chart, top sellers, orders that need action and low stock alerts
- Products with image upload, colours, sizes and a stock grid for every variant
- Orders with delivery status updates (Processing, Confirmed, Shipped, Out for delivery, Delivered) that customers see on their tracking timeline
- Discount codes with usage limits, dates, minimum spend, free delivery and first order rules
- Customers with order counts and total spend
- Homepage banner, promo strip and featured products

**Reliability**
- Every action button (Pay, Sign in, Save, Add to bag and so on) is protected against double taps, so nothing runs twice and no order is ever duplicated
- If a page fails to load after an update, the site reloads itself once instead of showing a blank screen
- A daily Vercel cron job pings the database so the free Supabase project never pauses

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite |
| Styling | Tailwind CSS 4 |
| Routing | React Router |
| Charts | Recharts |
| Database and API | Supabase (PostgreSQL, Row Level Security, database functions) |
| Authentication | Supabase Auth |
| Images | Supabase Storage, Unsplash for sample photos |
| Payments | Paystack, verified in a Supabase Edge Function |
| Hosting | Vercel, with a daily cron job |

## How the data is protected

- Every table uses Row Level Security. Shoppers only see active products, and customers only see their own orders, addresses and wishlist.
- Customers can't change their own role, so nobody can make themselves an admin.
- Discount codes are hidden from shoppers. A code is checked through a secure database function that only returns whether it's valid and how much it takes off.
- Orders are created by a database function that locks the stock, recalculates every price and applies the discount itself.
- Only the server can mark an order as paid, after Paystack confirms the payment and the amount matches.
- The Paystack secret key lives only in Supabase's secret store. It never appears in the code or in the browser.

## Project structure

```
src/
  pages/        Storefront pages (Home, Shop, Product, Bag, Checkout, Account...)
  admin/        Admin dashboard pages (Overview, Orders, Products, Discounts...)
  components/   Layout, product card, bag drawer, icons
  context/      Auth, bag and wishlist state
  lib/          Supabase client, Paystack helper, data helpers, double tap guard
supabase/
  001 to 008    Database setup scripts, run in order in the Supabase SQL editor
  functions/    verify-payment Edge Function
api/
  keepalive.js  Daily ping that keeps the Supabase project awake
```

## Running locally

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` and add your Supabase URL and publishable key. To set up the database, run the scripts in `supabase/` in order in the Supabase SQL editor. Then deploy the `verify-payment` Edge Function and add your Paystack test secret key as the secret `PAYSTACK_SECRET_KEY`.

## Credits

Sample product and campaign photos are from [Unsplash](https://unsplash.com).

Built by Goodwill Okon.
