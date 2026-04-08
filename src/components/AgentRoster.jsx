const STATUS_COLOR = { AVAILABLE: '#22c55e', BUSY: '#ef4444', 'ON-CALL': '#f97316' };

export default function AgentRoster({ agents }) {
  return (
    <div className="agent-roster">
      <h3>Agent Roster <span className="live-dot">● LIVE</span></h3>
      {agents.map((a) => {
        const loadPct = a.maxLoad > 0 ? (a.load / a.maxLoad) * 100 : 0;
        const loadColor = loadPct >= 100 ? '#ef4444' : loadPct >= 60 ? '#f97316' : '#22c55e';
        return (
          <div key={a.id} className="agent-card">
            <div className="agent-top">
              <span className="agent-name">{a.name}</span>
              <span className="agent-status" style={{ color: STATUS_COLOR[a.status] }}>● {a.status}</span>
            </div>
            <div className="agent-meta">
              <span>{a.team}</span>
              <span>ETA: {a.eta}</span>
              <span>✅ {a.totalResolved}</span>
            </div>
            {/* Load bar */}
            <div className="agent-load-row">
              <span className="agent-load-label">Load {a.load}/{a.maxLoad}</span>
              <div className="agent-load-track">
                <div className="agent-load-fill" style={{ width: `${loadPct}%`, background: loadColor }} />
              </div>
            </div>
            <div className="agent-tags">
              {a.expertise.map((tag) => <span key={tag} className="tag">{tag}</span>)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
