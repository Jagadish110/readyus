# Localty: Play Console answers

Copy and paste, section by section. Anything in **[brackets]** is yours to fill in.
Checked against the app as of 1 Dec 2026 (version 1.0.0, package `in.localty.app`).

---

## 1. Create app
| Field | Answer |
|---|---|
| App name | `Localty: Food & Groceries` (25 of 30 characters) |
| Default language | English (India) – en-IN |
| App or game | App |
| Free or paid | Free |
| Declarations | Tick both (Developer Program Policies, US export laws) |

---

## 2. Store listing (Grow → Store presence → Main store listing)

**App name:** `Localty: Food & Groceries`

**Short description** (78 of 80 characters):
```
Food & groceries from shops near you. 0% commission, prices same as the shop.
```

**Full description** (paste as is):
```
Localty brings the shops on your own street to your door: biryani from the kitchen round the corner, idli and dosa from the tiffin centre, milk, rice and dal from your kirana.

PAY WHAT YOU WOULD PAY AT THE COUNTER
Shops on Localty pay a small flat monthly plan, not a cut of every order. So there is:
• 0% commission on your order
• No platform fee
• No price mark-up: menu prices are the shop's own counter prices
Some shops charge their own delivery fee, and you always see it before you order.

ONLY SHOPS THAT CAN REACH YOU
Choose 1, 3, 5 or 10 km and see only the kitchens and stores that deliver to your address. Open shops come first.

CASH ON DELIVERY
Order now, pay the rider in cash when your food arrives.

FOR CUSTOMERS
• Food and Items (groceries) in one app
• Every restaurant near you, top to bottom, with its live menu
• Veg, non-veg and egg filters, photos of every dish
• Saved addresses, favourite shops and order tracking
• Order alerts, even when the app is closed

FOR SHOP OWNERS
• List your kitchen or store and manage your menu and photos
• Accept orders, see the customer's address and map
• Open and close your shop with one switch
• FSSAI licence upload for food businesses

FOR DELIVERY PARTNERS
• New delivery alerts with the customer's name, address and items
• Pickup and drop-off in a few taps

Localty: eat local, live better.
```

| Field | Answer |
|---|---|
| App icon | 512 × 512 PNG: `docs/play-store/icon-512.png` |
| Feature graphic | 1024 × 500: `docs/play-store/feature-graphic.png` |
| Phone screenshots | `docs/play-store/screenshot-1.png` … (upload in order) |
| App category | **Food & Drink** |
| Tags | Food delivery, Grocery delivery, Shopping |
| Email | **[your support email]** (required) |
| Phone / website | Website: `https://www.localty.in` (phone optional) |

---

## 3. App content (Policy → App content). Answer every card

### Privacy policy
`https://www.localty.in/legal/privacy`

### App access
Choose **"All or some functionality is restricted"** and add **two** instructions:

1. **Name:** Seller mode
   **Username / password:** **[test seller email]** / **[password]**
   **Instructions:** `Open the app → Get started → choose "Run my shop" → log in. This account has an approved test shop.`
2. **Name:** Delivery partner mode
   **Username / password:** **[test rider email]** / **[password]**
   **Instructions:** `Open the app → Get started → choose "Deliver orders" → log in. This account is an approved delivery partner.`

Customers can browse without logging in (allow location, or pick a place).
➜ Create these two test accounts before submitting, approve them in admin, and keep them working. A reviewer who can't log in rejects the app.

### Ads
**No, my app does not contain ads.**

### Content rating (IARC questionnaire)
- Category: **All other app types**
- Violence, fear, sexuality, profanity, gambling: **No** to all
- Controlled substances (drugs, alcohol, tobacco): **No** (no shop lists them today; change this if one ever does)
- Users can interact or exchange content with each other: **No** (no chat or posts)
- Shares the user's current location with other users: **Yes** (the delivery address goes to the shop and rider, and the customer sees the rider's location during delivery)
- Digital purchases: **No**
- Expected result: Everyone / 3+

### Target audience and content
- Target age: **18 and over** only
- Appeals to children: **No**

### News app
**No**

### Data safety
**Overview**
- Does your app collect or share any of the required user data types? **Yes**
- Is all user data encrypted in transit? **Yes**
- Which account creation methods? **Username and password** and **OAuth (Google sign-in)**
- Can users request that their data is deleted? **Yes**. Delete account link: `https://www.localty.in/account`
  (in the app: Account → Delete my account)

**Data types.** For each one: *Collected = Yes, Shared = No, Processed ephemerally = No*

| Data type (Play's name) | Required or optional | Purposes |
|---|---|---|
| Personal info → **Name** | Required | App functionality, Account management |
| Personal info → **Email address** | Required | App functionality, Account management |
| Personal info → **Phone number** | Required | App functionality (delivery contact) |
| Personal info → **Address** | Required | App functionality (delivery) |
| Location → **Precise location** | Optional | App functionality (shops in range, address pin, rider position during a delivery) |
| Location → **Approximate location** | Optional | App functionality |
| Financial info → **Purchase history** | Required | App functionality (your orders) |
| Photos and videos → **Photos** | Optional | App functionality (shop owners' dish and shop photos) |
| Files and docs → **Files and docs** | Optional | App functionality (shop owners' FSSAI licence) |
| Device or other IDs → **Device or other IDs** | Required | App functionality (push notification token) |

Why "Shared = No": the shop and rider get the address only to fulfil the order the user placed, and Supabase and Firebase are service providers acting for Localty. Play does not count either of these as sharing.

Leave unticked: health, messages, contacts, calendar, audio, web history, app activity, crash logs, payment card info (cash only).

### Government apps
**No**

### Financial features
**My app doesn't provide any financial features.**

### Health apps
**My app does not have any health features.**

### Account deletion (Data deletion card)
- In-app: **Yes** (Account → Delete my account)
- Web link: `https://www.localty.in/account`

---

## 4. Release (later, after closed testing)
- Testing → Closed testing → Create track → upload `mobile/dist/localty-release.aab`
- Keep **Play App Signing** on
- Release name: `1.0.0 (1)`. Release notes:
```
First release of Localty: food and groceries from shops near you, with 0% commission, no platform fee and cash on delivery.
```
- Countries: **India**
