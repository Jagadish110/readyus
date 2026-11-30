# Localty mobile app: screen list (one app, three modes)

Tech: Expo (React Native + TypeScript), Android first, iPhone later. Calls the existing Fastify API and Supabase Auth.
Modes: **Customer** (everyone), **Shop** (seller accounts), **Rider** (delivery accounts). Admin stays on the website.

## 0. Shared (all modes)
1. Splash and first-run intro
2. Sign in (phone OTP, Google, email + password)
3. Sign up
4. Forgot / reset password
5. Account (profile, saved addresses, language, logout)
6. Mode switcher ("Shopping" / "My shop" / "Deliveries"), shown only if the account has that role
7. Notification inbox
8. Permission prompts (notifications, location), each shown only when first needed
9. Legal: Terms, Privacy, Refunds
10. Help / support

## 1. Customer mode
1. Home (nearby shops, categories)
2. Location picker (address search, map pin, delivery radius)
3. Browse (shop list with filters)
4. Search
5. Shop page (products, hours, favourite)
6. Product detail
7. Favourites
8. Cart (one shop at a time)
9. Checkout (address, summary)
10. Payment (Cashfree)
11. Orders list
12. Order detail: waiting for shop (5 min timer), pay (10 min timer), preparing, on the way, delivered / cancelled, with live rider tracking
13. Become a partner (links to shop or rider application)

## 2. Shop mode (seller)
1. Apply as a shop (business details, UPI ID for payouts)
2. Application status (pending / approved / rejected)
3. Dashboard (today's orders and sales, open / closed toggle)
4. Incoming order (full-screen alert with accept / reject countdown)
5. Orders list (new, preparing, ready, done)
6. Order detail (items, customer, mark ready, hand to rider)
7. Products list
8. Add / edit product (photo, price, stock)
9. Payouts (balance, history)
10. Billing
11. Documents (KYC uploads)
12. Shop settings (hours, delivery radius, address)

## 3. Rider mode (delivery)
1. Apply as a rider (details, documents)
2. Application status
3. Home (online / offline toggle, earnings today)
4. New delivery request (alert with accept / decline)
5. Active delivery: pickup (navigate to shop, confirm pickup)
6. Active delivery: drop-off (navigate to customer, confirm delivery)
7. Delivery history
8. Earnings

## Admin
Not in the app. Stays at /admin on the website.

## Build order
1. Shared + Customer mode (browse, cart, pay, track orders)
2. Shop mode (order alerts first)
3. Rider mode (background location last)
