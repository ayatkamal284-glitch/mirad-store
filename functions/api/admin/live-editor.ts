import type { Context } from 'hono'
import { BRAND_ID, checkPermission } from '@/lib/db/db'

// Middleware to check admin permissions for Live Editor
export const liveEditorAuth = async (c: Context, next: any) => {
  const cookie = c.req.header('cookie') || ''
  const userRoleMatch = cookie.match(/X-User-Role: (\w+)/)
  const brandIdMatch = cookie.match(/X-Brand-ID: (\w+)/)

  const userRole = userRoleMatch ? userRoleMatch[1] : null
  const brandId = brandIdMatch ? brandIdMatch[1] : BRAND_ID

  if (!userRole) {
    return c.json({ error: 'Unauthorized - No session', status: 401 })
  }

  // Moderator can view Live Editor but cannot make changes
  if (userRole === 'moderator') {
    c.set('moderator-mode', true)
  } else {
    c.set('moderator-mode', false)
  }

  await next()
}

// Get all editable content for Live Editor
export const getLiveContent = async (c: Context) => {
  const brandId = c.get('brand_id') || BRAND_ID

  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole === 'moderator') {
    // Moderator can view but not edit
    return c.json({
      success: true,
      brandId,
      moderatorMode: true,
      content: {
        homeBannerText: 'تخفيضات خاصة - خصم حتى 30%',
        homeSectionProductsTitle: 'منتجات مميزة',
        homeSectionPackagesTitle: 'باكدجات مميزة',
        homeAboutTitle: 'حكاية مِيرَاد',
        homeContactTitle: 'تواصل معنا',
        homePolicyTitle: 'سياسات',
        productPageTitle: 'تفاصيل المنتج',
        productPageNoReviews: 'لا توجد تقييمات بعد',
        productPageSeeAllReviews: 'عرض جميع التقييمات',
        packagesPageTitle: 'باكدجات مِيرَاد',
        aboutPageTitle: 'حكاية مِيرَاد',
        aboutMission: 'مِيرَاد، اسم يعني "المعطاء" و "الضيافة"...',
        aboutValuesTitle: 'قيمنا',
        contactPageTitle: 'تواصل معنا',
        contactWhatsapp: '01107125799',
        contactInstagram: 'https://instagram.com/mirad.store',
        contactFacebook: 'https://facebook.com/mirad.store',
        policyShipping: 'يتم الشحن خلال 2-5 أيام عمل للمحافظات mentioned.',
        policyReturn: 'يمكن إرجاع المنتج خلال 7 أيام في حالته الأصلية.',
        policyFaq: 'أسئلة شائعة: كيف يمكنني الطلب؟ سياسة الشحن والاستبدال، الأسئلة الشائعة.',
      },
    })
  }

  // Super admin can full access
  return c.json({
    success: true,
    brandId,
    moderatorMode: false,
    content: {
      homeBannerText: 'تخفيضات خاصة - خصم حتى 30%',
      homeSectionProductsTitle: 'منتجات مميزة',
      homeSectionPackagesTitle: 'باكدجات مميزة',
      homeAboutTitle: 'حكاية مِيرَاد',
      homeContactTitle: 'تواصل معنا',
      homePolicyTitle: 'سياسات',
      productPageTitle: 'تفاصيل المنتج',
      productPageNoReviews: 'لا توجد تقييمات بعد',
      productPageSeeAllReviews: 'عرض جميع التقييمات',
      packagesPageTitle: 'باكدجات مِيرَاد',
      aboutPageTitle: 'حكاية مِيرَاد',
      aboutMission: 'مِيرَاد، اسم يعني "المعطاء" و "الضيافة"...',
      aboutValuesTitle: 'قيمنا',
      contactPageTitle: 'تواصل معنا',
      contactWhatsapp: '01107125799',
      contactInstagram: 'https://instagram.com/mirad.store',
      contactFacebook: 'https://facebook.com/mirad.store',
      policyShipping: 'يتم الشحن خلال 2-5 أيام عمل للمحافظات mentioned.',
      policyReturn: 'يمكن إرجاع المنتج خلال 7 أيام في حالته الأصلية.',
      policyFaq: 'أسئلة شائعة: كيف يمكنني الطلب؟ سياسة الشحن والاستبدال، الأسئلة الشائعة.',
    },
  })
}

// Save edited content (super_admin only)
export const saveLiveContent = async (c: Context) => {
  const brandId = c.get('brand_id') || BRAND_ID

  // Check permission - super_admin only
  const userRoleMatch = cookie?.match(/X-User-Role: (\w+)/)
  const userRole = userRoleMatch ? userRoleMatch[1] : null

  if (userRole !== 'super_admin') {
    return c.json({ error: 'Forbidden - Only super_admin can save Live Editor content', status: 403 })
  }

  const data = await c.req.json()

  // In production: would save to DB/storage
  return c.json({ success: true, brandId, saved: data })
}