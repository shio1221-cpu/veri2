import { z } from "zod";

// Permission constants - granular permissions for each feature
export const PERMISSIONS = {
  // Product management permissions
  PRODUCT_CREATE: 'product:create',
  PRODUCT_READ: 'product:read', 
  PRODUCT_UPDATE: 'product:update',
  PRODUCT_DELETE: 'product:delete',
  
  // Brand management permissions
  BRAND_CREATE: 'brand:create',
  BRAND_READ: 'brand:read',
  BRAND_UPDATE: 'brand:update', 
  BRAND_DELETE: 'brand:delete',
  
  // Campaign management permissions
  CAMPAIGN_CREATE: 'campaign:create',
  CAMPAIGN_READ: 'campaign:read',
  CAMPAIGN_UPDATE: 'campaign:update',
  CAMPAIGN_DELETE: 'campaign:delete',
  CAMPAIGN_ASSIGN: 'campaign:assign',
  CAMPAIGN_MANAGE: 'campaign:manage',
  
  // User management permissions
  USER_READ: 'user:read',
  USER_UPDATE: 'user:update',
  USER_BAN: 'user:ban',
  USER_ROLE_CHANGE: 'user:role_change',
  USER_DELETE: 'user:delete',
  
  // Campaign assignment permissions
  ASSIGNMENT_CREATE: 'assignment:create',
  ASSIGNMENT_READ: 'assignment:read',
  ASSIGNMENT_UPDATE: 'assignment:update',
  ASSIGNMENT_DELETE: 'assignment:delete',
  ASSIGNMENT_SHIP: 'assignment:ship',
  
  // Review management permissions
  REVIEW_READ: 'review:read',
  REVIEW_MODERATE: 'review:moderate',
  REVIEW_DELETE: 'review:delete',
  
  // QR Code management permissions
  QR_GENERATE: 'qr:generate',
  QR_MANAGE: 'qr:manage',
  QR_READ: 'qr:read',
  QR_DELETE: 'qr:delete',
  
  // Reporting permissions
  REPORT_VIEW: 'report:view',
  REPORT_EXPORT: 'report:export',
  REPORT_ANALYTICS: 'report:analytics',
  
  // Community management permissions
  COMMUNITY_READ: 'community:read',
  COMMUNITY_MODERATE: 'community:moderate',
  COMMUNITY_DELETE: 'community:delete',
  
  // Admin-only permissions
  ADMIN_MANAGE: 'admin:manage',
  SYSTEM_CONFIG: 'system:config',
  
  // Special wildcard permission
  ALL: '*',
} as const;

export type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS];

// Role definitions with their associated permissions
export const ROLES = {
  ADMIN: 'admin',
  CONTENT_MANAGER: 'content_manager', 
  CS_MANAGER: 'cs_manager',
  MARKETING_MANAGER: 'marketing_manager',
  CREW: 'crew',
} as const;

export type Role = typeof ROLES[keyof typeof ROLES];

