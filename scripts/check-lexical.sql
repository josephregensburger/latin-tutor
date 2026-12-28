-- Synthetic fixtures. Run with psql on a disposable test database.
\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE
  invalid_bundle jsonb;
  failed_constraint text;
  feature_plan json;
BEGIN
  IF right(current_database(), 5) <> '_test' THEN
    RAISE EXCEPTION 'Expected a test database';
  END IF;
  INSERT INTO lexeme(id, language_code, lemma, part_of_speech)
    VALUES (-1,'la','fixture','NOUN'), (-2,'la','fixture','VERB');
  INSERT INTO latin_noun(lexeme_id, gender, number_restriction) VALUES (-1,'COMMON','BOTH');
  INSERT INTO word_form(id, lexeme_id, surface_form, search_form, features, origin, source_reference)
    VALUES (-1,-1,'fixture','fixture','{"Case":"Nom"}','IMPORTED','synthetic:1'),
           (-2,-1,'fixture','fixture','{"Case":"Acc"}','GENERATED','synthetic:rule:v1');
  -- ADR 004 allows new inherent properties but reserves relational fields.
  UPDATE lexeme SET inherent_features='{"syntheticProperty":false,"sampleCount":0,"sampleLabel":"test","lwnMorphology":"v1spid--1-"}' WHERE id=-1;
  FOREACH invalid_bundle IN ARRAY ARRAY['[]','null','"fixture"','{"irregular":true}',
      '{"fixture":null}','{"fixture":[]}','{"fixture":{}}','{"Fixture":true}',
      '{"lemma":"test"}','{"partOfSpeech":"NOUN"}','{"lwnMorphology":true}',
      '{"Gender":"Masc"}','{"number_restriction":"BOTH"}']::jsonb[] LOOP
    BEGIN
      INSERT INTO lexeme(id,language_code,lemma,part_of_speech,inherent_features)
        VALUES (-100,'la','fixture-invalid','NOUN',invalid_bundle);
      RAISE EXCEPTION 'Invalid inherent features accepted: %', invalid_bundle;
    EXCEPTION WHEN check_violation THEN
      GET STACKED DIAGNOSTICS failed_constraint = CONSTRAINT_NAME;
      IF failed_constraint NOT IN ('lexeme_inherent_features_schema_chk', 'lexeme_inherent_scalar_v2_chk') THEN RAISE; END IF;
    END;
  END LOOP;
  FOREACH invalid_bundle IN ARRAY ARRAY['[]','null','{"Case":"bogus"}','{"Case":["Nom"]}',
      '{"Person":1}','{"Case":"Nom","unknown":true}','{"irregular":true}']::jsonb[] LOOP
    BEGIN
      INSERT INTO word_form(id,lexeme_id,surface_form,search_form,features,origin,source_reference)
        VALUES (-100,-1,'fixture','fixture',invalid_bundle,'MANUAL','synthetic:invalid');
      RAISE EXCEPTION 'Invalid word form features accepted: %', invalid_bundle;
    EXCEPTION WHEN check_violation THEN
      GET STACKED DIAGNOSTICS failed_constraint = CONSTRAINT_NAME;
      IF failed_constraint <> 'word_form_features_schema_chk' THEN RAISE; END IF;
    END;
  END LOOP;
  INSERT INTO word_form(id,lexeme_id,surface_form,search_form,features,origin,source_reference) VALUES
    (-101,-1,'fixture','fixture','{"Case":"Nom","Number":"Sing"}','MANUAL','synthetic:101'),
    (-102,-2,'fixture','fixture','{}','MANUAL','synthetic:102');
  BEGIN
    INSERT INTO word_form(id,lexeme_id,surface_form,search_form,features,origin,source_reference)
      VALUES (-103,-1,'fixture','fixture','{"Number":"Sing","Case":"Nom"}','IMPORTED','synthetic:103');
    RAISE EXCEPTION 'Reordered duplicate analysis accepted';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS failed_constraint = CONSTRAINT_NAME;
    IF failed_constraint <> 'word_form_lexeme_surface_features_key' THEN RAISE; END IF;
  END;
  INSERT INTO principal_part_role(id,language_code,part_of_speech,code,description)
    VALUES (-100,'la','VERB','fixture','Synthetic role');
  INSERT INTO principal_part(lexeme_id,language_code,part_of_speech,role_id,ordinal,citation_text,word_form_id)
    VALUES (-2,'la','VERB',-100,1,'fixture',-102);
  BEGIN
    UPDATE principal_part SET word_form_id=-101 WHERE lexeme_id=-2 AND role_id=-100;
    RAISE EXCEPTION 'Cross-lexeme principal part accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE principal_part SET ordinal=0 WHERE lexeme_id=-2 AND role_id=-100;
    RAISE EXCEPTION 'Zero principal part ordinal accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  IF (SELECT count(*) FROM principal_part_role WHERE language_code='la' AND
    ((part_of_speech='NOUN' AND code IN ('NOMINATIVE_SINGULAR','GENITIVE_SINGULAR','NOMINATIVE_PLURAL','GENITIVE_PLURAL')) OR
     (part_of_speech='VERB' AND code IN ('PRESENT_ACTIVE_INDICATIVE_1SG','PRESENT_ACTIVE_INFINITIVE',
       'PERFECT_ACTIVE_INDICATIVE_1SG','PERFECT_PASSIVE_PARTICIPLE')))) <> 8 THEN
    RAISE EXCEPTION 'Missing Latin principal part roles';
  END IF;
  INSERT INTO principal_part_source(lexeme_id,role_id,source_reference)
    VALUES (-2,-100,'fixture:one'),(-2,-100,'fixture:two');
  BEGIN
    INSERT INTO principal_part_source(lexeme_id,role_id,source_reference) VALUES (-2,-100,'fixture:one');
    RAISE EXCEPTION 'Duplicate principal part citation';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE principal_part SET citation_text=' ' WHERE lexeme_id=-2;
    RAISE EXCEPTION 'Empty citation accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE principal_part SET availability='UNAVAILABLE', citation_text=NULL WHERE lexeme_id=-2;
    RAISE EXCEPTION 'Unavailable citation with word form accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  UPDATE principal_part SET availability='UNKNOWN', citation_text=NULL, word_form_id=NULL WHERE lexeme_id=-2;
  UPDATE principal_part SET availability='UNAVAILABLE' WHERE lexeme_id=-2;
  UPDATE principal_part SET availability='NOT_APPLICABLE' WHERE lexeme_id=-2;
  BEGIN
    UPDATE principal_part SET availability='PRESENT' WHERE lexeme_id=-2;
    RAISE EXCEPTION 'Present citation without text accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  -- Tiny fixtures favor a sequential scan. Check index eligibility, not speed.
  SET LOCAL enable_seqscan = off;
  EXECUTE $plan$EXPLAIN (FORMAT JSON) SELECT id FROM public.word_form
    WHERE features @> '{"Case":"Nom"}'::jsonb$plan$ INTO feature_plan;
  IF position('word_form_features_idx' IN feature_plan::text) = 0 THEN
    RAISE EXCEPTION 'Feature containment cannot use the GIN index';
  END IF;
  SET LOCAL enable_seqscan = DEFAULT;
  UPDATE word_form SET origin = 'MANUAL' WHERE id = -1;
  BEGIN
    UPDATE word_form SET origin = 'INVALID' WHERE id = -1;
    RAISE EXCEPTION 'Unknown origin accepted';
  EXCEPTION WHEN invalid_text_representation THEN NULL;
  END;
  BEGIN
    UPDATE word_form SET source_reference = NULL WHERE id = -1;
    RAISE EXCEPTION 'Missing reference accepted';
  EXCEPTION WHEN not_null_violation THEN NULL;
  END;
  BEGIN
    UPDATE word_form SET source_reference = E' \t' WHERE id = -1;
    RAISE EXCEPTION 'Blank reference accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  IF EXISTS (SELECT FROM word_form WHERE id IN (-1,-2) AND review_status IS DISTINCT FROM 'PENDING') THEN
    RAISE EXCEPTION 'Expected pending review by default';
  END IF;
  UPDATE word_form SET review_status = 'APPROVED' WHERE id = -1;
  UPDATE word_form SET review_status = 'REJECTED' WHERE id = -2;
  BEGIN
    UPDATE word_form SET review_status = 'INVALID' WHERE id = -1;
    RAISE EXCEPTION 'Unknown review status accepted';
  EXCEPTION WHEN invalid_text_representation THEN NULL;
  END;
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
  -- A repeated gloss can represent distinct meanings with different government.
  INSERT INTO lexeme(id, language_code, lemma, part_of_speech)
    VALUES (-3,'la','fixture-a','PREPOSITION'), (-4,'la','fixture-b','PREPOSITION');
  INSERT INTO latin_preposition(lexeme_id, placement)
    VALUES (-3,'PREPOSITIVE'), (-4,'PREPOSITIVE');
  INSERT INTO lexical_sense(id, lexeme_id, definition)
    VALUES (-10,-3,'meaning A'),
           (-11,-3,'meaning B');
  IF EXISTS (SELECT FROM lexical_sense WHERE id IN (-10,-11) AND review_status IS DISTINCT FROM 'PENDING') THEN
    RAISE EXCEPTION 'Expected pending sense by default';
  END IF;
  INSERT INTO lexical_gloss(id, sense_id, language_code, gloss)
    VALUES (-12,-10,'en','fixture'), (-13,-10,'en','alternative'), (-14,-10,'fr','fixture');
  INSERT INTO lexical_sense_source(sense_id, source_reference) VALUES (-10,'fixture:a'),(-10,'fixture:b');
  INSERT INTO lexical_gloss_source(gloss_id, source_reference) VALUES (-12,'fixture:c'),(-12,'fixture:d');
  BEGIN
    INSERT INTO lexical_gloss_source(gloss_id, source_reference) VALUES (-12,'fixture:c');
    RAISE EXCEPTION 'Repeated citation accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO lexical_gloss(sense_id, language_code, gloss) VALUES (-10,'en','fixture');
    RAISE EXCEPTION 'Repeated gloss accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  UPDATE lexical_sense SET review_status = 'APPROVED' WHERE id = -10;
  UPDATE lexical_sense SET review_status = 'REJECTED' WHERE id = -11;
  BEGIN
    IF EXISTS (SELECT FROM lexical_gloss WHERE sense_id=-10 AND review_status <> 'PENDING') THEN
      RAISE EXCEPTION 'Sense approval affected glosses';
    END IF;
    UPDATE lexical_gloss SET gloss = ' ' WHERE id = -12;
    RAISE EXCEPTION 'Invalid sense gloss accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE lexical_sense_source SET source_reference = E'\t' WHERE sense_id = -10;
    RAISE EXCEPTION 'Invalid sense source_reference accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE lexical_sense_source SET source_reference = NULL WHERE sense_id = -10;
    RAISE EXCEPTION 'Invalid sense source_reference accepted';
  EXCEPTION WHEN not_null_violation THEN NULL;
  END;
  BEGIN
    UPDATE lexical_sense SET review_status = 'INVALID' WHERE id = -10;
    RAISE EXCEPTION 'Invalid sense review_status accepted';
  EXCEPTION WHEN invalid_text_representation THEN NULL;
  END;
  INSERT INTO latin_preposition_government(lexeme_id, sense_id, governed_case)
    VALUES (-3,-10,'ACCUSATIVE'), (-3,-11,'ABLATIVE');
  BEGIN
    INSERT INTO latin_preposition_government(lexeme_id, sense_id, governed_case)
      VALUES (-4,-10,'ABLATIVE');
    RAISE EXCEPTION 'Preposition accepted another lexeme’s sense';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO latin_preposition_government(lexeme_id, sense_id, governed_case)
      VALUES (-3,-10,'ACCUSATIVE');
    RAISE EXCEPTION 'Duplicate sense and case accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  INSERT INTO semantic_class(id, class_key, label, parent_id) VALUES
    (-20,'fixture_root','Root',NULL), (-21,'fixture_child','Child',-20),
    (-22,'fixture_leaf','Leaf',-21), (-23,'fixture_other','Other',NULL);
  INSERT INTO sense_semantic_class(sense_id,class_id) VALUES (-10,-22),(-10,-23),(-11,-23);
  BEGIN
    UPDATE semantic_class SET parent_id=-22 WHERE id=-20;
    RAISE EXCEPTION 'Expected check_violation';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE semantic_class SET parent_id=-23 WHERE id=-23;
    RAISE EXCEPTION 'Expected check_violation';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE semantic_class SET label=' ' WHERE id=-22;
    RAISE EXCEPTION 'Expected check_violation';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE semantic_class SET class_key='fixture_leaf' WHERE id=-23;
    RAISE EXCEPTION 'Expected unique_violation';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE semantic_class SET parent_id=-999 WHERE id=-23;
    RAISE EXCEPTION 'Expected foreign_key_violation';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO sense_semantic_class(sense_id,class_id) VALUES (-10,-22);
    RAISE EXCEPTION 'Expected unique_violation';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO sense_semantic_class(sense_id,class_id) VALUES (-10,-999);
    RAISE EXCEPTION 'Expected foreign_key_violation';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO sense_semantic_class(sense_id,class_id) VALUES (-999,-22);
    RAISE EXCEPTION 'Expected foreign_key_violation';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    DELETE FROM semantic_class WHERE id=-20;
    RAISE EXCEPTION 'Expected foreign_key_violation';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    DELETE FROM semantic_class WHERE id=-22;
    RAISE EXCEPTION 'Expected foreign_key_violation';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  INSERT INTO lexical_sense(id,lexeme_id) VALUES (-30,-2), (-31,-2);
  INSERT INTO verb_frame(id,lexeme_id,language_code,sense_id,construction_key,reflexive_allowed)
    VALUES (-40,-2,'la',-30,'fixture-a',true), (-41,-2,'la',-30,'fixture-b',false),
           (-42,-2,'la',-31,'fixture-a',DEFAULT);
  INSERT INTO frame_role(id,frame_id,role_name,is_required) VALUES
    (-50,-40,'agent',DEFAULT), (-51,-40,'patient',false), (-52,-41,'agent',DEFAULT);
  INSERT INTO frame_role_class(role_id,class_id) VALUES (-50,-20),(-50,-23),(-51,-20);
  IF (SELECT reflexive_allowed FROM verb_frame WHERE id=-42) IS NOT NULL
    OR (SELECT is_required FROM frame_role WHERE id=-50) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Incorrect frame defaults';
  END IF;
  BEGIN
    UPDATE verb_frame SET lexeme_id=-3, sense_id=-10, part_of_speech='PREPOSITION' WHERE id=-40;
    RAISE EXCEPTION 'Nonverb frame accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE verb_frame SET sense_id=-10 WHERE id=-40;
    RAISE EXCEPTION 'Unrelated sense accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE verb_frame SET language_code='xx' WHERE id=-40;
    RAISE EXCEPTION 'Wrong language accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE verb_frame SET construction_key=' ' WHERE id=-40;
    RAISE EXCEPTION 'Blank key accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE verb_frame SET construction_key='fixture-a' WHERE id=-41;
    RAISE EXCEPTION 'Duplicate construction accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE frame_role SET role_name=' ' WHERE id=-50;
    RAISE EXCEPTION 'Blank role accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE frame_role SET role_name='agent' WHERE id=-51;
    RAISE EXCEPTION 'Duplicate role accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO frame_role_class(role_id,class_id) VALUES (-50,-20);
    RAISE EXCEPTION 'Duplicate permission accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE frame_role_class SET class_id=-999 WHERE role_id=-51;
    RAISE EXCEPTION 'Missing class accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    DELETE FROM verb_frame WHERE id=-40;
    RAISE EXCEPTION 'Deletion of referenced frame accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    DELETE FROM frame_role WHERE id=-50;
    RAISE EXCEPTION 'Deletion of referenced role accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
END $$;
ROLLBACK;
