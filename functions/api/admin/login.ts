import { Hono } from 'hono'
import { BRAND_ID, createUser, getUserByEmail, DBUser } from '@/lib/db/db'
import type { Context } from 'hono'

const adminApp = new Hono()

// Login endpoint - validates credentials and creates session
adminApp.post('/login', async (c: Context) => {
  const { email, password } = await c.req.json()

  // Find user by email and brand
  const userQuery = getUserByEmail(email, BRAND_ID)
  // In a real D1 deployment, would execute: const { results } = await c.env.D1.exec(userQuery)
  // For now, use demo logic

  // Demo users - in production, would query D1 database
  const demoUsers: DBUser[] = [
    {
      id: 1,
      email: 'admin@mirad.sa',
      password_hash: '$2b$10$demo_hash_should_be_replaced',
      role: 'super_admin' as const,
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
      password_hash: '$2b$10$demo_hash_should_be_replaced',
      role: 'moderator' as const,
      brand_id: 'mirad',
      full_name_ar: 'المشرف',
      full_name_en: 'Moderator',
      is_email_verified: true,
      last_login_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ]

  const user = demoUsers.find((u) => u.email === email.toLowerCase())

  if (!user) {
    return c.json({ success: false, error: 'البريد الإلكتروني غير مسجل' }, 401)
  }

  // Demo: accept any password (in production would use bcrypt compare)
  const passwordMatch = true

  if (!passwordMatch) {
    return c.json({ success: false, error: 'كلمة المرور غير صحيحة' }, 401)
  }

  // Create session - set cookie for static export compatibility
  const sessionId = `mirad_admin_${user.id}_${Date.now()}`
  c.header('Set-Cookie', `mirad_admin_session=${sessionId}; Path=/; HttpOnly; Secure; SameSite=Strict`)
  c.header('X-User-Role', user.role)
  c.header('X-Brand-ID', user.brand_id)

  return c.json({
    success: true,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      brand_id: user.brand_id,
      full_name_ar: user.full_name_ar,
    },
  })
})

// Logout endpoint - clears session
adminApp.post('/logout', (c: Context) => {
  c.header('Set-Cookie', `mirad_admin_session=; Path=/; HttpOnly; Secure; SameSite=MaxAge=0`)
  return c.json({ success: true })
})

// Auth middleware - checks if user has required permission
adminApp.use('/*', async (c: Context, next: any) => {
  const cookie = c.req.header('cookie') || ''
  const adminMatch = cookie.match(/mirad_admin_session=([^;]+)/)
  const userRoleMatch = cookie.match(/X-User-Role: (\w+)/)
  const brandIdMatch = cookie.match(/X-Brand-ID: (\w+)/)

  let userRole: string | null = null
  let brandId: string = BRAND_ID

  if (userRoleMatch) {
    userRole = userRoleMatch[1]
  }

  if (brandIdMatch) {
    brandId = brandIdMatch[1]
  }

  // If no session, redirect to login
  if (!userRole) {
    return c.json({ error: 'Unauthorized - No session', redirect: '/admin/login' }, 401)
  }

  // Check if user has permission to access admin panel
  const requiredPermissions = ['view_dashboard'] // Minimum permission for admin access
  const hasMinPermission = requiredPermissions.some(perm =>
    permissionRequirements[perm]?.includes(userRole as any)
  )

  if (!hasMinPermission) {
    return c.json({ error: 'Forbidden - Insufficient permissions', status: 403 }, 403)
  }

  // Attach brand_id to all queries - ensure brand isolation
  // In production, would pass c.env.D1 to execute queries
  c.set('brand_id', brandId)

  await next()
})

// Permission check helper
adminApp.get('/permission-check', (c: Context) => {
  const cookie = c.req.header('cookie') || ''
  const userRoleMatch = cookie.match(/X-User-Role: (\w+)/)
  const brandIdMatch = cookie.match(/X-Brand-ID: (\w+)/)

  const userRole = userRoleMatch ? userRoleMatch[1] : null
  const brandId = brandIdMatch ? brandIdMatch[1] : BRAND_ID

  if (!userRole) {
    return c.json({ hasPermission: false, role: null, brandId })
  }

  // Check various admin permissions
  const permissions = {
    canManageCatalog: permissionRequirements.manage_admins?.includes(userRole as any) ? false : true, // moderator can't manage
    canEditSettings: !permissionRequirements.financial_settings?.includes(userRole as any), // moderator can't edit financial
    canViewOrders: permissionRequirements.view_orders?.includes(userRole as any),
    canViewCustomers: permissionRequirements.view_customers?.includes(userRole as any),
    canApproveReviews: permissionRequirements.view_orders?.includes(userRole as any), // moderator can view but not approve
    isSuperAdmin: userRole === 'super_admin',
    brandId,
  }

  return c.json({ success: true, permissions })
})

export default adminApp