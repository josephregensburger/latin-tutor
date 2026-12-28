import Link from "next/link";

export default function StudentPage() {
  return (
    <main className="prototype-frame">
      <nav className="practice-nav" aria-label="Student practice">
        <Link href="/student/vocabulary">Vocabulary quizzes</Link>
      </nav>
      <iframe
        title="Latin translation practice prototype"
        src="/prototype/index.html"
        className="prototype-iframe"
      />
    </main>
  );
}
