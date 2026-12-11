import type { Context } from 'hono'
import { BRAND_ID } from '@/lib/db/db'

// Get all orders for brand
export const getOrders = async (c: Context) => {
  const brandId = c.get('brand_id') || BRAND_ID
  const status = c.req.query('status') || undefined

  // In production: would query DB with brand_id and optional status filter
  // Would include: user info, items, total, status, created_at, etc.
  return c.json({
    success: true,
    brandId,
    orders: [], // Would be fetched from DB
    statusFilter: status,
  })
}

// Get single order by id
export const getOrderById = async (c: Context) => {
  const id = parseInt(c.req.param('id') || '0')
  const brandId = c.get('brand_id') || BRAND_ID

  // In production: would query DB with brand_id filter
  return c.json({
    success: true,
    id,
    brandId,
    order: {}, // Would be fetched from DB
  })
}

// Update order status (moderator can update status, super_admin full access)
export const updateOrderStatus = async (c: Context) => {
  const id = parseInt(c.req.param('id') || '0')
  const status = c.req.query('status') || ''
  const brandId = c.get('brand_id') || BRAND_ID

  const cookie = c.req.header('cookie') || ''
  const userRoleMatch = cookie.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  // Moderator can update order status
  // Super admin also can, with full access
  const canUpdate = userRole === 'moderator' || userRole === 'super_admin'

  if (!canUpdate) {
    return c.json({ error: 'Forbidden - Insufficient permissions', status: 403 })
  }

  // In production: await c.env.D1.exec(updateOrderStatus(id, status))
  return c.json({ success: true, id, status, brandId })
}

// Update order payment status
export const updatePaymentStatus = async (c: Context) => {
  const id = parseInt(c.req.param('id') || '0')
  const paymentStatus = c.req.query('paymentStatus') || ''
  const brandId = c.get('brand_id') || BRAND_ID

  const cookie = c.req.header('cookie') || ''
  const userRoleMatch = cookie.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  // Both moderator and super_admin can update payment status
  const canUpdate = userRole === 'moderator' || userRole === 'super_admin'

  if (!canUpdate) {
    return c.json({ error: 'Forbidden - Insufficient permissions', status: 403 })
  }

  // In production: would update in DB
  return c.json({ success: true, id, paymentStatus, brandId })
}

// Get order receipt data (for WhatsApp sending)
export const getOrderReceipt = async (c: Context) => {
  const id = parseInt(c.req.param('id') || '0')
  const brandId = c.get('brand_id') || BRAND_ID

  // In production: would query DB for order with receipt_data
  // For now, return placeholder
  return c.json({
    success: true,
    id,
    brandId,
    receiptData: null, // Would contain base64 image or path
    note: 'Receipt image stored in D1 receipt_data column, can be displayed and sent via WhatsApp',
  })
}