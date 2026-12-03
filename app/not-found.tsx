import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card empty">
      <h1>Not found</h1>
      <p className="muted">That page has gone missing like a lost stocking.</p>
      <Link href="/dashboard" className="btn primary">Back to my list</Link>
    </div>
  );
}
