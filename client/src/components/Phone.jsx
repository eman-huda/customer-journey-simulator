import React, { useEffect, useRef } from 'react';

export default function Phone({ customer, messages, pending, now, onReply }) {
  const scroller = useRef(null);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, customer.id]);

  const soon = pending.some((j) => j.fireAt - now < 1200);

  return (
    <section className="phone-wrap" aria-labelledby="phone-h">
      <h2 id="phone-h" className="visually-hidden">{customer.firstName}'s phone</h2>
      <div className="phone">
        <div className="phone-head">
          <span className="phone-avatar" aria-hidden="true">PS</span>
          <div>
            <strong>Pro Stringer</strong>
            <small>To {customer.firstName} {customer.lastName}</small>
          </div>
        </div>

        <div className="thread" ref={scroller} aria-live="polite">
          {messages.length === 0 && (
            <p className="empty">No messages yet. Choose what {customer.firstName} does next on the left, and the automated messages will appear here.</p>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`msg ${m.direction}`}>
              {m.channel === 'email' && m.direction === 'out' && <span className="channel">Email</span>}
              <p>{m.text}</p>
              {m.direction === 'out' && <span className="sent-by">{m.automationName}</span>}
              {m.direction === 'out' && !m.answered && m.replies.length > 0 && (
                <div className={`replies ${m.replies.length > 3 ? 'rating' : ''}`} role="group" aria-label={`Reply as ${customer.firstName}`}>
                  {m.replies.map((r, i) => (
                    <button key={r.label} onClick={() => onReply(m.id, i)}>{r.label}</button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {soon && (
            <div className="typing" aria-label="A message is about to arrive">
              <span /><span /><span />
            </div>
          )}
        </div>
      </div>
      <p className="phone-caption">Tap the reply buttons to answer as {customer.firstName}.</p>
    </section>
  );
}
