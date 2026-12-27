"use client";

import { usePathname } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { deals, dealText } from "@/content/deals";
import { site } from "@/content/site";
import { money, toast } from "@/lib/cart";
import { pickDeal, useClaim } from "@/lib/deals";
import { linkHandler, useGo } from "@/lib/nav";
import { useNewYear } from "@/lib/season";
import NewYearTicket from "../festive/NewYearTicket";

/** The way to the offers, from the top of the page. */
export function DealLink({ className = "" }: { className?: string }) {
  const go = useGo();
  const home = usePathname() === "/";
  const to = home ? "/#offers" : "/store#offers";
  const party = useNewYear();
  return (
    <a
      href={to}
      onClick={linkHandler(() => go(to), "")}
      className={`items-center gap-2 rounded-full border border-ember/80 bg-[rgb(8_3_14/0.78)] px-4 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ember transition-colors hover:bg-ember hover:text-ink sm:text-xs ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
        <path d="M3 9V6.5h18V9a3 3 0 0 0 0 6v2.5H3V15a3 3 0 0 0 0-6z" />
        <path d="M14.5 7v10" strokeDasharray="2 2.4" />
      </svg>
      <span>
        {party && `${deals.newYear.percent}% + `}
        {deals.follow}% off
        <span className={party ? "max-[1180px]:hidden" : ""}> + first-order gift</span>
      </span>
      <span aria-hidden>→</span>
    </a>
  );
}

const Ticket = ({ big, small, look, title, text, as: Title, children }: { big: string; small: string; look: string; title: string; text: string; as: "h2" | "h3"; children: ReactNode }) => (
  <li className="ticket btn-shine" style={{ "--look": look } as CSSProperties}>
    <div className="flex flex-col items-center justify-center px-2 text-center font-display uppercase leading-[0.86]">
      <span className="text-[2.3rem]">{big}</span>
      <span className="text-lg">{small}</span>
    </div>
    <div className="flex min-w-0 flex-col items-start py-4 pl-4 pr-3">
      <Title className="whitespace-nowrap font-serif text-[clamp(1.3rem,6vw,1.65rem)] italic leading-none">{title}</Title>
      <p className="mt-1.5 text-[13px] leading-snug">{text}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-3">{children}</div>
    </div>
  </li>
);
const press = "min-h-11 whitespace-nowrap rounded-full px-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] transition-colors";
const dark = "bg-black text-white hover:bg-black/80";
const light = "border-2 border-black/80 text-black hover:bg-black/10";

/** The offers, as paper tickets. What is picked here waits in the cart. */
export default function Deals({ className = "", as = "h3" }: { className?: string; as?: "h2" | "h3" }) {
  const claim = useClaim();
  const party = useNewYear();
  const gift = (id: "ads" | "off") => {
    const on = claim.gift !== id;
    pickDeal({ gift: on ? id : "" });
    toast(on ? "Your gift waits in the cart" : "Gift taken off");
  };
  return (
    <div id="offers" className={`scroll-mt-36 ${className}`}>
      <ul
        aria-label="Offers"
        className={`grid gap-3 px-5 sm:px-10 md:gap-4 ${party ? "md:max-w-6xl md:grid-cols-[1.12fr_1fr]" : "md:max-w-5xl md:grid-cols-2"}`}
      >
        {party && <NewYearTicket as={as} />}
        <Ticket as={as} big={`${deals.follow}%`} small="off" look="linear-gradient(115deg, #ff5f9e, #ff8a4c 58%, #ffc22e)" title="Follow on Instagram" text={`@${site.handle} · ${deals.gadgets ? "everything in the store" : "websites, ads and their combos"}`}>
          <a
            href={site.instagram}
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              pickDeal({ follow: true });
              toast(`${deals.follow}% off waits in your cart`);
            }}
            className={`${press} inline-flex items-center ${claim.follow ? light : dark}`}
          >
            {claim.follow ? `✓ ${deals.follow}% is in your cart` : `Follow & get ${deals.follow}%`}
          </a>
        </Ticket>
        <Ticket
          as={as}
          big="1st"
          small="order"
          look="linear-gradient(115deg, #a48bff, #45adff 55%, #3fe4c4)"
          title={`Free ads, or ${money(deals.first.off)} off`}
          text={`${deals.first.days} of ads for what you buy, or money off orders from ${money(deals.first.from)}`}
        >
          {(["ads", "off"] as const).map((id) => (
            <button key={id} onClick={() => gift(id)} aria-pressed={claim.gift === id} className={`${press} ${claim.gift === id ? dark : light}`}>
              {claim.gift === id && "✓ "}
              {id === "ads" ? "Free ads" : `${money(deals.first.off)} off`}
            </button>
          ))}
        </Ticket>
      </ul>
      <p className="readable mt-3 px-5 text-xs leading-snug text-bone/90 sm:px-10">
        {dealText.both} {dealText.check}
      </p>
    </div>
  );
}
