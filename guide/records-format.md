# The data files

This is the format that the site and the checks understand today. To add to it, see [changing parts of it](stories-and-design.md#change-parts-of-it).

Four files in `family/` hold everything. `npm test` checks them and lists everything that is wrong, in plain words. Read the example family before you clear it. It stays in the public repository.

IDs are yours to choose: lowercase letters, digits and `_`. Do not change one later, because links use them.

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
| `conf` | How sure you are that this person really is the parent of the one below: `P`, `B`, `F` or `U`. Anything but `P` also shows on everyone behind them |
| `lead` | One or two sentences that make someone want to know them |
| `origin` | Birthplace as it fits on the tree, and a country code. Leave it out if unknown. Good records disagree? Add `"disputed": true` inside it |
| `gap` | What is missing about the parents and what might settle it |
| `alt` | Other spellings, so that search finds them |
| `married` | `true` when only a wife's married name is known. It shows as Hana (Okada) |
| `surname` | Only when the last name has several words, such as `"de la Cruz"` |
| `relatives` | Brothers, sisters, other wives and husbands who are worth knowing. See below |
| `as` | Only when "father" or "mother" is wrong, such as `"adoptive mother"` |

**A fact** has `y` (year, for the order), `t` (text), `c` (grade) and `src` (one or more sources). `date` is the wording shown. Use `"about": true` when there is only an approximate year. When there is none, use `"undated": true` and a `y` that only puts it in the right place in the order. Readers never see that year. Mark one fact `birth` and one `death`. `place` is a key from `atlas.json`.

**Relatives.** The tree draws direct ancestors. Someone who only needs a line or two goes at the foot of the life they belong to:
```json
"relatives": [{ "as": "Sister", "name": "Ann Harlow", "life": "born about 1885", "c": "P", "src": ["harlow_1901"], "t": "At 16 she kept the house." }]
```
`life` shows a death, or a birth more than 100 years ago. `t` is optional.

**A living person** starts as only this, and the check holds you to it until you change it:
```json
{ "id": "daniel", "name": "Daniel", "living": true, "parents": ["walter", "grace"] }
```
The site then shows and ships only the first name.

One name is enough for someone who only had one, or whose other names were never written down.

## sources.json

```json
{
  "id": "natz_1918", "i": 3, "y": 1918, "cat": "Naturalization",
  "title": "Josiah’s petition to become a citizen", "p": ["josiah"],
  "note": "He swears that he was born at Whitby on 12 February 1889.",
  "cite": "Petition for naturalization no. 2207, Essex County, 4 March 1918. FamilySearch, film 1234567, image 212.",
  "url": "https://…", "read": "image",
  "scan": true, "original": "natz_1918.jpg", "focus": [0.42, 0.32, 1.25]
}
```

| Field | |
|---|---|
| `i` | A number of its own. Take the next free one and never reuse it. It names the picture files |
| `cat` | Census, Passenger list, Naturalization, Marriage, Death, Newspaper, Cemetery, Church book, Will, Military, Photograph, Family account and so on. The Documents page groups them by these words |
| `p` | The people it is about |
| `note` | What this record tells us, in one or two sentences |
| `cite` | Enough to find the page again when the link is dead: collection, volume, page, image, line |
| `read` | How you read it: `image` (the page on a screen), `paper` (you or the person held it, or stood at the stone), `index`, `web`, `tree` (an online tree), `told` (at home), `context` (a picture of the time that does not show the family). Be honest. A fact resting only on `tree` or `told` cannot be proven, and nothing can rest on `context` alone |
| `url` | The page itself. Needed unless there is a scan, or `read` is `paper` or `told`. Never make one up |
| `compare` | Other source ids to show beside this one, for a conflict or a rejected namesake |
| `transcription` | The words on the page. Add `"transcriptionExcerpt": true` if it is a part |
| `translation` | The same words in English. Search finds both |

**Pictures.** Save the original in `records/`, name it in `original`, set `"scan": true`, and run `npm run images`.
- `crop`: `[left, top, right, bottom]` from 0 to 1, to cut away the browser or a neighboring page.
- `focus`: `[across, down, zoom]`, where the entry sits on the page. The small picture and "Go to the entry" both use it.
- `spots`: more places worth finding, each a button beside the page: `[["His trade", 0.4, 0.6, 3.4], ["Signature", 0.5, 0.8, 3, 2]]`. The fifth number is the page.
- **Several pages, or a front and a back**: make `original` a list, `["shed.jpg", "shed_back.jpg"]`. Then `crop` applies to all of them, `focus` to the first.

Leave `scan` out for a record that you may only link to.

## atlas.json

- `title`, `subject` (such as "Mira's family"), `start` (whose tree it is)
- `places`: `"whitby": ["Whitby, Yorkshire", -0.615, 54.486, "GB-ENG"]`, which is name, **longitude**, latitude, and a two-letter country code (`GB-ENG`, `GB-SCT`, `GB-WLS`, `GB-NIR` for the United Kingdom) or `null`. For a whole state or region, use its middle. Look at each new place on the map, because swapped numbers are the usual mistake. The flag is today's. Say in the text what the place was called then.
- `stories`: see below
- `featured`: up to three story ids for the top of the People page. Each needs a `pic`
- `notes`: open questions, each with `id`, `title`, `people`, a `trail`, `next` (the record that would settle it) and, if it helps, `ask` (what might be in a drawer at home)
- `about`: the short texts under the questions. Keep them true for this family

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
The map joins each place to the one before it with a dashed line, labelled "not a known route". Use `from` when a record says that this journey started somewhere else. Every part after the first has a heading, `h`. A part can have its own grade, `c`. `note` links an open question.

Text can link a person: `[Amos](amos)`. Nothing else is allowed in text, no HTML and no Markdown.

## Rarely needed

| On | Field | |
|---|---|---|
| source | `detail` | Like `focus`, when the small picture should show another spot |
| source | `"tone": "light"` | Lifts a dark newspaper photograph |
| source | `"tall": true` | Suits a portrait |
| fact | `lead` | Which of its sources comes first |
| fact | `"apart": true` | Keeps it from joining the passage of a story that uses the same record in the same year |

## brand.json and mark.svg

The seven colors and the family's mark. See [stories-and-design.md](stories-and-design.md).

## Editing safely

Large JSON files are easy to break by hand. Make changes with a small script in `private/` that loads the file, adds or changes entries by id, and writes it back with one space of indent. Then run `npm test`.
