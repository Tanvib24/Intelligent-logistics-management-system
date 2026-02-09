/**
 * useUserRole Hook
 * 
 * Provides role-based access control information for the current user
 */

import { useMemo } from 'react';
import { authService } from '../services/auth.service';

export interface UserRoleInfo {
  role: string;
  canCreateShipments: boolean;
  canViewAllShipments: boolean;
  canEditShipments: boolean;
  canDeleteShipments: boolean;
  msmeId: string | null;
  userId: string;
}

export const useUserRole = (): UserRoleInfo => {
  const user = authService.getCurrentUser();

  return useMemo(() => {
    if (!user) {
      return {
        role: 'Guest',
        canCreateShipments: false,
        canViewAllShipments: false,
        canEditShipments: false,
        canDeleteShipments: false,
        msmeId: null,
        userId: ''
      };
    }

    const role = user.role || 'Guest';

    return {
      role,
      // Super Admin and MSME Buyer cannot create shipments
      canCreateShipments: ['Admin', 'MSME_Seller'].includes(role),
      // Only Super Admin can view all shipments
      canViewAllShipments: role === 'Super_Admin',
      // Admin and MSME Seller can edit their MSME's shipments
      canEditShipments: ['Admin', 'MSME_Seller'].includes(role),
      // Only Admin can delete shipments
      canDeleteShipments: role === 'Admin',
      // MSME ID for filtering
      msmeId: user.msmeId || null,
      userId: user.id?.toString() || ''
    };
  }, [user]);
};

/**
 * Filter shipments based on user role
 */
export const filterShipmentsByRole = <T extends { msmeId?: string; buyerMsmeId?: string }>(
  shipments: T[],
  userRole: UserRoleInfo
): T[] => {
  // Super Admin sees all shipments
  if (userRole.canViewAllShipments) {
    return shipments;
  }

  // Admin and MSME Seller see shipments belonging to their MSME
  if (userRole.role === 'Admin' || userRole.role === 'MSME_Seller') {
    return shipments.filter(s => s.msmeId === userRole.msmeId);
  }

  // MSME Buyer sees shipments destined to them
  if (userRole.role === 'MSME_Buyer') {
    return shipments.filter(s => s.buyerMsmeId === userRole.msmeId);
  }

  // Default: no shipments
  return [];
};
