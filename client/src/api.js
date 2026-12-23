async function call(method, url, body) {
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error('Cannot reach the automation server. Check that "npm run dev" is still running.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  event: (customerId, type, payload) => call('POST', '/api/events', { customerId, type, payload }),
  reply: (messageId, index) => call('POST', '/api/reply', { messageId, index }),
  updateAutomation: (id, patch) => call('PATCH', `/api/automations/${id}`, patch),
  settings: (patch) => call('PATCH', '/api/settings', patch),
  taskDone: (id) => call('POST', `/api/tasks/${id}/done`),
  reset: () => call('POST', '/api/reset')
};
