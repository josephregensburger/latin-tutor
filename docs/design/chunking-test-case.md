Consider the following sentence:
"The pretty girl is pleasing to herself but not to us." and its latin translation, "Puella pulchra sibi sed nōn nōbīs placet."

English Tree = (S
  (NP The/DT pretty/JJ girl/NN)
  (VP is/VBZ)
  (ADJP pleasing/JJ)
  (PP to/TO (NP herself/PRP))
  but/CC
  not/RB
  (PP to/TO (NP us/PRP)))

Latin Tree = (S
  (NP Puella/NN pulchra/JJ)
  (NP sibi/PRP)
  sed/CC
  nōn/RB
  (NP nōbīs/PRP)
  (VP placet/VBZ))

Algorithmic approach:

1. Parse English (spaCy): Extract grammatical roles (nsubj, amod, acomp, prep + pobj) rather than surface words.
2. Apply Structural Transfer Rules:
	• Drop Determiners: Remove det nodes ("The").
	• Collapse Copula + Predicate: Map is + pleasing (acomp) → single verb lemma placeō.
	• Map Prepositions to Cases: Because placeō governs the dative, convert prep("to") + pobj → Case=Dat on the object pronoun (herself → reflexive sē [Dat]; us → 1st-pl nōs [Dat]).
	• Propagate Agreement: Copy the head noun's gender (Fem), number (Sing), and case (Nom) from puella onto its amod modifier pulcher.
3. Inflect Lemmas: Feed the target lemma + morphological tag (e.g., pulcher + Nom.Fem.Sg) into an inflection engine or lexicon like CLTK (Classical Language Toolkit) or a custom declension table generator.
4. Reorder Constituents (Linearization): Reorder the dependency tree from English SVO to Latin SOV ([Subject + Modifiers] → [Dative Complements] → [Main Verb]), placing adjectives after nouns (Puella pulchra).