# The data files

Four files in `family/` hold everything. `npm test` lists what is wrong in them, in plain words.

IDs are lowercase letters, digits and `_`. Do not change one later, because links use them.

## people.json

```json
{
  "id": "josiah",
  "name": "Josiah Harlow",
  "life": "1889–1951",
  "conf": "P",
  "parents": ["amos", null],
  "origin": { "place": "Whitby", "country": "GB-ENG" },
  "gap": "His mother is missing from the 1901 page.",
  "lead": "Josiah crossed the Atlantic with a boatbuilder’s tools.",
  "facts": [
    { "y": 1889, "date": "12 February 1889", "birth": true, "c": "P", "src": ["natz_1918", "harlow_1901"], "place": "whitby",
      "t": "His own citizenship paper gives the day and the town." },
    { "y": 1951, "date": "28 November 1951", "death": true, "c": "P", "src": ["harlow_stone"], "place": "gloucester", "t": "Josiah died at 62." }
  ]
}
```

| Field | |
|---|---|
| `parents` | `[]` when neither is known. Otherwise exactly two, **father first**, with `null` for one not found |
| `life` | `1889–1951` (with an en dash), `about 1852–after 1901`, `died by 1741`, `living 1688`, or `dates unknown` |
| `conf` | How sure you are that this is the parent of the one below: `P`, `B`, `F` or `U`. Anything but `P` also shows on everyone behind them |
| `lead` | One or two sentences that make someone want to know them |
| `origin` | Birthplace as it fits on the tree, and a country code. If good records disagree, add `"disputed": true` inside it |
| `gap` | What is missing about the parents and what might settle it |
| `alt` | Other spellings, so that search finds them |
| `married` | `true` when only a wife's married name is known. Put it in `name`: "Hana Okada" shows as Hana (Okada). With only a first name, leave this out |
| `surname` | Only when the last name has several words, such as `"de la Cruz"` |
| `relatives` | Brothers, sisters, other wives and husbands whose records prove something about this ancestor. See below |
| `as` | Only when "father" or "mother" is wrong, such as `"adoptive mother"`, in every generation |

**A fact** has `y` (year, for the order), `t` (text), `c` (grade) and `src` (one or more sources). `date` is the wording shown. Use `"about": true` for an approximate year. With none, use `"undated": true` and a `y` that only sets the order. Mark one fact `birth` and one `death`. `place` is a key from `atlas.json`.

**Relatives.** The tree and the stories follow direct ancestors. A relative gets a line or two at the foot of the ancestor's life.
```json
"relatives": [{ "as": "Sister", "name": "Ann Harlow", "life": "born about 1885", "c": "P", "src": ["harlow_1901"], "t": "At 16 she kept the house." }]
```
`life` shows a death, or a birth more than 100 years ago.

**A living person** is only this:
```json
{ "id": "daniel", "name": "Daniel", "living": true, "parents": ["walter", "grace"] }
```

### A record that names someone living

Keep the original in `records/`. In notes, facts, stories and `cite`, use the first name only, with no age or birth date. In the transcription, leave their line out and mark it as a part. Do not show the scan online unless they agree. To prove a living person's parents, cite the record on one of the parent's facts.

### Someone you know only from the interview

Copy this, and replace it as records come in:
```json
{ "id": "otto", "name": "Otto Example", "life": "about 1920–1990", "conf": "P", "parents": [],
  "origin": { "place": "Omaha", "country": "US" },
  "lead": "Sam remembers him behind the counter of the shop.",
  "facts": [
    { "y": 1920, "about": true, "birth": true, "c": "F", "src": ["told_sam"], "place": "omaha", "t": "Sam thinks that he was born in Omaha about 1920." },
    { "y": 1990, "date": "1990", "death": true, "c": "F", "src": ["told_sam"], "t": "Sam says that he died in 1990." }
  ] }
```
Its source, in `sources.json`:
```json
{ "id": "told_sam", "i": 1, "y": 2026, "cat": "Family account", "title": "What Sam remembers", "p": ["otto"],
  "note": "Sam names his father and says when he died.", "cite": "Told by Sam at home, 30 December 2026.", "read": "told" }
```
And its place, in `atlas.json`, so that the map is not empty: `"omaha": ["Omaha, Nebraska", -95.94, 41.26, "US"]`. Leave out `origin` and `place` when nobody knows.

`conf` is `P` because Sam knew him. For someone Sam only heard about, use `F`. Without any dates, use `"life": "dates unknown"` and one fact with `"undated": true`.

## sources.json

```json
{
  "id": "natz_1918", "i": 3, "y": 1918, "cat": "Naturalization",
  "title": "Josiah’s petition to become a citizen", "p": ["josiah"],
  "note": "He swears that he was born at Whitby on 12 February 1889.",
  "cite": "Petition for naturalization no. 2207, Essex County, 4 March 1918, page 2. National Archives, catalog no. 1234567, image 2.",
  "url": "https://…", "read": "image",
  "scan": true, "original": "natz_1918.jpg", "focus": [0.42, 0.32, 1.25]
}
```

