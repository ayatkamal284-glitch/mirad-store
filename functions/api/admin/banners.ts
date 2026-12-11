import type { Context } from 'hono'
import { BRAND_ID, checkPermission } from '@/lib/db/db'

// Middleware to check admin permissions for banners
export const bannerAuth = async (c: Context, next: any) => {
  const cookie = c.req.header('cookie') || ''
  const userRoleMatch = cookie.match(/X-User-Role: (\w+)/)
  const brandIdMatch = cookie.match(/X-Brand-ID: (\w+)/)

  const userRole = userRoleMatch ? userRoleMatch[1] : null
  const brandId = brandIdMatch ? brandIdMatch[1] : BRAND_ID

  if (!userRole) {
    return c.json({ error: 'Unauthorized - No session', status: 401 })
  }

  // Moderator can view banners but cannot add/edit
  if (userRole === 'moderator') {
    c.set('moderator-mode', true)
  } else {
    c.set('moderator-mode', false)
  }

  await next()
}

// Get all banners for brand
export const getBanners = async (c: Context) => {
  const brandId = c.get('brand_id') || BRAND_ID

  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole === 'moderator') {
    // Return read-only view with default banners
    return c.json({
      success: true,
      brandId,
      moderatorMode: true,
      banners: [], // View only
    })
  }

  // Super admin can full access
  return c.json({
    success: true,
    brandId,
    moderatorMode: false,
    banners: [], // Full access
  })
}

// Add new banner (super_admin only, 1-10 images max)
export const addBanner = async (c: Context) => {
  const brandId = c.get('brand_id') || BRAND_ID

  // Check permission - super_admin only
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can add banners', status: 403 })
  }

  const data = await c.req.json()

  // Validate: 1-10 images max
  const imageCount = data.image_urls ? data.image_urls.length : 0
  if (imageCount < 1 || imageCount > 10) {
    return c.json({ error: 'يجب أن يكون عدد البانرات بين 1 و 10 صور كحد أقصى', status: 400 })
  }

  // In production: would save to DB with brand_id filter
  return c.json({ success: true, brandId, banner: data })
};

// Update banner (super_admin only)
export const updateBanner = async (c: Context) => {
  const bannerId = c.req.param('id') || '0'
  const brandId = c.get('brand_id') || BRAND_ID

  // Check permission - super_admin only
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can update banners', status: 403 })
  }

  const data = await c.req.json()

  // In production: would update in DB
  return c.json({ success: true, bannerId, brandId, banner: data })
};

// Delete banner (super_admin only)
export const deleteBanner = async (c: Context) => {
  const bannerId = c.req.param('id') || '0'
  const brandId = c.get('brand_id') || BRAND_ID

  // Check permission - super_admin only
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can delete banners', status: 403 })
  }

  // In production: would delete from DB
  return c.json({ success: true, bannerId, brandId })
};

// Get banner by id (moderator can view, super_admin can edit)
export const getBannerById = async (c: Context) => {
  const bannerId = c.req.param('id') || '0'
  const brandId = c.get('brand_id') || BRAND_ID

  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  // In production: would query DB with brand_id filter
  return c.json({
    success: true,
    bannerId,
    brandId,
    moderatorMode: userRole === 'moderator',
  })
}