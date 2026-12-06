/* eslint-disable @next/next/no-img-element */
import { site } from "@/content/site";
import EyeMark from "./EyeMark";

export default function Logo({ size = 36 }: { size?: number }) {
  if (site.avatar) {
    return (
      <img
        src={site.avatar}
        alt={site.name}
        width={size}
        height={size}
        className="rounded-full object-cover ring-1 ring-blood/70"
        style={{ width: size, height: size }}
      />
    );
  }
  return <EyeMark style={{ width: size, height: size }} />;
}
