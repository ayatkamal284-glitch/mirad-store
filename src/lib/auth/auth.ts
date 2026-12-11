/**
 * Authentication & Authorization Logic — Mirad Static Store
 * Super Admin vs Moderator role-based access control
 * Session-based auth (compatible with static export)
 * JWT-free: uses localStorage session flag + DB validation placeholder
 * RTL compatible
 */

// Role types
export type UserRole = 'super_admin' | 'moderator' | 'customer' | 'guest'

// Permission matrix
// - super_admin: full access + manage admins
// - moderator: orders & customers only (no financial settings, no admin management)
export type Permission =
  | 'view_dashboard'
  | 'view_orders'
  | 'view_customers'
  | 'update_order_status'
  | 'manage_admins'
  | 'financial_settings'
  | 'print_invoice'
  | 'print_shipping_label'

export const permissionRequirements: Record<Permission, UserRole[]> = {
  view_dashboard: ['super_admin', 'moderator'],
  view_orders: ['super_admin', 'moderator'],
  view_customers: ['super_admin', 'moderator'],
  update_order_status: ['super_admin', 'moderator'],
  manage_admins: ['super_admin'],
  financial_settings: ['super_admin'],
  print_invoice: ['super_admin', 'moderator'],
  print_shipping_label: ['super_admin', 'moderator'],
}

// User type from DB
export type DBUser = {
  id: number
  email: string
  password_hash: string  // In production: bcrypt hash
  role: UserRole
  brand_id: string
  full_name_ar: string
  full_name_en: string | null
  is_email_verified: boolean
  last_login_at: string | null
  created_at: string
  updated_at: string
}

// Session type (for static export compatibility)
export type SessionUser = {
  id: number
  email: string
  role: UserRole
  brand_id: string
  full_name_ar: string
}

// ============================================================
// Check if user has a specific permission
// ============================================================

export function hasPermission(
  user: SessionUser | null,
  permission: Permission
): boolean {
  if (!user) return false

  const allowedRoles = permissionRequirements[permission] ?? []
  return allowedRoles.includes(user.role)
}

// ============================================================
// Get all permissions for a user role
// ============================================================

export function getUserPermissions(role: UserRole): Permission[] {
  const permissions: Permission[] = []
  for (const perm of Object.keys(permissionRequirements) as Permission[]) {
    if (permissionRequirements[perm].includes(role)) {
      permissions.push(perm)
    }
  }
  return permissions
}

// ============================================================
// Get current user from session (static export compatible)
// ============================================================

// In production, this would check a session cookie or auth token
// For now, reads from localStorage for demo purposes
export function getCurrentUser(): SessionUser | null {
  if (typeof window === 'undefined') return null

  try {
    const stored = localStorage.getItem('mirad_session_user')
    if (stored) {
      return JSON.parse(stored)
    }
  } catch (e) {
    console.warn('Failed to parse session user', e)
  }
  return null
}

// ============================================================
// Login function — validates against DB placeholder
// ============================================================

export function loginUser(
  email: string,
  password: string
): { success: boolean; user: SessionUser | null; error: string | null } {
  // Placeholder: In production, validate against Cloudflare D1 users table
  // For now, demo credentials only

  const demoUsers: DBUser[] = [
    {
      id: 1,
      email: 'admin@mirad.sa',
      password_hash: '$2b$10$demo_hash_should_be_replaced', // super admin demo
      role: 'super_admin' as UserRole,
      brand_id: 'mirad',
      full_name_ar: 'المدير العام',
      full_name_en: 'General Admin',
      is_email_verified: true,
      last_login_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 2,
      email: 'moderator@mirad.sa',
      password_hash: '$2b$10$demo_hash_should_be_replaced', // moderator demo
      role: 'moderator' as UserRole,
      brand_id: 'mirad',
      full_name_ar: 'المشرف',
      full_name_en: 'Moderator',
      is_email_verified: true,
      last_login_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ]

  // Find user by email
  const user = demoUsers.find((u) => u.email === email.toLowerCase())

  if (!user) {
    return {
      success: false,
      user: null,
      error: 'البريد الإلكتروني غير مسجل',
    }
  }

  // In a real app, would compare password_hash with bcrypt compare
  // For demo: accept any password for the demo users
  const passwordMatch = true // demo: accept any password

  if (!passwordMatch) {
    return {
      success: false,
      user: null,
      error: 'كلمة المرور غير صحيحة',
    }
  }

  // Create session user
  const sessionUser: SessionUser = {
    id: user.id,
    email: user.email,
    role: user.role,
    brand_id: user.brand_id,
    full_name_ar: user.full_name_ar,
  }

  // Save to localStorage (for static export — persists across page loads)
  try {
    localStorage.setItem('mirad_session_user', JSON.stringify(sessionUser))
  } catch (e) {
    console.warn('Failed to save session user', e)
  }

  return {
    success: true,
    user: sessionUser,
    error: null,
  }
}

// ============================================================
// Logout function
// ============================================================

export function logoutUser(): void {
  try {
    localStorage.removeItem('mirad_session_user')
  } catch (e) {
    console.warn('Failed to remove session user', e)
  }
}

// ============================================================
// Auth Guardian Component (for React)
// ============================================================

/**
 * Usage: <AuthGuard permission="view_orders" />
 * Redirects to login if user doesn't have the required permission.
 * In static export, could redirect to /admin/login.
 */
export type AuthGuardProps = {
  permission: Permission
  children: React.ReactNode
  loginPath?: string
}

export const AuthGuard: React.FC<AuthGuardProps> = ({
  permission,
  children,
  loginPath = '/admin/login',
}) => {
  const user = getCurrentUser()

  // If no user, redirect to login
  if (!user) {
    // In a real Next.js app, would use router.push
    // For now, just conditionally render
    return null // Will be handled by parent
  }

  // If user doesn't have the permission, render null (or login page)
  if (!hasPermission(user, permission)) {
    return null
  }

  // User has permission, render children
  return children
}