const path = require('path');
const express = require('express');
const helmet = require('helmet');
const healthRouter = require('./routes/health');
const authRouter = require('./routes/auth');
const productsRouter = require('./routes/products');
const inventoryRouter = require('./routes/inventory');
const ordersRouter = require('./routes/orders');
const adminRouter = require('./routes/admin');

const app = express();
const clientDirectory = path.resolve(__dirname, '../../client/public');

app.use(helmet());
app.use(express.json({ limit: '1mb' }));

app.use(
  '/vendor/angular',
  express.static(path.dirname(require.resolve('angular')))
);
app.use('/api/v1/health', healthRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/products', productsRouter);
app.use('/api/v1/inventory', inventoryRouter);
app.use('/api/v1/orders', ordersRouter);
app.use('api/v1/admin', adminRouter);
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});
app.use(express.static(clientDirectory));

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) {
    return next(error);
  }

  res.status(503).json({ error: 'The service is temporarily unavailable.' });
});

module.exports = app;
