-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "SentenceStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "VocabularyPartOfSpeech" AS ENUM ('NOUN', 'PLURAL_NOUN', 'INDECLINABLE_NOUN', 'ADVERB', 'ADJECTIVE', 'VERB');

-- CreateTable
CREATE TABLE "Sentence" (
    "id" TEXT NOT NULL,
    "uuid" UUID NOT NULL DEFAULT gen_random_uuid(),
    "latin" TEXT NOT NULL,
    "literalTranslation" TEXT,
    "translation" TEXT,
    "alternateTranslations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "source" TEXT,
    "difficulty" INTEGER NOT NULL DEFAULT 1,
    "vocabularyLevel" TEXT NOT NULL DEFAULT 'introductory',
    "grammarTopics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "SentenceStatus" NOT NULL DEFAULT 'DRAFT',
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sentence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lesson" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Lesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LessonSentence" (
    "lessonId" TEXT NOT NULL,
    "sentenceId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "LessonSentence_pkey" PRIMARY KEY ("lessonId","sentenceId")
);

-- CreateTable
CREATE TABLE "SentenceToken" (
    "id" TEXT NOT NULL,
    "sentenceId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "word" TEXT NOT NULL,
    "lemma" TEXT NOT NULL,
    "partOfSpeech" TEXT NOT NULL,
    "morphology" JSONB NOT NULL,
    "syntacticRole" TEXT,
    "headPosition" INTEGER,
    "meanings" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "SentenceToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnalysisRun" (
    "id" TEXT NOT NULL,
    "sentenceId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT,
    "version" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PROPOSED',
    "output" JSONB NOT NULL,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnalysisRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentAttempt" (
    "id" TEXT NOT NULL,
    "sentenceId" TEXT NOT NULL,
    "submittedTranslation" TEXT,
    "stageAnswers" JSONB NOT NULL DEFAULT '{}',
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyQuiz" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VocabularyQuiz_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyQuestion" (
    "id" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "english" TEXT NOT NULL,
    "partOfSpeech" "VocabularyPartOfSpeech" NOT NULL,
    "answers" TEXT[],

    CONSTRAINT "VocabularyQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Sentence_uuid_key" ON "Sentence"("uuid");

-- CreateIndex
CREATE UNIQUE INDEX "Sentence_latin_key" ON "Sentence"("latin");

-- CreateIndex
CREATE INDEX "Sentence_status_difficulty_idx" ON "Sentence"("status", "difficulty");

-- CreateIndex
CREATE INDEX "LessonSentence_sentenceId_idx" ON "LessonSentence"("sentenceId");

-- CreateIndex
CREATE UNIQUE INDEX "LessonSentence_lessonId_position_key" ON "LessonSentence"("lessonId", "position");

-- CreateIndex
CREATE INDEX "SentenceToken_lemma_idx" ON "SentenceToken"("lemma");

-- CreateIndex
CREATE UNIQUE INDEX "SentenceToken_sentenceId_position_key" ON "SentenceToken"("sentenceId", "position");

-- CreateIndex
CREATE INDEX "AnalysisRun_sentenceId_createdAt_idx" ON "AnalysisRun"("sentenceId", "createdAt");

-- CreateIndex
CREATE INDEX "StudentAttempt_sentenceId_createdAt_idx" ON "StudentAttempt"("sentenceId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "VocabularyQuestion_quizId_position_key" ON "VocabularyQuestion"("quizId", "position");

-- AddForeignKey
ALTER TABLE "LessonSentence" ADD CONSTRAINT "LessonSentence_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonSentence" ADD CONSTRAINT "LessonSentence_sentenceId_fkey" FOREIGN KEY ("sentenceId") REFERENCES "Sentence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SentenceToken" ADD CONSTRAINT "SentenceToken_sentenceId_fkey" FOREIGN KEY ("sentenceId") REFERENCES "Sentence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnalysisRun" ADD CONSTRAINT "AnalysisRun_sentenceId_fkey" FOREIGN KEY ("sentenceId") REFERENCES "Sentence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentAttempt" ADD CONSTRAINT "StudentAttempt_sentenceId_fkey" FOREIGN KEY ("sentenceId") REFERENCES "Sentence"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyQuestion" ADD CONSTRAINT "VocabularyQuestion_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "VocabularyQuiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;
