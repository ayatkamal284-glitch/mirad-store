// إعداد OpenNext للنشر على Cloudflare Workers.
// لا كاش حافة إضافي: المتجر يستخدم Neon Postgres وUpstash Redis مباشرة،
// وصفحاته الديناميكية force-dynamic فلا حاجة لطبقة ISR على Worker.
//
// useWorkerdCondition = false لأن بعض الحزم (مثل jose داخل @vercel/blob)
// تعلن مسارات workerd لا تُنسخ ضمن حزمة Next، ومسار Node يعمل عبر nodejs_compat.
import { defineCloudflareConfig } from "@opennextjs/cloudflare/config"

const base = defineCloudflareConfig({})

export default {
  ...base,
  cloudflare: {
    ...base.cloudflare,
    useWorkerdCondition: false,
  },
}
