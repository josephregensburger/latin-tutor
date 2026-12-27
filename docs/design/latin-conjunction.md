# LatinConjunction and enclitic coordination

M1.3 discussion saved for later review. The approach is agreed in principle. The table names, fields and query below are proposals. All examples are illustrative fixtures outside the school content pool.

## Why does *magna pulchraque* need three lexical entries?

In *Puella magna pulchraque est* (“The girl is tall and beautiful”), *magna* and *pulchra* both describe *puella*. The conjunction *-que* means “and” and attaches to the second adjective. Compare *magna et pulchra*.

| Lexeme | Reviewed form to look up | Role in this example |
| --- | --- | --- |
| *magnus* | *magna* | First adjective |
| *pulcher* | *pulchra* | Second adjective and host |
| *-que* | *que* | Enclitic conjunction |

Store the citation hyphen in the lemma only. Keep the ordinary adjective forms in `WordForm` and compose *pulchraque* when rendering the phrase. This avoids multiplying every inflected form by every possible enclitic. No adjective-specific flag is needed.

## Candidate model

`LatinConjunction` would share its primary key with a Latin conjunction `Lexeme`, following [the lexical subtype design](../decisions/004-lexical-subtypes.md).

| Proposed field | Values or purpose |
| --- | --- |
| `lexeme_id` | Primary key and foreign key to `lexeme.id` |
| `attachment` | `INDEPENDENT` or `ENCLITIC` |
| `conjunction_type` | Initial candidates include copulative, disjunctive, adversative, causal, inferential and subordinating |
| `irregular` | Include only if an independently defined irregular behavior needs it |

The proposed type list mixes syntax and meaning. Before fixing an enum, decide whether coordination and subordination belong on the construction and whether meanings such as addition or contrast belong on `LexicalSense`.

## Worked generation query

For this sentence, select two positive-degree adjectives agreeing with the feminine singular nominative subject. The parameters are reviewed lexeme IDs for *magnus*, *pulcher* and *-que*, in that order. The query assumes the proposed tables and an illustrative review status of `approved`. It cannot run against the current eight-table baseline.

```sql
WITH target AS (
    SELECT '{"Gender":"Fem","Number":"Sing","Case":"Nom","Degree":"Pos"}'::jsonb AS features
),
adjectives AS (
    SELECT a.lexeme_id, w.surface_form
    FROM latin_adjective AS a
    JOIN word_form AS w ON w.lexeme_id = a.lexeme_id
    CROSS JOIN target AS t
    WHERE a.lexeme_id IN ($1, $2)
      AND w.features @> t.features
      AND w.review_status = 'approved'
)
SELECT a.surface_form AS first_adjective,
       b.surface_form AS second_adjective,
       w.surface_form AS conjunction,
       c.attachment
FROM adjectives AS a
CROSS JOIN adjectives AS b
JOIN latin_conjunction AS c ON c.lexeme_id = $3
JOIN word_form AS w ON w.lexeme_id = c.lexeme_id
WHERE a.lexeme_id = $1 AND b.lexeme_id = $2
  AND w.review_status = 'approved';
```

Expected components are `magna | pulchra | que | ENCLITIC`. If no row matches, report unsupported content. If several rows match, resolve them using the exercise's reviewed variant policy or withhold the exercise. Avoid selecting an arbitrary first row.

For exactly two single-word adjectives, the Latin realization rule is simple.

| Conjunction | Placement | Output |
| --- | --- | --- |
| *et* | Between adjectives | *magna et pulchra* |
| *-que* | Attached to the second adjective | *magna pulchraque* |
| *-ve* | Attached to the second adjective | *magna pulchrave* |

The last example changes “and” to “or”. Multiword coordination requires separate host-selection rules. Interrogative *-ne* might reuse attachment machinery but has its own placement and function. See [Allen and Greenough on uses of conjunctions](https://dcc.dickinson.edu/grammar/latin/uses-conjunctions).

## Parsing in reverse

Preserve the four written words in the sentence and represent five grammatical components. In the proposed analysis, the third token has two ordered components.

| Token position | Written token | Component position | Component | Lemma |
| --- | --- | --- | --- | --- |
| 1 | Puella | 1 | Puella | puella |
| 2 | magna | 1 | magna | magnus |
| 3 | pulchraque | 1 | pulchra | pulcher |
| 3 | pulchraque | 2 | que | -que |
| 4 | est | 1 | est | sum |

The current `SentenceToken` has one lemma and part of speech per position. A candidate `TokenComponent` child would link a token and component position to a lexeme and optional matching word form. Decide how to group alternate analyses before enforcing uniqueness on component positions.

Search for the whole word and plausible decompositions. Check the host, attachment rules and sentence context. Preserve independent entries such as *atque*, *quoque*, *neque*, *quisque* and *ubique*. Never strip final `que` unconditionally.

Even after segmentation, *magna pulchraque* alone can support feminine nominative singular or neuter nominative plural, among other readings. Supply context for a single-answer exercise.

## Questions for the next review

1. Which properties belong to a conjunction, a sense or a syntactic construction?
2. Should enclitics share a placement rule abstraction across parts of speech?
3. How should alternative segmentations and component-level syntactic links coexist with existing token annotations?

Start with a reviewed two-way transformation between *magna et pulchra* and *magna pulchraque*. Then test agreement transfer to *puellās magnās pulchrāsque*, preservation of whole-word entries and ambiguity without context.
