// Demo data for the Pro Stringer customer journey.
// PRICES AND ACCESSORY AVAILABILITY ARE SAMPLES. Confirm them with Pro Stringer before showing figures.
// Verified: Platinum 2.0 (tennis) and Platinum (squash) models exist; the kit includes multi-purpose
// pliers, flying clamps, a universal power supply and an XL table clamp. Not verified: whether those
// kit items are sold separately, the squash price, and the accessory prices.

export const products = [
  { id: 'tennis', name: 'Pro Stringer Platinum 2.0', short: 'Platinum 2.0', sport: 'Tennis', price: 979, accessoryId: 'pliers' },
  { id: 'squash', name: 'Pro Stringer Platinum Squash', short: 'Platinum Squash', sport: 'Squash', price: 979, accessoryId: 'clamps' }
];

export const accessories = [
  { id: 'pliers', name: 'pair of multi-purpose pliers', price: 39 },
  { id: 'clamps', name: 'spare set of flying clamps', price: 49 },
  { id: 'power', name: 'second universal power supply', price: 45 },
  { id: 'tableclamp', name: 'XL table clamp', price: 35 }
];

// Fictional demo customers.
export const seedCustomers = [
  { id: 'c1', firstName: 'Mia', lastName: 'Turner', productId: 'tennis', note: 'Strings for her tennis club', stage: 'browsing' },
  { id: 'c2', firstName: 'Daniel', lastName: 'Reyes', productId: 'squash', note: 'Squash coach, travels to tournaments', stage: 'browsing' },
  { id: 'c3', firstName: 'Priya', lastName: 'Shah', productId: 'tennis', note: 'Junior player, strings her own racquets', stage: 'browsing' }
];

export const defaultSettings = {
  dayMs: 3000, // one simulated day lasts 3 real seconds
  storeUrl: 'prostringer.com',
  reviewUrl: 'prostringer.com/review',
  news: 'our latest stringing guides and product updates'
};

const completeOrder = { label: 'Complete my order', event: 'order_placed' };

// Listed in the same order as the outreach message, plus one suggested addition.
export const defaultAutomations = [
  {
    id: 'cart',
    name: 'Abandoned cart recovery',
    when: 'a customer adds a machine to their cart and leaves',
    trigger: 'cart_abandoned',
    cancelOn: ['order_placed'],
    enabled: true,
    steps: [
      {
        delayHours: 1,
        channel: 'sms',
        template: 'Hi {firstName}, the {product} is still in your cart. You can pick up where you left off at {storeUrl}. Questions about setup or tension? Reply here and we will help.',
        replies: [completeOrder]
      }
    ]
  },
  {
    id: 'followup',
    name: 'Hesitation follow-ups',
    when: 'a cart is still open after the first reminder',
    trigger: 'cart_abandoned',
    cancelOn: ['order_placed'],
    enabled: true,
    steps: [
      {
        delayHours: 24,
        channel: 'sms',
        template: 'Hi {firstName}, wondering how portable it is? The {product} weighs about 2 kg and packs into its own bag, so you can string at home, at the club or at a tournament.',
        replies: [completeOrder]
      },
      {
        delayHours: 72,
        channel: 'email',
        template: 'Hi {firstName}, still deciding on the {product}? Reply with whatever is holding you back and someone from our team will answer you personally.',
        replies: [completeOrder]
      }
    ]
  },
  {
    id: 'checkin',
    name: 'Post-delivery check-in',
    when: 'an order is delivered',
    trigger: 'order_delivered',
    cancelOn: [],
    enabled: true,
    steps: [
      {
        delayHours: 48,
        channel: 'sms',
        template: 'Hi {firstName}, your {product} should have arrived. How did your first string job go? Tap a number from 1 (poor) to 5 (great).',
        replies: [1, 2, 3, 4, 5].map((n) => ({ label: String(n), event: 'rating', payload: { rating: n } }))
      }
    ]
  },
  {
    id: 'ugc',
    name: 'Customer photo and video invites',
    when: 'a customer rates their experience 4 or 5',
    trigger: 'rating_positive',
    cancelOn: [],
    enabled: true,
    steps: [
      {
        delayHours: 24,
        channel: 'sms',
        template: 'Hi {firstName}, would you share a photo or short video of your Pro Stringer setup? If we post it, we will tag you.',
        replies: [{ label: 'Send my video', event: 'ugc_sent' }]
      }
    ]
  },
  {
    id: 'upsell',
    name: 'Accessory recommendations',
    when: 'two weeks have passed since delivery',
    trigger: 'order_delivered',
    cancelOn: [],
    enabled: true,
    steps: [
      {
        delayHours: 336,
        channel: 'sms',
        template: 'Hi {firstName}, now that your {product} is set up, would a {accessory} be useful in your kit? Reply below and we will add it to a new order.',
        replies: [{ label: 'Add to my order', event: 'accessory_ordered' }]
      }
    ]
  },
  {
    id: 'retention',
    name: 'Win-back for quiet customers',
    when: 'a customer has been quiet for 90 days',
    trigger: 'went_quiet',
    cancelOn: [],
    enabled: true,
    steps: [
      {
        delayHours: 0,
        channel: 'email',
        template: 'Hi {firstName}, it has been a while. Here is what is new at Pro Stringer: {news}. Reply if you would like the details.',
        replies: [{ label: 'Tell me more', event: 'win_back' }]
      }
    ]
  },
  {
    id: 'reviews',
    name: 'Review and referral requests',
    when: 'a customer rates their experience 4 or 5',
    trigger: 'rating_positive',
    cancelOn: [],
    enabled: true,
    steps: [
      {
        delayHours: 0,
        channel: 'sms',
        template: 'Great to hear, {firstName}. Would you leave a short review? It helps other stringers decide: {reviewUrl}',
        replies: [{ label: 'I left a review', event: 'review_left' }]
      },
      {
        delayHours: 168,
        channel: 'sms',
        template: 'Hi {firstName}, know another stringer who would use a Pro Stringer? Pass on your code {referralCode} so we know they came from you.',
        replies: [{ label: 'Shared my code', event: 'referral_shared' }]
      }
    ]
  },
  {
    id: 'service',
    name: 'Unhappy customer alert',
    suggested: true,
    when: 'a customer rates their experience 1 to 3',
    trigger: 'rating_negative',
    cancelOn: [],
    enabled: true,
    steps: [
      {
        delayHours: 0,
        channel: 'sms',
        template: 'Thanks for telling us, {firstName}. Someone from our team will call you today to sort it out.',
        replies: []
      }
    ]
  }
];
