import React from 'react';
import { journey, stageLabels } from '../format.js';

// Every action the presenter can make the customer take, in journey order.
const actions = [
  { type: 'cart_abandoned', label: 'Adds to cart, then leaves', result: 'Starts cart recovery and follow-ups', allowed: ['browsing', 'inactive'] },
  { type: 'order_placed', label: 'Buys the machine', result: 'Cancels any cart messages still waiting', allowed: ['browsing', 'cart_abandoned', 'inactive'] },
  { type: 'order_delivered', label: 'Order is delivered', result: 'Starts the check-in and accessory offer', allowed: ['purchased'] },
  { type: 'went_quiet', label: 'Goes quiet for 90 days', result: 'Sends the win-back email', allowed: ['delivered', 'rated'] }
];

export default function CustomerPanel({ customers, products, selected, onSelect, onAction }) {
  const product = products.find((p) => p.id === selected.productId);
  const available = actions.filter((a) => a.allowed.includes(selected.stage));
  const next = available[0];
  const stageIndex = journey.indexOf(selected.stage);

  return (
    <section className="panel customers" aria-labelledby="customers-h">
      <h2 id="customers-h">Customer</h2>
      <div className="customer-list" role="radiogroup" aria-label="Choose a customer">
        {customers.map((c) => (
          <button
            key={c.id}
            role="radio"
            aria-checked={c.id === selected.id}
            className={`customer ${c.id === selected.id ? 'selected' : ''}`}
            onClick={() => onSelect(c.id)}
          >
            <span className="avatar" aria-hidden="true">{c.firstName[0]}</span>
            <span className="who">
              <strong>{c.firstName} {c.lastName}</strong>
              <small>{stageLabels[c.stage]}</small>
            </span>
          </button>
        ))}
      </div>

      <p className="customer-note">
        {selected.note}. Interested in the {product.name}.
      </p>

      <ol className="track" aria-label="Where this customer is in the journey">
        {journey.map((s, i) => (
          <li key={s} className={i === stageIndex ? 'now' : i < stageIndex ? 'done' : ''} aria-current={i === stageIndex ? 'step' : undefined}>
            {stageLabels[s]}
          </li>
        ))}
      </ol>

      <h3>What does {selected.firstName} do next?</h3>
      <div className="actions">
        {actions.map((a) => {
          const enabled = a.allowed.includes(selected.stage);
          const isNext = next && a.type === next.type;
          return (
            <button
              key={a.type}
              className={`action ${isNext ? 'next' : ''}`}
              disabled={!enabled}
              onClick={() => onAction(a.type)}
            >
              <span className="action-label">{a.label}</span>
              <span className="action-result">{enabled ? a.result : 'Not available at this step'}</span>
            </button>
          );
        })}
      </div>
      {selected.stage === 'delivered' && (
        <p className="hint">Tip: answer the check-in on the phone when it arrives. Try a 5 and a 2 on different customers to see both paths.</p>
      )}
    </section>
  );
}
