import { falEnabled } from "./fal";
export function colorizationEnabled() {
  return falEnabled() && process.env.ENABLE_COLORIZATION === "1";
}
