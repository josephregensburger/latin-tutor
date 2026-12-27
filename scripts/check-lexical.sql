-- Synthetic fixtures. Run with psql on a disposable test database.
\set ON_ERROR_STOP on
BEGIN;
DO $$
BEGIN
  IF right(current_database(), 5) <> '_test' THEN
    RAISE EXCEPTION 'Expected a test database';
  END IF;
  INSERT INTO lexeme(id, language_code, lemma, part_of_speech)
    VALUES (-1,'la','fixture','NOUN'), (-2,'la','fixture','VERB');
  INSERT INTO latin_noun(lexeme_id, gender, number_restriction) VALUES (-1,'COMMON','BOTH');
  INSERT INTO word_form(id, lexeme_id, surface_form, search_form, features, origin)
    VALUES (-1,-1,'fixture','fixture','{"Case":"Nom"}','synthetic'),
           (-2,-1,'fixture','fixture','{"Case":"Acc"}','synthetic');
  BEGIN
    UPDATE word_form SET features = '{"Case":"invalid"}' WHERE id = -1;
    RAISE EXCEPTION 'Invalid feature accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE lexeme SET inherent_features = '[]' WHERE id = -1;
    RAISE EXCEPTION 'Invalid bundle accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE word_form SET features = '{"Case":"Acc"}' WHERE id = -1;
    RAISE EXCEPTION 'Duplicate analysis accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO latin_noun(lexeme_id, gender, number_restriction) VALUES (-2,'COMMON','BOTH');
    RAISE EXCEPTION 'Verb accepted as noun';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
END $$;
ROLLBACK;
