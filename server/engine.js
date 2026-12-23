// The automation engine. Customer events trigger automations, automations schedule
// messages on a demo clock, and buying cancels any cart messages still waiting.
import { products, accessories, seedCustomers, defaultAutomations, defaultSettings } from './data.js';
import { realSmsReady, sendRealSms } from './sms.js';

const listeners = new Set();
const timers = new Map();
let state = null;
let seq = 1;
const nid = (prefix) => `${prefix}${seq++}`;
const clone = (o) => JSON.parse(JSON.stringify(o));

const zeroStats = () => ({
  cartsAbandoned: 0,
  cartsRecovered: 0,
  revenueRecovered: 0,
  orders: 0,
  messagesSent: 0,
  reviews: 0,
  ugc: 0,
  referrals: 0,
  accessoryOrders: 0,
  accessoryRevenue: 0,
  winBacks: 0,
  issuesFlagged: 0
});

const cancelReasons = { order_placed: 'Stopped because they bought' };

// ---------- public API ----------

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return { ...state, products, accessories, realSms: realSmsReady(), serverNow: Date.now() };
}

export function reset() {
  for (const t of timers.values()) clearTimeout(t);
  timers.clear();
  const customers = clone(seedCustomers);
  if (realSmsReady()) {
    customers.unshift({
      id: 'you', firstName: 'You', lastName: '(live phone)', productId: 'tennis',
      note: 'Texts go to your real phone', stage: 'browsing', phone: process.env.DEMO_PHONE, live: true
    });
  }
  state = {
    settings: state?.settings ?? clone(defaultSettings),
    customers: customers.map((c) => ({ ...c, referralCode: `${c.firstName.toUpperCase()}-${c.id.toUpperCase()}` })),
    automations: clone(defaultAutomations),
    jobs: [],
    messages: [],
    activity: [],
    tasks: [],
    stats: zeroStats()
  };
  emit();
}

export function handleEvent(customerId, type, payload = {}) {
  const c = findCustomer(customerId);
  const product = products.find((p) => p.id === (c.cartProductId || c.productId));

  switch (type) {
    case 'cart_abandoned': {
      requireStage(c, ['browsing', 'inactive'], 'add to cart');
      c.stage = 'cart_abandoned';
      c.cartProductId = c.productId;
      state.stats.cartsAbandoned++;
      log(c, `${c.firstName} added the ${product.short} to their cart and left`);
      trigger('cart_abandoned', c);
      break;
    }
    case 'order_placed': {
      requireStage(c, ['browsing', 'cart_abandoned', 'inactive'], 'buy');
      const nudged =
        c.stage === 'cart_abandoned' &&
        state.messages.some((m) => m.customerId === c.id && ['cart', 'followup'].includes(m.automationId));
      cancelJobs(c, 'order_placed');
      // Cart messages no longer need an answer once the customer has bought.
      for (const m of state.messages) {
        if (m.customerId === c.id && ['cart', 'followup'].includes(m.automationId)) m.answered = true;
      }
      c.stage = 'purchased';
      c.orderedProductId = product.id;
      c.cartProductId = null;
      state.stats.orders++;
      if (nudged) {
        state.stats.cartsRecovered++;
        state.stats.revenueRecovered += product.price;
        log(c, `${c.firstName} came back and bought the ${product.short} (recovered cart)`);
      } else {
        log(c, `${c.firstName} bought the ${product.short}`);
      }
      break;
    }
    case 'order_delivered': {
      requireStage(c, ['purchased'], 'mark as delivered');
      c.stage = 'delivered';
      log(c, `${c.firstName}'s order was delivered`);
      trigger('order_delivered', c);
      break;
    }
    case 'rating': {
      const rating = Number(payload.rating);
      if (!(rating >= 1 && rating <= 5)) throw new Error('Rating must be between 1 and 5');
      c.rating = rating;
      c.stage = 'rated';
      if (rating >= 4) {
        log(c, `${c.firstName} rated their experience ${rating} out of 5`);
        trigger('rating_positive', c);
      } else {
        state.stats.issuesFlagged++;
        state.tasks.push({
          id: nid('t'), customerId: c.id, done: false, createdAt: Date.now(),
          text: `Call ${c.firstName} ${c.lastName}: rated their first string job ${rating} out of 5`
        });
        log(c, `${c.firstName} rated ${rating} out of 5. A call task was added for the team`);
        trigger('rating_negative', c);
      }
      break;
    }
    case 'accessory_ordered': {
      const ordered = products.find((p) => p.id === c.orderedProductId) || product;
      const acc = accessories.find((a) => a.id === ordered.accessoryId);
      state.stats.accessoryOrders++;
      state.stats.accessoryRevenue += acc.price;
      log(c, `${c.firstName} ordered the ${acc.name}`);
      break;
    }
    case 'review_left':
      state.stats.reviews++;
      log(c, `${c.firstName} left a review`);
      break;
    case 'ugc_sent':
      state.stats.ugc++;
      log(c, `${c.firstName} sent a video of their setup`);
      break;
    case 'referral_shared':
      state.stats.referrals++;
      log(c, `${c.firstName} shared their referral code`);
      break;
    case 'went_quiet': {
      requireStage(c, ['delivered', 'rated'], 'go quiet');
      c.stage = 'inactive';
      log(c, `${c.firstName} has been quiet for 90 days`);
      trigger('went_quiet', c);
      break;
    }
    case 'win_back':
      state.stats.winBacks++;
      log(c, `${c.firstName} asked about what is new`);
      break;
    default:
      throw new Error(`Unknown event: ${type}`);
  }
  emit();
}

