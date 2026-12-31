# Setup

Prices and terms were read on 30 December 2026. Check the page before you repeat one.

## Node

The site needs [Node](https://nodejs.org) 22 or newer. If it is missing, on Windows run `winget install OpenJS.NodeJS.LTS` and tell the person to press Yes when Windows asks. On a Mac, ask them to download the LTS installer from nodejs.org and open it.

The app does not notice a new install until it restarts. Save the answers you have in `research/brief.md`, then ask them to quit the app, open the same folder and type: carry on.

Only `images` and `test` need `npm install`, so show the tree first and install later. If Windows says that running scripts is disabled, use `npm.cmd` in place of `npm`, or run the tool itself: `node tools/gaps.cjs`. Do not change the policy.

## Browser control

**Claude.** Once: Settings, Connectors, Claude in Chrome, Configure, and turn it on. Then in each conversation: press **+** beside the message box, open Connectors, and turn it on there, because it starts off. ([Help page](https://support.claude.com/en/articles/12012173-getting-started-with-claude-in-chrome))

**ChatGPT.** Settings, Computer Use, pick Chrome, Install. Then write `@Chrome` in the chat. ([Chrome extension](https://learn.chatgpt.com/docs/chrome-extension))

**Test it.** Ask the person to sign in to https://www.familysearch.org in their own Chrome. Then open it and say which name shows at the top. If you see no name, you are probably in the app's built-in browser, which does not have their sign-ins: use Claude in Chrome, not the Browser pane, and `@Chrome`, not `@Browser`. If it still fails, check that the extension is signed in to the same account, and restart both.

## What to sign in to

One at a time, when you need it. [FamilySearch](https://www.familysearch.org) comes first: the account is free and it does the most. Ancestry waits for [the trial](#the-14-day-plan). Write in `research/brief.md` what each site really opens.

**Free ways in, before anyone pays.** Many public libraries give free access to Ancestry Library Edition, Fold3 or newspapers. A [FamilySearch center](https://www.familysearch.org/en/locations/about) has paid sites on its computers, and opens record images that stay locked at home.

## What each site allows

| Site | What its terms say | So |
|---|---|---|
| MyHeritage ([terms](https://www.myheritage.com/FP/Company/legal-documents-viewer.php?type=terms_conditions&force_lang=EN), 2.6) | No AI tools, not even through the person's own account | They search there alone and tell you what the record says. Its free trial turns into a charge for a full year |
| Matricula ([terms](https://data.matricula-online.eu/en/nutzungsbedingungen/), 7) | No AI agents. Pages are viewed one at a time, in its own viewer | They open and save the page. Then you read it |
| Ancestry, Newspapers.com, Fold3, Find a Grave ([shared terms](https://www.ancestry.com/c/legal/termsandconditions), 12 May 2026) | AI agents are not named, but any method that goes beyond normal human use is barred | The person chooses, as below |
| FamilySearch ([terms](https://www.familysearch.org/en/legal/terms), 1 September 2023) | No scraping and no bulk downloads | The person chooses, as below |

**What to tell them, once:** "These sites do not clearly allow an AI at the keyboard, and it is your account. I can work slowly while you watch, or you can click and save while I read. Which do you prefer?"

Find a Grave, Newspapers.com and Norway's Digitalarkivet also tell the web tools of Claude and ChatGPT to stay out, so never send your own fetch tool there. For any other site, read its terms on AI first.

**When the person searches alone,** prepare it: the place, the book, the years, the spellings, and how to tell the right person from a namesake.

## Saving a picture

Use the site's own download button. The file lands in the Downloads folder. Move it to `records/` under a plain name, check that the right name, place and year are on it, and write its source at once.

If a download does not arrive, do not press again. Chrome may be showing a box that you cannot see:
- It may ask whether this site may download several files. Ask the person to press Allow.
- It may ask where to save each file. Ask them to turn that off in Chrome under Settings, Downloads.

**Their own photographs** go in `records/` too. Open the folder for them. `npm run images` cannot read HEIC, the format of many iPhones, so convert those to JPEG first.

## Before the trial

Ask: "Have you had an Ancestry trial before? Does your library card open Ancestry or newspapers? Would you rather watch me work, or click yourself? Which days in the next two weeks have a free hour?"

If the library covers it, use that first. If they will click, plan fewer lookups a day, the best ones first.

## The 14-day plan

**Starting it.** The person does this on [Ancestry's page](https://www.ancestry.com/offers/freetrial). Choose **All Access, paid monthly**: 14 days free, then $61.99 a month. It includes Newspapers.com and Fold3. A six-month plan can carry a fee for leaving early. Each person gets one free trial.

**Write day 1 and day 11 at the top of `research/brief.md`,** and ask them to set a reminder for day 11 on their phone now. The [terms](https://www.ancestry.com/c/legal/renewal-cancellation-terms) say to cancel at least two days before the trial ends, or it renews and is not refunded. So plan the work for 11 days, not 14.

- **Days 1 to 3.** Every census for every household, then citizenship and passenger records. If you already know a town or parish in the old country, look in the Card Catalog for its church books.
- **Days 4 to 7.** Newspapers: each ancestor, each spouse, each brother and sister, in each town.
- **Days 8 to 10.** Fold3, wills, American church records, and whatever the first week opened up.
- **Day 11.** Check that every record you cite is saved in `records/` with its full citation. Then the person decides. [Cancelling a trial ends the access at once](https://redir.ancestry.help/hc/en-us/articles/53933302779539-Ancestry-Free-Trials), so save first and cancel last: Account Settings, Membership.

Save each picture the moment you use it, because most links stop working with the trial. On Newspapers.com, clip each article you cite as well. A public clipping has its own link that relatives can open without paying.

## Worth ordering

Ask early, because it can take weeks. Check the fee.

**The letter** gives one question, the names with their spellings, the place and parish, and a range of years, and asks the cost. If you do not know a child's first name, say so, or they may search only for your guess. The person sends it.

- **A marriage or death certificate.** Look for a [free picture](sources.md#what-beginners-do-not-think-of) first.
- **An SS-5**, the application for a Social Security number, [from the SSA](https://www.ssa.gov/foia/request.html). Search the [free index](https://www.familysearch.org/en/search/collection/5000016) first. Order the photocopy of the original form, not the computer extract, which can leave out the parents. Send proof that the parents have died, such as an obituary or a gravestone, or their names may be blacked out.
- **A citizenship or alien file**, from the [USCIS Genealogy Program](https://www.uscis.gov/records/genealogy). It can take months, and an index search comes first.
- **A pension file**, from the [National Archives](https://www.archives.gov/veterans/military-service-records). It names neighbors, marriages and children.
- **A church record**, from the parish itself. Many answer for nothing.
