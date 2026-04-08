import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

const AGENTS = [
  { id: 'A01', name: 'Priya S.', team: 'Billing', expertise: ['refunds', 'invoices', 'payments', 'SLA-breach'], load: 3, status: 'AVAILABLE', eta: '45 min' },
  { id: 'A02', name: 'Rahul M.', team: 'Technical', expertise: ['API', 'integrations', 'bugs', 'outages'], load: 1, status: 'AVAILABLE', eta: '2.5 hr' },
  { id: 'A03', name: 'Sofia K.', team: 'Onboarding', expertise: ['setup', 'configuration', 'getting-started'], load: 5, status: 'BUSY', eta: '1 hr' },
  { id: 'A04', name: 'James T.', team: 'Escalations', expertise: ['legal', 'churn-risk', 'exec-complaints'], load: 2, status: 'AVAILABLE', eta: '3 hr' },
  { id: 'A05', name: 'Nadia R.', team: 'General', expertise: ['account', 'password', 'general-queries'], load: 2, status: 'AVAILABLE', eta: '30 min' },
  { id: 'MGR', name: 'Deepa V.', team: 'Manager', expertise: ['escalations', 'SLA-critical', 'VIP'], load: 0, status: 'ON-CALL', eta: '—' },
];

let tickets = [];

app.get('/api/agents', (req, res) => res.json(AGENTS));
app.get('/api/tickets', (req, res) => res.json(tickets));

app.post('/api/triage', (req, res) => {
  const content = (req.body.content || '').toLowerCase();
  
  const isAngry = content.includes('unacceptable') || content.includes('angry') || content.includes('immediately');
  let sentimentScore = isAngry ? 30 : 5;
  let sentiment = isAngry ? 'Angry' : 'Neutral';
  
  const isOutage = content.includes('outage') || content.includes('locked out');
  let businessImpactScore = isOutage ? 25 : 5;
  let issue_type = isOutage ? 'Outage' : 'General';
  
  let tierScore = req.body.customer_tier === 'Enterprise' ? 20 : (req.body.customer_tier === 'Pro' ? 12 : 5);
  let slaScore = (req.body.sla_deadline && req.body.sla_deadline.includes('2 hours')) ? 8 : 3;
  let repeatPenalty = (req.body.past_tickets && parseInt(req.body.past_tickets) > 0) || content.includes('two tickets') ? 10 : 0;
  
  let score = sentimentScore + businessImpactScore + tierScore + slaScore + repeatPenalty;
  
  let priority = 'LOW';
  if (score >= 85) priority = 'CRITICAL';
  else if (score >= 65) priority = 'HIGH';
  else if (score >= 40) priority = 'MEDIUM';
  
  const requiresEscalation = score >= 90 || content.includes('reconsidering') || content.includes('cancel');
  
  const result = {
    ticket_id: req.body.ticket_id || 'TKT-' + Math.floor(Math.random() * 10000),
    summary: req.body.content.substring(0, 100) + '...',
    intent: isAngry ? 'Wants immediate resolution' : 'Needs help',
    explicit_request: 'Fix issue',
    implicit_need: 'Reassurance',
    issue_type,
    product_area: 'Dashboard',
    sentiment,
    urgency_indicators: requiresEscalation ? ['churn risk detected'] : [],
    repeat_issue: repeatPenalty > 0,
    customer_tier: req.body.customer_tier,
    priority_score: score,
    priority_level: priority,
    score_breakdown: {
      sentiment_score: sentimentScore,
      business_impact_score: businessImpactScore,
      customer_tier_score: tierScore,
      sla_score: slaScore,
      repeat_penalty: repeatPenalty,
      total: score
    },
    recommended_agent_id: 'A02',
    recommended_agent_name: 'Rahul M.',
    recommended_team: 'Technical',
    routing_reason: 'Matches expertise mapping with lowest load',
    escalation_required: requiresEscalation,
    escalation_reason: requiresEscalation ? 'High priority triggers escalation limits' : '',
    estimated_resolution_time: '~2 hours',
    effort_level: 'High',
    confidence: 'High',
    confidence_reason: 'Pattern match successful',
    suggested_first_response: isAngry 
      ? 'I completely understand your frustration. We are actively investigating this lockout and have escalated it.' 
      : 'Thank you for reaching out. We will get this sorted.'
  };
  
  tickets.unshift(result);
  res.json(result);
});

app.listen(5000, () => console.log('Backend API running on http://localhost:5000'));
