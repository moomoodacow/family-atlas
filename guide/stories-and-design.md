# Stories and design

Ideas to borrow. The family's own voice and taste come first, and everything here can be changed.

## Writing

Someone's aunt will read this on a phone. Give her a person, not a report.

- **Start with the moment, not the birth.** "Josiah was 22 when the ship reached Boston" is better than "Josiah was born in 1889".
- **Let the record supply the detail.** Eleven pounds. Line 7. A cousin's address. The small true thing does more than any adjective.
- **Short.** One idea to a sentence, two to four sentences to a passage, three to six passages to a story. If the map, the flag or the picture already says it, take the words out.
- **Say what you do not know**, in the same calm voice. "The list does not say who met him."
- **No invented feelings.** Never "he must have been afraid". Say what he did, and let the reader feel it.
- **History only where it touches them.** One sentence on why the boatyards closed, with its own source.
- **Hard things plainly.** Who did what to whom, by name, and who says so. No excuses and no verdicts.
- **Avoid** "little did they know", "a testament to", "rich tapestry", exclamation points and long dashes. Read it out loud.

**Pick one way to write a life and keep to it**, so that a reader who opens ten of them is never lost. One that works: the first sentence places the person: whose mother, whose grandfather. Name a relative by who they are before you use the name, "his sister Ann". Order the passages by date. Keep spellings, film numbers and arguments about evidence out of the story: they belong with the source or in an open question. If all you have is two censuses, write two good sentences and stop.

What makes a story? A choice, a loss, a move, a fight with an office, a trade, a kindness, or one object that survived. Not everyone has one. A person with three good facts and an honest gap is fine.

Ask the person to read each story. They will hear what is wrong.

### An open question is a story too

Often it is the best one. Tell it as a trail: what the first record said, what the next one changed, who has been ruled out, and what would settle it. One record under each step. Then ask what might be in a drawer at home. Relatives answer a clear question far more often than they answer "do you have anything?"

### Pictures of the time

With no photograph of someone, a dated picture of their street, ship or workplace helps a reader stand there. Mark it `"read": "context"`, and the site says that it does not show the family and never lets it prove a fact. Pick the right town within ten years or so. Credit the collection and check the terms. One to a story is plenty. Never generate a face or a scene and let it pass for an old photograph.

## The look: ask first

"Use this design in your family's own colors, or design something of your own?"

If they are not sure, show them the example for two minutes and ask what they would keep and what they would change. Three ways to go, all fine:

| | What changes | |
|---|---|---|
| **Make it theirs** | Colors, the mark, the words | Two files and an hour |
| **Change parts of it** | Another tree, a new page, a different first screen | The code in `src/`, one part at a time |
| **Start fresh** | Everything the reader sees | Keep the research, replace the site |

### Make it theirs

It is built so that the family does the talking: the tree fills the screen, every life opens beside it, every sentence has its record one tap away. Two files make it theirs.

**Find the idea in a true story.** Go through the research with the person and look for:
- what the last names mean, if a good source says so
- the trades: nets, looms, mines, bakeries, the railroad
- the places: the color of the stone, the sea, the field, the church door
- one object: a half-model, a rolling pin, a quilt, a ship's flag
- something the two sides of the family share

Offer **three ideas**, one line each, with the record or story behind each. They pick. Write the reason in `brand.json` under `why`. If you cannot say why in one sentence, the idea is not theirs yet.

**About a family crest.** Coats of arms were granted to one person, not to a last name. The ones that shops sell for a surname are almost never the family's. Use one only if a record joins it to a direct ancestor. If not, make a new mark that is honestly theirs, and tell them why it is better.

**Colors**, in `family/brand.json`. A new atlas starts plain and gray on purpose:

| | |
|---|---|
| `paper` | The page. This layout expects a light one, a little warm or cool. A dark page works too, with some changes in `app.css` |
| `ink` | Text and the main dark. Not black |
| `accent` | Links, the open person, the marks on the map. One strong color |
| `first`, `second` | The two sides of the tree. Light enough for dark text, and clearly different, also to someone who is color-blind |
| `land`, `sea` | The map |

Take them from real things: the paint on the hull, the glaze on the bowl. The check refuses colors that are hard to read.

**The mark**, `family/mark.svg`: a square drawing with a `viewBox` of `0 0 48 48`, two or three colors, readable at 16 pixels. One shape. It is the home button and the tab icon. Look at it small before you show it.

### Change parts of it

Plain JavaScript and one stylesheet, with nothing to compile: `tree.js`, `life.js`, `map.js`, `reader.js` for a document, `pages.js` for the rest, `app.js` for the addresses and the menu, `app.css` for the look. Remove a page by taking it out of `tabs` in `app.js`.

To store something new, add the field to `FIELDS` in `tools/assemble.cjs` and show it in `src/`. If a check does not suit this family, change it. The ones about sources deserve a second thought.

**A wider family.** The site expects everyone to be a direct ancestor, and living people to be a name only. To give a cousin or a living aunt a page, change those two checks in `tools/assemble.cjs`, teach `lineages` and `position` in `src/core.js` how that person belongs, and decide where they appear. Change the tests along with the code, so that they describe what this family wants.

### Start fresh

Ask what they love: a book, a map, a museum, a scrapbook, a film. Use any tools and any framework. The research does not depend on this site:
- `family/*.json` is plain data that anything can read. `require('./tools/assemble.cjs')` gives you `load()` for the data and `check()` for the mistakes in it.
- `npm run gaps` and `npm run images` work without `src/`.
- The checks run without it too. Bend them in `tools/assemble.cjs` where they do not fit.
- **For a printed book**, lay out the pages as a website and let Chrome save them as a PDF, or use a layout program. Get the page size and margins from the printer first. Use the originals in `records/`: a picture needs about 300 pixels for each inch in print. Print one page before you print fifty books.
- Delete `src/` and `test/site.test.cjs` when you have something to replace them with, and write tests for the new thing.

Some things readers liked in the original. Take what fits:
- The first screen is the family, not an introduction.
- On a phone, everything works with a thumb. A wide tree swipes sideways, and shows that it does.
- A claim opens its source in one tap, and the reader comes back to the same spot.
- Certainty shows quietly: a word or a dot, not a warning.
- A person, a story, a place and a record each have a link to send.
- Gaps are visible. An empty space with a question mark brings in more answers from relatives than any text.
- No sign-up, no tracking, nothing loaded from other companies.

## Look at it

Whatever you built, open it after each change on a wide screen and at 390 pixels. Here that means the tree, one life, one map with a crossing, and one document. Read every name on the tree. Then ask the person to try it on their own phone without help and watch where they stop.
