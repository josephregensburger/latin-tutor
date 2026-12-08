"use client";

import { startTransition, useActionState, useState } from "react";
import { maxAnswerLength, type VocabularyKind, vocabularyFields } from "@/lib/vocabulary/fields";
import { gradeQuiz } from "./actions";

export function Quiz({ quizId, initialQuestions }: {
  quizId: string;
  initialQuestions: { id: string; english: string; partOfSpeech: VocabularyKind }[];
}) {
  const [questions] = useState(initialQuestions);
  const [result, submit, pending] = useActionState(gradeQuiz.bind(null, quizId), {});
  const feedback = new Map(result.questions?.map((question) => [question.id, question.answers]));
  const answers = result.questions?.flatMap((question) => question.answers);

  return (
    <form className="quiz-form" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      startTransition(() => submit(form));
    }}>
      {answers && (
        <p className="quiz-score" role="status">
          {answers.filter((answer) => answer.correct).length} of {answers.length} answers correct
        </p>
      )}
      {questions.map((question, position) => {
        const fields = vocabularyFields[question.partOfSpeech];
        return (
          <fieldset key={question.id}>
            <legend>{position + 1}. {question.english}</legend>
            <p className="quiz-kind">{fields.label}</p>
            <div className="quiz-fields">
              {fields.answers.map((label, index) => {
                const answer = feedback.get(question.id)?.[index];
                return (
                  <label key={label}>
                    {label}
                    <input name={`${question.id}-${index}`} maxLength={maxAnswerLength} autoComplete="off"
                      spellCheck={false} readOnly={Boolean(answers) || pending} />
                    {answer && <span className={answer.correct ? "quiz-correct" : "quiz-incorrect"}>
                      {answer.correct ? "Correct" : `${answer.submitted ? "Incorrect" : "Unanswered"} · Expected: ${answer.expected}`}
                    </span>}
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      {result.error && <p role="alert">{result.error}</p>}
      <div className="quiz-actions">
        {answers ? <a href={`/student/vocabulary/${quizId}`}>Try again</a> :
          <button disabled={pending}>{pending ? "Checking…" : "Check answers"}</button>}
      </div>
    </form>
  );
}
