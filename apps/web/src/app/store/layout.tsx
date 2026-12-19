export { metadata } from './metadata'

// Store CollectionPage/Breadcrumb schema lives in store/page.tsx so it does
// not duplicate on product and category pages nested under /store.
export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
