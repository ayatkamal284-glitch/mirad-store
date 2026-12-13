import { StoreHeader } from "@/components/storefront/StoreHeader"
import { StoreFooter } from "@/components/storefront/StoreFooter"
import { StoreDataSync } from "@/components/storefront/StoreDataSync"

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <StoreDataSync />
      <StoreHeader />
      <div id="main-content" className="flex-1">
        {children}
      </div>
      <StoreFooter />
    </div>
  )
}
