"use client";

import { deals, dealText } from "@/content/deals";
import { site } from "@/content/site";
import { money, type reckon } from "@/lib/cart";
import { pickDeal, useClaim } from "@/lib/deals";

const tick = (on: boolean) => (
  <span aria-hidden className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 text-sm font-bold leading-none ${on ? "border-ember bg-ember text-black" : "border-bone/50"}`}>
    {on && "✓"}
  </span>
);

/** The offers inside the cart: tick what you want, see at once what it saves. */
export default function CartDeals({ r }: { r: ReturnType<typeof reckon> }) {
  const claim = useClaim();
  if (!r.base)
    return (
      <p className="rounded-2xl border border-bone/20 p-4 text-sm leading-snug text-bone/90">
        The offers count for {dealText.what}. Put a website or an ad in the cart too, and you can pick them here.
      </p>
    );
  const gifts = [
    { id: "ads" as const, label: `Free ads for ${deals.first.days}`, note: "free", can: true },
    { id: "off" as const, label: `${money(deals.first.off)} off instead`, note: r.big ? `−${money(deals.first.off)}` : `on orders from ${money(deals.first.from)}`, can: r.big },
  ];
  return (
    <fieldset className="rounded-2xl border border-ember/50 bg-ember/[0.07] p-4">
      <legend className="px-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ember">Your offers</legend>
      {r.newYear > 0 && (
        <p className="flex min-h-11 items-center gap-3 text-sm leading-snug">
          {tick(true)}
          <span className="flex-1">
            Happy New Year: <b className="font-medium">{deals.newYear.percent}% off</b> for everybody until {dealText.until}
          </span>
          <span className="font-mono text-xs text-ember">−{money(r.newYear)}</span>
        </p>
      )}
      <button onClick={() => pickDeal({ follow: !claim.follow })} aria-pressed={claim.follow} className="flex min-h-11 w-full items-center gap-3 text-left text-sm leading-snug">
        {tick(claim.follow)}
        <span className="flex-1">
          I follow @{site.handle} on Instagram: <b className="font-medium">{deals.follow}% off</b>
        </span>
        <span className="font-mono text-xs text-ember">−{money(Math.round((r.base * deals.follow) / 100))}</span>
      </button>
      {claim.follow && (
        <div className="mb-2 ml-9 flex flex-wrap items-center gap-2">
          <input
            value={claim.name}
            onChange={(e) => pickDeal({ name: e.target.value.slice(0, 40) })}
            placeholder="@yourname"
            aria-label="Your Instagram name, so the follow can be checked"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="min-h-10 min-w-0 flex-1 rounded-lg border border-bone/35 bg-black/50 px-3 text-base text-bone placeholder:text-bone/60"
          />
          <a href={site.instagram} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center font-mono text-[11px] uppercase tracking-[0.08em] text-bone underline underline-offset-4">
            Instagram ↗
          </a>
        </div>
      )}
      <p className="mt-2 text-sm text-bone/85">First order here? Pick a gift:</p>
      {gifts.map((g) => {
        const on = g.can && claim.gift === g.id;
        return (
          <button key={g.id} disabled={!g.can} onClick={() => pickDeal({ gift: on ? "" : g.id })} aria-pressed={on} className="flex min-h-11 w-full items-center gap-3 text-left text-sm leading-snug disabled:opacity-60">
            {tick(on)}
            <span className="flex-1">{g.label}</span>
            <span className="text-right font-mono text-xs text-ember">{g.note}</span>
          </button>
        );
      })}
    </fieldset>
  );
}
