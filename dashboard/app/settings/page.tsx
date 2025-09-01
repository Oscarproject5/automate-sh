export default function SettingsPage() {
  return (
    <div>
      <h1 style={{ fontSize: 24, marginBottom: 16 }}>Settings</h1>
      <ul style={{ color: '#9fb3c8', lineHeight: 1.8 }}>
        <li>Set backend env in <code>backend/.env</code> (copy from <code>.env.example</code>).</li>
        <li>Expose backend to the internet for Shopify webhooks (e.g., ngrok).</li>
        <li>Point Shopify webhooks to <code>POST /api/webhooks/shopify</code>.</li>
        <li>Set <code>NEXT_PUBLIC_API_URL</code> in <code>dashboard/.env.local</code>.</li>
        <li>Switch AI provider via <code>AI_PROVIDER</code> (fake | openai).</li>
      </ul>
    </div>
  );
}

