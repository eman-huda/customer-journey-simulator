import React, { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import CustomerPanel from './components/CustomerPanel.jsx';
import Phone from './components/Phone.jsx';
import Queue from './components/Queue.jsx';
import Automations from './components/Automations.jsx';
import Results from './components/Results.jsx';

const speeds = [
  { ms: 1500, label: '1 day = 1.5 seconds' },
  { ms: 3000, label: '1 day = 3 seconds' },
  { ms: 6000, label: '1 day = 6 seconds' },
  { ms: 15000, label: '1 day = 15 seconds' }
];

const tabs = [
  { id: 'demo', label: 'Live demo' },
  { id: 'automations', label: 'Automations' },
  { id: 'results', label: 'Results' }
];

export default function App() {
  const [state, setState] = useState(null);
  const [connected, setConnected] = useState(true);
  const [tab, setTab] = useState('demo');
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const offset = useRef(0);

  // Live state from the automation server.
  useEffect(() => {
    const es = new EventSource('/api/stream');
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (e) => {
      const s = JSON.parse(e.data);
      offset.current = s.serverNow - Date.now();
      setState(s);
    };
    return () => es.close();
  }, []);

  // Ticks the countdowns.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() + offset.current), 250);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (state && !state.customers.some((c) => c.id === selectedId)) setSelectedId(state.customers[0]?.id);
  }, [state, selectedId]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 5000);
    return () => clearTimeout(t);
  }, [error]);

  const act = async (fn) => {
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    }
  };

  const onReset = () => {
    if (window.confirm('Reset the demo? All customers, messages and results go back to the start.')) {
      act(() => api.reset());
    }
  };

  if (!state) {
    return (
      <main className="loading">
        <p>{connected ? 'Connecting to the automation server…' : 'Cannot reach the automation server. In the project folder, run "npm run dev" and refresh this page.'}</p>
      </main>
    );
  }

  const customer = state.customers.find((c) => c.id === selectedId) || state.customers[0];
  const openTasks = state.tasks.filter((t) => !t.done).length;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <h1>Pro Stringer customer journey</h1>
          <p>Demo of automated texts and emails, from cart to repeat customer</p>
        </div>
        <div className="controls">
          <label className="speed">
            <span>Demo speed</span>
            <select value={state.settings.dayMs} onChange={(e) => act(() => api.settings({ dayMs: Number(e.target.value) }))}>
              {speeds.map((s) => (
                <option key={s.ms} value={s.ms}>{s.label}</option>
              ))}
            </select>
          </label>
          <button className="btn ghost" onClick={onReset}>Reset demo</button>
        </div>
      </header>

      <nav className="tabs" aria-label="Sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`tab ${tab === t.id ? 'active' : ''}`}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {t.id === 'results' && openTasks > 0 && <span className="badge" aria-label={`${openTasks} open tasks`}>{openTasks}</span>}
          </button>
        ))}
        {!connected && <span className="status warn" role="status">Connection lost. Reconnecting…</span>}
        {state.realSms && <span className="status">Real texts on for “You (live phone)”</span>}
      </nav>

      {tab === 'demo' && (
        <main className="demo">
          <CustomerPanel
            customers={state.customers}
            products={state.products}
            selected={customer}
            onSelect={setSelectedId}
            onAction={(type) => act(() => api.event(customer.id, type))}
          />
          <Phone
            customer={customer}
            messages={state.messages.filter((m) => m.customerId === customer.id)}
            pending={state.jobs.filter((j) => j.customerId === customer.id && j.status === 'scheduled')}
            now={now}
            onReply={(id, i) => act(() => api.reply(id, i))}
          />
          <Queue
            customer={customer}
            jobs={state.jobs}
            activity={state.activity}
            customers={state.customers}
            dayMs={state.settings.dayMs}
            now={now}
          />
        </main>
      )}

      {tab === 'automations' && (
        <Automations
          automations={state.automations}
          settings={state.settings}
          onToggle={(id, enabled) => act(() => api.updateAutomation(id, { enabled }))}
          onSaveStep={(id, index, patch) => act(async () => {
            const steps = [];
            steps[index] = patch;
            await api.updateAutomation(id, { steps });
          })}
          onSaveSettings={(patch) => act(() => api.settings(patch))}
        />
      )}

      {tab === 'results' && (
        <Results stats={state.stats} tasks={state.tasks} onDone={(id) => act(() => api.taskDone(id))} />
      )}

      {error && (
        <div className="toast" role="alert">
          <span>{error}</span>
          <button className="link" onClick={() => setError('')}>Dismiss</button>
        </div>
      )}
    </div>
  );
}
