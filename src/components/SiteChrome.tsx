import { newYearOn } from "@/content/deals";
import { Season } from "@/lib/season";
import SmoothScroll from "./SmoothScroll";
import Preloader from "./Preloader";
import Cursor from "./Cursor";
import Experience from "./three/Experience";
import Nav from "./Nav";
import RouteWatcher from "./RouteWatcher";
import Footer from "./sections/Footer";
import CinematicIntroLoader from "./CinematicIntroLoader";
import LateDrawers from "./LateDrawers";
import Loops from "./Loops";

/** Everything around the public pages. The private console doesn't load any of it. */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <Season on={newYearOn()}>
      <CinematicIntroLoader />
      <SmoothScroll />
      <RouteWatcher />
      <Loops />
      <Preloader />
      <Cursor />
      <Experience />
      <Nav />
      <div className="relative z-10">{children}</div>
      <Footer />
      <LateDrawers />
    </Season>
  );
}
