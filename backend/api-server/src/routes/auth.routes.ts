import { Router } from 'express';
import { 
  register, 
  login, 
  loginAdmin,
  loginSeller,
  loginBuyer,
  loginDriver,
  refreshToken, 
  logout, 
  getCurrentUser,
  forgotPassword,
  updatePassword,
} from '../controllers/auth.controller';
import { validateBody } from '../middleware/validation.middleware';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { registerSchema, loginSchema, refreshTokenSchema } from '../validators/auth.validator';
import { UserRole } from '../types';

const router = Router();

// POST /api/auth/register - Public user registration
router.post('/register', validateBody(registerSchema), register);

// POST /api/auth/login - General login (any role)
router.post('/login', validateBody(loginSchema), login);

// POST /api/auth/login/admin - Admin-specific login
router.post('/login/admin', validateBody(loginSchema), loginAdmin);

// POST /api/auth/login/seller - Seller-specific login
router.post('/login/seller', validateBody(loginSchema), loginSeller);

// POST /api/auth/login/buyer - Buyer-specific login
router.post('/login/buyer', validateBody(loginSchema), loginBuyer);

// POST /api/auth/login/driver - Driver-specific login
router.post('/login/driver', validateBody(loginSchema), loginDriver);

// POST /api/auth/refresh - Refresh token
router.post('/refresh', refreshToken);

// POST /api/auth/logout - User logout
router.post('/logout', logout);

// GET /api/auth/me - Get current user profile
router.get('/me', getCurrentUser);

// POST /api/auth/forgot-password - Send password reset email
router.post('/forgot-password', forgotPassword);

// POST /api/auth/update-password - Update password
router.post('/update-password', updatePassword);

export default router;
