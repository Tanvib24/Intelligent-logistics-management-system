import { Request, Response } from 'express';
import { query } from '../config/database';
import { comparePassword, hashPassword, generateToken, verifyToken } from '../utils/auth';
import {
  successResponse,
  unauthorizedError,
  notFoundError,
  internalError,
  errorResponse,
} from '../utils/response';
import { AuthRequest, User, JWTPayload } from '../types';

// Register endpoint
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name, role = 'msme_owner' } = req.body;
    
    // Check if user already exists
    const existingUser = await query(
      'SELECT user_id FROM core.users WHERE email = $1',
      [email]
    );
    
    if (existingUser.rows.length > 0) {
      errorResponse(res, 'USER_EXISTS', 'User with this email already exists', 409);
      return;
    }
    
    // Hash password
    const passwordHash = await hashPassword(password);
    
    // Map frontend role to database role
    const roleMapping: { [key: string]: string } = {
      'msme_owner': 'MSME_Seller',
      'driver': 'Driver',
      'admin': 'Admin'
    };
    const dbRole = roleMapping[role] || 'MSME_Seller';
    
    // Insert new user with UUID generation
    const result = await query(
      `INSERT INTO core.users (user_id, email, password_hash, name, role, is_active, created_at, updated_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING user_id, email, name, role, created_at`,
      [email, passwordHash, name, dbRole]
    );
    
    const user = result.rows[0];
    
    // Generate JWT token
    const tokenPayload: JWTPayload = {
      userId: user.user_id,
      email: user.email,
      role: user.role,
    };
    
    const token = generateToken(tokenPayload);
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(); // 8 hours
    
    // Return response
    successResponse(res, {
      token,
      user: {
        userId: user.user_id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      expiresAt,
    }, [], 201);
  } catch (error) {
    console.error('Register error:', error);
    internalError(res, 'An error occurred during registration');
  }
};

// Login endpoint
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    
    // Query user with optimized single query
    const result = await query(
      `SELECT user_id, email, password_hash, name, role, msme_id, driver_id, is_active
       FROM core.users
       WHERE email = $1`,
      [email]
    );
    
    if (result.rows.length === 0) {
      unauthorizedError(res, 'Email or password is incorrect');
      return;
    }
    
    const user = result.rows[0];
    
    // Check if account is active
    if (!user.is_active) {
      unauthorizedError(res, 'Account is inactive');
      return;
    }
    
    // Verify password
    const isPasswordValid = await comparePassword(password, user.password_hash);
    
    if (!isPasswordValid) {
      unauthorizedError(res, 'Email or password is incorrect');
      return;
    }
    
    // Update last login timestamp (fire and forget for performance)
    query(
      'UPDATE core.users SET last_login_at = CURRENT_TIMESTAMP WHERE user_id = $1',
      [user.user_id]
    ).catch(err => console.error('Failed to update last login:', err));
    
    // Generate JWT token
    const tokenPayload: JWTPayload = {
      userId: user.user_id,
      email: user.email,
      role: user.role,
      ...(user.msme_id && { msmeId: user.msme_id }),
      ...(user.driver_id && { driverId: user.driver_id }),
    };
    
    const token = generateToken(tokenPayload);
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(); // 8 hours
    
    // Return response
    successResponse(res, {
      token,
      user: {
        userId: user.user_id,
        email: user.email,
        name: user.name,
        role: user.role,
        ...(user.msme_id && { msmeId: user.msme_id }),
        ...(user.driver_id && { driverId: user.driver_id }),
      },
      expiresAt,
    });
  } catch (error) {
    console.error('Login error:', error);
    internalError(res, 'An error occurred during login');
  }
};

// Refresh token endpoint
export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token } = req.body;
    
    // Verify existing token
    const payload = verifyToken(token);
    
    // Generate new token with same payload
    const newToken = generateToken({
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
      ...(payload.msmeId && { msmeId: payload.msmeId }),
      ...(payload.driverId && { driverId: payload.driverId }),
    });
    
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
    
    successResponse(res, {
      token: newToken,
      expiresAt,
    });
  } catch (error) {
    unauthorizedError(res, 'Invalid or expired token');
  }
};

// Logout endpoint (client-side token removal, server-side blacklist optional)
export const logout = async (req: Request, res: Response): Promise<void> => {
  // In a production system, you would add the token to a blacklist (Redis)
  // For now, we just return success and let client remove the token
  successResponse(res, {
    message: 'Successfully logged out',
  });
};

// Get current user profile
export const getCurrentUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.userId;
    
    if (!userId) {
      unauthorizedError(res, 'Authentication required');
      return;
    }
    
    // Query user profile with optimized single query
    const result = await query(
      `SELECT user_id, email, name, role, msme_id, driver_id, created_at, last_login_at
       FROM core.users
       WHERE user_id = $1`,
      [userId]
    );
    
    if (result.rows.length === 0) {
      notFoundError(res, 'User not found');
      return;
    }
    
    const user = result.rows[0];
    
    successResponse(res, {
      userId: user.user_id,
      email: user.email,
      name: user.name,
      role: user.role,
      ...(user.msme_id && { msmeId: user.msme_id }),
      ...(user.driver_id && { driverId: user.driver_id }),
      createdAt: user.created_at,
      lastLoginAt: user.last_login_at,
    });
  } catch (error) {
    console.error('Get current user error:', error);
    internalError(res, 'An error occurred while fetching user profile');
  }
};
