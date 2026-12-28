"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { maxAnswerLength, maxQuestions, type VocabularyKind, vocabularyFields } from "@/lib/vocabulary/fields";
import { parseVocabulary, type VocabularyEntry } from "@/lib/vocabulary/import";
import { createQuiz } from "./actions";

export function QuizForm() {
  const [error, submit, pending] = useActionState(createQuiz, "");
  const [rows, setRows] = useState<(VocabularyEntry & { id: number })[]>([]);
  const [paste, setPaste] = useState("");
  const [importMessage, setImportMessage] = useState("");
  const nextId = useRef(0);

  function importEntries() {
    const { entries, error, corrected } = parseVocabulary(paste);
    if (error || rows.length + entries.length > maxQuestions) {
      setImportMessage(error ?? "A quiz can contain up to 100 questions.");
      return;
    }
    const imported = entries.map((entry) => ({ ...entry, id: nextId.current++ }));
    setRows([...rows, ...imported]);
    setPaste("");
    setImportMessage(`Added ${entries.length} entries. Review the forms before saving.${
      corrected ? " Replaced the digit 1 with l in Latin forms." : ""
    }`);
  }

  return (
    <form className="quiz-form" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      startTransition(() => submit(form));
    }}>
      <label>Quiz title<input name="title" required maxLength={120} /></label>
      <fieldset>
        <legend>Import vocabulary</legend>
        <label>
          Paste the vocabulary list
          <textarea rows={6} value={paste} maxLength={50000} onChange={(event) => setPaste(event.target.value)} />
        </label>
        <button type="button" className="quiz-secondary" onClick={importEntries} disabled={!paste.trim() || pending}>
          Add pasted entries
        </button>
        {importMessage && <p role="status">{importMessage}</p>}
      </fieldset>
      {rows.map(({ id, kind, english, answers }, position) => (
        <fieldset key={id}>
          <legend>Question {position + 1}</legend>
          <label>
            Part of speech
            <select name="kind" value={kind} onChange={(event) => {
              const selected = event.target.value as VocabularyKind;
              setRows(rows.map((row) => row.id === id ? { ...row, kind: selected, answers: [] } : row));
            }}>
              {Object.entries(vocabularyFields).map(([value, { label }]) =>
                <option key={value} value={value}>{label}</option>
              )}
            </select>
          </label>
          <label>English translation<input name={`english-${position}`} defaultValue={english} required maxLength={240} /></label>
          <div key={kind} className="quiz-fields">
            {vocabularyFields[kind].answers.map((label, index) => (
              <label key={label}>{label}<input name={`answer-${position}-${index}`} defaultValue={answers[index]} required maxLength={maxAnswerLength} /></label>
            ))}
          </div>
          <button type="button" className="quiz-secondary" disabled={pending}
            onClick={() => setRows(rows.filter((row) => row.id !== id))}>Remove question</button>
        </fieldset>
      ))}
      {error && <p role="alert">{error}</p>}
      <div className="quiz-actions">
        <button type="button" className="quiz-secondary" disabled={rows.length >= maxQuestions || pending}
          onClick={() => {
            const id = nextId.current++;
            setRows([...rows, { id, kind: "NOUN", english: "", answers: [] }]);
          }}>Add question</button>
        <button disabled={!rows.length || pending}>{pending ? "Saving…" : "Save quiz"}</button>
      </div>
    </form>
  );
}
