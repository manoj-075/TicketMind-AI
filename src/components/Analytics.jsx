export default function Analytics({ analytics, tickets }) {
  const total = analytics.totalTickets || 0;

  const levels = [
    { label: 'Critical', count: analytics.criticalCount || 0, color: '#ef4444' },
    { label: 'High',     count: analytics.highCount     || 0, color: '#f97316' },
    { label: 'Medium',   count: analytics.mediumCount   || 0, color: '#eab308' },
    { label: 'Low',      count: analytics.lowCount      || 0, color: '#22c55e' },
  ];

  const sentiments = Object.entries(analytics.sentimentBreakdown || {}).filter(([,v]) => v > 0);
  const areas      = Object.entries(analytics.productAreaBreakdown || {}).filter(([,v]) => v > 0).sort((a,b) => b[1]-a[1]);

  const escalated  = tickets.filter(t => t.escalation_required).length;
  const resolved   = tickets.filter(t => t.status === 'resolved').length;

  return (
    <div className="analytics-page">
      {/* KPI Cards */}
      <div className="kpi-grid">
        <KPI label="Total Tickets"    value={total}                                          icon="🎫" />
        <KPI label="Avg Priority"     value={`${(analytics.avgPriorityScore||0).toFixed(1)}/100`} icon="📊" />
        <KPI label="Escalations"      value={escalated}                                      icon="🚨" color="#ef4444" />
        <KPI label="Resolved"         value={resolved}                                       icon="✅" color="#22c55e" />
      </div>

      <div className="analytics-grid">
        {/* Priority Distribution */}
        <div className="analytics-card">
          <h3>Priority Distribution</h3>
          {total === 0 ? <p className="empty-chart">No data yet</p> : levels.map(l => (
            <div key={l.label} className="analytics-bar-row">
              <span className="analytics-bar-label">{l.label}</span>
              <div className="analytics-bar-track">
                <div className="analytics-bar-fill" style={{ width: `${total ? (l.count/total)*100 : 0}%`, background: l.color }} />
              </div>
              <span className="analytics-bar-val">{l.count}</span>
            </div>
          ))}
        </div>

        {/* Sentiment Breakdown */}
        <div className="analytics-card">
          <h3>Sentiment Breakdown</h3>
          {sentiments.length === 0 ? <p className="empty-chart">No data yet</p> : sentiments.map(([s, count]) => (
            <div key={s} className="analytics-bar-row">
              <span className="analytics-bar-label">{s}</span>
              <div className="analytics-bar-track">
                <div className="analytics-bar-fill" style={{ width: `${total ? (count/total)*100 : 0}%`, background: '#6366f1' }} />
              </div>
              <span className="analytics-bar-val">{count}</span>
            </div>
          ))}
        </div>

        {/* Product Areas */}
        <div className="analytics-card">
          <h3>Top Product Areas</h3>
          {areas.length === 0 ? <p className="empty-chart">No data yet</p> : areas.slice(0,6).map(([area, count]) => (
            <div key={area} className="analytics-bar-row">
              <span className="analytics-bar-label">{area}</span>
              <div className="analytics-bar-track">
                <div className="analytics-bar-fill" style={{ width: `${total ? (count/total)*100 : 0}%`, background: '#06b6d4' }} />
              </div>
              <span className="analytics-bar-val">{count}</span>
            </div>
          ))}
        </div>

        {/* Recent Activity */}
        <div className="analytics-card">
          <h3>Recent Activity</h3>
          {tickets.length === 0 ? <p className="empty-chart">No tickets yet</p> : tickets.slice(0,5).map(t => (
            <div key={t.ticket_id} className="activity-row">
              <span className="activity-dot" style={{ background: LEVEL_COLOR[t.priority_level] }} />
              <div className="activity-info">
                <span className="activity-id">{t.ticket_id}</span>
                <span className="activity-summary">{t.summary?.slice(0,50)}...</span>
              </div>
              <span className="activity-time">{new Date(t.submitted_at).toLocaleTimeString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const LEVEL_COLOR = { CRITICAL: '#ef4444', HIGH: '#f97316', MEDIUM: '#eab308', LOW: '#22c55e' };

function KPI({ label, value, icon, color }) {
  return (
    <div className="kpi-card">
      <span className="kpi-icon">{icon}</span>
      <div>
        <div className="kpi-value" style={{ color: color || '#f1f5f9' }}>{value}</div>
        <div className="kpi-label">{label}</div>
      </div>
    </div>
  );
}
