import React from 'react';
import { formatHours } from '../format.js';

export default function Queue({ customer, jobs, activity, customers, dayMs, now }) {
  const mine = jobs.filter((j) => j.customerId === customer.id);
  const upcoming = mine.filter((j) => j.status === 'scheduled').sort((a, b) => a.fireAt - b.fireAt);
  const finished = mine.filter((j) => j.status !== 'scheduled').sort((a, b) => b.endedAt - a.endedAt).slice(0, 5);

  return (
    <section className="panel queue" aria-labelledby="queue-h">
      <h2 id="queue-h">Coming up for {customer.firstName}</h2>
      {upcoming.length === 0 ? (
        <p className="empty small">Nothing scheduled. Messages appear here as soon as {customer.firstName} triggers an automation.</p>
      ) : (
        <ul className="jobs">
          {upcoming.map((j) => {
            const total = Math.max(1, j.fireAt - j.createdAt);
            const left = Math.max(0, j.fireAt - now);
            const demoHoursLeft = (left / dayMs) * 24;
            return (
              <li key={j.id} className="job">
                <div className="job-top">
                  <strong>{j.automationName}</strong>
                  <span>{j.channel === 'sms' ? 'Text' : 'Email'}</span>
                </div>
                <div className="bar" aria-hidden="true"><span style={{ width: `${100 - (left / total) * 100}%` }} /></div>
                <small>
                  Sends {j.delayHours === 0 ? 'straight away' : `${formatHours(j.delayHours)} after the trigger`}
                  {left > 0 && `. About ${demoHoursLeft >= 24 ? formatHours(Math.ceil(demoHoursLeft / 24) * 24) : formatHours(Math.ceil(demoHoursLeft))} to go (${Math.ceil(left / 1000)}s)`}
                </small>
              </li>
            );
          })}
        </ul>
      )}

      {finished.length > 0 && (
        <>
          <h3>Recently</h3>
          <ul className="jobs done">
            {finished.map((j) => (
              <li key={j.id} className={`job ${j.status}`}>
                <div className="job-top">
                  <strong>{j.automationName}</strong>
                  <span>{j.status === 'sent' ? 'Sent' : 'Cancelled'}</span>
                </div>
                {j.reason && <small>{j.reason}</small>}
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>All activity</h3>
      <ul className="activity">
        {activity.slice(0, 8).map((a) => (
          <li key={a.id} className={a.customerId === customer.id ? 'mine' : ''}>{a.text}</li>
        ))}
        {activity.length === 0 && <li className="empty small">Activity from every customer shows here.</li>}
      </ul>
    </section>
  );
}
