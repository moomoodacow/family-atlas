# Sharing it

| | Who can see it | Cost |
|---|---|---|
| On your computer | Only you. `npm run build`, then open `dist/index.html` | Free |
| A folder you send | Whoever gets the folder. Zip `dist` | Free |
| A locked address with one family link | People who have the link, until you switch it off | Free on Vercel |
| An unlisted address | **Anyone who has the address.** Search engines are told to stay away, but it is not a lock | Free |

Check together before it goes online:
- the living are shown the way they want to be, and children the way their parents want, without addresses, health or full birth dates
- nothing is in it that a relative should hear from the family first

## Which pictures may go online

The site you took a scan from can limit it, even when the record is free of copyright. That counts for a folder you send, a locked link and an unlisted address too.
- **FamilySearch** says that its contracts forbid putting most record images on the web without written permission from the archive that holds the original ([its help page](https://articles.familysearch.org/hc/en-us/articles/41672056350235)).
- **Ancestry, Newspapers.com, Fold3 and Find a Grave** ask for written permission for more than a small number of old public records ([terms](https://www.ancestry.com/c/legal/termsandconditions), section 2).

So look for the same page at the [National Archives](https://catalog.archives.gov), the [Library of Congress](https://www.loc.gov) or a state archive, and show that copy if its terms allow it. If there is none, take `"scan": true` out of the source before you publish, keep the link, and give the lines about this family in words. If it is the `pic` of a story, choose another. The original stays in `records/`, so the scan can come back. The family's own photographs are fine when the relative who has them agrees.

**Copyright.** In the United States, federal records and anything published more than 95 years ago are generally free. A later newspaper page may not be: link to it, and tell it in your own words.

## Put it online with Vercel

Free for personal use. The person makes a [GitHub](https://github.com) account and then a [Vercel](https://vercel.com) account with it.

1. Install Git and the GitHub CLI if they are missing: `winget install Git.Git GitHub.cli`, or from [git-scm.com](https://git-scm.com) and [cli.github.com](https://cli.github.com). Restart the app. Run `gh auth login --web`, and the person signs in on the page it opens. Then `git init`, commit everything, and `gh repo create family-atlas --private --source . --push`. Check with `gh repo view --json visibility`. Do not fork the original: a fork of a public repository is public.
2. **Before the first deploy**, in Vercel: Team Settings (not Account Settings), Data Preferences, and switch AI training off. Free accounts are included unless you say no, and what was already shared cannot be called back.
3. Add New, Project, choose the repository, Deploy. Every push then updates the site. **It is open to anyone from this moment.** If they chose the lock, set it now, before you send the address to anybody.

**The lock.** From [Vercel's](https://vercel.com/docs/deployment-protection) [documentation](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/sharable-links), not tried here. In the project: Settings, Deployment Protection, Vercel Authentication, **All Deployments**. Open the deployment, click Share, choose **Anyone with the link**, and send that link to the family. A free account gets one such link. To shut it, choose **Only people with access**. After the next update, check that the family link still opens the new version.

**Check it as a stranger**, in a private window: the plain address, then the family link. Then change the text under "Who can see it" in `family/atlas.json` to say who can open it now.

## If they want to be found

Take out the `X-Robots-Tag` line in `vercel.json` and the `robots` line in `src/page.html`, both together. Search engines keep copies, so look once more at what it says about living people. Do not use GitHub Pages on a free account: it needs a public repository, records and notes included.

## Telling the family

Help the person write a short message: the link, one ancestor worth opening first, and **one question** that the family might answer.

## Keeping it

It is one folder of plain files. Copy it to a drive once a year, with `dist` inside, and give a copy to one more person in the family.
