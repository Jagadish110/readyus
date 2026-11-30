# Localty app: test guide

Thank you for testing! The app has three modes: **Customer**, **Seller** and **Rider**. Every order is **cash on delivery**.
Please try the steps below and note anything that looks wrong, is confusing, or does not work.

## Install (Android phone only)

1. Open the APK file you were sent (`localty-test.apk`).
2. If the phone says "install unknown apps", tap **Settings** and allow it for the app you opened the file from (WhatsApp, Files, Chrome), then go back and tap **Install**.
3. If "Play Protect" warns about an unknown app, tap **Install anyway**. It is a test build, not on the Play Store yet.
4. Open **Localty**. The first screen may take about 20 seconds to load the first time (the server wakes up). After that it is fast.

You need internet (Wi-Fi or mobile data). Turn **Location** on and tap **Allow** when asked.

## 1. Customer

1. Tap **Get started**, then **Customer**.
2. Tap **Skip for now, just browse** (or log in with email, or **Continue with Google**).
3. Tap **Use my current location**. You should see shops near you. If it says "No restaurants near you yet", there is no shop on Localty near you yet: tell us your area.
4. Open a shop, add dishes (try one with sizes or extras), open the **Cart**.
5. Log in, then **Checkout**: add an address (tap **Use my current location** while you are at the address), keep **Cash on delivery**, tap **Place order**.
6. Open **Orders**: the order shows a 5-minute countdown while the shop decides. Follow it until delivered. When the rider is on the way you see a 6-digit delivery code: read it to the rider.
7. After delivery, rate the order.
8. Also try: **Search**, the heart on a shop (Favourites), **Account → Saved addresses**.

## 2. Seller

1. Get started → **Seller** → create an account (email or Google).
2. Tap **Apply as a shop**, fill the form, stand at your shop and tap **Use my current location**, then **Send application**.
3. A Localty admin must approve the shop (admin page on the website). Food shops also upload an **FSSAI licence** on the website (Business → Documents).
4. After approval, open **Dashboard**: switch **Taking orders** on.
5. **Products → Add**: add a photo, name, category, price (try sizes), save.
6. **Dashboard → Shop settings**: hours, delivery fee, radius, shop photo, location.
7. When a customer orders, the phone **rings** and a banner shows. Go to **Orders**: **Accept**, **Start preparing**, **Mark ready**, then **assign a rider**.
8. **Dashboard → Delivery team → Make a rider code** to invite a rider. After deliveries, tap **Received** under "Cash riders still hold" once the rider hands over the cash.

The ring only plays while the app is open. Keep it open and the phone's volume up while testing.

## 3. Rider

1. Get started → **Rider** → create an account.
2. Tap **Apply to deliver**.
3. Ask the shop for its **rider code** and type it under **Join a shop's team**.
4. When the shop assigns an order it appears on the home screen: **Navigate** to the shop, tap **I have the food: picked up**, **Navigate** to the customer, collect the cash, ask for the customer's **6-digit code**, type it, **Complete delivery**.
5. Check **History** for finished deliveries and the cash you still hold.

Keep the app open while delivering so the customer can see where you are.

## Things to look for

- Anything that crashes, freezes, or shows a red error.
- Text that is cut off, buttons that are hard to tap, screens that look broken on your phone.
- Anything slow (more than a few seconds), other than the very first load.
- Steps that were confusing.

When you report a problem, please send: what you tapped, what you expected, what happened, and a screenshot. Also say your phone model and Android version.

## Known limits (not bugs)

- Cash on delivery only; online payment is not in the app yet.
- No phone alert when the app is closed (the seller ring needs the app open).
- Android only. Riders' live location updates while the app is open.
- Combos and extras are created on the website (Business pages); the app can use them.
