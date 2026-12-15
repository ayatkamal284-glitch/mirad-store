/**
 * استبدال متغيرات القوالب النصية: {اسم_العميلة} {البرنامج} {رقم_الطلب} {رقم_الأسبوع}
 * المتغير غير المعروف يبقى كما هو لتظهر للمديرة سهولة تصحيحه.
 */
export function renderMessageTemplate(
  template: string,
  variables: Record<string, string>,
): string {
  return (template ?? "").replace(/\{([^}]+)\}/g, (match, key: string) => {
    const value = variables[key.trim()]
    return typeof value === "string" ? value : match
  })
}
