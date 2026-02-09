import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.routes';
import dashboardRoutes from './routes/dashboard.routes';
import shipmentsRoutes from './routes/shipments.routes';
import driversRoutes from './routes/drivers.routes';
import vehiclesRoutes from './routes/vehicles.routes';
import warehousesRoutes from './routes/warehouses.routes';
import geofencesRoutes from './routes/geofences.routes';
import trackingRoutes from './routes/tracking.routes';
import analyticsRoutes from './routes/analytics.routes';
import alertsRoutes from './routes/alerts.routes';
import routesRoutes from './routes/routes.routes';
import { errorResponse } from './utils/response';

const app: Application = express();

// Security middleware
app.use(helmet());

// CORS configuration - allow multiple origins for development
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'https://9891-103-177-237-130.ngrok-free.app',
  process.env.CORS_ORIGIN
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Global rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  message: 'Too many requests from this IP, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api', limiter);

// Login-specific rate limiting (stricter)
const loginLimiter = rateLimit({
  windowMs: 60000, // 1 minute
  max: parseInt(process.env.LOGIN_RATE_LIMIT_MAX || '5'),
  message: 'Too many login attempts, please try again later',
  skipSuccessfulRequests: true,
});

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/shipments', shipmentsRoutes);
app.use('/api/drivers', driversRoutes);
app.use('/api/vehicles', vehiclesRoutes);
app.use('/api/warehouses', warehousesRoutes);
app.use('/api/geofences', geofencesRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/routes', routesRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
  errorResponse(res, 'NOT_FOUND', 'Endpoint not found', 404);
});

// Global error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled error:', err);
  errorResponse(res, 'INTERNAL_ERROR', 'An unexpected error occurred', 500);
});

export default app;
