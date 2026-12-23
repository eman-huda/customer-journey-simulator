import React, { useEffect, useId, useState } from 'react';
import { formatHours } from '../format.js';

const variables = ['{firstName}', '{product}', '{accessory}', '{storeUrl}', '{reviewUrl}', '{referralCode}', '{news}'];

function Step({ step, index, total, onSave }) {
  const [template, setTemplate] = useState(step.template);
  const [delay, setDelay] = useState(String(step.delayHours));
  const [saved, setSaved] = useState(false);

  useEffect(() => setTemplate(step.template), [step.template]);
  useEffect(() => setDelay(String(step.delayHours)), [step.delayHours]);

  const save = async (patch) => {
    await onSave(index, patch);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const id = useId();

  return (
    <div className="step">
      <div className="step-meta">
        <span>{total > 1 ? `Message ${index + 1} of ${total}` : 'Message'}, sent by {step.channel === 'sms' ? 'text' : 'email'}</span>
        {saved && <span className="saved" role="status">Saved</span>}
      </div>
      <label className="field inline" htmlFor={`${id}-d`}>
        <span>Wait</span>
        <input
          id={`${id}-d`}
          type="number"
          min="0"
          step="1"
          value={delay}
          onChange={(e) => setDelay(e.target.value)}
          onBlur={() => Number(delay) !== step.delayHours && save({ delayHours: Number(delay) })}
        />
        <span>hours ({formatHours(Number(delay) || 0)}) after the trigger</span>
      </label>
      <label className="field" htmlFor={`${id}-t`}>
        <span className="visually-hidden">Message text</span>
        <textarea
          id={`${id}-t`}
          rows={3}
          value={template}
          onChange={(e) => setTemplate(e.target.value)}
          onBlur={() => template !== step.template && save({ template })}
        />
      </label>
    </div>
  );
}

function Settings({ settings, onSave }) {
  const [form, setForm] = useState(settings);
  useEffect(() => setForm(settings), [settings]);
  const field = (key, label) => (
    <label className="field" key={key}>
      <span>{label}</span>
      <input
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        onBlur={() => form[key] !== settings[key] && onSave({ [key]: form[key] })}
      />
    </label>
  );
  return (
    <section className="panel settings" aria-labelledby="settings-h">
      <h2 id="settings-h">Shared details</h2>
      <p className="muted">These fill the matching placeholders in every message.</p>
      {field('storeUrl', 'Store link {storeUrl}')}
      {field('reviewUrl', 'Review link {reviewUrl}')}
      {field('news', 'What is new {news}')}
    </section>
  );
}

export default function Automations({ automations, settings, onToggle, onSaveStep, onSaveSettings }) {
  return (
    <main className="automations">
      <div className="automation-list">
        <p className="intro">
          Switch an automation off to stop it, including any messages already waiting. Edit the wording or timing and click away to save.
          Placeholders you can use: {variables.join(', ')}.
        </p>
        {automations.map((a) => (
          <article key={a.id} className={`automation ${a.enabled ? '' : 'off'}`}>
            <header>
              <div>
                <h2>
                  {a.name}
                  {a.suggested && <span className="tag">Suggested addition</span>}
                </h2>
                <p className="muted">Runs when {a.when}.{a.cancelOn.includes('order_placed') ? ' Stops as soon as the customer buys.' : ''}</p>
              </div>
              <button
                role="switch"
                aria-checked={a.enabled}
                aria-label={`${a.name} ${a.enabled ? 'on' : 'off'}`}
                className="switch"
                onClick={() => onToggle(a.id, !a.enabled)}
              >
                <span className="knob" />
                <span className="switch-text">{a.enabled ? 'On' : 'Off'}</span>
              </button>
            </header>
            {a.steps.map((s, i) => (
              <Step key={i} step={s} index={i} total={a.steps.length} onSave={(idx, patch) => onSaveStep(a.id, idx, patch)} />
            ))}
          </article>
        ))}
      </div>
      <Settings settings={settings} onSave={onSaveSettings} />
    </main>
  );
}