// Role-Permission mappings
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  // Admin has all permissions
  [ROLES.ADMIN]: [PERMISSIONS.ALL],
  
  // Content Manager handles products, brands, campaigns, and content
  [ROLES.CONTENT_MANAGER]: [
    // Product permissions
    PERMISSIONS.PRODUCT_CREATE,
    PERMISSIONS.PRODUCT_READ,
    PERMISSIONS.PRODUCT_UPDATE,
    PERMISSIONS.PRODUCT_DELETE,
    
    // Brand permissions
    PERMISSIONS.BRAND_CREATE,
    PERMISSIONS.BRAND_READ,
    PERMISSIONS.BRAND_UPDATE,
    PERMISSIONS.BRAND_DELETE,
    
    // Campaign permissions
    PERMISSIONS.CAMPAIGN_CREATE,
    PERMISSIONS.CAMPAIGN_READ,
    PERMISSIONS.CAMPAIGN_UPDATE,
    PERMISSIONS.CAMPAIGN_DELETE,
    PERMISSIONS.CAMPAIGN_MANAGE,
    
    // Assignment permissions
    PERMISSIONS.ASSIGNMENT_READ,
    PERMISSIONS.ASSIGNMENT_UPDATE,
    
    // Review permissions
    PERMISSIONS.REVIEW_READ,
    PERMISSIONS.REVIEW_MODERATE,
    
    // Community permissions
    PERMISSIONS.COMMUNITY_READ,
    PERMISSIONS.COMMUNITY_MODERATE,
    
    // QR Code permissions
    PERMISSIONS.QR_GENERATE,
    PERMISSIONS.QR_MANAGE,
    PERMISSIONS.QR_READ,
    
    // Reporting permissions
    PERMISSIONS.REPORT_VIEW,
    PERMISSIONS.REPORT_EXPORT,
  ],
  
  // CS Manager handles customer service, user management, assignments
  [ROLES.CS_MANAGER]: [
    // User management permissions
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_UPDATE,
    PERMISSIONS.USER_BAN,
    
    // Campaign assignment permissions
    PERMISSIONS.ASSIGNMENT_READ,
    PERMISSIONS.ASSIGNMENT_UPDATE,
    PERMISSIONS.ASSIGNMENT_SHIP,
    
    // Campaign read permissions
    PERMISSIONS.CAMPAIGN_READ,
    PERMISSIONS.CAMPAIGN_ASSIGN,
    
    // Review permissions
    PERMISSIONS.REVIEW_READ,
    PERMISSIONS.REVIEW_MODERATE,
    
    // Community permissions
    PERMISSIONS.COMMUNITY_READ,
    PERMISSIONS.COMMUNITY_MODERATE,
    PERMISSIONS.COMMUNITY_DELETE,
    
    // QR Code permissions
    PERMISSIONS.QR_READ,
    
    // Reporting permissions
    PERMISSIONS.REPORT_VIEW,
  ],
  
  // Marketing Manager handles campaigns and reports
  [ROLES.MARKETING_MANAGER]: [
    // Campaign permissions
    PERMISSIONS.CAMPAIGN_CREATE,
    PERMISSIONS.CAMPAIGN_READ,
    PERMISSIONS.CAMPAIGN_UPDATE,
    PERMISSIONS.CAMPAIGN_ASSIGN,
    PERMISSIONS.CAMPAIGN_MANAGE,
    
    // Assignment permissions (for marketing metrics)
    PERMISSIONS.ASSIGNMENT_READ,
    
    // Product/Brand read permissions
    PERMISSIONS.PRODUCT_READ,
    PERMISSIONS.BRAND_READ,
    
    // Review permissions
    PERMISSIONS.REVIEW_READ,
    
    // Community permissions
    PERMISSIONS.COMMUNITY_READ,
    
    // QR Code permissions
    PERMISSIONS.QR_GENERATE,
    PERMISSIONS.QR_MANAGE,
    PERMISSIONS.QR_READ,
    
    // Reporting permissions
    PERMISSIONS.REPORT_VIEW,
    PERMISSIONS.REPORT_EXPORT,
    PERMISSIONS.REPORT_ANALYTICS,
  ],
  
  // Crew (regular users) have minimal permissions
  [ROLES.CREW]: [
    PERMISSIONS.CAMPAIGN_READ,
    PERMISSIONS.COMMUNITY_READ,
  ],
};

// Utility functions for permission checking
export function hasPermission(userRoles: Role[], requiredPermission: Permission): boolean {
  if (!userRoles || userRoles.length === 0) {
    return false;
  }
  
  // Check if any user role has the required permission
  return userRoles.some(role => {
    const rolePermissions = ROLE_PERMISSIONS[role] || [];
    
    // Admin wildcard check
    if (rolePermissions.includes(PERMISSIONS.ALL)) {
      return true;
    }
    
    // Direct permission check
    if (rolePermissions.includes(requiredPermission)) {
      return true;
    }
    
    // Wildcard permission check (e.g., 'product:*' includes 'product:create')
    const [resource] = requiredPermission.split(':');
    const wildcardPermission = `${resource}:*` as Permission;
    return rolePermissions.includes(wildcardPermission);
  });
}

export function hasAnyPermission(userRoles: Role[], requiredPermissions: Permission[]): boolean {
  return requiredPermissions.some(permission => hasPermission(userRoles, permission));
}

export function hasAllPermissions(userRoles: Role[], requiredPermissions: Permission[]): boolean {
  return requiredPermissions.every(permission => hasPermission(userRoles, permission));
}

