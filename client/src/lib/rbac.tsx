import { useQuery } from "@tanstack/react-query";
import { useMemo, createContext, useContext } from "react";
import { User } from "@shared/schema";
import {
  Permission,
  Role,
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  getUserPermissions,
  getDefaultUserRoles,
  getHighestRole,
  isAdminRole,
  PERMISSIONS,
  ROLES,
  type RoleArray,
  type PermissionArray,
} from "@shared/rbac";

// Extended user type with RBAC information
export interface RBACUser extends Omit<User, 'roles'> {
  roles?: RoleArray;
  permissions?: PermissionArray;
}

// RBAC Context type
export interface RBACContextType {
  user: RBACUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  roles: RoleArray;
  permissions: PermissionArray;
  hasPermission: (permission: Permission) => boolean;
  hasAnyPermission: (permissions: Permission[]) => boolean;
  hasAllPermissions: (permissions: Permission[]) => boolean;
  hasRole: (role: Role) => boolean;
  hasAnyRole: (roles: Role[]) => boolean;
  isAdmin: boolean;
  highestRole: Role | null;
}

// RBAC Context
const RBACContext = createContext<RBACContextType | undefined>(undefined);

/**
 * Core RBAC hook that provides user authentication and permission information
 */
export function useRBAC(): RBACContextType {
  const { data: user, isLoading } = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60000, // 1 minute
    refetchInterval: false,
  });

  // Calculate roles and permissions
  const { roles, permissions, isAuthenticated } = useMemo(() => {
    if (!user) {
      return {
        roles: [] as RoleArray,
        permissions: [] as PermissionArray,
        isAuthenticated: false,
      };
    }

    // Type guard for user roles validation
    const isValidRoleArray = (roles: unknown): roles is RoleArray => {
      return Array.isArray(roles) && roles.every((role): role is Role => 
        typeof role === 'string' && Object.values(ROLES).includes(role as Role)
      );
    };

    // Get user roles with proper type checking
    const userRoles: RoleArray = isValidRoleArray(user.roles)
      ? user.roles
      : getDefaultUserRoles(user.isAdmin || false);

    // Calculate permissions from roles with error handling
    let userPermissions: PermissionArray;
    try {
      userPermissions = getUserPermissions(userRoles);
    } catch (error) {
      console.warn('Failed to calculate user permissions:', error);
      userPermissions = [] as PermissionArray;
    }

    return {
      roles: userRoles,
      permissions: userPermissions,
      isAuthenticated: true,
    };
  }, [user]);

  // Permission checking functions with null checks and validation
  const permissionCheckers = useMemo(() => ({
    hasPermission: (permission: Permission): boolean => {
      if (!permission || !roles || roles.length === 0) return false;
      try {
        return hasPermission(roles, permission);
      } catch (error) {
        console.warn('Permission check failed:', error);
        return false;
      }
    },
    
    hasAnyPermission: (requiredPermissions: Permission[]): boolean => {
      if (!requiredPermissions || !Array.isArray(requiredPermissions) || requiredPermissions.length === 0) return false;
      if (!roles || roles.length === 0) return false;
      try {
        return hasAnyPermission(roles, requiredPermissions);
      } catch (error) {
        console.warn('Any permission check failed:', error);
        return false;
      }
    },
    
    hasAllPermissions: (requiredPermissions: Permission[]): boolean => {
      if (!requiredPermissions || !Array.isArray(requiredPermissions) || requiredPermissions.length === 0) return false;
      if (!roles || roles.length === 0) return false;
      try {
        return hasAllPermissions(roles, requiredPermissions);
      } catch (error) {
        console.warn('All permissions check failed:', error);
        return false;
      }
    },
    
    hasRole: (role: Role): boolean => {
      if (!role || !roles || roles.length === 0) return false;
      return roles.includes(role);
    },
    
    hasAnyRole: (requiredRoles: Role[]): boolean => {
      if (!requiredRoles || !Array.isArray(requiredRoles) || requiredRoles.length === 0) return false;
      if (!roles || roles.length === 0) return false;
      return requiredRoles.some(role => roles.includes(role));
    },
  }), [roles]);

  // Admin and role information with safety checks
  const adminInfo = useMemo(() => {
    if (!roles || roles.length === 0) {
      return {
        isAdmin: false,
        highestRole: null as Role | null,
      };
    }

    try {
      const isAdminUser = roles.some(role => isAdminRole(role)) || hasPermission(roles, PERMISSIONS.ALL);
      const highest = getHighestRole(roles);
      
      return {
        isAdmin: isAdminUser,
        highestRole: highest,
      };
    } catch (error) {
      console.warn('Admin info calculation failed:', error);
      return {
        isAdmin: false,
        highestRole: null as Role | null,
      };
    }
  }, [roles]);

  return {
    user: user ? { ...user, roles, permissions } : null,
    isLoading,
    isAuthenticated,
    roles,
    permissions,
    ...permissionCheckers,
    ...adminInfo,
  };
}

