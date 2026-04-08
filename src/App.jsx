import { useState, useEffect } from 'react';
import TicketForm from './components/TicketForm';
import TriageResult from './components/TriageResult';
import AgentRoster from './components/AgentRoster';
import TicketHistory from './components/TicketHistory';
import Analytics from './components/Analytics';
import BulkTriage from './components/BulkTriage';
import { getAgents, getTickets, getAnalytics } from './api';
import { useRealtime } from './useRealtime';
import './App.css';

export default function App() {
  const [result, setResult]       = useState(null);
  const [agents, setAgents]       = useState([]);
  const [tickets, setTickets]     = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [tab, setTab]             = useState('triage');
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    getAgents().then(r => setAgents(r.data)).catch(() => {});
    getTickets().then(r => setTickets(r.data)).catch(() => {});
    getAnalytics().then(r => setAnalytics(r.data)).catch(() => {});
  }, []);

  useRealtime(({ type, data }) => {
    if (type === 'new_ticket') {
      setTickets(prev => [data, ...prev]);
      showNotification(`🎫 New ticket triaged: ${data.ticket_id} — ${data.priority_level}`);
    }
    if (type === 'agents_update')    setAgents(data);
    if (type === 'analytics_update') setAnalytics(data);
    if (type === 'ticket_resolved')  setTickets(prev => prev.map(t => t.ticket_id === data.ticket_id ? data : t));
  });

  const showNotification = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleResult = (data) => {
    setResult(data);
    setTab('triage');
  };

  const handleBulkResults = (results) => {
    setTickets(prev => [...results, ...prev]);
    setTab('history');
    showNotification(`✅ Bulk triage complete: ${results.length} tickets processed`);
  };

  const handleResolve = (id) => {
    setTickets(prev => prev.map(t => t.ticket_id === id ? { ...t, status: 'resolved' } : t));
    showNotification(`✅ Ticket ${id} marked as resolved`);
  };

  const TABS = [
    { id: 'triage',    label: 'Triage',    icon: '🧠' },
    { id: 'bulk',      label: 'Bulk',      icon: '📦' },
    { id: 'history',   label: 'History',   icon: '📋', count: tickets.length },
    { id: 'analytics', label: 'Analytics', icon: '📊' },
  ];

  return (
    <div className="app">
      {notification && <div className="notification">{notification}</div>}

      <aside className="sidebar">
        <div className="logo">
          <span className="logo-icon">🧠</span>
          <span className="logo-text">TicketMind <span>AI</span></span>
        </div>
        <AgentRoster agents={agents} />
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="tabs">
            {TABS.map(t => (
              <button key={t.id} className={tab === t.id ? 'tab active' : 'tab'} onClick={() => setTab(t.id)}>
                {t.icon} {t.label}
                {t.count > 0 && <span className="badge">{t.count}</span>}
              </button>
            ))}
          </div>
          <div className="topbar-right">
            <span className="live-indicator">● LIVE</span>
          </div>
        </header>

        <div className="content">
          {tab === 'triage' && (
            <div className="triage-layout">
              <TicketForm onResult={handleResult} />
              {result
                ? <TriageResult result={result} onResolve={handleResolve} />
                : <div className="placeholder">
                    <div className="placeholder-icon">🎯</div>
                    <p>Submit a ticket to see the AI triage result here.</p>
                    <p className="placeholder-sub">TicketMind will analyze, score, and route it instantly.</p>
                  </div>
              }
            </div>
          )}
          {tab === 'bulk'      && <BulkTriage onResults={handleBulkResults} />}
          {tab === 'history'   && <TicketHistory tickets={tickets} onSelect={t => { setResult(t); setTab('triage'); }} />}
          {tab === 'analytics' && <Analytics analytics={analytics} tickets={tickets} />}
        </div>
      </main>
    </div>
  );
}
