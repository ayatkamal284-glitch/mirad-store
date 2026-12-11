import type { Context } from 'hono'
import { BRAND_ID, checkPermission } from '@/lib/db/db'

// Middleware to check admin permissions for reviews
export const reviewAuth = async (c: Context, next: any) => {
  const cookie = c.req.header('cookie') || ''
  const userRoleMatch = cookie.match(/X-User-Role: (\w+)/)
  const brandIdMatch = cookie.match(/X-Brand-ID: (\w+)/)

  const userRole = userRoleMatch ? userRoleMatch[1] : null
  const brandId = brandIdMatch ? brandIdMatch[1] : BRAND_ID

  if (!userRole) {
    return c.json({ error: 'Unauthorized - No session', status: 401 })
  }

  // Moderator can view reviews but cannot approve/reject
  if (userRole === 'moderator') {
    // Moderator can view but not perform actions
    c.set('moderator-mode', true)
  } else {
    c.set('moderator-mode', false)
  }

  await next()
}

// Get all reviews for a catalog item
export const getReviews = async (c: Context) => {
  const itemId = parseInt(c.req.param('itemId') || '0')
  const brandId = c.get('brand_id') || BRAND_ID

  // In production: would query DB with brand_id filter
  return c.json({
    success: true,
    itemId,
    brandId,
    reviews: [], // Would be fetched from DB
    moderatorMode: c.get('moderator-mode') === true,
  })
}

// Approve review (super_admin only)
export const approveReview = async (c: Context) => {
  const reviewId = parseInt(c.req.param('reviewId') || '0')
  const brandId = c.get('brand_id') || BRAND_ID

  // Check permission - super_admin only for approval
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can approve reviews', status: 403 })
  }

  // In production: await c.env.D1.exec(approveReview(reviewId))
  return c.json({ success: true, reviewId, brandId })
}

// Reject review (super_admin only)
export const rejectReview = async (c: Context) => {
  const reviewId = parseInt(c.req.param('reviewId') || '0')
  const brandId = c.get('brand_id') || BRAND_ID

  // Check permission - super_admin only
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can reject reviews', status: 403 })
  }

  // In production: would delete/update from DB
  return c.json({ success: true, reviewId, brandId })
}

// Toggle featured status (super_admin only)
export const toggleFeaturedReview = async (c: Context) => {
  const reviewId = parseInt(c.req.param('reviewId') || '0')
  const brandId = c.get('brand_id') || BRAND_ID

  // Check permission
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can toggle featured status', status: 403 })
  }

  // In production: await c.env.D1.exec(toggleFeatured(reviewId))
  return c.json({ success: true, reviewId, brandId })
}