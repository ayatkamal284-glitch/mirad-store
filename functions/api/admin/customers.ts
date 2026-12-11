import type { Context } from 'hono'
import { BRAND_ID } from '@/lib/db/db'

// Get all customers for brand
export const getCustomers = async (c: Context) => {
  const brandId = c.get('brand_id') || BRAND_ID

  // In production: would query DB with brand_id filter
  // Would include: user info, order count, total spent, registered_at, etc.
  return c.json({
    success: true,
    brandId,
    customers: [], // Would be fetched from DB
  })
}

// Get single customer by id
export const getCustomerById = async (c: Context) => {
  const id = parseInt(c.req.param('id') || '0')
  const brandId = c.get('brand_id') || BRAND_ID

  // In production: would query DB with brand_id filter
  // Would include: full details, purchase history, etc.
  return c.json({
    success: true,
    id,
    brandId,
    customer: {}, // Would be fetched from DB
  })
}