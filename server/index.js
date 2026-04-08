import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import Groq from 'groq-sdk';
import { SYSTEM_PROMPT } from './prompt.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// In-memory stores
const tickets = [];
const agents = [
  { id: 'A01', name: 'Priya S.',  team: 'Billing',     expertise: ['refunds','invoices','payments','SLA-breach'], load: 3, maxLoad: 5, status: 'AVAILABLE', eta: '45 min', avgResolutionTime: 45, totalResolved: 127 },
  { id: 'A02', name: 'Rahul M.',  team: 'Technical',   expertise: ['API','integrations','bugs','outages'],         load: 1, maxLoad: 5, status: 'AVAILABLE', eta: '2.5 hr', avgResolutionTime: 150, totalResolved: 89 },
  { id: 'A03', name: 'Sofia K.',  team: 'Onboarding',  expertise: ['setup','configuration','getting-started'],     load: 5, maxLoad: 5, status: 'BUSY',      eta: '1 hr', avgResolutionTime: 60, totalResolved: 203 },
  { id: 'A04', name: 'James T.',  team: 'Escalations', expertise: ['legal','churn-risk','exec-complaints'],        load: 2, maxLoad: 3, status: 'AVAILABLE', eta: '3 hr', avgResolutionTime: 180, totalResolved: 34 },
  { id: 'A05', name: 'Nadia R.',  team: 'General',     expertise: ['account','password','general-queries'],        load: 2, maxLoad: 5, status: 'AVAILABLE', eta: '30 min', avgResolutionTime: 30, totalResolved: 312 },
  { id: 'MGR', name: 'Deepa V.',  team: 'Manager',     expertise: ['escalations','SLA-critical','VIP'],            load: 0, maxLoad: 3, status: 'ON-CALL',   eta: '—', avgResolutionTime: 120, totalResolved: 45 },
];

const analytics = {
  totalTickets: 0,
  avgResponseTime: 0,
  criticalCount: 0,
  highCount: 0,
  mediumCount: 0,
  lowCount: 0,
  escalationRate: 0,
  sentimentBreakdown: { Angry: 0, Frustrated: 0, Confused: 0, Urgent: 0, Neutral: 0, Satisfied: 0 },
  productAreaBreakdown: {},
  avgPriorityScore: 0,
};

// WebSocket-like simulation for real-time updates
let sseClients = [];

app.get('/api/agents', (req, res) => {
  res.json(agents);
});

app.get('/api/tickets', (req, res) => {
  res.json(tickets);
});

app.get('/api/analytics', (req, res) => {
  res.json(analytics);
});

// Server-Sent Events for real-time updates
app.get('/api/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  
  sseClients.push(res);
  
  req.on('close', () => {
    sseClients = sseClients.filter(client => client !== res);
  });
});

function broadcastUpdate(type, data) {
  sseClients.forEach(client => {
    client.write(`data: ${JSON.stringify({ type, data })}\n\n`);
  });
}

