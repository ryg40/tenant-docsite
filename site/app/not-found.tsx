import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="home">
      <h1>Not found</h1>
      <p>
        No page has this address. <Link href="/">Go to the project list</Link>.
      </p>
    </main>
  );
}
