-- Synthetic fixtures only. Run with psql against a disposable test database.
\set ON_ERROR_STOP on
BEGIN;
DO $$
BEGIN
  IF right(current_database(), 5) <> '_test' THEN
    RAISE EXCEPTION 'Expected a test database';
  END IF;
  INSERT INTO course_run(id,course_key,name,academic_year,language_code)
    VALUES (-1,'fixture-one','Fixture','synthetic','la'),
           (-2,'fixture-two','Fixture','synthetic','la');
  INSERT INTO course_day(id,course_run_id,quarter_number,day_number)
    VALUES (-1,-1,1,1), (-2,-1,2,1), (-3,-2,1,1);
  IF EXISTS (SELECT FROM course_day WHERE id=-1 AND calendar_date IS NOT NULL) THEN
    RAISE EXCEPTION 'Unknown date was populated';
  END IF;
  INSERT INTO source_document(id,source_key,title,revision)
    VALUES (-1,'fixture-original','Fixture',NULL),
           (-2,'fixture-revised','Fixture','v2'),
           (-3,'fixture-extract','Fixture',NULL);
  UPDATE source_document SET title='Corrected fixture', source_key='fixture-original' WHERE id=-1;
  BEGIN
    UPDATE source_document SET source_key='replacement' WHERE id=-1;
    RAISE EXCEPTION 'Source key changed';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO source_document(id,source_key,title) VALUES (-4,'fixture-original','Duplicate');
    RAISE EXCEPTION 'Duplicate source key accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE source_document SET revision=' ' WHERE id=-1;
    RAISE EXCEPTION 'Blank revision accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE course_run SET course_key='fixture-one' WHERE id=-2;
    RAISE EXCEPTION 'Duplicate course key accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE course_run SET name=' ' WHERE id=-1;
    RAISE EXCEPTION 'Blank name accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE course_day SET quarter_number=1 WHERE id=-2;
    RAISE EXCEPTION 'Duplicate day accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE course_day SET day_number=0 WHERE id=-1;
    RAISE EXCEPTION 'Zero day accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE course_day SET quarter_number=-1 WHERE id=-1;
    RAISE EXCEPTION 'Negative quarter accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    DELETE FROM course_run WHERE id=-1;
    RAISE EXCEPTION 'Referenced course deleted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  -- Repeated positions for one lexeme, with two selected meanings at position 1.
  INSERT INTO lexeme(id,language_code,lemma,part_of_speech) VALUES
    (-10,'la','fixture-a','NOUN'),(-11,'la','fixture-b','NOUN'),(-12,'xx','fixture-c','NOUN');
  INSERT INTO lexical_sense(id,lexeme_id) VALUES (-20,-10),(-21,-10),(-22,-11);
  INSERT INTO lexical_gloss(id,sense_id,language_code,gloss) VALUES
    (-23,-20,'en','first'),(-24,-21,'en','second'),(-25,-22,'en','third');
  INSERT INTO lexical_sense_source(sense_id,source_document_id,source_reference)
    VALUES (-20,-1,'row 1'),(-20,-2,'row 1');
  INSERT INTO lexical_gloss_source(gloss_id,source_document_id,source_reference)
    VALUES (-23,-1,'row 1'),(-23,-2,'row 1');
  BEGIN
    INSERT INTO lexical_gloss_source(gloss_id,source_document_id,source_reference)
      VALUES (-23,-1,'row 1');
    RAISE EXCEPTION 'Duplicate registered source accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  INSERT INTO curriculum_list(id,course_run_id,language_code,list_key,title,kind,source_document_id,source_locator)
    VALUES (-30,-1,'la','fixture','Fixture','VOCABULARY',-1,'fixture:page'),
           (-31,-2,'la','fixture','Manual','OTHER',NULL,NULL);
  INSERT INTO curriculum_list_member(list_id,ordinal,language_code,lexeme_id)
    VALUES (-30,1,'la',-10),(-30,3,'la',-10),(-31,1,'la',-11);
  INSERT INTO curriculum_list_member_lexeme(list_id,ordinal,language_code,lexeme_id)
    VALUES (-30,1,'la',-10),(-30,3,'la',-10),(-31,1,'la',-11);
  SET CONSTRAINTS member_required_link_fk IMMEDIATE;
  BEGIN
    INSERT INTO curriculum_list_member(list_id,ordinal,language_code,lexeme_id)
      VALUES (-30,5,'la',-10);
    RAISE EXCEPTION 'Empty membership accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    DELETE FROM curriculum_list_member_lexeme WHERE list_id=-30 AND ordinal=3;
    RAISE EXCEPTION 'Last link removed';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO curriculum_list_member_lexeme(list_id,ordinal,language_code,lexeme_id)
      VALUES (-30,1,'la',-10);
    RAISE EXCEPTION 'Duplicate lexeme link accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO curriculum_list_member_lexeme(list_id,ordinal,language_code,lexeme_id)
      VALUES (-30,1,'la',-12);
    RAISE EXCEPTION 'Foreign language link accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO curriculum_list_member_lexeme(list_id,ordinal,language_code,lexeme_id)
      VALUES (-30,1,'xx',-12);
    RAISE EXCEPTION 'Link with foreign member language accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  INSERT INTO curriculum_list_member_sense(list_id,ordinal,lexeme_id,sense_id)
    VALUES (-30,1,-10,-20),(-30,1,-10,-21);
  IF (SELECT count(*) FROM curriculum_list_member_sense WHERE list_id=-30 AND ordinal=1) <> 2 THEN
    RAISE EXCEPTION 'Expected two senses at one position';
  END IF;
  BEGIN
    UPDATE curriculum_list SET course_run_id=-1 WHERE id=-31;
    RAISE EXCEPTION 'Duplicate list key accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE curriculum_list SET source_locator='fixture' WHERE id=-31;
    RAISE EXCEPTION 'Locator without document accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE curriculum_list SET title=' ' WHERE id=-31;
    RAISE EXCEPTION 'Blank title accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE curriculum_list SET language_code='xx' WHERE id=-31;
    RAISE EXCEPTION 'Course language mismatch accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE curriculum_list_member SET lexeme_id=-12 WHERE list_id=-30 AND ordinal=3;
    RAISE EXCEPTION 'Foreign language lexeme accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE curriculum_list_member SET ordinal=0 WHERE list_id=-30 AND ordinal=3;
    RAISE EXCEPTION 'Invalid position accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE curriculum_list_member SET ordinal=1 WHERE list_id=-30 AND ordinal=3;
    RAISE EXCEPTION 'Duplicate position accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO curriculum_list_member_sense(list_id,ordinal,lexeme_id,sense_id) VALUES (-30,1,-10,-20);
    RAISE EXCEPTION 'Duplicate selection accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE curriculum_list_member_sense SET sense_id=-22 WHERE sense_id=-20;
    RAISE EXCEPTION 'Unrelated sense accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE curriculum_list_member_sense SET lexeme_id=-11,sense_id=-22 WHERE sense_id=-20;
    RAISE EXCEPTION 'Unrelated membership accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    DELETE FROM curriculum_list_member WHERE list_id=-30 AND ordinal=1;
    RAISE EXCEPTION 'Deletion of selected member accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  INSERT INTO curriculum_list_member_lexeme(list_id,ordinal,language_code,lexeme_id)
    VALUES (-30,1,'la',-11);
  INSERT INTO curriculum_list_member_sense(list_id,ordinal,lexeme_id,sense_id)
    VALUES (-30,1,-11,-22);
  INSERT INTO curriculum_list_member_gloss(list_id,ordinal,sense_id,gloss_id)
    VALUES (-30,1,-22,-25);
  BEGIN
    DELETE FROM curriculum_list_member_lexeme WHERE list_id=-30 AND ordinal=1 AND lexeme_id=-11;
    RAISE EXCEPTION 'Removed link with selected sense';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  INSERT INTO curriculum_list_member_gloss(list_id,ordinal,sense_id,gloss_id) VALUES (-30,1,-20,-23);
  BEGIN
    INSERT INTO curriculum_list_member_gloss(list_id,ordinal,sense_id,gloss_id) VALUES (-30,1,-20,-24);
    RAISE EXCEPTION 'Gloss from a different sense accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO curriculum_list_member_gloss(list_id,ordinal,sense_id,gloss_id) VALUES (-30,3,-20,-23);
    RAISE EXCEPTION 'Gloss without selected sense accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  INSERT INTO school_activity(id,course_run_id,kind,origin,title,coverage) VALUES
    (-40,-1,'QUIZ','VERBAL','Fixture A','ANNOUNCEMENT_ONLY'),
    (-41,-1,'QUIZ','MANUAL','Fixture B','STUDY_SPECIFICATION'),
    (-42,-1,'HOMEWORK','MANUAL','Fixture C','ASSIGNED_PROMPTS');
  UPDATE school_activity SET course_day_id=-1 WHERE id IN (-40,-41);
  UPDATE school_activity SET source_document_id=-1 WHERE id=-42;
  INSERT INTO activity_section(id,activity_id,course_run_id,ordinal,task_type) VALUES
    (-50,-41,-1,1,'LEXICAL_RECALL'),(-51,-42,-1,2,'FORM_ANALYSIS');
  INSERT INTO section_curriculum_list(course_run_id,section_id,list_id) VALUES (-1,-50,-30),(-1,-51,-30);
  INSERT INTO school_item(id,section_id,ordinal,prompt,source_locator)
    VALUES (-60,-51,1,'Synthetic prompt','fixture:1');
  IF EXISTS (SELECT FROM activity_section WHERE id=-50 AND
    (expected_count IS NOT NULL OR max_points IS NOT NULL)) THEN
    RAISE EXCEPTION 'Unknown quantities were populated';
  END IF;
  BEGIN
    UPDATE school_activity SET course_day_id=-3 WHERE id=-40;
    RAISE EXCEPTION 'Foreign day accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE section_curriculum_list SET list_id=-31 WHERE section_id=-50;
    RAISE EXCEPTION 'Foreign list accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE school_activity SET origin='GENERATED' WHERE id=-40;
    RAISE EXCEPTION 'Generated school work accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE school_activity SET origin='DOCUMENT' WHERE id=-40;
    RAISE EXCEPTION 'Missing document accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE school_activity SET source_code='same' WHERE id IN (-40,-41);
    RAISE EXCEPTION 'Duplicate known code accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE activity_section SET expected_count=-1 WHERE id=-50;
    RAISE EXCEPTION 'Negative count accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE activity_section SET source_locator='fixture' WHERE id=-50;
    RAISE EXCEPTION 'Unlinked citation accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE school_item SET max_points=-1 WHERE id=-60;
    RAISE EXCEPTION 'Negative points accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE school_item SET prompt=' ' WHERE id=-60;
    RAISE EXCEPTION 'Empty prompt accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE school_item SET section_id=-50 WHERE id=-60;
    RAISE EXCEPTION 'Item on study guide accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE school_activity SET coverage='ANNOUNCEMENT_ONLY' WHERE id=-42;
    RAISE EXCEPTION 'Coverage downgrade accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE school_activity SET source_document_id=NULL WHERE id=-42;
    RAISE EXCEPTION 'Orphaned item citation accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE activity_section SET activity_id=-41 WHERE id=-51;
    RAISE EXCEPTION 'Incompatible section move accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO school_item(id,section_id,ordinal,prompt) VALUES (-61,-50,1,'Fixture');
    RAISE EXCEPTION 'Invented prompt accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  -- Vary one dimension at a time and share the definition across course runs.
  INSERT INTO competency(id,competency_key,language_code,title) VALUES
    (-70,'la.fixture','la','Synthetic skill'), (-71,'xx.fixture','xx','Other language');
  INSERT INTO school_activity(id,course_run_id,kind,origin,title,coverage)
    VALUES (-43,-2,'QUIZ','MANUAL','Fixture D','STUDY_SPECIFICATION');
  INSERT INTO activity_section(id,activity_id,course_run_id,ordinal,task_type)
    VALUES (-52,-43,-2,1,'FORM_ANALYSIS');
  INSERT INTO section_competency(section_id,course_run_id,language_code,competency_id,cognitive_level,knowledge_type)
    VALUES (-50,-1,'la',-70,'REMEMBER','FACTUAL'),
           (-50,-1,'la',-70,'UNDERSTAND','FACTUAL'),
           (-50,-1,'la',-70,'UNDERSTAND','CONCEPTUAL'),
           (-52,-2,'la',-70,'APPLY','PROCEDURAL');
  BEGIN
    UPDATE section_competency SET knowledge_type='FACTUAL' WHERE section_id=-50 AND knowledge_type='CONCEPTUAL';
    RAISE EXCEPTION 'Duplicate instructional demand accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE section_competency SET competency_id=-71 WHERE section_id=-52;
    RAISE EXCEPTION 'Foreign language competency accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE section_competency SET competency_id=-71, language_code='xx' WHERE section_id=-52;
    RAISE EXCEPTION 'Course language mismatch accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE section_competency SET course_run_id=-1 WHERE section_id=-52;
    RAISE EXCEPTION 'Unrelated course accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE competency SET competency_key='la.fixture' WHERE id=-71;
    RAISE EXCEPTION 'Duplicate competency key accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE competency SET title=' ' WHERE id=-70;
    RAISE EXCEPTION 'Blank competency title accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    DELETE FROM competency WHERE id=-70;
    RAISE EXCEPTION 'Referenced competency deleted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  -- A standalone lesson and a separately editable revision with a school link.
  INSERT INTO learning_activity(id,activity_key,version,title,origin,purpose,format)
    VALUES (-80,'fixture',1,'First','MANUAL','REMEDIATION','LESSON'),
           (-81,'fixture',2,'Second','GENERATED','EXPLORATION','LESSON');
  INSERT INTO learning_activity_section(activity_id,section_id) VALUES (-81,-50);
  INSERT INTO learning_activity_step(activity_id,ordinal,mode,instruction)
    VALUES (-80,1,'LEARN','Synthetic example');
  INSERT INTO learning_activity_step(activity_id,ordinal,mode,template_key,template_version)
    VALUES (-80,2,'GUIDED','fixture',1),(-80,3,'INDEPENDENT','fixture',2),
           (-81,1,'EXAM','fixture',2);
  INSERT INTO learning_activity_competency(activity_id,competency_id) VALUES (-80,-70);
  INSERT INTO learning_step_competency(activity_id,ordinal,competency_id,cognitive_level,knowledge_type)
    VALUES (-80,1,-70,'UNDERSTAND','CONCEPTUAL'),(-80,2,-70,'APPLY','PROCEDURAL');
  BEGIN
    UPDATE learning_activity SET version=1 WHERE id=-81;
    RAISE EXCEPTION 'Duplicate revision accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE learning_activity SET origin='DOCUMENT' WHERE id=-81;
    RAISE EXCEPTION 'Missing source accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE learning_activity_step SET instruction=' ' WHERE activity_id=-80 AND ordinal=1;
    RAISE EXCEPTION 'Empty instruction accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE learning_activity_step SET template_version=NULL WHERE activity_id=-81;
    RAISE EXCEPTION 'Unversioned exercise accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE learning_activity_step SET template_key='fixture' WHERE activity_id=-80 AND ordinal=1;
    RAISE EXCEPTION 'Mixed content accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE learning_step_competency SET activity_id=-81 WHERE activity_id=-80 AND ordinal=1;
    RAISE EXCEPTION 'Other revision target accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE learning_activity SET review_status='APPROVED' WHERE id=-80;
    RAISE EXCEPTION 'Incomplete review accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  INSERT INTO learning_step_competency(activity_id,ordinal,competency_id,cognitive_level,knowledge_type)
    VALUES (-80,3,-70,'APPLY','PROCEDURAL'),(-80,3,-70,'ANALYZE','CONCEPTUAL');
  UPDATE learning_activity SET review_status='APPROVED' WHERE id=-80;
  UPDATE learning_activity SET title='Editable revision' WHERE id=-81;
  BEGIN
    UPDATE learning_activity SET title='Changed' WHERE id=-80;
    RAISE EXCEPTION 'Reviewed title edit accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    DELETE FROM learning_step_competency WHERE activity_id=-80;
    RAISE EXCEPTION 'Reviewed demand deletion accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE learning_activity_step SET template_version=3 WHERE activity_id=-80 AND ordinal=2;
    RAISE EXCEPTION 'Reviewed exercise edit accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE learning_activity_section SET activity_id=-80 WHERE activity_id=-81;
    RAISE EXCEPTION 'Link moved to reviewed revision accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE learning_activity SET review_status='REJECTED',title='Changed' WHERE id=-80;
    RAISE EXCEPTION 'Withdrawal with edits accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  UPDATE learning_activity SET review_status='REJECTED' WHERE id=-80;
END $$;
ROLLBACK;
