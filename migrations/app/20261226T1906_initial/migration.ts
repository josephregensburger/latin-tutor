#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0022876948c44f8b24855ee025175c3396a4c8cb3971748fc7cc3dffaabe846d/contract';
import endContract from '../../snapshots/0022876948c44f8b24855ee025175c3396a4c8cb3971748fc7cc3dffaabe846d/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'SentenceStatus',
        members: ['DRAFT', 'IN_REVIEW', 'APPROVED', 'ARCHIVED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'VocabularyPartOfSpeech',
        members: [
          'NOUN',
          'PLURAL_NOUN',
          'INDECLINABLE_NOUN',
          'ADVERB',
          'ADJECTIVE',
          'VERB',
          'CONJUNCTION',
          'ONE_TERMINATION_ADJECTIVE',
          'TWO_TERMINATION_ADJECTIVE',
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'AnalysisRun',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('model', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('output', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('provider', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('reviewedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('sentenceId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PROPOSED'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('version', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Lesson',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'LessonSentence',
        columns: [
          col('lessonId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('sentenceId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['lessonId', 'sentenceId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Sentence',
        columns: [
          col('alternateTranslations', 'text[]', {
            default: lit([]),
            codecRef: { codecId: 'pg/text@1', many: true },
          }),
          col('approvedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('difficulty', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('grammarTopics', 'text[]', {
            default: lit([]),
            codecRef: { codecId: 'pg/text@1', many: true },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('latin', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('literalTranslation', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('source', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', '"SentenceStatus"', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'SentenceStatus' } },
          }),
          col('translation', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('uuid', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('vocabularyLevel', 'text', {
            notNull: true,
            default: lit('introductory'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'SentenceToken',
        columns: [
          col('headPosition', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('lemma', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('meanings', 'text[]', {
            default: lit([]),
            codecRef: { codecId: 'pg/text@1', many: true },
          }),
          col('morphology', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('partOfSpeech', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('sentenceId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('syntacticRole', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('word', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'StudentAttempt',
        columns: [
          col('completedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sentenceId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('stageAnswers', 'jsonb', {
            notNull: true,
            default: lit({}),
            codecRef: { codecId: 'pg/jsonb@1' },
          }),
          col('submittedTranslation', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'VocabularyQuestion',
        columns: [
          col('answers', 'text[]', { codecRef: { codecId: 'pg/text@1', many: true } }),
          col('english', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('partOfSpeech', '"VocabularyPartOfSpeech"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'VocabularyPartOfSpeech' } },
          }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('quizId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'VocabularyQuiz',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AnalysisRun',
        index: 'AnalysisRun_sentenceId_createdAt_idx',
        columns: ['sentenceId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LessonSentence',
        index: 'LessonSentence_lessonId_position_key',
        columns: ['lessonId', 'position'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'LessonSentence',
        index: 'LessonSentence_sentenceId_idx',
        columns: ['sentenceId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Sentence',
        index: 'Sentence_latin_key',
        columns: ['latin'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Sentence',
        index: 'Sentence_status_difficulty_idx',
        columns: ['status', 'difficulty'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Sentence',
        index: 'Sentence_uuid_key',
        columns: ['uuid'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'SentenceToken',
        index: 'SentenceToken_lemma_idx',
        columns: ['lemma'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SentenceToken',
        index: 'SentenceToken_sentenceId_position_key',
        columns: ['sentenceId', 'position'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'StudentAttempt',
        index: 'StudentAttempt_sentenceId_createdAt_idx',
        columns: ['sentenceId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VocabularyQuestion',
        index: 'VocabularyQuestion_quizId_position_key',
        columns: ['quizId', 'position'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AnalysisRun',
        foreignKey: {
          name: 'AnalysisRun_sentenceId_fkey',
          columns: ['sentenceId'],
          references: { schema: 'public', table: 'Sentence', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'LessonSentence',
        foreignKey: {
          name: 'LessonSentence_lessonId_fkey',
          columns: ['lessonId'],
          references: { schema: 'public', table: 'Lesson', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'LessonSentence',
        foreignKey: {
          name: 'LessonSentence_sentenceId_fkey',
          columns: ['sentenceId'],
          references: { schema: 'public', table: 'Sentence', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'SentenceToken',
        foreignKey: {
          name: 'SentenceToken_sentenceId_fkey',
          columns: ['sentenceId'],
          references: { schema: 'public', table: 'Sentence', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'StudentAttempt',
        foreignKey: {
          name: 'StudentAttempt_sentenceId_fkey',
          columns: ['sentenceId'],
          references: { schema: 'public', table: 'Sentence', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'VocabularyQuestion',
        foreignKey: {
          name: 'VocabularyQuestion_quizId_fkey',
          columns: ['quizId'],
          references: { schema: 'public', table: 'VocabularyQuiz', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
