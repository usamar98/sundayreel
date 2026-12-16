import PrivateLink from "../private-link";
export const metadata = {
  title: "A private gift",
  robots: { index: false, follow: false },
};
export default function Gift() {
  return <PrivateLink scope="gift" />;
}
