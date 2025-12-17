import { useAuth } from '@/contexts/UnifiedAuthContext';

export interface RolePermissions {
  canAccessDashboard: boolean;
  canAccessReports: boolean;
  canAccessOrders: boolean;
  canAccessInvoicing: boolean;
  canAccessCustomers: boolean;
  canAccessItems: boolean;
  canAccessTeam: boolean;
  canAccessSettings: boolean;
  canAccessManageProperty: boolean;
  canAccessMyProperties: boolean;
}

export function useRoleAccess(): RolePermissions {
  const { profile, brand } = useAuth();
  
  // Calculate permissions based on profile role
  if (!profile || !profile.brand_id) {
    return {
      canAccessDashboard: false,
      canAccessReports: false,
      canAccessOrders: false,
      canAccessInvoicing: false,
      canAccessCustomers: false,
      canAccessItems: false,
      canAccessTeam: false,
      canAccessSettings: false,
      canAccessManageProperty: false,
      canAccessMyProperties: false,
    };
  }

  const role = profile.role;
  const isOwner = role === 'owner';
  const isAdmin = role === 'admin';
  const isManager = role === 'manager';

  return {
    canAccessDashboard: true,
    canAccessReports: isOwner || isAdmin || isManager,
    canAccessOrders: true,
    canAccessInvoicing: isOwner || isAdmin || isManager,
    canAccessCustomers: true,
    canAccessItems: true,
    canAccessTeam: isOwner || isAdmin,
    canAccessSettings: isOwner || isAdmin,
    // Allow property pages for all authenticated roles with a brand
    canAccessManageProperty: true,
    canAccessMyProperties: true,
  };
}

export function useCanAccess(page: keyof RolePermissions): boolean {
  const permissions = useRoleAccess();
  return permissions[page];
} 