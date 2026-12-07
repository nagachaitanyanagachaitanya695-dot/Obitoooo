import Hero from "@/components/sections/Hero";
import Manifesto from "@/components/sections/Manifesto";
import Work from "@/components/sections/Work";
import Shop from "@/components/sections/Shop";
import Ads from "@/components/sections/Ads";
import Booking from "@/components/sections/Booking";
import Terminal from "@/components/sections/Terminal";
import Contact from "@/components/sections/Contact";
import Footer from "@/components/sections/Footer";

export default function Home() {
  return (
    <>
      <main>
        <Hero />
        <Manifesto />
        <Work />
        <Shop />
        <Ads />
        <Booking />
        <Terminal />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
