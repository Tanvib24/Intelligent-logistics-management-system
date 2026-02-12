import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/auth';
import { unauthorizedError, forbiddenError } from '../utils/response';
import { AuthRequest, UserRole } from '../types';
import { supabaseAdmin } from '../config/supabase';
import { pool } from '../config/database';

// Authenticate JWT token (Supabase Auth)
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      unauthorizedError(res, 'Missing or invalid authorization header');
      return;
    }
    
    const token = authHeader.substring(7);
    
    // Verify token with Supabase
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
    
    if (error || !user) {
      unauthorizedError(res, 'Invalid or expired token');
      return;
    }
    
    // Get user profile from database with error handling
    try {
      const result = await pool.query(
        'SELECT id, email, name, role, msme_id FROM public.users WHERE id = $1',
        [user.id]
      );
      
      if (result.rows.length === 0) {
        unauthorizedError(res, 'User profile not found');
        return;
      }
      
      const profile = result.rows[0];
      
      // Attach user to request
      (req as AuthRequest).user = {
        id: profile.id,
        email: profile.email,
        role: profile.role,
        msmeId: profile.msme_id,
      };
      
      next();
    } catch (dbError) {
      console.error('Database connection error:', dbError);
      // If database is unreachable, use Supabase user data as fallback
      console.warn('Using Supabase user data as fallback due to database connection issue');
      
      (req as AuthRequest).user = {
        id: user.id,
        email: user.email || '',
        role: (user.user_metadata?.role || 'MSME_Seller') as UserRole,
        msmeId: user.user_metadata?.msme_id,
      };
      
      next();
    }
  } catch (error) {
    console.error('Authentication error:', error);
    unauthorizedError(res, 'Invalid or expired token');
  }
};

// Authorize based on roles
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthRequest;
    
    if (!authReq.user) {
      unauthorizedError(res, 'Authentication required');
      return;
    }
    
    if (!allowedRoles.includes(authReq.user.role)) {
      forbiddenError(res, 'Insufficient permissions');
      return;
    }
    
    next();
  };
};

// Check if user owns the resource (for MSME_Seller/Buyer)
export const checkMsmeOwnership = (msmeIdParam: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthRequest;
    const user = authReq.user;
    
    if (!user) {
      unauthorizedError(res, 'Authentication required');
      return;
    }
    
    // Super_Admin and Admin can access all resources
    if (user.role === UserRole.SUPER_ADMIN || user.role === UserRole.ADMIN) {
      next();
      return;
    }
    
    // MSME users can only access their own resources
    const requestedMsmeId = req.params[msmeIdParam] || req.body[msmeIdParam];
    
    if (user.msmeId !== requestedMsmeId) {
      forbiddenError(res, 'Cannot access resources of another MSME');
      return;
    }
    
    next();
  };
};

// Check if driver owns the resource
export const checkDriverOwnership = (driverIdParam: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthRequest;
    const user = authReq.user;
    
    if (!user) {
      unauthorizedError(res, 'Authentication required');
      return;
    }
    
    // Admin can access all driver resources
    if (user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN) {
      next();
      return;
    }
    
    // Driver can only access their own resources
    const requestedDriverId = req.params[driverIdParam] || req.body[driverIdParam];
    
    if (user.driverId !== requestedDriverId) {
      forbiddenError(res, 'Cannot access resources of another driver');
      return;
    }
    
    next();
  };
};