// A customer taps a quick reply in the phone preview.
export function reply(messageId, index) {
  const msg = state.messages.find((m) => m.id === messageId);
  if (!msg) throw new Error('That message no longer exists');
  if (msg.answered) throw new Error('That message has already been answered');
  const choice = msg.replies[index];
  if (!choice) throw new Error('That reply option does not exist');
  // Run the event first so an invalid reply changes nothing.
  handleEvent(msg.customerId, choice.event, choice.payload || {});
  msg.answered = true;
  state.messages.push({
    id: nid('m'), customerId: msg.customerId, direction: 'in', channel: msg.channel,
    text: choice.event === 'rating' ? `${choice.label} out of 5` : choice.label, at: Date.now()
  });
  emit();
}

export function updateAutomation(id, patch) {
  const a = state.automations.find((x) => x.id === id);
  if (!a) throw new Error('Automation not found');
  if (typeof patch.enabled === 'boolean') {
    a.enabled = patch.enabled;
    if (!a.enabled) {
      for (const job of state.jobs) {
        if (job.automationId === id && job.status === 'scheduled') stopJob(job, 'Stopped because the automation was switched off');
      }
    }
  }
  if (Array.isArray(patch.steps)) {
    patch.steps.forEach((s, i) => {
      const step = a.steps[i];
      if (!step || !s) return;
      if (s.delayHours !== undefined) {
        const h = Number(s.delayHours);
        if (!Number.isFinite(h) || h < 0) throw new Error('Wait time must be 0 or more hours');
        step.delayHours = h;
      }
      if (typeof s.template === 'string') {
        if (!s.template.trim()) throw new Error('A message cannot be empty');
        step.template = s.template;
      }
    });
  }
  emit();
}

export function updateSettings(patch) {
  const s = state.settings;
  if (patch.dayMs !== undefined) {
    const v = Number(patch.dayMs);
    if (!(v >= 500 && v <= 60000)) throw new Error('Demo speed is out of range');
    s.dayMs = v;
  }
  for (const key of ['storeUrl', 'reviewUrl', 'news']) {
    if (typeof patch[key] === 'string') s[key] = patch[key];
  }
  emit();
}

