"use client";

import { useEffect } from "react";
import CartDrawer from "./CartDrawer";
import CartBar from "./store/CartBar";
import ContactSheet from "./ContactSheet";

export default function Drawers({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return (
    <>
      <CartBar />
      <CartDrawer />
      <ContactSheet />
    </>
  );
}
