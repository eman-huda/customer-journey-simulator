import React from 'react';
import { money } from '../format.js';

export default function Results({ stats, tasks, onDone }) {
  const rate = stats.cartsAbandoned ? Math.round((stats.cartsRecovered / stats.cartsAbandoned) * 100) : 0;
  const rows = [
    { label: 'Carts recovered', value: `${stats.cartsRecovered} of ${stats.cartsAbandoned}`, sub: stats.cartsAbandoned ? `${rate}% of abandoned carts` : 'No abandoned carts yet' },
    { label: 'Revenue from recovered carts', value: money(stats.revenueRecovered), sub: 'Sample prices, confirm before quoting' },
    { label: 'Accessory orders', value: stats.accessoryOrders, sub: `${money(stats.accessoryRevenue)} in sample accessory sales` },
    { label: 'Reviews left', value: stats.reviews, sub: 'From customers who rated 4 or 5' },
    { label: 'Customer videos and photos', value: stats.ugc, sub: 'Content you can share with permission' },
    { label: 'Referral codes shared', value: stats.referrals, sub: 'Each code is unique to the customer' },
    { label: 'Quiet customers who replied', value: stats.winBacks, sub: 'From the win-back email' },
    { label: 'Messages sent', value: stats.messagesSent, sub: 'Texts and emails, all automatic' }
  ];
  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);

  return (
    <main className="results">
      <section aria-labelledby="results-h">
        <h2 id="results-h">What the automations did in this demo</h2>
        <p className="muted">These numbers come only from the actions you took in this session.</p>
        <dl className="stats">
          {rows.map((r) => (
            <div key={r.label} className="stat">
              <dt>{r.label}</dt>
              <dd>
                <span className="stat-value">{r.value}</span>
                <span className="stat-sub">{r.sub}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="panel tasks" aria-labelledby="tasks-h">
        <h2 id="tasks-h">Team follow-ups</h2>
        <p className="muted">When a customer rates 3 or lower, they skip the review request and a person calls them instead.</p>
        {open.length === 0 && <p className="empty small">No open follow-ups. Rate a check-in 1 to 3 on the phone to see one appear.</p>}
        <ul>
          {open.map((t) => (
            <li key={t.id} className="task">
              <span>{t.text}</span>
              <button className="btn small" onClick={() => onDone(t.id)}>Mark as called</button>
            </li>
          ))}
          {done.map((t) => (
            <li key={t.id} className="task done"><span>{t.text}</span><span className="muted">Called</span></li>
          ))}
        </ul>
      </section>
    </main>
  );
}
