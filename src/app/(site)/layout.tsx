import SiteChrome from "@/components/SiteChrome";

/** Pages are made again once an hour if somebody looks at them, so the New Year offer ends on time without a new version. */
export const revalidate = 3600;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteChrome>{children}</SiteChrome>;
}
