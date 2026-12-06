import { useState } from 'react';
import { useHomeAssistant } from '../hooks/useHomeAssistant.jsx';
import { useManagedDevices } from '../hooks/useManagedDevices.js';

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '8px',
  border: '1px solid var(--border, #ccc)',
  background: 'var(--surface, #fff)',
  color: 'inherit',
};

const buttonStyle = {
  padding: '10px 16px',
  borderRadius: '8px',
  border: 'none',
  cursor: 'pointer',
  fontWeight: 600,
};

export default function HomeAssistantSettings() {
  const ha = useHomeAssistant();
  const { devices } = useManagedDevices();
  const [draft, setDraft] = useState(ha.config);
  const [testing, setTesting] = useState(false);

  const entityIds = Object.keys(ha.states).sort();

  const handleTest = async () => {
    setTesting(true);
    ha.setConfig(draft);
    await ha.connect();
    setTesting(false);
  };

  return (
    <main style={{ padding: '24px', maxWidth: '900px', margin: '0 auto' }}>
      <h1>Home Assistant integration</h1>
      <p>Connect this dashboard to Home Assistant using its REST API and assign Home Assistant Entity IDs to your devices.</p>

      <section style={{ display: 'grid', gap: '12px', marginBottom: '32px' }}>
        <h2>Connection</h2>
        <label>
          Home Assistant URL
          <input
            style={inputStyle}
            value={draft.baseUrl}
            onChange={(event) => setDraft({ ...draft, baseUrl: event.target.value })}
            placeholder="http://homeassistant.local:8123"
          />
        </label>

        <label>
          Long-lived access token
          <input
            style={inputStyle}
            type="password"
            value={draft.token}
            onChange={(event) => setDraft({ ...draft, token: event.target.value })}
            placeholder="Paste your Home Assistant long-lived access token"
          />
        </label>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button style={{ ...buttonStyle, background: 'var(--accent, #2563eb)', color: '#fff' }} onClick={handleTest} disabled={testing}>
            {testing ? 'Testing…' : 'Test and connect'}
          </button>
          <button style={{ ...buttonStyle, background: 'transparent', color: 'inherit', border: '1px solid var(--border, #ccc)' }} onClick={ha.disconnect}>
            Disconnect
          </button>
          <span>
            Status: <strong>{ha.status}</strong>
          </span>
        </div>

        {ha.error ? <p style={{ color: '#ef4444' }}>{ha.error}</p> : null}
      </section>

      <section>
        <h2>Entity ID configuration</h2>
        <p>Select the Home Assistant entity that each portal device should control.</p>

        <div style={{ display: 'grid', gap: '12px' }}>
          {devices.map((device) => {
            const mapping = ha.getEntityMapping(device.name);
            return (
              <div key={device.name} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', alignItems: 'center' }}>
                <div>
                  <strong>{device.name}</strong>
                  <div>{device.room || 'Unassigned room'}</div>
                </div>
                <select
                  style={inputStyle}
                  value={mapping}
                  onChange={(event) => ha.setEntityMapping(device.name, event.target.value)}
                >
                  <option value="">Not connected</option>
                  {entityIds.map((entityId) => (
                    <option key={entityId} value={entityId}>{entityId}</option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