| Field | |
|---|---|
| `i` | A number of its own. Take the next free one and never reuse it. It names the picture files |
| `cat` | Census, Passenger list, Naturalization, Marriage, Death, Newspaper, Cemetery, Church book, Will, Military, Photograph, Family account and so on. It groups the Documents page |
| `p` | The people it is about |
| `note` | What this record tells us, in one or two sentences |
| `cite` | Enough to find the page again when the link is dead: collection, volume, page, image, line |
| `read` | How you read it: `image` (the page on a screen), `paper` (you or the person held it, or stood at the stone), `index`, `web`, `tree` (an online tree), `told` (at home), `context` (a picture of the time that does not show the family). A fact resting only on `tree` or `told` cannot be proven, and nothing can rest on `context` alone |
| `url` | The page itself. Needed unless there is a scan, or `read` is `paper` or `told`. Never make one up |
| `compare` | Other source ids to show beside this one, for a conflict or a rejected namesake |
| `transcription` | The words on the page, typed out while you read it. Needed for every scan except a photograph. Include cause of death, informant, witnesses and margin notes. For a long page, type the lines about this family and add `"transcriptionExcerpt": true` |
| `translation` | The same words in English. Search finds both |

**Pictures.** Save the original in `records/`, name it in `original`, set `"scan": true`, and run `npm run images`.
- `crop`: `[left, top, right, bottom]` from 0 to 1, to cut away the browser or a neighboring page.
- `focus`: `[across, down, zoom]`, where the entry sits. The small picture and "Go to the entry" use it.
- `spots`: more places, each a button beside the page: `[["His trade", 0.4, 0.6, 3.4], ["Signature", 0.5, 0.8, 3, 2]]`. The fifth number is the page.
- **Several pages**: make `original` a list, `["shed.jpg", "shed_back.jpg"]`. `crop` applies to all, `focus` to the first.

The site always opens a record whole, with its words beside it. Before a scan goes online, check [who allows it](publish.md#which-pictures-may-go-online).

## atlas.json

- `title`, `subject` (such as "Mira's family"), `start` (whose tree it is)
- `places`: `"whitby": ["Whitby, Yorkshire", -0.615, 54.486, "GB-ENG"]`, which is name, **longitude**, latitude, and a two-letter country code (`GB-ENG`, `GB-SCT`, `GB-WLS`, `GB-NIR` for the United Kingdom) or `null`. Look at each new place on the map, because swapped numbers are the usual mistake. The flag is today's, so say in the text what the place was called then.
- `featured`: up to three story ids for the top of the People page. Each needs a `pic`
- `notes`: open questions, each with `id`, `title`, `people`, a `trail`, `next` (the record that would settle it) and, if it helps, `ask` (what might be in a drawer at home)
- `about`: the short texts under the questions

**An open question** shows its evidence step by step. `src` can be empty for a step that is only reasoning:
```json
{ "id": "edith", "title": "Which Edith Varley came to Gloucester?", "people": ["edith"],
  "trail": [
    { "t": "In 1930 she told the census that she was 37 and born in England.", "src": ["census_1930"] },
    { "t": "Whitby had two girls of that name. One was buried at five.", "src": ["varley_burial"] }
  ],
  "next": "The marriage certificate of 7 June 1919 should name her parents.",
  "ask": "A letter with an English stamp." }
```

**A story** sits inside one person's life, in dated passages:
```json
{ "id": "the-last-hull", "person": "josiah", "title": "Eleven pounds and a trade", "c": "P", "pic": "shed_1934", "note": "edith",
  "parts": [
    { "y": 1911, "date": "23 April 1911", "place": "boston", "from": "liverpool", "src": ["passenger_1911"], "t": "Josiah was 22 when the ship reached Boston." },
    { "y": 1918, "date": "4 March 1918", "place": "gloucester", "src": ["natz_1918"], "h": "A day he did not forget", "t": "Seven years later he swore an oath." }
  ] }
```
A dashed line on the map joins each place to the one before it and claims no route. The site draws the solid lines, from parent to child, by itself. Use `from` when a record says that this journey started somewhere else. Every part after the first has a heading, `h`. A part can have its own grade, `c`. `note` links an open question.

Text can link a person: `[Amos](amos)`. Nothing else is allowed in text, no HTML and no Markdown.

## Rarely needed

On a source: `detail` is a `focus` for the small picture alone, `"tone": "light"` lifts a dark newspaper photograph, and `"tall": true` suits a portrait. On a fact: `lead` names the source that comes first, and `"apart": true` keeps it out of a story passage that uses the same record in the same year.

## Editing safely

Change large files with a small script in `private/` that loads the JSON and changes entries by id. Then run `npm test`.
