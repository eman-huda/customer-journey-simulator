# Pro Stringer customer journey demo

A clickable demo of seven automated customer journeys for Pro Stringer, plus one suggested addition.
You play the customer on the left, the automated texts and emails arrive on the phone in the middle,
and the right-hand column shows what is scheduled, sent or cancelled.

## Run it (first time, about 2 minutes)

1. Install Node.js 18.18 or newer from https://nodejs.org (choose the LTS version).
2. Unzip this folder, open a terminal inside it and run:

   ```
   npm install
   npm run dev
   ```

3. Open http://localhost:5173 in your browser.

To stop it, press Ctrl + C in the terminal. Next time you only need `npm run dev`.

### Single-link version for the call

```
npm run build
npm start
```

Then open http://localhost:4000. The app and the automations run on one port, which is easier to share
over a screen share or a tunnel such as ngrok (`ngrok http 4000`).

## Suggested demo script (5 minutes)

Set demo speed to "1 day = 3 seconds".

1. **Mia, cart recovery.** Click "Adds to cart, then leaves". The cart text arrives, then the first
   follow-up. Tap "Complete my order" on the phone. Point out that the waiting email is cancelled
   in "Coming up", so she is never chased after buying.
2. **Mia, after delivery.** Click "Order is delivered". Answer the check-in with 5. The review request
   arrives straight away, the video invite a day later, the referral code a week later and the
   accessory offer at two weeks.
3. **Daniel, the unhappy path.** Click "Buys the machine", then "Order is delivered", then rate 2.
   He gets a personal reply, no review request, and a call task appears under Results.
4. **Automations tab.** Edit a message or switch an automation off live, to show Rubin is in control.
5. **Results tab.** Close on recovered carts, reviews, referrals and accessory orders.

## Optional: send real texts to your phone

Copy `.env.example` to `.env`, fill in your Twilio details and your own number as `DEMO_PHONE`,
then restart. A customer called "You (live phone)" appears, and its texts go to your real phone.
Replies are still answered on screen. Emails are always simulated.

## Before showing this to Rubin, confirm these

- Prices are samples. The tennis machine uses the US$979 list price seen at one retailer. The squash
  price and all accessory prices are placeholders. Edit them in `server/data.js`.
- The accessories (pliers, flying clamps, power supply, table clamp) are confirmed as kit items. Whether
  Pro Stringer sells them separately is not confirmed.
- `prostringer.com/review` is a placeholder link. Change it under Automations, "Shared details".
- The customers are fictional. All results come only from clicks made during the demo.

## How it is built

- `server/engine.js`: the automation engine. Events trigger automations, each step is scheduled on a
  demo clock, and buying cancels any cart messages still waiting.
- `server/data.js`: products, demo customers, automations and every message template.
- `client/src`: the React app (Vite). It receives live updates from the server over `/api/stream`.

To connect this to a real store later, send Shopify or WooCommerce webhooks (checkout abandoned, order
created, order fulfilled) to the same events in `handleEvent`, and replace the in-memory state with a
database.
