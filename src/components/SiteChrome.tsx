import SmoothScroll from "./SmoothScroll";
import Preloader from "./Preloader";
import Cursor from "./Cursor";
import Experience from "./three/Experience";
import Nav from "./Nav";
import RouteWatcher from "./RouteWatcher";
import Footer from "./sections/Footer";
import CinematicIntroLoader from "./CinematicIntroLoader";
import LateDrawers from "./LateDrawers";
import BgSwitcher from "./BgSwitcher";

/** Everything around the public pages. The private console doesn't load any of it. */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CinematicIntroLoader />
      <SmoothScroll />
      <RouteWatcher />
      <Preloader />
      <Cursor />
      <Experience />
      <Nav />
      <div className="relative z-10">{children}</div>
      <Footer />
      <LateDrawers />
      <BgSwitcher />
    </>
  );
}
