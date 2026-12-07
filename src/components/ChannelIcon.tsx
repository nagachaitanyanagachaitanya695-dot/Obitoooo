import type { ChannelId } from "@/lib/contact";

/** Simple line icons for the contact channels. */
export default function ChannelIcon({ id, className = "" }: { id: ChannelId; className?: string }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {id === "whatsapp" && (
        <>
          <path {...p} d="M4.5 19.5l1.1-3.6A8 8 0 1 1 8.4 18.7z" />
          <path
            fill="currentColor"
            d="M9.2 7.6c.3-.6.8-.6 1.1 0l.6 1.3c.1.3 0 .7-.2.9l-.5.5c.6 1.2 1.5 2.1 2.7 2.7l.5-.5c.2-.2.6-.3.9-.2l1.3.6c.6.3.6.8 0 1.1-.7.4-1.5.6-2.3.4-2.6-.6-4.3-2.3-4.9-4.9-.2-.8 0-1.6.4-2.3z"
          />
        </>
      )}
      {id === "instagram" && (
        <>
          <rect {...p} x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle {...p} cx="12" cy="12" r="4" />
          <circle fill="currentColor" cx="17.2" cy="6.8" r="1.1" />
        </>
      )}
      {id === "email" && (
        <>
          <rect {...p} x="3" y="5.5" width="18" height="13" rx="2.5" />
          <path {...p} d="M3.8 7l8.2 6 8.2-6" />
        </>
      )}
    </svg>
  );
}
