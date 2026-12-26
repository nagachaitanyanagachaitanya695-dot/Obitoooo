import { scrollToTarget } from "./lenis";

/** Other sections (services, pricing, ads) can prefill the project form and jump to it. */
export type BookingRequest = { service?: string; pkg?: string; note?: string };
const EVENT = "knc:book";
let waiting: BookingRequest | null = null;

export const requestBooking = (detail: BookingRequest) => {
  waiting = detail;
  window.dispatchEvent(new Event(EVENT));
  scrollToTarget("#book");
};

/** The form may still be loading when it is asked for, so the last request waits for it. */
export function onBooking(fn: (r: BookingRequest) => void) {
  const take = () => {
    if (!waiting) return;
    fn(waiting);
    waiting = null;
  };
  take();
  window.addEventListener(EVENT, take);
  return () => window.removeEventListener(EVENT, take);
}
