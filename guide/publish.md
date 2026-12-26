# Sharing it

Ask first who should see it. Then say plainly what each choice means.

| | Who can see it | Cost |
|---|---|---|
| On your computer | Only you. `npm run build`, then open `dist/index.html` | Free |
| A folder you send | Whoever gets the folder. Zip `dist` | Free |
| An unlisted address | **Anyone who has the link.** Search engines are told to stay away, but a link can be passed on | Free |
| An address with a login | People you invite, each with an account | Depends on the host |

An unlisted address is not a lock. It is fine for most families, because the dead are public record and the living are only names. If the person hesitates, stay local.

Before anything goes online, check three things and get a clear yes:
- every living person is a name only, and nobody under 18 is there
- nothing that a living relative should hear from the family first
- the pictures are ones you may show

## An unlisted address with Vercel

Free for personal use. The person makes the account at https://vercel.com with their GitHub login.

1. Push the private repository to GitHub.
2. In Vercel: Add New, Project, choose the repository, Deploy. The settings are already in `vercel.json`, including the ones that keep search engines away.
3. Every push to `main` then updates the site.

Worth doing in Vercel's settings: pick an address that does not give away the family name if they mind, and look for the choice to opt out of AI training on your content, because free accounts are included unless you say no.

Then check it as a stranger: open the address in a private window, look at the tree, a life and a document, and check the phone. Look at the response for `x-robots-tag: noindex`.

**Do not add a robots.txt that blocks everything.** It stops search engines from reading the instruction not to list the page.

**Do not use GitHub Pages for this.** On a free account it needs a public repository, so the records and the notes would be public as well.

## Sharing it with the family

Help the person write a short message: the link, one ancestor worth opening first, and **one question** that the family might be able to answer. That question brings back photographs.

## Keeping it

Everything is in one folder of plain files, so it can outlive any website. Copy the folder to a drive once a year, with `dist` inside, and give a copy to one more person in the family.