export function getUserPermissions(userRoles: Role[]): Permission[] {
  if (!userRoles || userRoles.length === 0) {
    return [];
  }
  
  const allPermissions = new Set<Permission>();
  
  userRoles.forEach(role => {
    const rolePermissions = ROLE_PERMISSIONS[role] || [];
    rolePermissions.forEach(permission => {
      allPermissions.add(permission);
    });
  });
  
  return Array.from(allPermissions);
}

// Backward compatibility helper - maps admin status to roles
export function getDefaultUserRoles(isAdmin: boolean): Role[] {
  return isAdmin ? [ROLES.ADMIN] : [ROLES.CREW];
}

// Check if a role is admin-equivalent (has all permissions)
export function isAdminRole(role: Role): boolean {
  const rolePermissions = ROLE_PERMISSIONS[role] || [];
  return rolePermissions.includes(PERMISSIONS.ALL);
}

// Get the highest privilege role from a list of roles
export function getHighestRole(userRoles: Role[]): Role | null {
  if (!userRoles || userRoles.length === 0) {
    return null;
  }
  
  // Priority order (higher index = higher privilege)
  const rolePriority = [
    ROLES.CREW,
    ROLES.MARKETING_MANAGER,
    ROLES.CS_MANAGER,
    ROLES.CONTENT_MANAGER,
    ROLES.ADMIN,
  ];
  
  let highestRole = null;
  let highestPriority = -1;
  
  userRoles.forEach(role => {
    const priority = rolePriority.indexOf(role);
    if (priority > highestPriority) {
      highestPriority = priority;
      highestRole = role;
    }
  });
  
  return highestRole;
}

// Permission validation schemas
export const roleSchema = z.enum([
  ROLES.ADMIN,
  ROLES.CONTENT_MANAGER,
  ROLES.CS_MANAGER,
  ROLES.MARKETING_MANAGER,
  ROLES.CREW,
]);

export const permissionSchema = z.enum([
  PERMISSIONS.PRODUCT_CREATE,
  PERMISSIONS.PRODUCT_READ,
  PERMISSIONS.PRODUCT_UPDATE,
  PERMISSIONS.PRODUCT_DELETE,
  PERMISSIONS.BRAND_CREATE,
  PERMISSIONS.BRAND_READ,
  PERMISSIONS.BRAND_UPDATE,
  PERMISSIONS.BRAND_DELETE,
  PERMISSIONS.CAMPAIGN_CREATE,
  PERMISSIONS.CAMPAIGN_READ,
  PERMISSIONS.CAMPAIGN_UPDATE,
  PERMISSIONS.CAMPAIGN_DELETE,
  PERMISSIONS.CAMPAIGN_ASSIGN,
  PERMISSIONS.CAMPAIGN_MANAGE,
  PERMISSIONS.USER_READ,
  PERMISSIONS.USER_UPDATE,
  PERMISSIONS.USER_BAN,
  PERMISSIONS.USER_ROLE_CHANGE,
  PERMISSIONS.USER_DELETE,
  PERMISSIONS.ASSIGNMENT_CREATE,
  PERMISSIONS.ASSIGNMENT_READ,
  PERMISSIONS.ASSIGNMENT_UPDATE,
  PERMISSIONS.ASSIGNMENT_DELETE,
  PERMISSIONS.ASSIGNMENT_SHIP,
  PERMISSIONS.REVIEW_READ,
  PERMISSIONS.REVIEW_MODERATE,
  PERMISSIONS.REVIEW_DELETE,
  PERMISSIONS.QR_GENERATE,
  PERMISSIONS.QR_MANAGE,
  PERMISSIONS.QR_READ,
  PERMISSIONS.QR_DELETE,
  PERMISSIONS.REPORT_VIEW,
  PERMISSIONS.REPORT_EXPORT,
  PERMISSIONS.REPORT_ANALYTICS,
  PERMISSIONS.COMMUNITY_READ,
  PERMISSIONS.COMMUNITY_MODERATE,
  PERMISSIONS.COMMUNITY_DELETE,
  PERMISSIONS.ADMIN_MANAGE,
  PERMISSIONS.SYSTEM_CONFIG,
  PERMISSIONS.ALL,
]);

// Type helpers
export type RoleArray = Role[];
export type PermissionArray = Permission[];

// Constants for easy access
export const ALL_ROLES = Object.values(ROLES);
export const ALL_PERMISSIONS = Object.values(PERMISSIONS);