export function completeTask(id) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t) throw new Error('Task not found');
  t.done = true;
  emit();
}

// ---------- internals ----------

function emit() {
  const snap = getState();
  for (const fn of listeners) fn(snap);
}

function findCustomer(id) {
  const c = state.customers.find((x) => x.id === id);
  if (!c) throw new Error('Customer not found');
  return c;
}

function requireStage(c, allowed, action) {
  if (!allowed.includes(c.stage)) throw new Error(`${c.firstName} cannot ${action} at this point in the journey`);
}

function log(c, text) {
  state.activity.unshift({ id: nid('a'), customerId: c?.id, text, at: Date.now() });
  state.activity = state.activity.slice(0, 60);
}

function trigger(name, c) {
  for (const a of state.automations) {
    if (a.enabled && a.trigger === name) a.steps.forEach((_, i) => schedule(a, i, c));
  }
}

function schedule(a, stepIndex, c) {
  const step = a.steps[stepIndex];
  const fireAt = Date.now() + (step.delayHours / 24) * state.settings.dayMs;
  const job = {
    id: nid('j'), automationId: a.id, automationName: a.name, stepIndex, customerId: c.id,
    channel: step.channel, delayHours: step.delayHours, createdAt: Date.now(), fireAt, status: 'scheduled'
  };
  state.jobs.push(job);
  timers.set(job.id, setTimeout(() => fire(job.id), Math.max(0, fireAt - Date.now())));
}

function stopJob(job, reason) {
  clearTimeout(timers.get(job.id));
  timers.delete(job.id);
  job.status = 'cancelled';
  job.reason = reason;
  job.endedAt = Date.now();
}

function cancelJobs(c, eventType) {
  let count = 0;
  for (const job of state.jobs) {
    if (job.customerId !== c.id || job.status !== 'scheduled') continue;
    const a = state.automations.find((x) => x.id === job.automationId);
    if (a.cancelOn.includes(eventType)) {
      stopJob(job, cancelReasons[eventType] || 'Stopped');
      count++;
    }
  }
  if (count) log(c, `${count} waiting message${count === 1 ? '' : 's'} cancelled for ${c.firstName}`);
}

function render(template, c) {
  const p = products.find((x) => x.id === (c.orderedProductId || c.cartProductId || c.productId));
  const acc = accessories.find((x) => x.id === p.accessoryId);
  const vars = {
    firstName: c.firstName,
    product: p.short,
    accessory: acc.name,
    referralCode: c.referralCode,
    ...state.settings
  };
  return template.replace(/\{(\w+)\}/g, (m, key) => (key in vars ? String(vars[key]) : m));
}

function fire(jobId) {
  timers.delete(jobId);
  const job = state.jobs.find((j) => j.id === jobId);
  if (!job || job.status !== 'scheduled') return;
  const a = state.automations.find((x) => x.id === job.automationId);
  const c = state.customers.find((x) => x.id === job.customerId);
  if (!a.enabled) {
    stopJob(job, 'Stopped because the automation was switched off');
    emit();
    return;
  }
  const step = a.steps[job.stepIndex];
  const text = render(step.template, c);
  state.messages.push({
    id: nid('m'), customerId: c.id, direction: 'out', channel: step.channel, text,
    automationId: a.id, automationName: a.name, at: Date.now(),
    replies: step.replies || [], answered: false
  });
  job.status = 'sent';
  job.endedAt = Date.now();
  state.stats.messagesSent++;
  log(c, `${a.name}: ${step.channel === 'sms' ? 'text' : 'email'} sent to ${c.firstName}`);

  if (c.live && step.channel === 'sms') {
    sendRealSms(c.phone, text)
      .then(() => { log(c, 'Real text delivered to your phone'); emit(); })
      .catch((err) => { log(c, `Real text failed: ${err.message}`); emit(); });
  }
  emit();
}
