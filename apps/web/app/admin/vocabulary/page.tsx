import Link from "next/link";
import { QuizForm } from "./quiz-form";

export default function VocabularyAuthoringPage() {
  return (
    <main className="admin-page vocabulary-page">
      <Link href="/admin">← Authoring</Link>
      <h1>Create a vocabulary quiz</h1>
      <p className="admin-intro">Enter each English prompt and the Latin forms students should recall.</p>
      <QuizForm />
    </main>
  );
}
