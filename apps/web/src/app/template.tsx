// No page-transition animation: content appears immediately
// (calm motion ceiling in DESIGN.md).
export default function Template({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>
}
