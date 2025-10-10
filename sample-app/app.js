const express = require('express');
const client = require('prom-client');

const app = express();
const PORT = 3001;

// Create a Registry
const register = new client.Registry();

// Add default metrics
client.collectDefaultMetrics({ register });

// Custom metrics
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10]
});

const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});

const activeConnections = new client.Gauge({
  name: 'active_connections',
  help: 'Number of active connections'
});

const businessMetric = new client.Gauge({
  name: 'business_orders_processed_total',
  help: 'Total orders processed'
});

register.registerMetric(httpRequestDuration);
register.registerMetric(httpRequestsTotal);
register.registerMetric(activeConnections);
register.registerMetric(businessMetric);

// Middleware to track requests
app.use((req, res, next) => {
  const start = Date.now();
  activeConnections.inc();

  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route ? req.route.path : req.path;
    
    httpRequestDuration
      .labels(req.method, route, res.statusCode)
      .observe(duration);
    
    httpRequestsTotal
      .labels(req.method, route, res.statusCode)
      .inc();
    
    activeConnections.dec();
  });

  next();
});

// Routes
app.get('/', (req, res) => {
  res.json({ 
    message: 'Hello from Sample App!',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/data', (req, res) => {
  // Simulate some processing
  setTimeout(() => {
    res.json({ 
      data: Array.from({ length: 100 }, (_, i) => ({ id: i, value: Math.random() }))
    });
  }, Math.random() * 100);
});

app.get('/api/slow', (req, res) => {
  // Simulate slow endpoint
  setTimeout(() => {
    res.json({ message: 'This was slow' });
  }, 2000 + Math.random() * 1000);
});

app.get('/api/error', (req, res) => {
  // Simulate errors (20% chance)
  if (Math.random() < 0.2) {
    res.status(500).json({ error: 'Internal server error' });
  } else {
    res.json({ message: 'Success' });
  }
});

app.get('/api/order', (req, res) => {
  // Simulate order processing
  businessMetric.inc();
  res.json({ 
    orderId: Math.floor(Math.random() * 100000),
    status: 'processed'
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy' });
});

// Metrics endpoint
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Sample app listening on port ${PORT}`);
  console.log(`Metrics available at http://localhost:${PORT}/metrics`);
});
