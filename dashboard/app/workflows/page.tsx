'use client';
import useSWR from 'swr';
import { api } from '../../lib/api';

type Setting = { id: string; key: string; enabled: boolean };

export default function WorkflowsPage() {
  const { data, mutate } = useSWR('/settings', api.get);
  const settings: Setting[] = data?.settings || [];

  const toggle = async (key: string, enabled: boolean) => {
    await api.post('/settings/toggle', { key, enabled });
    mutate();
  };

  return (
    <div>
      <h1 style={{ fontSize: 24, marginBottom: 16 }}>Workflows</h1>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
        {settings.map((s) => (
          <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#121a2a', padding: 12, borderRadius: 8, border: '1px solid #1c2940' }}>
            <div>
              <div style={{ fontWeight: 600 }}>{s.key}</div>
              <div style={{ color: '#9fb3c8', fontSize: 12 }}>Toggle automation for {s.key.replaceAll('_', ' ')}</div>
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={s.enabled} onChange={(e) => toggle(s.key, e.target.checked)} />
              <span>{s.enabled ? 'Enabled' : 'Disabled'}</span>
            </label>
          </div>
        ))}
      </div>
    </div>
  );
}

