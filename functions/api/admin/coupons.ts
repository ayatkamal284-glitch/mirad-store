import type { Context } from 'hono'
import { BRAND_ID, checkPermission } from '@/lib/db/db'

// Middleware to check admin permissions for coupons
export const couponAuth = async (c: Context, next: any) => {
  const cookie = c.req.header('cookie') || ''
  const userRoleMatch = cookie.match(/X-User-Role: (\w+)/)
  const brandIdMatch = cookie.match(/X-Brand-ID: (\w+)/)

  const userRole = userRoleMatch ? userRoleMatch[1] : null
  const brandId = brandIdMatch ? brandIdMatch[1] : BRAND_ID

  if (!userRole) {
    return c.json({ error: 'Unauthorized - No session', status: 401 })
  }

  // Moderator can view coupons but cannot create/edit
  if (userRole === 'moderator') {
    c.set('moderator-mode', true)
  } else {
    c.set('moderator-mode', false)
  }

  await next()
}

// Get all coupons for brand
export const getCoupons = async (c: Context) => {
  const brandId = c.get('brand_id') || BRAND_ID

  // Check permission - moderator can view only
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole === 'moderator') {
    // Return read-only view
    return c.json({
      success: true,
      brandId,
      moderatorMode: true,
      coupons: [], // View only
    })
  }

  // Super admin can full access
  return c.json({
    success: true,
    brandId,
    moderatorMode: false,
    coupons: [], // Full access
  })
}

// Create coupon (super_admin only)
export const createCoupon = async (c: Context) => {
  const brandId = c.get('brand_id') || BRAND_ID

  // Check permission - super_admin only
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can create coupons', status: 403 })
  }

  const data = await c.req.json()

  // In production: await c.env.D1.exec(createCoupon(data))
  return c.json({ success: true, brandId, coupon: data })
}

// Update coupon (super_admin only)
export const updateCoupon = async (c: Context) => {
  const couponId = c.req.param('id') || '0'
  const brandId = c.get('brand_id') || BRAND_ID

  // Check permission - super_admin only
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can update coupons', status: 403 })
  }

  const data = await c.req.json()

  // In production: would update in DB
  return c.json({ success: true, couponId, brandId, coupon: data })
}

// Delete coupon (super_admin only)
export const deleteCoupon = async (c: Context) => {
  const couponId = c.req.param('id') || '0'
  const brandId = c.get('brand_id') || BRAND_ID

  // Check permission - super_admin only
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can delete coupons', status: 403 })
  }

  // In production: would delete from DB
  return c.json({ success: true, couponId, brandId })
}