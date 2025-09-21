import type { RequestHandler, Request } from "express";
import { storage } from "./storage";
import {
  Permission,
  Role,
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  getDefaultUserRoles,
  getUserPermissions,
  PERMISSIONS,
  ROLES,
  type RoleArray,
} from "@shared/rbac";
import type { User } from "@shared/schema";

// Extended request interface to include RBAC data
export interface RBACRequest extends Request {
  user?: {
    claims?: {
      sub: string;
      email?: string;
    };
    expires_at?: number;
    access_token?: string;
    refresh_token?: string;
  };
  rbacUser?: User;
  userRoles?: RoleArray;
  userPermissions?: Permission[];
  adminUser?: User; // For backward compatibility
}

/**
 * Get user roles from database
 * Currently maps isAdmin to roles, but can be extended to support role arrays in the future
 */
export async function getUserRoles(userId: string): Promise<RoleArray> {
  try {
    const user = await storage.getUser(userId);
    if (!user) {
      return [];
    }
    
    // Future: Check if user.roles exists and use it
    // For now, use backward compatibility with isAdmin
    if (user.roles && Array.isArray(user.roles)) {
      // If user has explicit roles, use them
      return user.roles as RoleArray;
    }
    
    // Backward compatibility: map isAdmin to roles
    return getDefaultUserRoles(user.isAdmin || false);
  } catch (error) {
    console.error(`Error fetching user roles for ${userId}:`, error);
    return [];
  }
}

/**
 * Get user permissions based on their roles
 */
export async function getUserPermissionsForUser(userId: string): Promise<Permission[]> {
  const roles = await getUserRoles(userId);
  return getUserPermissions(roles);
}

/**
 * Check if a user has a specific permission
 */
export async function userHasPermission(userId: string, permission: Permission): Promise<boolean> {
  const roles = await getUserRoles(userId);
  return hasPermission(roles, permission);
}

/**
 * Check if a user has any of the specified permissions
 */
export async function userHasAnyPermission(userId: string, permissions: Permission[]): Promise<boolean> {
  const roles = await getUserRoles(userId);
  return hasAnyPermission(roles, permissions);
}

/**
 * Check if a user has all of the specified permissions
 */
export async function userHasAllPermissions(userId: string, permissions: Permission[]): Promise<boolean> {
  const roles = await getUserRoles(userId);
  return hasAllPermissions(roles, permissions);
}

/**
 * Middleware to ensure user is authenticated and load RBAC data
 */
export const loadUserRBAC: RequestHandler = async (req: RBACRequest, res, next) => {
  try {
    // Check authentication first
    if (!req.user?.claims?.sub) {
      return res.status(401).json({ 
        message: "Authentication required",
        error: "NOT_AUTHENTICATED" 
      });
    }

    const userId = req.user.claims.sub;
    
    // Get user from database
    let user = await storage.getUser(userId);
    
    // If user not found by Firebase UID, try to find by email (similar to /api/auth/user logic)
    if (!user) {
      const existingUserByEmail = await storage.getUserByEmail(req.user.claims.email || '');
      
      if (existingUserByEmail) {
        console.log('🔧 [RBAC] 기존 이메일 사용자 발견 - Firebase UID 매핑:', {
          existingUserId: existingUserByEmail.id,
          firebaseUserId: userId,
          email: req.user.claims.email
        });
        user = existingUserByEmail;
      } else {
        return res.status(401).json({ 
          message: "User not found",
          error: "USER_NOT_FOUND" 
        });
      }
    }

    // Check if user is banned
    if (user.isBanned) {
      return res.status(403).json({ 
        message: "Account suspended. Please contact support.",
        error: "ACCOUNT_SUSPENDED" 
      });
    }

    // Load user roles and permissions using actual user ID from database
    const actualUserId = user.id;
    const userRoles = await getUserRoles(actualUserId);
    const userPermissions = getUserPermissions(userRoles);

    // Attach to request for later use
    req.rbacUser = user;
    req.userRoles = userRoles;
    req.userPermissions = userPermissions;

    next();
  } catch (error) {
    console.error("RBAC middleware error:", error);
    res.status(500).json({ 
      message: "Authorization check failed",
      error: "AUTHORIZATION_ERROR" 
    });
  }
};

/**
 * Middleware generator to require a specific permission
 */
