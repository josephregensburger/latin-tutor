# Sentence truthing workflow

1. Enter an authentic source sentence or a controlled, generated sentence. Record provenance when available.
2. Run LatinCy and a second parser on the same source text. Save each raw output with its provider, model, and version.
3. Align tokens to the source text and compare lemmas, morphology, and dependency links. Account for spelling conventions and flag unresolved token splits.
4. Send substantive conflicts to an LLM with the full sentence, the competing analyses, and the fields in dispute. Ask for grammatical evidence, plausible alternate readings, and literal or natural translations where the conflict affects meaning. Save the response as a proposal and keep unresolved cases open for review.
5. Check proposed corrections against a course answer key, published annotation, or qualified reviewer where available. Audit a sample of parser agreements for shared errors. Preserve genuine ambiguity and review English translations before approval.
6. Approve the sentence. Only approved records can be selected for student exercises.

Student exercise grading reads the stored approved answer data. It does not call an NLP parser or LLM. LLM feedback may explain a known grading result, but it does not decide whether the answer is correct.

Analysis runs are historical records. Re-running a newer model creates a new proposal and must not overwrite the approved annotation until a reviewer approves the change.
