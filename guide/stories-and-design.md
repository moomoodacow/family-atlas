# Stories and design

## Writing

Someone's aunt will read this on a phone.

- **Start with the moment, not the birth.** "Josiah was 22 when the ship reached Boston" is better than "Josiah was born in 1889".
- **Let the record supply the detail.** Eleven pounds. Line 9. A cousin's address.
- **Short.** One idea to a sentence, two to four sentences to a passage, three to six passages to a story.
- **Say what you do not know**, in the same calm voice. "The list does not say who met him."
- **No invented feelings.** Say what he did, and let the reader feel it.
- **History only where it touches them**, in one sentence with its own source.
- **Hard things plainly.** Who did what to whom, by name, and who says so. Say how someone died when the record does, in the record's own words. Do not soften it, leave it out, excuse it or judge it.
- **Avoid** "little did they know", "a testament to", "rich tapestry", exclamation points and long dashes. Read it out loud.

**Write every life the same way.** The first sentence places the person: whose mother, whose grandfather. Keep spellings, film numbers and arguments about evidence with the source or in an open question. If all you have is two censuses, write two good sentences and stop.

What makes a story? A choice, a loss, a move, a fight with an office, a trade, a kindness, or one object that survived. Ask the person to read each one.

**An open question is a story too.** Tell it as a trail: what the first record said, what the next one changed, who has been ruled out, and what would settle it. Then ask what might be in a drawer at home.

**Pictures of the time.** With no photograph of someone, use a dated picture of their street, ship or workplace. Mark it `"read": "context"`, and the site says that it does not show the family. Pick the right town within ten years or so, and credit the collection. Never generate a face or a scene and let it pass for an old photograph.

## The look

### In the family's own colors

**Find the idea in a true story**: what a last name means, if a good source says so; a trade; a place, such as the color of its stone; one object, such as a rolling pin or a ship's flag; something the two sides share.

Offer **three ideas**, each with the record or story behind it. They pick. Write the reason in `brand.json` under `why`, in one sentence.

**About a family crest.** Coats of arms were granted to one person, not to a last name. Use one only if a record joins it to a direct ancestor.

**Colors**, in `family/brand.json`:

| | |
|---|---|
| `paper` | The page. Light, a little warm or cool. A dark one needs changes in `app.css` |
| `ink` | Text and the main dark. Not black |
| `accent` | Links and the open person. One strong color |
| `first`, `second` | The two sides of the family, on the tree and the map. Light enough for dark text, and clearly different, also to someone who is color-blind |
| `land`, `sea` | The map |

Take them from real things, such as the paint on a hull. The check refuses colors that are hard to read.

**The mark**, `family/mark.svg`: one shape with a `viewBox` of `0 0 48 48`, two or three colors, readable at 16 pixels.

### Change parts of it

Plain JavaScript and one stylesheet, with nothing to compile: `tree.js`, `life.js`, `map.js`, `reader.js` for a document, `pages.js` for the rest, `app.js` for the addresses and the menu, `app.css` for the look. To remove a page, take it out of `tabs` in `app.js`. Before you add a page, name the question it answers that the tree, People, Timeline, Places, Documents and Questions do not. If there is none, put it inside a person's life.

To store something new, add the field to `FIELDS` in `tools/assemble.cjs` and show it in `src/`.

**A wider family.** The site expects everyone to be a direct ancestor, and living people to be a name only. To give a cousin or a living aunt a page, change those two checks in `tools/assemble.cjs`, teach `lineages` and `position` in `src/core.js` how that person belongs, and decide where they appear.

### Start fresh

The research does not depend on this site: `family/*.json` is plain data, `require('./tools/assemble.cjs')` gives you `load()` and `check()`, and `npm run gaps` and `npm run images` work without `src/`. Delete `src/` and `test/site.test.cjs` when you have something to replace them with, and write tests for the new thing.

**For a printed book**, get the page size and margins from the printer, lay out the pages as a website, and let Chrome save them as a PDF.

Worth keeping in any design:
- A claim opens its record in one tap: the whole page, centered, never zoomed in, with its words typed out beside it. Back returns to the same spot.
- Certainty shows quietly, and gaps are visible. An empty space with a question mark brings in answers.

## Look at it

After each change, open it on a wide screen and at 390 pixels: the tree, one life, one map with a crossing, and one document. Read every name.
