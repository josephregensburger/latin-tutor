-- Synthetic, rollback-only fixture. Run on a disposable test database.
\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE first_achievement timestamptz;
BEGIN
  IF right(current_database(), 5) <> '_test' THEN
    RAISE EXCEPTION 'Expected a test database';
  END IF;
  INSERT INTO person(id,is_test_user) VALUES (-1,false),(-2,true);
  INSERT INTO competency(id,competency_key,language_code,title) VALUES
    (-1,'la.target','la','Target'),(-2,'la.one','la','One'),
    (-3,'la.two','la','Two'),(-4,'la.base','la','Base'),(-5,'xx.other','xx','Other');
  INSERT INTO competency_prerequisite(competency_id,prerequisite_id,language_code)
    VALUES (-1,-2,'la'),(-1,-3,'la'),(-2,-4,'la'),(-3,-4,'la');
  BEGIN
    INSERT INTO competency_prerequisite(competency_id,prerequisite_id,language_code) VALUES (-4,-1,'la');
    RAISE EXCEPTION 'Indirect cycle accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO competency_prerequisite(competency_id,prerequisite_id,language_code) VALUES (-4,-4,'la');
    RAISE EXCEPTION 'Self dependency accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO competency_prerequisite(competency_id,prerequisite_id,language_code) VALUES (-1,-2,'la');
    RAISE EXCEPTION 'Duplicate edge accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO competency_prerequisite(competency_id,prerequisite_id,language_code) VALUES (-1,-5,'la');
    RAISE EXCEPTION 'Cross-language edge accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;

  -- Achievement can be recorded without passing any prerequisite.
  INSERT INTO person_competency(person_id,competency_id,status,decision_source)
    VALUES (-1,-1,'ACHIEVED','MANUAL') RETURNING achieved_at INTO first_achievement;
  IF first_achievement IS NULL OR EXISTS (
    SELECT FROM person_competency WHERE person_id=-1 AND competency_id IN (-2,-3,-4)
  ) THEN RAISE EXCEPTION 'Achievement missing or propagated to prerequisites'; END IF;

  INSERT INTO person_competency(person_id,competency_id,status,decision_source)
    VALUES (-2,-1,'UNASSESSED','MANUAL'),(-2,-2,'ACHIEVED','SOFTWARE'),
           (-2,-3,'ACHIEVED','SOFTWARE'),(-2,-4,'ACHIEVED','SOFTWARE');
  IF NOT EXISTS (SELECT FROM person_competency WHERE person_id=-2 AND competency_id=-1
      AND status='UNASSESSED' AND achieved_at IS NULL) THEN
    RAISE EXCEPTION 'Prerequisites changed target status';
  END IF;
  UPDATE person_competency SET status='IN_PROGRESS',decision_source='SOFTWARE'
    WHERE person_id=-2 AND competency_id=-1;
  UPDATE person_competency SET status='ACHIEVED',decision_source='BUSINESS_RULE'
    WHERE person_id=-2 AND competency_id=-1;
  UPDATE person_competency SET status='NEEDS_REVIEW',decision_source='MANUAL'
    WHERE person_id=-2 AND competency_id=-1;
  IF NOT EXISTS (SELECT FROM person_competency WHERE person_id=-2 AND competency_id=-1
      AND status='NEEDS_REVIEW' AND achieved_at IS NULL)
    OR (SELECT array_agg(status::text ORDER BY id) FROM person_competency_history
        WHERE person_id=-2 AND competency_id=-1) IS DISTINCT FROM
          ARRAY['UNASSESSED','IN_PROGRESS','ACHIEVED','NEEDS_REVIEW']
    OR NOT EXISTS (SELECT FROM person_competency_history WHERE person_id=-2
        AND competency_id=-1 AND status='ACHIEVED' AND decision_source='BUSINESS_RULE') THEN
    RAISE EXCEPTION 'Reassessment history incorrect';
  END IF;
  IF NOT EXISTS (SELECT FROM person_competency WHERE person_id=-1 AND competency_id=-1
      AND status='ACHIEVED' AND achieved_at=first_achievement)
    OR (SELECT count(*) FROM person_competency_history WHERE person_id=-1) <> 1 THEN
    RAISE EXCEPTION 'Test decisions affected another person';
  END IF;
  BEGIN
    UPDATE person_competency SET person_id=-1 WHERE person_id=-2 AND competency_id=-2;
    RAISE EXCEPTION 'Owner change accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE person_competency_history SET status='ACHIEVED' WHERE person_id=-2;
    RAISE EXCEPTION 'History edit accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO person_competency_history(person_id,competency_id,status,decision_source,recorded_at)
      VALUES (-1,-1,'IN_PROGRESS','MANUAL',now());
    RAISE EXCEPTION 'Direct history insert accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;
ROLLBACK;
