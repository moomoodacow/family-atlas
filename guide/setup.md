# Setup

Prices and terms were read on 26 December 2026. They change, so check the page before you repeat one.

## Browser control

Most of the best records sit behind the person's own free or paid accounts, so the AI has to work in their real Chrome.

**Claude.** In the desktop app: Settings, Connectors, Claude in Chrome, then turn it on for the conversation. In a terminal: `claude --chrome`, then `/chrome` to check. It needs a paid plan. It pauses at logins and bot checks so that the person can do them. ([Claude Code and Chrome](https://code.claude.com/docs/en/chrome))

**ChatGPT.** In the desktop app: Settings, Computer Use, pick the browser, Install. Mention `@Chrome` in the chat. It asks before it uses a new site. ([Chrome extension](https://learn.chatgpt.com/docs/chrome-extension))

Test it: open https://www.familysearch.org and describe the page. If it fails, check that Chrome is open, that the extension is signed in to the same account, and that it is allowed on this site. Then restart both.

The computer also needs [Node](https://nodejs.org) 22 or newer and Git. Install them if they are missing. If the person has no GitHub account, it can wait.

## What to sign in to

A suggested order. The first one is free and does the most. Everything after it is optional, and plenty of families get far without Ancestry.

| | Site | Cost | Why |
|---|---|---|---|
| 1 | [FamilySearch](https://www.familysearch.org) | Free account | The most important one. Its [full-text search](https://www.familysearch.org/en/search/full-text/) reads the handwriting in deeds, wills and court books that nobody has indexed. |
| 2 | [Ancestry All Access](https://www.ancestry.com/offers/freetrial) | 14 days free, then $61.99 a month | The best census, passenger, citizenship and church indexes. All Access includes Newspapers.com Publisher Extra and Fold3, so one trial opens all three. |
| 3 | [Newspapers.com](https://www.newspapers.com) | In All Access | Obituaries name maiden names, birthplaces and living children. Small-town pages tell what people were like. |
| 4 | [Fold3](https://www.fold3.com) | In All Access | Military and pension files. A widow's pension can hold a whole marriage. |
| 5 | [Find a Grave](https://www.findagrave.com) | Free | Stones, plots and who lies beside whom |
| 6 | [Internet Archive](https://archive.org) | Free account to borrow | County histories, printed court and church books, searchable to the word |
| Later | [MyHeritage](https://www.myheritage.com) | 14-day free trial | Strong for continental Europe and Scandinavia. Start it after Ancestry's ends. |
| Later | [American Ancestors](https://www.americanancestors.org) | Free guest account, or $34.95 for 3 months | New England and New York before 1850. Only if a line leads there. |

Local libraries often give free access to Ancestry Library Edition, Fold3 or newspapers. Ask the person whether they have a card.

**Then report once, in a short list:** each site, whether you are signed in, and what you could actually open on it. "Ancestry: signed in, images open. Fold3: signed in, asks to upgrade." Put it in `research/brief.md` with the date. It saves the next session an hour, and it tells the person exactly what to fix.

## The 14-day plan

One way to use it. Some families need no trial at all. A trial is two weeks, so do the free work first and start it when there is a list of things to look up.

**Before the trial.** Interview, call the oldest relative, photograph what is in the house, and do a first pass on FamilySearch and Find a Grave. Write the open questions into `research/queue.md`.

**Starting it.** The person does this. Choose **All Access, paid monthly**, not the six-month plan, which can carry a fee for leaving early. Each person gets one free trial.

**Set a reminder for day 11.** The [terms](https://www.ancestry.com/c/legal/renewal-cancellation-terms) say to cancel at least two days before the trial ends, or it renews and is not refunded. Cancelling may end the access at once, so do not cancel on the first day.

**Days 1 to 3.** Every census for every household, then citizenship and passenger records.
**Days 4 to 7.** Newspapers: each ancestor, each spouse, each brother and sister, in each town.
**Days 8 to 10.** Fold3, wills, church records, and whatever the first week opened up.
**Day 11.** Check that every record you cite is saved in `records/` and has its full citation. Then the person decides whether to cancel.

Save each image the moment you use it. A link to a paid page stops working when the trial does.

## Worth ordering

Some answers are only on paper. Suggest one or two at most, and only when the free routes are finished. Say what question it would settle and check the fee on the office's page.

- **A marriage or death certificate**, from the state or the county. Usually names the parents, mother's maiden name included. The best value there is.
- **An SS-5**, the application for a Social Security number, [from the SSA](https://www.ssa.gov/foia/request.html). In the person's own words: birthplace, father, mother's maiden name.
- **A citizenship or alien file**, from the [USCIS Genealogy Program](https://www.uscis.gov/records/genealogy). For immigrants of the 1900s. It can take months, and an index search comes first.
- **A pension file**, from the [National Archives](https://www.archives.gov/veterans/military-service-records). Affidavits from neighbors, marriages, children.
- **A church record**, from the parish itself. Write a kind, short email. Many answer for nothing.