/**
 * Backward compatibility hook that mimics the original useAuth behavior
 */
export function useAuth() {
  const { user, isLoading, isAuthenticated, isAdmin } = useRBAC();
  
  return {
    user: user ? { ...user, isAdmin } : null,
    isLoading,
    isAuthenticated,
  };
}

/**
 * Hook to check if user has a specific permission
 */
export function usePermission(permission: Permission): boolean {
  const { hasPermission } = useRBAC();
  return hasPermission(permission);
}

/**
 * Hook to check if user has any of the specified permissions
 */
export function useAnyPermission(permissions: Permission[]): boolean {
  const { hasAnyPermission } = useRBAC();
  return hasAnyPermission(permissions);
}

/**
 * Hook to check if user has all of the specified permissions
 */
export function useAllPermissions(permissions: Permission[]): boolean {
  const { hasAllPermissions } = useRBAC();
  return hasAllPermissions(permissions);
}

/**
 * Hook to check if user has a specific role
 */
export function useRole(role: Role): boolean {
  const { hasRole } = useRBAC();
  return hasRole(role);
}

/**
 * Hook to check if user has any of the specified roles
 */
export function useAnyRole(roles: Role[]): boolean {
  const { hasAnyRole } = useRBAC();
  return hasAnyRole(roles);
}

/**
 * Hook to check if user is admin (has admin role or all permissions)
 */
export function useIsAdmin(): boolean {
  const { isAdmin } = useRBAC();
  return isAdmin;
}

/**
 * Hook to get user's highest privilege role
 */
export function useHighestRole(): Role | null {
  const { highestRole } = useRBAC();
  return highestRole;
}

/**
 * Hook to get all user permissions
 */
export function useUserPermissions(): PermissionArray {
  const { permissions } = useRBAC();
  return permissions;
}

/**
 * Hook to get all user roles
 */
export function useUserRoles(): RoleArray {
  const { roles } = useRBAC();
  return roles;
}

// Component prop types
interface PermissionGuardProps {
  permission: Permission;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requireAuth?: boolean;
}

