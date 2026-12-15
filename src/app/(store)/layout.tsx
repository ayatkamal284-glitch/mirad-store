import { StoreHeader } from "@/components/storefront/StoreHeader"
import { StoreFooter } from "@/components/storefront/StoreFooter"
import { StoreDataSync } from "@/components/storefront/StoreDataSync"
import { BrandGateway } from "@/components/storefront/BrandGateway"
import { BrandDocumentSync } from "@/components/storefront/BrandDocumentSync"
import { FloatingContactButtons } from "@/components/storefront/FloatingContactButtons"

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <script
        dangerouslySetInnerHTML={{
          __html:
            "try{var b=localStorage.getItem('mirad_active_brand');if(b)document.documentElement.dataset.brand=b}catch(e){}",
        }}
      />
      <StoreDataSync />
      <BrandDocumentSync />
      <BrandGateway />
      <StoreHeader />
      <div id="main-content" className="flex-1">
        {children}
      </div>
      <StoreFooter />
      <FloatingContactButtons />
    </div>
  )
}
