import { Request, Response } from 'express';
import { authService, UserRole } from '../services/auth.service';
import {
  successResponse,
  unauthorizedError,
  notFoundError,
  internalError,
  errorResponse,
} from '../utils/response';
import { AuthRequest } from '../types';

// Register endpoint
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name, role = 'msme_owner' } = req.body;
    
    // Map frontend role to database role
    const roleMapping: { [key: string]: UserRole } = {
      'msme_owner': UserRole.MSME_SELLER,
      'msme_seller': UserRole.MSME_SELLER,
      'msme_buyer': UserRole.MSME_BUYER,
      'driver': UserRole.DRIVER,
      'admin': UserRole.ADMIN,
    };
    const userRole = roleMapping[role.toLowerCase()] || UserRole.MSME_SELLER;
    
    // Register user with Supabase Auth
    const result = await authService.register({
      email,
      password,
      name,
      role: userRole,
    });
    
    // Return response
    successResponse(res, {
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.profile.name,
        role: result.profile.role,
      },
      session: {
        access_token: result.session?.access_token,
        refresh_token: result.session?.refresh_token,
        expires_at: result.session?.expires_at,
      },
    }, [], 201);
  } catch (error: any) {
    console.error('Register error:', error);
    
    if (error.message.includes('already registered')) {
      errorResponse(res, 'USER_EXISTS', 'User with this email already exists', 409);
    } else {
      internalError(res, error.message || 'An error occurred during registration');
    }
  }
};

// Login endpoint (general)
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    
    // Login with Supabase Auth
    const result = await authService.login(email, password);
    
    successResponse(res, {
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.profile.name,
        role: result.profile.role,
      },
      session: {
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token,
        expires_at: result.session.expires_at,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    unauthorizedError(res, error.message || 'Invalid credentials');
  }
};

// Admin login endpoint
export const loginAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    
    const result = await authService.loginAdmin(email, password);
    
    successResponse(res, {
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.profile.name,
        role: result.profile.role,
      },
      session: {
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token,
        expires_at: result.session.expires_at,
      },
    });
  } catch (error: any) {
    console.error('Admin login error:', error);
    unauthorizedError(res, error.message || 'Invalid admin credentials');
  }
};

// Seller login endpoint
export const loginSeller = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    
    const result = await authService.loginSeller(email, password);
    
    successResponse(res, {
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.profile.name,
        role: result.profile.role,
      },
      session: {
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token,
        expires_at: result.session.expires_at,
      },
    });
  } catch (error: any) {
    console.error('Seller login error:', error);
    unauthorizedError(res, error.message || 'Invalid seller credentials');
  }
};

// Buyer login endpoint
export const loginBuyer = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    
    const result = await authService.loginBuyer(email, password);
    
    successResponse(res, {
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.profile.name,
        role: result.profile.role,
      },
      session: {
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token,
        expires_at: result.session.expires_at,
      },
    });
  } catch (error: any) {
    console.error('Buyer login error:', error);
    unauthorizedError(res, error.message || 'Invalid buyer credentials');
  }
};

// Driver login endpoint
export const loginDriver = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    
    const result = await authService.loginDriver(email, password);
    
    successResponse(res, {
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.profile.name,
        role: result.profile.role,
      },
      session: {
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token,
        expires_at: result.session.expires_at,
      },
    });
  } catch (error: any) {
    console.error('Driver login error:', error);
    unauthorizedError(res, error.message || 'Invalid driver credentials');
  }
};

// Refresh token endpoint
export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  try {
    const { refresh_token } = req.body;
    
    const result = await authService.refreshToken(refresh_token);
    
    successResponse(res, {
      session: {
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token,
        expires_at: result.session.expires_at,
      },
    });
  } catch (error: any) {
    unauthorizedError(res, error.message || 'Invalid or expired token');
  }
};

// Logout endpoint
export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    await authService.logout();
    
    successResponse(res, {
      message: 'Successfully logged out',
    });
  } catch (error: any) {
    console.error('Logout error:', error);
    internalError(res, error.message || 'An error occurred during logout');
  }
};

// Get current user profile
export const getCurrentUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      unauthorizedError(res, 'Authentication required');
      return;
    }
    
    const accessToken = authHeader.substring(7);
    const result = await authService.getCurrentUser(accessToken);
    
    successResponse(res, {
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.profile.name,
        role: result.profile.role,
      },
      profile: result.profile,
    });
  } catch (error: any) {
    console.error('Get current user error:', error);
    unauthorizedError(res, error.message || 'Invalid or expired token');
  }
};

// Send password reset email
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    
    await authService.sendPasswordResetEmail(email);
    
    successResponse(res, {
      message: 'Password reset email sent',
    });
  } catch (error: any) {
    console.error('Forgot password error:', error);
    // Don't reveal if email exists or not for security
    successResponse(res, {
      message: 'If the email exists, a password reset link has been sent',
    });
  }
};

// Update password
export const updatePassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const { new_password } = req.body;
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      unauthorizedError(res, 'Authentication required');
      return;
    }
    
    const accessToken = authHeader.substring(7);
    const result = await authService.getCurrentUser(accessToken);
    
    await authService.updatePassword(result.user.id, new_password);
    
    successResponse(res, {
      message: 'Password updated successfully',
    });
  } catch (error: any) {
    console.error('Update password error:', error);
    internalError(res, error.message || 'An error occurred while updating password');
  }
};
