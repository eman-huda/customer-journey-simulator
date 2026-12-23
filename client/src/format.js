export function formatHours(h) {
  if (h === 0) return 'straight away';
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'}`;
  const d = h / 24;
  if (d >= 7 && d % 7 === 0) {
    const w = d / 7;
    return `${w} week${w === 1 ? '' : 's'}`;
  }
  const r = Math.round(d * 10) / 10;
  return `${r} day${r === 1 ? '' : 's'}`;
}

export const money = (n) =>
  new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

export const stageLabels = {
  browsing: 'Browsing',
  cart_abandoned: 'Left their cart',
  purchased: 'Ordered',
  delivered: 'Delivered',
  rated: 'Rated their experience',
  inactive: 'Quiet for 90 days'
};

export const journey = ['browsing', 'cart_abandoned', 'purchased', 'delivered', 'rated', 'inactive'];
