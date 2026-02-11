/**
 * Authentication Service - Supabase Auth Edition
 * 
 * Handles role-based authentication using Supabase Auth
 * Different authentication flows for each role:
 * - Admin: Full access
 * - MSME_Seller: Seller operations
 * - MSME_Buyer: Buyer operations  
 * - Driver: Driver operations
 */

import { supabase, supabaseAdmin } from '../config/supabase';
import { db } from './database.service';

export enum UserRole {
  SUPER_ADMIN = 'Super_Admin',
  ADMIN = 'Admin',
  MSME_SELLER = 'MSME_Seller',
  MSME_BUYER = 'MSME_Buyer',
  DRIVER = 'Driver',
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  metadata?: any;
}

export interface LoginResponse {
  user: any;
  session: any;
  profile: any;
}

export const authService = {
  /**
   * Register a new user with Supabase Auth
   * Creates both auth user and profile in users table
   */
  async register(data: RegisterData): Promise<LoginResponse> {
    const { email, password, name, role, metadata } = data;

    // Step 1: Create auth user in Supabase Auth using public signup
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          role,
          ...metadata,
        },
      },
    });

    if (authError) {
      throw new Error(`Registration failed: ${authError.message}`);
    }

    if (!authData.user) {
      throw new Error('User creation failed');
    }

    // Step 2: Create user profile in users table
    try {
      const profile = await db.users.create({
        user_id: authData.user.id,
        email,
        name,
        role,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        ...metadata,
      });

      return {
        user: authData.user,
        session: authData.session,
        profile,
      };
    } catch (dbError: any) {
      // If profile creation fails, user is still created in Supabase Auth
      // We should handle this gracefully
      console.error('Profile creation failed:', dbError);
      
      // Try to get the profile if it already exists
      try {
        const existingProfile = await db.users.findById(authData.user.id);
        if (existingProfile) {
          return {
            user: authData.user,
            session: authData.session,
            profile: existingProfile,
          };
        }
      } catch (e) {
        // Ignore
      }
      
      throw new Error(`Profile creation failed: ${dbError.message}`);
    }
  },

  /**
   * Login with email and password
   * Returns user, session, and profile
   */
  async login(email: string, password: string): Promise<LoginResponse> {
    // Step 1: Authenticate with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      throw new Error(`Login failed: ${authError.message}`);
    }

    if (!authData.user || !authData.session) {
      throw new Error('Login failed: No user or session returned');
    }

    // Step 2: Get user profile from database
    const profile = await db.users.findById(authData.user.id);

    if (!profile) {
      throw new Error('User profile not found');
    }

    // Step 3: Check if user is active
    if (!profile.is_active) {
      throw new Error('Account is inactive');
    }

    // Step 4: Update last login
    await db.users.update(authData.user.id, {
      last_login_at: new Date().toISOString(),
    }).catch(err => console.error('Failed to update last login:', err));

    return {
      user: authData.user,
      session: authData.session,
      profile,
    };
  },

  /**
   * Login with role validation
   * Ensures user has the required role
   */
  async loginWithRole(email: string, password: string, requiredRole: UserRole): Promise<LoginResponse> {
    const result = await this.login(email, password);

    if (result.profile.role !== requiredRole) {
      // Logout the user
      await supabase.auth.signOut();
      throw new Error(`Access denied: This login is for ${requiredRole} only`);
    }

    return result;
  },

  /**
   * Admin login - validates admin role
   */
  async loginAdmin(email: string, password: string): Promise<LoginResponse> {
    return this.loginWithRole(email, password, UserRole.ADMIN);
  },

  /**
   * MSME Seller login
   */
  async loginSeller(email: string, password: string): Promise<LoginResponse> {
    return this.loginWithRole(email, password, UserRole.MSME_SELLER);
  },

  /**
   * MSME Buyer login
   */
  async loginBuyer(email: string, password: string): Promise<LoginResponse> {
    return this.loginWithRole(email, password, UserRole.MSME_BUYER);
  },

  /**
   * Driver login
   */
  async loginDriver(email: string, password: string): Promise<LoginResponse> {
    return this.loginWithRole(email, password, UserRole.DRIVER);
  },

  /**
   * Logout current user
   */
  async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(`Logout failed: ${error.message}`);
    }
  },

  /**
   * Get current user from session
   */
  async getCurrentUser(accessToken: string): Promise<any> {
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);

    if (error || !user) {
      throw new Error('Invalid or expired token');
    }

    // Get full profile from database
    const profile = await db.users.findById(user.id);

    return {
      user,
      profile,
    };
  },

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<any> {
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error) {
      throw new Error(`Token refresh failed: ${error.message}`);
    }

    return data;
  },

  /**
   * Update user password
   */
  async updatePassword(userId: string, newPassword: string): Promise<void> {
    const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      password: newPassword,
    });

    if (error) {
      throw new Error(`Password update failed: ${error.message}`);
    }
  },

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.FRONTEND_URL || 'http://localhost:5174'}/reset-password`,
    });

    if (error) {
      throw new Error(`Password reset failed: ${error.message}`);
    }
  },

  /**
   * Verify user has required role
   */
  async verifyRole(userId: string, requiredRole: UserRole): Promise<boolean> {
    const profile = await db.users.findById(userId);
    return profile?.role === requiredRole;
  },

  /**
   * Check if user has any of the required roles
   */
  async hasAnyRole(userId: string, roles: UserRole[]): Promise<boolean> {
    const profile = await db.users.findById(userId);
    return profile ? roles.includes(profile.role) : false;
  },
};

export default authService;
