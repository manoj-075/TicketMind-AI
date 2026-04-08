import { useState } from 'react';
import { bulkTriage } from '../api';

const SAMPLE = [
  { ticket_id: 'TKT-B001', customer_name: 'Alice Wong', customer_tier: 'Enterprise', content: 'Our API integration has been failing for 3 hours. This is the second time this week. We are losing revenue.' },
  { ticket_id: 'TKT-B002', customer_name: 'Bob Smith',  customer_tier: 'Pro',        content: 'I forgot my password and cannot reset it. The reset email is not arriving.' },
  { ticket_id: 'TKT-B003', customer_name: 'Carol Lee',  customer_tier: 'Free',       content: 'How do I set up my first dashboard? I am new to the platform.' },
];

export default function BulkTriage({ onResults }) {
  const [raw, setRaw]       = useState(JSON.stringify(SAMPLE, null, 2));
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');
  const [progress, setProgress] = useState(null);

  const run = async () => {
    setError('');
    try {
      const parsed = JSON.parse(raw);
      setLoading(true);
      setProgress(`Processing ${parsed.length} tickets...`);
      const { data } = await bulkTriage(parsed);
      setProgress(`✅ Processed ${data.processed} tickets`);
      onResults(data.results);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bulk-triage">
      <div className="bulk-header">
        <h2>Bulk Triage</h2>
        <p className="bulk-desc">Paste a JSON array of tickets to triage multiple at once (max 10).</p>
      </div>

      <textarea
        className="bulk-textarea"
        rows={16}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        spellCheck={false}
      />

      {error    && <p className="error">{error}</p>}
      {progress && <p className="progress-msg">{progress}</p>}

      <button className="btn-primary" onClick={run} disabled={loading}>
        {loading ? 'Processing...' : `Run Bulk Triage`}
      </button>
    </div>
  );
}
