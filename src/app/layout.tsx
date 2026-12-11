import "./globals.css";

export const metadata = {
  title: "مِيرَاد — متجر المنتجات والحنا",
  description: "متجر مِيرَاد الإلكتروني الثابت باللغة العربية، دليل المنتجات والحنا والباكدجات",
  keywords: ["ميراد", "متجر", "حنا", "منتجات", "باكدجات", "rtl", "arabic"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className="arabic"
    >
      <body className="arabic">
        {children}
      </body>
    </html>
  );
}