import { StoreHeader } from "@/components/storefront/StoreHeader"
import { StoreFooter } from "@/components/storefront/StoreFooter"
import { StoreDataSync } from "@/components/storefront/StoreDataSync"
import { BrandGateway } from "@/components/storefront/BrandGateway"

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <StoreDataSync />
      <BrandGateway />
      <StoreHeader />
      <div id="main-content" className="flex-1">
        {children}
      </div>
      <StoreFooter />
    </div>
  )
}
