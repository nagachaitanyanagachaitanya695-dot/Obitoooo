import { Composition } from "remotion";
import { Ad } from "./Ad";

export const Root = () => (
  <Composition id="ObitoAd" component={Ad} durationInFrames={600} fps={30} width={1080} height={1920} />
);