interface AnyPermissionGuardProps {
  permissions: Permission[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requireAuth?: boolean;
}

interface AllPermissionsGuardProps {
  permissions: Permission[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requireAuth?: boolean;
}

interface RoleGuardProps {
  role: Role;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requireAuth?: boolean;
}

interface AnyRoleGuardProps {
  roles: Role[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requireAuth?: boolean;
}

interface AdminGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requireAuth?: boolean;
}

/**
 * Component that renders children only if user has the required permission
 */
export function PermissionGuard({ 
  permission, 
  children, 
  fallback = null,
  requireAuth = true 
}: PermissionGuardProps) {
  const { hasPermission, isAuthenticated, isLoading } = useRBAC();

  if (isLoading) {
    return null; // or loading spinner
  }

  if (requireAuth && !isAuthenticated) {
    return <>{fallback}</>;
  }

  if (!hasPermission(permission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Component that renders children only if user has any of the required permissions
 */
export function AnyPermissionGuard({ 
  permissions, 
  children, 
  fallback = null,
  requireAuth = true 
}: AnyPermissionGuardProps) {
  const { hasAnyPermission, isAuthenticated, isLoading } = useRBAC();

  if (isLoading) {
    return null;
  }

  if (requireAuth && !isAuthenticated) {
    return <>{fallback}</>;
  }

  if (!hasAnyPermission(permissions)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Component that renders children only if user has all of the required permissions
 */
export function AllPermissionsGuard({ 
  permissions, 
  children, 
  fallback = null,
  requireAuth = true 
}: AllPermissionsGuardProps) {
  const { hasAllPermissions, isAuthenticated, isLoading } = useRBAC();

  if (isLoading) {
    return null;
  }

  if (requireAuth && !isAuthenticated) {
    return <>{fallback}</>;
  }

  if (!hasAllPermissions(permissions)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Component that renders children only if user has the required role
 */
export function RoleGuard({ 
  role, 
  children, 
  fallback = null,
  requireAuth = true 
}: RoleGuardProps) {
  const { hasRole, isAuthenticated, isLoading } = useRBAC();

  if (isLoading) {
    return null;
  }

  if (requireAuth && !isAuthenticated) {
    return <>{fallback}</>;
  }

  if (!hasRole(role)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Component that renders children only if user has any of the required roles
 */
export function AnyRoleGuard({ 
  roles, 
  children, 
  fallback = null,
  requireAuth = true 
}: AnyRoleGuardProps) {
  const { hasAnyRole, isAuthenticated, isLoading } = useRBAC();

  if (isLoading) {
    return null;
  }

  if (requireAuth && !isAuthenticated) {
    return <>{fallback}</>;
  }

  if (!hasAnyRole(roles)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Component that renders children only if user is admin
 */
export function AdminGuard({ 
  children, 
  fallback = null,
  requireAuth = true 
}: AdminGuardProps) {
  const { isAdmin, isAuthenticated, isLoading } = useRBAC();

  if (isLoading) {
    return null;
  }

  if (requireAuth && !isAuthenticated) {
    return <>{fallback}</>;
  }

  if (!isAdmin) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * HOC to wrap a component with permission checking
 */
export function withPermission<P extends object>(
  Component: React.ComponentType<P>,
  permission: Permission,
  fallback?: React.ReactNode
) {
  return function WrappedComponent(props: P) {
    return (
      <PermissionGuard permission={permission} fallback={fallback}>
        <Component {...props} />
      </PermissionGuard>
    );
  };
}

/**
 * HOC to wrap a component with role checking
 */
export function withRole<P extends object>(
  Component: React.ComponentType<P>,
  role: Role,
  fallback?: React.ReactNode
) {
  return function WrappedComponent(props: P) {
    return (
      <RoleGuard role={role} fallback={fallback}>
        <Component {...props} />
      </RoleGuard>
    );
  };
}

/**
 * HOC to wrap a component with admin checking
 */
export function withAdmin<P extends object>(
  Component: React.ComponentType<P>,
  fallback?: React.ReactNode
) {
  return function WrappedComponent(props: P) {
    return (
      <AdminGuard fallback={fallback}>
        <Component {...props} />
      </AdminGuard>
    );
  };
}

// Common permission groups for UI components
export const UI_PERMISSIONS = {
  // Product management UI
  CAN_MANAGE_PRODUCTS: [
    PERMISSIONS.PRODUCT_CREATE,
    PERMISSIONS.PRODUCT_UPDATE,
    PERMISSIONS.PRODUCT_DELETE,
  ],
  CAN_VIEW_PRODUCTS: [PERMISSIONS.PRODUCT_READ],
  
  // Brand management UI
  CAN_MANAGE_BRANDS: [
    PERMISSIONS.BRAND_CREATE,
    PERMISSIONS.BRAND_UPDATE,
    PERMISSIONS.BRAND_DELETE,
  ],
  CAN_VIEW_BRANDS: [PERMISSIONS.BRAND_READ],
  
  // Campaign management UI
  CAN_MANAGE_CAMPAIGNS: [
    PERMISSIONS.CAMPAIGN_CREATE,
    PERMISSIONS.CAMPAIGN_UPDATE,
    PERMISSIONS.CAMPAIGN_DELETE,
    PERMISSIONS.CAMPAIGN_MANAGE,
  ],
  CAN_VIEW_CAMPAIGNS: [PERMISSIONS.CAMPAIGN_READ],
  CAN_ASSIGN_CAMPAIGNS: [PERMISSIONS.CAMPAIGN_ASSIGN],
  
  // User management UI
  CAN_MANAGE_USERS: [
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_UPDATE,
    PERMISSIONS.USER_BAN,
    PERMISSIONS.USER_ROLE_CHANGE,
  ],
  CAN_VIEW_USERS: [PERMISSIONS.USER_READ],
  
  // Reports UI
  CAN_VIEW_REPORTS: [PERMISSIONS.REPORT_VIEW],
  CAN_EXPORT_REPORTS: [PERMISSIONS.REPORT_EXPORT],
  
  // QR Code UI
  CAN_MANAGE_QR_CODES: [
    PERMISSIONS.QR_GENERATE,
    PERMISSIONS.QR_MANAGE,
  ],
  CAN_VIEW_QR_CODES: [PERMISSIONS.QR_READ],
  
  // Assignment management UI
  CAN_MANAGE_ASSIGNMENTS: [
    PERMISSIONS.ASSIGNMENT_CREATE,
    PERMISSIONS.ASSIGNMENT_UPDATE,
    PERMISSIONS.ASSIGNMENT_SHIP,
  ],
  CAN_VIEW_ASSIGNMENTS: [PERMISSIONS.ASSIGNMENT_READ],
} as const;

// Utility functions for common UI patterns
export const RBACUtils = {
  /**
   * Check if user can access admin routes
   */
  canAccessAdmin: (rbac: RBACContextType): boolean => rbac.isAdmin,
  
  /**
   * Check if user can manage content (products, brands, campaigns)
   */
  canManageContent: (rbac: RBACContextType): boolean => 
    rbac.hasAnyPermission([
      PERMISSIONS.PRODUCT_CREATE,
      PERMISSIONS.BRAND_CREATE,
      PERMISSIONS.CAMPAIGN_CREATE,
    ]),
  
  /**
   * Check if user can handle customer service tasks
   */
  canHandleCS: (rbac: RBACContextType): boolean => 
    rbac.hasAnyPermission([
      PERMISSIONS.USER_READ,
      PERMISSIONS.ASSIGNMENT_UPDATE,
      PERMISSIONS.ASSIGNMENT_SHIP,
    ]),
  
  /**
   * Get navigation items based on user permissions
   */
  getNavItems: (rbac: RBACContextType) => {
    const items = [];
    
    if (rbac.hasPermission(PERMISSIONS.CAMPAIGN_READ)) {
      items.push({ name: 'Campaigns', path: '/campaigns' });
    }
    
    if (rbac.hasPermission(PERMISSIONS.PRODUCT_READ)) {
      items.push({ name: 'Products', path: '/admin/products' });
    }
    
    if (rbac.hasPermission(PERMISSIONS.BRAND_READ)) {
      items.push({ name: 'Brands', path: '/admin/brands' });
    }
    
    if (rbac.hasPermission(PERMISSIONS.USER_READ)) {
      items.push({ name: 'Users', path: '/admin/users' });
    }
    
    if (rbac.hasPermission(PERMISSIONS.ASSIGNMENT_READ)) {
      items.push({ name: 'Assignments', path: '/admin/assignments' });
    }
    
    if (rbac.hasPermission(PERMISSIONS.REPORT_VIEW)) {
      items.push({ name: 'Reports', path: '/admin/reports' });
    }
    
    if (rbac.hasPermission(PERMISSIONS.QR_READ)) {
      items.push({ name: 'QR Codes', path: '/admin/qr-codes' });
    }
    
    return items;
  },
} as const;