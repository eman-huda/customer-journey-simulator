# Customer journey simulator

An interactive demo of eight automated customer journeys for an online store, from cart recovery to
reviews, referrals and repeat orders.

You play the customer on the left, the automated texts and emails arrive on the phone in the middle,
and the right-hand column shows what is scheduled, sent or cancelled.

## Features

- Simulates cart recovery, delivery check-ins, review requests, referrals and accessory offers.
- Cancels waiting cart messages as soon as the customer buys.
- Sends unhappy customers a personal reply and creates a call task instead of a review request.
- Lets you edit messages and switch automations on or off while the demo runs.
- Runs on an adjustable demo clock, so weeks of follow-up play out in seconds.
- Optionally sends real texts to your own phone through Twilio.

## Tech stack

- Node.js server with a custom automation engine
- React and Vite front end
- Live updates streamed from the server
- Twilio for optional SMS

## Getting started

You need [Node.js](https://nodejs.org) 18.18 or newer. From the project folder, run:

```bash
npm install
npm run dev
```

Open http://localhost:5173 in your browser. Press Ctrl + C in the terminal to stop.

### Run on a single port

```bash
npm run build
npm start
```

Open http://localhost:4000. The app and the automations run on one port, which is easier to share
through a tunnel such as ngrok (`ngrok http 4000`).

## Try the demo

Set the demo speed to "1 day = 3 seconds".

1. **Cart recovery.** As Mia, add a product to the cart and leave. The cart text arrives, then the
   first follow-up. Tap "Complete my order" on the phone. The waiting email is cancelled under
   "Coming up".
2. **Happy customer.** Still as Mia, mark the order as delivered and answer the check-in with 5. The
   review request arrives straight away, the video invite a day later, the referral code a week later
   and the accessory offer at two weeks.
3. **Unhappy customer.** As Daniel, buy the product, mark it as delivered and rate it 2. He gets a
   personal reply and no review request, and a call task appears under Results.
4. **Automations tab.** Edit a message or switch an automation off.
5. **Results tab.** See recovered carts, reviews, referrals and accessory orders.

## Send real texts (optional)

Copy `.env.example` to `.env`, fill in your Twilio details and set `DEMO_PHONE` to your own number,
then restart. A customer called "You (live phone)" appears, and its texts go to your phone. Replies
are still answered on screen. Emails are always simulated.

Never commit your `.env` file.

## Customise it

Products, prices, demo customers, automations and message templates are in `server/data.js`. The review
link is under Automations, "Shared details".

## Project structure

| Path | Purpose |
| --- | --- |
| `server/engine.js` | Automation engine. Events trigger automations, and each step is scheduled on the demo clock. |
| `server/data.js` | Products, demo customers, automations and message templates. |
| `client/src` | React app. Receives live updates from the server over `/api/stream`. |

## Connect a real store

The project keeps its state in memory and is a demo, not a production system. To connect a store, send
Shopify or WooCommerce webhooks (checkout abandoned, order created, order fulfilled) to the matching
events in `handleEvent`, and replace the in-memory state with a database.

## Sample data

All customers, products and prices are fictional samples. Results come only from clicks made during
the demo.
