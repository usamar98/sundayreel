import { Logo } from "./ui";
export default function Missing() {
  return (
    <main className="wrap section">
      <Logo />
      <h1 className="mt-16">Page not found.</h1>
      <p>
        <a href="/">Return home</a> or{" "}
        <a href="/studio#resume">find your film</a>.
      </p>
    </main>
  );
}