app.post('/api/triage', async (req, res) => {
  const { ticket_id, customer_name, customer_tier, account_age, past_tickets, sla_deadline, content } = req.body;

  if (!content) return res.status(400).json({ error: 'Ticket content is required' });

  const userMessage = `
Ticket ID     : ${ticket_id || 'TKT-' + Date.now()}
Customer Name : ${customer_name || 'Unknown'}
Customer Tier : ${customer_tier || 'Free'}
Account Age   : ${account_age || 'N/A'}
Past Tickets  : ${past_tickets || '0'}
SLA Deadline  : ${sla_deadline || 'N/A'}

Ticket Content:
"${content}"

Perform full triage, scoring, and routing. Return ONLY the JSON object.
  `;

  try {
    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user',   content: userMessage },
      ],
      temperature: 0.2,
      response_format: { type: 'json_object' },
    });

    const result = JSON.parse(completion.choices[0].message.content);
    result.ticket_id = ticket_id || result.ticket_id || 'TKT-' + Date.now();
    result.customer_name = customer_name;
    result.submitted_at = new Date().toISOString();
    result.status = 'open';
    result.aiConfidence = result.confidence;

    // Update agent load
    const agent = agents.find(a => a.id === result.recommended_agent_id);
    if (agent && agent.status === 'AVAILABLE' && agent.load < agent.maxLoad) {
      agent.load++;
      if (agent.load >= agent.maxLoad) agent.status = 'BUSY';
    }

    // Update analytics
    analytics.totalTickets++;
    analytics[result.priority_level.toLowerCase() + 'Count']++;
    analytics.sentimentBreakdown[result.sentiment] = (analytics.sentimentBreakdown[result.sentiment] || 0) + 1;
    analytics.productAreaBreakdown[result.product_area] = (analytics.productAreaBreakdown[result.product_area] || 0) + 1;
    analytics.avgPriorityScore = ((analytics.avgPriorityScore * (analytics.totalTickets - 1)) + result.priority_score) / analytics.totalTickets;
    if (result.escalation_required) analytics.escalationRate = ((analytics.escalationRate * (analytics.totalTickets - 1)) + 1) / analytics.totalTickets;

    tickets.unshift(result);

    // Broadcast real-time update
    broadcastUpdate('new_ticket', result);
    broadcastUpdate('agents_update', agents);
    broadcastUpdate('analytics_update', analytics);

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// AI-powered suggested reply
app.post('/api/suggest-reply', async (req, res) => {
  const { ticket } = req.body;
  
  try {
    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: 'You are a professional customer support agent. Generate a warm, empathetic, and solution-focused reply to the customer ticket. Keep it concise (2-3 paragraphs).' },
        { role: 'user', content: `Customer Issue: ${ticket.summary}\n\nSentiment: ${ticket.sentiment}\n\nPriority: ${ticket.priority_level}\n\nGenerate a professional reply.` }
      ],
      temperature: 0.7,
      max_tokens: 300,
    });

    res.json({ reply: completion.choices[0].message.content });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bulk triage from CSV/JSON
app.post('/api/bulk-triage', async (req, res) => {
  const { tickets: bulkTickets } = req.body;
  
  if (!Array.isArray(bulkTickets) || bulkTickets.length === 0) {
    return res.status(400).json({ error: 'Invalid bulk tickets data' });
  }

  const results = [];
  
  for (const ticket of bulkTickets.slice(0, 10)) { // Limit to 10 for demo
    try {
      const userMessage = `
Ticket ID     : ${ticket.ticket_id || 'TKT-' + Date.now()}
Customer Name : ${ticket.customer_name || 'Unknown'}
Customer Tier : ${ticket.customer_tier || 'Free'}
Account Age   : ${ticket.account_age || 'N/A'}
Past Tickets  : ${ticket.past_tickets || '0'}
SLA Deadline  : ${ticket.sla_deadline || 'N/A'}

Ticket Content:
"${ticket.content}"

Perform full triage, scoring, and routing. Return ONLY the JSON object.
      `;

      const completion = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user',   content: userMessage },
        ],
        temperature: 0.2,
        response_format: { type: 'json_object' },
      });

      const result = JSON.parse(completion.choices[0].message.content);
      result.submitted_at = new Date().toISOString();
      results.push(result);
    } catch (err) {
      results.push({ error: err.message, ticket_id: ticket.ticket_id });
    }
  }

  res.json({ processed: results.length, results });
});

// Resolve ticket
app.patch('/api/tickets/:id/resolve', (req, res) => {
  const ticket = tickets.find(t => t.ticket_id === req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

  ticket.status = 'resolved';
  ticket.resolved_at = new Date().toISOString();

  // Update agent load
  const agent = agents.find(a => a.id === ticket.recommended_agent_id);
  if (agent && agent.load > 0) {
    agent.load--;
    agent.totalResolved++;
    if (agent.status === 'BUSY' && agent.load < agent.maxLoad) agent.status = 'AVAILABLE';
  }

  broadcastUpdate('ticket_resolved', ticket);
  broadcastUpdate('agents_update', agents);

  res.json(ticket);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🧠 TicketMind AI server running on port ${PORT}`));
