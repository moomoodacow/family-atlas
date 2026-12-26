# Sharing it

These are choices for the person to make, and staying private is a good one. Ask first who should see it. Then say plainly what each choice means.

| | Who can see it | Cost |
|---|---|---|
| On your computer | Only you. `npm run build`, then open `dist/index.html` | Free |
| A folder you send | Whoever gets the folder. Zip `dist` | Free |
| An unlisted address | **Anyone who has the link.** Search engines are told to stay away, but a link can be passed on | Free |
| A public site | Everyone, and search engines may list it | Free |
| An address with a login | People you invite, each with an account | Depends on the host |

An unlisted address is not a lock. It suits many families, because the dead are public record and the living start as first names. Some want more privacy and some want none, and both are fine.

Worth checking together before it goes online:
- the living people in it are shown the way they want to be, and children the way their parents want
- nothing that a living relative should hear from the family first
- the pictures are ones you may show

## An unlisted address with Vercel

Free for personal use. The person makes the account at https://vercel.com with their GitHub login.

1. Push the private repository to GitHub.
2. In Vercel: Add New, Project, choose the repository, Deploy. The settings are already in `vercel.json`, including the ones that keep search engines away.
3. Every push to `main` then updates the site.

Worth doing in Vercel's settings: pick an address that does not give away the family name if they mind, and look for the choice to opt out of AI training on your content, because free accounts are included unless you say no.

Then check it as a stranger: open the address in a private window, look at the tree, a life and a document, and check the phone. Look at the response for `x-robots-tag: noindex`.

## If they want to be found

Take out the `X-Robots-Tag` line in `vercel.json` and the `robots` line in `src/page.html`, both together. Then search engines may list the site. It is one page to them, so if the family wants each ancestor to be found by name, build a page with its own address for each. Change the text under "Who can see it" in `family/atlas.json` to match. Look once more at what it says about living people, because search engines keep copies.

## Two traps

**A robots.txt that blocks everything does not hide the site.** It stops search engines from reading the instruction not to list the page.

**GitHub Pages needs a public repository** on a free account, so the records and the research notes would be public as well.

## Sharing it with the family

Help the person write a short message: the link, one ancestor worth opening first, and **one question** that the family might be able to answer. That question brings back photographs.

## Keeping it

Everything is in one folder of plain files, so it can outlive any website. Copy the folder to a drive once a year, with `dist` inside, and give a copy to one more person in the family.
