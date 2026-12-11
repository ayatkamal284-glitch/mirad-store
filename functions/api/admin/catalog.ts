import type { Context } from 'hono'
import { BRAND_ID, checkPermission, getPermissionsForRole } from '@/lib/db/db'

// Middleware to check admin permissions
export const adminAuth = (requiredPermission: string) => {
  return async (c: Context, next: any) => {
    const cookie = c.req.header('cookie') || ''
    const userRoleMatch = cookie.match(/X-User-Role: (\w+)/)
    const brandIdMatch = cookie.match(/X-Brand-ID: (\w+)/)

    const userRole = userRoleMatch ? userRoleMatch[1] : null
    const brandId = brandIdMatch ? brandIdMatch[1] : BRAND_ID

    if (!userRole) {
      return c.json({ error: 'Unauthorized - No session', status: 401 })
    }

    // Check permission - moderator restricted from certain features
    const hasPermission = checkPermission(userRole as any, requiredPermission as any)

    if (!hasPermission) {
      return c.json({ error: 'Forbidden - Insufficient permissions', status: 403 })
    }

    // Attach brand_id for all database operations
    c.set('brand_id', brandId)

    await next()
  }
}

// Get all catalog items for brand (moderator can view, super_admin can edit)
export const getCatalogItems = async (c: Context) => {
  const brandId = c.get('brand_id') || BRAND_ID
  // In production: const { results } = await c.env.D1.exec(getCatalogItems(brandId))
  // For demo, return structure
  return c.json({
    success: true,
    items: [], // Would be fetched from DB
    brandId,
  })
}

// Create new catalog item (super_admin only)
export const createCatalogItem = async (c: Context) => {
  const brandId = c.get('brand_id') || BRAND_ID

  // Check if user has permission to manage catalog
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can create catalog items', status: 403 })
  }

  const data = await c.req.json()

  // In production: await c.env.D1.exec(createCatalogItem(data, brandId))
  return c.json({ success: true, brandId, item: data })
}

// Update catalog item (super_admin only)
export const updateCatalogItem = async (c: Context) => {
  const brandId = c.get('brand_id') || BRAND_ID
  const id = parseInt(c.req.param('id') || '0')

  // Check permission
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can update catalog items', status: 403 })
  }

  const data = await c.req.json()

  // In production: await c.env.D1.exec(updateCatalogItem(id, data, brandId))
  return c.json({ success: true, brandId, id, item: data })
}

// Delete catalog item (super_admin only)
export const deleteCatalogItem = async (c: Context) => {
  const brandId = c.get('brand_id') || BRAND_ID
  const id = parseInt(c.req.param('id') || '0')

  // Check permission - only super_admin
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can delete catalog items', status: 403 })
  }

  // In production: await c.env.D1.exec(deleteCatalogItem(id, brandId))
  return c.json({ success: true, brandId, id })
}

// Get catalog item by id (any authenticated user)
export const getCatalogItemById = async (c: Context) => {
  const id = parseInt(c.req.param('id') || '0')
  const brandId = c.get('brand_id') || BRAND_ID

  // In production: const { results } = await c.env.D1.exec(getCatalogItemById(id, brandId))
  return c.json({ success: true, id, brandId })
}