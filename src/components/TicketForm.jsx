import { useState } from 'react';
import { triageTicket } from '../api';

const TIERS = ['Free', 'Pro', 'Enterprise'];

export default function TicketForm({ onResult }) {
  const [form, setForm] = useState({
    ticket_id: '', customer_name: '', customer_tier: 'Pro',
    account_age: '', past_tickets: '', sla_deadline: '', content: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await triageTicket(form);
      onResult(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Server error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="ticket-form">
      <h2>Submit Ticket</h2>

      <div className="form-row">
        <div className="field">
          <label>Ticket ID</label>
          <input placeholder="TKT-0001 (auto if blank)" value={form.ticket_id} onChange={set('ticket_id')} />
        </div>
        <div className="field">
          <label>Customer Name</label>
          <input placeholder="e.g. Arjun Mehta" value={form.customer_name} onChange={set('customer_name')} />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label>Customer Tier</label>
          <select value={form.customer_tier} onChange={set('customer_tier')}>
            {TIERS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Account Age</label>
          <input placeholder="e.g. 3 years" value={form.account_age} onChange={set('account_age')} />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label>Past Tickets</label>
          <input placeholder="e.g. 2 (both billing)" value={form.past_tickets} onChange={set('past_tickets')} />
        </div>
        <div className="field">
          <label>SLA Deadline</label>
          <input placeholder="e.g. 2 hours remaining" value={form.sla_deadline} onChange={set('sla_deadline')} />
        </div>
      </div>

      <div className="field">
        <label>Ticket Content *</label>
        <textarea
          rows={6}
          required
          placeholder="Describe the issue in detail..."
          value={form.content}
          onChange={set('content')}
        />
      </div>

      {error && <p className="error">{error}</p>}

      <button type="submit" disabled={loading} className="btn-primary">
        {loading ? 'Analyzing...' : 'Run Triage'}
      </button>
    </form>
  );
}
