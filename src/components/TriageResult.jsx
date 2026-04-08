import { useState } from 'react';
import { suggestReply, resolveTicket } from '../api';

const LEVEL_COLOR = { CRITICAL: '#ef4444', HIGH: '#f97316', MEDIUM: '#eab308', LOW: '#22c55e' };

export default function TriageResult({ result, onResolve }) {
  const [reply, setReply]         = useState('');
  const [loadingReply, setLoadingReply] = useState(false);
  const [resolved, setResolved]   = useState(result?.status === 'resolved');

  if (!result) return null;

  const levelColor = LEVEL_COLOR[result.priority_level] || '#94a3b8';

  const handleSuggestReply = async () => {
    setLoadingReply(true);
    try {
      const { data } = await suggestReply(result);
      setReply(data.reply);
    } catch {}
    setLoadingReply(false);
  };

  const handleResolve = async () => {
    try {
      await resolveTicket(result.ticket_id);
      setResolved(true);
      onResolve && onResolve(result.ticket_id);
    } catch {}
  };

  return (
    <div className="triage-result">
      {/* Header */}
      <div className="result-header" style={{ borderLeftColor: levelColor }}>
        <div>
          <span className="ticket-id">{result.ticket_id}</span>
          {result.customer_name && <span className="customer-name"> — {result.customer_name}</span>}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {resolved
            ? <span className="resolved-badge">✅ Resolved</span>
            : <button className="btn-resolve" onClick={handleResolve}>Mark Resolved</button>
          }
          <span className="priority-badge" style={{ background: levelColor }}>
            {result.priority_level} · {result.priority_score}/100
          </span>
        </div>
      </div>

      {/* Escalation Banner */}
      {result.escalation_required && (
        <div className="escalation-banner">
          🚨 <strong>Escalation Required</strong> — {result.escalation_reason}
        </div>
      )}

      {/* Routing Card */}
      <div className="routing-card">
        <h3>Routing Decision</h3>
        <div className="card-grid">
          <Row label="Assigned To"  value={`${result.recommended_agent_name} — ${result.recommended_team}`} />
          <Row label="Sentiment"    value={result.sentiment} />
          <Row label="Product Area" value={result.product_area} />
          <Row label="Repeat Issue" value={result.repeat_issue ? '⚠️ Yes' : 'No'} />
          <Row label="ETA"          value={result.estimated_resolution_time} />
          <Row label="Effort"       value={result.effort_level} />
          <Row label="Confidence"   value={`${result.confidence}${result.confidence_reason ? ' — ' + result.confidence_reason : ''}`} />
          <Row label="Customer Tier" value={result.customer_tier} />
        </div>
        <div className="routing-reason">
          <strong>Routing Reason:</strong> {result.routing_reason}
        </div>

        {/* Suggested First Response */}
        {result.suggested_first_response && (
          <div className="first-response">
            <strong>Suggested First Response:</strong>
            <blockquote>"{result.suggested_first_response}"</blockquote>
          </div>
        )}
      </div>

      {/* Score Breakdown */}
      <div className="score-breakdown">
        <h3>Score Breakdown</h3>
        <div className="score-bars">
          <ScoreBar label="Sentiment"       score={result.score_breakdown?.sentiment_score}       max={30} color="#6366f1" />
          <ScoreBar label="Business Impact" score={result.score_breakdown?.business_impact_score}  max={25} color="#06b6d4" />
          <ScoreBar label="Customer Tier"   score={result.score_breakdown?.customer_tier_score}    max={20} color="#8b5cf6" />
          <ScoreBar label="SLA Proximity"   score={result.score_breakdown?.sla_score}              max={15} color="#eab308" />
          <ScoreBar label="Repeat Penalty"  score={result.score_breakdown?.repeat_penalty}         max={10} color="#f97316" />
        </div>
      </div>

      {/* AI Reply Generator */}
      <div className="ai-reply-section">
        <div className="ai-reply-header">
          <h3>AI Reply Generator</h3>
          <button className="btn-ai" onClick={handleSuggestReply} disabled={loadingReply}>
            {loadingReply ? '✨ Generating...' : '✨ Generate Full Reply'}
          </button>
        </div>
        {reply && (
          <div className="ai-reply-box">
            <pre>{reply}</pre>
            <button className="btn-copy" onClick={() => navigator.clipboard.writeText(reply)}>Copy</button>
          </div>
        )}
      </div>

      {/* Urgency Indicators */}
      {result.urgency_indicators?.length > 0 && (
        <div className="urgency-section">
          <h3>Urgency Signals</h3>
          <div className="urgency-tags">
            {result.urgency_indicators.map((u, i) => (
              <span key={i} className="urgency-tag">⚡ {u}</span>
            ))}
          </div>
        </div>
      )}

      {/* Raw JSON */}
      <details className="raw-json">
        <summary>View Raw JSON</summary>
        <pre>{JSON.stringify(result, null, 2)}</pre>
      </details>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="card-row">
      <span className="card-label">{label}</span>
      <span className="card-value">{value}</span>
    </div>
  );
}

function ScoreBar({ label, score = 0, max, color }) {
  const pct = Math.min((score / max) * 100, 100);
  return (
    <div className="score-bar-row">
      <span className="score-label">{label}</span>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="score-val">{score}/{max}</span>
    </div>
  );
}
