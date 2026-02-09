import { Router } from 'express';
import { register, login, refreshToken, logout, getCurrentUser } from '../controllers/auth.controller';
import { validateBody } from '../middleware/validation.middleware';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { registerSchema, loginSchema, refreshTokenSchema } from '../validators/auth.validator';
import { UserRole } from '../types';

const router = Router();

// POST /api/auth/register - Admin-only user creation
router.post('/register', authenticate, authorize(UserRole.ADMIN, UserRole.SUPER_ADMIN), validateBody(registerSchema), register);

// POST /api/auth/login - User login
router.post('/login', validateBody(loginSchema), login);

// POST /api/auth/refresh - Refresh token
router.post('/refresh', validateBody(refreshTokenSchema), refreshToken);

// POST /api/auth/logout - User logout
router.post('/logout', authenticate, logout);

// GET /api/auth/me - Get current user profile
router.get('/me', authenticate, getCurrentUser);

export default router;
