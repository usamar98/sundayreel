import PrivateLink from "../private-link";
export const metadata = {
  title: "A private invitation",
  robots: { index: false, follow: false },
};
export default function Invite() {
  return <PrivateLink scope="invite" />;
}
