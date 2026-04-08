import { useState } from 'react';

const LEVEL_COLOR = { CRITICAL: '#ef4444', HIGH: '#f97316', MEDIUM: '#eab308', LOW: '#22c55e' };
const FILTERS = ['All', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'Resolved'];

export default function TicketHistory({ tickets, onSelect }) {
  const [filter, setFilter] = useState('All');

  const filtered = tickets.filter(t => {
    if (filter === 'All')      return true;
    if (filter === 'Resolved') return t.status === 'resolved';
    return t.priority_level === filter;
  });

  return (
    <div className="ticket-history">
      <h3>Ticket History ({tickets.length})</h3>

      <div className="history-filters">
        {FILTERS.map(f => (
          <button key={f} className={filter === f ? 'filter-btn active' : 'filter-btn'} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0
        ? <p className="empty">No tickets found.</p>
        : filtered.map(t => (
          <div key={t.ticket_id + t.submitted_at} className={`history-item${t.status === 'resolved' ? ' resolved' : ''}`} onClick={() => onSelect(t)}>
            <div className="history-top">
              <span className="history-id">{t.ticket_id}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {t.status === 'resolved' && <span style={{ fontSize: '0.72rem', color: '#22c55e' }}>✅ Resolved</span>}
                <span className="history-badge" style={{ background: LEVEL_COLOR[t.priority_level] }}>{t.priority_level}</span>
              </div>
            </div>
            <p className="history-summary">{t.summary}</p>
            <div className="history-meta">
              <span>👤 {t.customer_name || 'Unknown'} · {t.customer_tier}</span>
              <span>🤖 {t.recommended_agent_name}</span>
              <span>{new Date(t.submitted_at).toLocaleTimeString()}</span>
            </div>
          </div>
        ))
      }
    </div>
  );
}
