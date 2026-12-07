import Hero from "@/components/sections/Hero";
import Manifesto from "@/components/sections/Manifesto";
import Work from "@/components/sections/Work";
import Shop from "@/components/sections/Shop";
import Ads from "@/components/sections/Ads";
import Booking from "@/components/sections/Booking";
import Terminal from "@/components/sections/Terminal";
import Contact from "@/components/sections/Contact";
import Footer from "@/components/sections/Footer";
import Band from "@/components/fx/Band";
import ScrollFX from "@/components/fx/ScrollFX";

export default function Home() {
  return (
    <>
      <main>
        <Hero />
        <Manifesto />
        <Work />
        <Band />
        <div data-fx className="overflow-x-clip">
          <div>
            <Shop />
          </div>
        </div>
        <div data-fx className="overflow-x-clip">
          <div>
            <Ads />
          </div>
        </div>
        <Band reverse />
        <div data-fx className="overflow-x-clip">
          <div>
            <Booking />
          </div>
        </div>
        <div data-fx className="overflow-x-clip">
          <div>
            <Terminal />
          </div>
        </div>
        <Contact />
      </main>
      <Footer />
      <ScrollFX />
    </>
  );
}
