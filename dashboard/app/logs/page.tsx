'use client';
import useSWR from 'swr';
import { api } from '../../lib/api';

export default function LogsPage() {
  const { data } = useSWR('/logs', api.get, { refreshInterval: 5000 });
  const logs: any[] = data?.logs || [];

  return (
    <div>
      <h1 style={{ fontSize: 24, marginBottom: 16 }}>Logs</h1>
      <div style={{ display: 'grid', gap: 8 }}>
        {logs.map((l) => (
          <div key={l.id} style={{ background: '#121a2a', padding: 12, borderRadius: 8, border: '1px solid #1c2940' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ fontWeight: 600 }}>{l.topic}</div>
              <div style={{ color: '#9fb3c8' }}>{new Date(l.createdAt).toLocaleString()}</div>
            </div>
            <pre style={{ margin: 0, marginTop: 8, whiteSpace: 'pre-wrap' }}>{JSON.stringify(l.payload, null, 2)}</pre>
          </div>
        ))}
      </div>
    </div>
  );
}

