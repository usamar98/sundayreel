import StudioApp from "./studio";
import "./studio.css";
export const metadata = {
  title: "Private film studio",
  robots: { index: false, follow: false },
};
export default function Studio() {
  return <StudioApp />;
}