export function requirePermission(permission: Permission): RequestHandler {
  return async (req: RBACRequest, res, next) => {
    try {
      // Ensure RBAC data is loaded
      if (!req.userRoles || !req.rbacUser) {
        return res.status(500).json({
          message: "RBAC middleware not loaded. Ensure loadUserRBAC is called first.",
          error: "RBAC_NOT_LOADED"
        });
      }

      // Check permission
      const hasRequiredPermission = hasPermission(req.userRoles, permission);
      
      if (!hasRequiredPermission) {
        const userId = req.rbacUser.id;
        const userEmail = req.rbacUser.email || 'unknown';
        console.warn(`User ${userId} (${userEmail}) attempted to access endpoint requiring '${permission}' permission: ${req.method} ${req.path}`);
        
        return res.status(403).json({ 
          message: "You do not have permission to perform this action.",
          error: "INSUFFICIENT_PERMISSIONS",
          required_permission: permission,
          user_permissions: req.userPermissions || []
        });
      }

      next();
    } catch (error) {
      console.error("Permission check error:", error);
      res.status(500).json({ 
        message: "Permission check failed",
        error: "PERMISSION_CHECK_ERROR" 
      });
    }
  };
}

/**
 * Middleware generator to require any of the specified permissions
 */
export function requireAnyPermission(permissions: Permission[]): RequestHandler {
  return async (req: RBACRequest, res, next) => {
    try {
      // Ensure RBAC data is loaded
      if (!req.userRoles || !req.rbacUser) {
        return res.status(500).json({
          message: "RBAC middleware not loaded. Ensure loadUserRBAC is called first.",
          error: "RBAC_NOT_LOADED"
        });
      }

      // Check if user has any of the required permissions
      const hasRequiredPermission = hasAnyPermission(req.userRoles, permissions);
      
      if (!hasRequiredPermission) {
        const userId = req.rbacUser.id;
        const userEmail = req.rbacUser.email || 'unknown';
        console.warn(`User ${userId} (${userEmail}) attempted to access endpoint requiring any of [${permissions.join(', ')}] permissions: ${req.method} ${req.path}`);
        
        return res.status(403).json({ 
          message: "You do not have permission to perform this action.",
          error: "INSUFFICIENT_PERMISSIONS",
          required_permissions: permissions,
          user_permissions: req.userPermissions || []
        });
      }

      next();
    } catch (error) {
      console.error("Permission check error:", error);
      res.status(500).json({ 
        message: "Permission check failed",
        error: "PERMISSION_CHECK_ERROR" 
      });
    }
  };
}

/**
 * Middleware generator to require all of the specified permissions
 */
export function requireAllPermissions(permissions: Permission[]): RequestHandler {
  return async (req: RBACRequest, res, next) => {
    try {
      // Ensure RBAC data is loaded
      if (!req.userRoles || !req.rbacUser) {
        return res.status(500).json({
          message: "RBAC middleware not loaded. Ensure loadUserRBAC is called first.",
          error: "RBAC_NOT_LOADED"
        });
      }

      // Check if user has all required permissions
      const hasRequiredPermissions = hasAllPermissions(req.userRoles, permissions);
      
      if (!hasRequiredPermissions) {
        const userId = req.rbacUser.id;
        const userEmail = req.rbacUser.email || 'unknown';
        console.warn(`User ${userId} (${userEmail}) attempted to access endpoint requiring all of [${permissions.join(', ')}] permissions: ${req.method} ${req.path}`);
        
        return res.status(403).json({ 
          message: "You do not have permission to perform this action.",
          error: "INSUFFICIENT_PERMISSIONS",
          required_permissions: permissions,
          user_permissions: req.userPermissions || []
        });
      }

      next();
    } catch (error) {
      console.error("Permission check error:", error);
      res.status(500).json({ 
        message: "Permission check failed",
        error: "PERMISSION_CHECK_ERROR" 
      });
    }
  };
}

/**
 * Convenience middleware to require admin permissions
 * Equivalent to requirePermission(PERMISSIONS.ALL)
 */
export const requireAdmin = requirePermission(PERMISSIONS.ALL);

/**
 * Backward compatibility middleware that mimics the old isAdmin behavior
 * This allows existing code to work without changes while we migrate
 */
