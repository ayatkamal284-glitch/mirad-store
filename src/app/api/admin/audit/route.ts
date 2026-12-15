/**
 * /api/admin/audit?brand=...
 * قراءة سجل التعديلات الإداري للبراند النشط فقط (يتطلب جلسة مشرفة).
 */
import { authorize } from "@/lib/auth/server"
import { apiError } from "@/lib/api/server"
import { listAdminActivity } from "@/lib/admin/audit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const { response } = await authorize("view_dashboard", request)
  if (response) return response
  const brand =
    new URL(request.url).searchParams.get("brand") === "dreyyoo" ? "dreyyoo" : "mirad"
  try {
    return Response.json({ brand, entries: await listAdminActivity(brand) })
  } catch (error) {
    return apiError(error)
  }
}
