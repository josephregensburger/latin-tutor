-- Synthetic only. All fixture rows and the helper roll back.
\set ON_ERROR_STOP on
BEGIN;
DO $$
BEGIN
  IF right(current_database(), 5) <> '_test' THEN
    RAISE EXCEPTION 'Expected a test database';
  END IF;
END $$;

CREATE FUNCTION pg_temp.expect_failure(statement text, expected text DEFAULT '23514')
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE statement;
  EXCEPTION WHEN OTHERS THEN
    IF SQLSTATE = expected THEN RETURN; END IF;
    RAISE;
  END;
  RAISE EXCEPTION 'Unexpected success: %', statement;
END $$;

INSERT INTO person(id,is_test_user) VALUES (-1,false),(-2,true);
INSERT INTO competency(id,competency_key,language_code,title) VALUES (-1,'la.fixture','la','Fixture');
INSERT INTO practice_assessment(id,person_id) VALUES (-1,-1),(-2,-2);
SELECT pg_temp.expect_failure('INSERT INTO practice_assessment(id) VALUES (-3)', '23502');
SELECT pg_temp.expect_failure('UPDATE practice_assessment SET person_id=-2 WHERE id=-1');
INSERT INTO practice_item(id,assessment_id,ordinal,mode,prompt,template_key,template_version,
  answer_policy_key,answer_policy_version)
VALUES (-1,-1,1,'LEARN','Example','fixture',1,NULL,NULL),
       (-2,-1,2,'GUIDED','Question','fixture',1,'exact',1),
       (-3,-1,3,'INDEPENDENT','Transfer','fixture',1,'exact',1),
       (-4,-2,1,'EXAM','Exam','fixture',1,'exact',1);

SELECT pg_temp.expect_failure('UPDATE practice_item SET served_at=now() WHERE id=-2');
SELECT pg_temp.expect_failure('UPDATE practice_item SET assessment_id=-2 WHERE id=-2');
SELECT pg_temp.expect_failure('UPDATE practice_item SET ordinal=2 WHERE id=-3', '23505');
SELECT pg_temp.expect_failure('UPDATE practice_item SET word_form_id=-9 WHERE id=-2');
SELECT pg_temp.expect_failure($q$UPDATE practice_item SET seed='x' WHERE id=-2$q$);
INSERT INTO practice_item_competency(item_id,competency_id,cognitive_level,knowledge_type)
  SELECT id,-1,'APPLY','PROCEDURAL' FROM practice_item WHERE id IN (-1,-2,-3,-4);
INSERT INTO practice_accepted_answer(item_id,ordinal,answer)
  VALUES (-2,1,'ā'),(-2,2,'a'),(-3,1,'x'),(-4,1,'y');
SELECT pg_temp.expect_failure('INSERT INTO practice_response(item_id,unsure) VALUES (-3,true)');
UPDATE practice_item SET served_at=now() WHERE id IN (-1,-2,-3,-4);
SELECT pg_temp.expect_failure($q$UPDATE practice_item SET prompt='changed' WHERE id=-2$q$);
SELECT pg_temp.expect_failure('DELETE FROM practice_accepted_answer WHERE item_id=-2');
SELECT pg_temp.expect_failure('DELETE FROM practice_item_competency WHERE item_id=-2');
SELECT pg_temp.expect_failure($q$INSERT INTO practice_accepted_answer(item_id,ordinal,answer) VALUES (-2,3,'extra')$q$);
SELECT pg_temp.expect_failure('UPDATE practice_item SET hints_used=1 WHERE id=-3');
SELECT pg_temp.expect_failure('INSERT INTO practice_response(item_id,unsure) VALUES (-1,true)');
UPDATE practice_item SET acknowledged_at=now() WHERE id=-1;
UPDATE practice_item SET hints_used=1 WHERE id=-2;
SELECT pg_temp.expect_failure('UPDATE practice_item SET hints_used=0 WHERE id=-2');
SELECT pg_temp.expect_failure('UPDATE practice_assessment SET completed_at=now() WHERE id=-1');
SELECT pg_temp.expect_failure('INSERT INTO practice_response(item_id,unsure) VALUES (-3,false)');
SELECT pg_temp.expect_failure('INSERT INTO practice_response(item_id,unsure,correct) VALUES (-3,true,false)');
SELECT pg_temp.expect_failure($q$INSERT INTO practice_response(item_id,unsure,answer) VALUES (-3,true,'x')$q$);
INSERT INTO practice_response(item_id,unsure,answer,confidence,correct,feedback_shown_at)
  VALUES (-2,false,'ā','UNCERTAIN',true,now());
INSERT INTO practice_response(item_id,unsure) VALUES (-3,true);
SELECT pg_temp.expect_failure('INSERT INTO practice_response(item_id,unsure) VALUES (-3,true)', '23505');
SELECT pg_temp.expect_failure('UPDATE practice_item SET hints_used=2 WHERE id=-2');
SELECT pg_temp.expect_failure($q$UPDATE practice_response SET answer='new' WHERE item_id=-2$q$);
SELECT pg_temp.expect_failure('DELETE FROM practice_response WHERE item_id=-3');
UPDATE practice_assessment SET completed_at=now() WHERE id=-1;
SELECT pg_temp.expect_failure('UPDATE practice_assessment SET completed_at=NULL WHERE id=-1');
INSERT INTO practice_response(item_id,unsure,answer) VALUES (-4,false,'y');
SELECT pg_temp.expect_failure('UPDATE practice_response SET feedback_shown_at=now() WHERE item_id=-4');
UPDATE practice_assessment SET completed_at=now() WHERE id=-2;
UPDATE practice_response SET feedback_shown_at=now(),correct=true WHERE item_id=-4;
DO $$
BEGIN
  IF (SELECT count(*) FROM practice_response r JOIN practice_item i ON i.id=r.item_id
      JOIN practice_assessment a ON a.id=i.assessment_id WHERE a.person_id=-1) <> 2
      OR NOT EXISTS (SELECT FROM practice_response WHERE item_id=-3 AND unsure AND correct IS NULL AND confidence IS NULL)
      OR NOT EXISTS (SELECT FROM practice_response WHERE item_id=-4 AND correct AND confidence IS NULL)
      OR EXISTS (SELECT FROM person_competency WHERE person_id IN (-1,-2)) THEN
    RAISE EXCEPTION 'Unexpected evidence or competency change';
  END IF;
END $$;
ROLLBACK;
