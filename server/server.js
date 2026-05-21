import cors from 'cors';
import express from 'express';
import morgan from 'morgan';
import path from 'path';
import { env, isSupabaseConfigured } from './config/env.js';
import { attachUser } from './middleware/auth.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import ordersRoutes from './routes/ordersRoutes.js';
import productsRoutes from './routes/productsRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));
app.use(attachUser);
app.use(express.static(env.clientDir));

app.get('/api/health', (_req, res) => {
  res.json({
    name: 'ElectroMart API',
    status: 'ok',
    supabase: isSupabaseConfigured ? 'connected' : 'demo-mode'
  });
});

app.use('/api/products', productsRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/orders', ordersRoutes);

app.use('/pages/:page', (_req, res, next) => {
  next();
});

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }

  const filePath =
    req.path === '/'
      ? path.join(env.clientDir, 'index.html')
      : path.join(env.clientDir, req.path);

  return res.sendFile(filePath, (error) => {
    if (error) {
      res.sendFile(path.join(env.clientDir, 'index.html'));
    }
  });
});

app.use((err, _req, res, _next) => {
  res.status(500).json({
    message: err.message || 'Unexpected server error.'
  });
});

app.listen(env.port, () => {
  console.log(`ElectroMart running on http://localhost:${env.port}`);
  console.log(
    `Data source: ${isSupabaseConfigured ? 'Supabase configured' : 'Demo mode with seeded catalog'}`
  );
});