export const isAdminCompat: RequestHandler = async (req: RBACRequest, res, next) => {
  try {
    // First load RBAC data
    await new Promise<void>((resolve, reject) => {
      loadUserRBAC(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Check if user has admin permissions (equivalent to old isAdmin check)
    const hasAdminPermission = hasPermission(req.userRoles || [], PERMISSIONS.ALL);
    
    if (!hasAdminPermission) {
      const userId = req.rbacUser?.id;
      const userEmail = req.rbacUser?.email || 'unknown';
      console.warn(`Non-admin user ${userId} (${userEmail}) attempted to access admin endpoint: ${req.method} ${req.path}`);
      
      return res.status(403).json({ 
        message: "Admin access required. You do not have permission to perform this action.",
        error: "INSUFFICIENT_PRIVILEGES"
      });
    }

    // For backward compatibility, also set req.adminUser
    req.adminUser = req.rbacUser;
    next();
  } catch (error) {
    console.error("Admin compatibility check error:", error);
    res.status(500).json({ 
      message: "Authorization check failed",
      error: "AUTHORIZATION_ERROR" 
    });
  }
};

/**
 * Utility function to check if a request has a specific permission
 * Useful for conditional logic within route handlers
 */
export function requestHasPermission(req: RBACRequest, permission: Permission): boolean {
  if (!req.userRoles) {
    return false;
  }
  return hasPermission(req.userRoles, permission);
}

/**
 * Utility function to get all permissions for the current request user
 */
export function getRequestUserPermissions(req: RBACRequest): Permission[] {
  return req.userPermissions || [];
}

/**
 * Utility function to get all roles for the current request user
 */
export function getRequestUserRoles(req: RBACRequest): RoleArray {
  return req.userRoles || [];
}

/**
 * Development helper to list all available permissions
 */
export function getAllAvailablePermissions(): Permission[] {
  return Object.values(PERMISSIONS);
}

/**
 * Development helper to list all available roles
 */
export function getAllAvailableRoles(): Role[] {
  return Object.values(ROLES);
}

// Export commonly used permission combinations for convenience
export const PERMISSION_GROUPS = {
  // Product management
  PRODUCT_FULL: [
    PERMISSIONS.PRODUCT_CREATE,
    PERMISSIONS.PRODUCT_READ,
    PERMISSIONS.PRODUCT_UPDATE,
    PERMISSIONS.PRODUCT_DELETE,
  ],
  PRODUCT_READ_WRITE: [
    PERMISSIONS.PRODUCT_CREATE,
    PERMISSIONS.PRODUCT_READ,
    PERMISSIONS.PRODUCT_UPDATE,
  ],
  
  // Brand management
  BRAND_FULL: [
    PERMISSIONS.BRAND_CREATE,
    PERMISSIONS.BRAND_READ,
    PERMISSIONS.BRAND_UPDATE,
    PERMISSIONS.BRAND_DELETE,
  ],
  BRAND_READ_WRITE: [
    PERMISSIONS.BRAND_CREATE,
    PERMISSIONS.BRAND_READ,
    PERMISSIONS.BRAND_UPDATE,
  ],
  
  // Campaign management
  CAMPAIGN_FULL: [
    PERMISSIONS.CAMPAIGN_CREATE,
    PERMISSIONS.CAMPAIGN_READ,
    PERMISSIONS.CAMPAIGN_UPDATE,
    PERMISSIONS.CAMPAIGN_DELETE,
    PERMISSIONS.CAMPAIGN_ASSIGN,
    PERMISSIONS.CAMPAIGN_MANAGE,
  ],
  CAMPAIGN_READ_WRITE: [
    PERMISSIONS.CAMPAIGN_CREATE,
    PERMISSIONS.CAMPAIGN_READ,
    PERMISSIONS.CAMPAIGN_UPDATE,
    PERMISSIONS.CAMPAIGN_MANAGE,
  ],
  
  // User management
  USER_MANAGEMENT: [
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_UPDATE,
    PERMISSIONS.USER_BAN,
    PERMISSIONS.USER_ROLE_CHANGE,
  ],
  
  // Reports
  REPORT_FULL: [
    PERMISSIONS.REPORT_VIEW,
    PERMISSIONS.REPORT_EXPORT,
    PERMISSIONS.REPORT_ANALYTICS,
  ],
} as const;