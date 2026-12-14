"use client"

/** شعار البراند النشط في أي مكان ثابت (الهيرو وغيرها). */

import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"

export function BrandLogo({
  className = "",
  altPrefix = "شعار",
}: {
  className?: string
  altPrefix?: string
}) {
  const { brand } = useActiveBrand()
  const info = BRANDS[brand ?? "mirad"]
  const fit = brand === "dreyyoo" ? "bg-white object-contain p-6" : "object-cover"
  return (
    <img
      src={info.logoUrl}
      alt={`${altPrefix} ${info.nameAr}`}
      className={`${className} ${fit}`}
    />
  )
}
