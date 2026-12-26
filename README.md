# Family atlas

Point your AI at this and it will help you find your family, prove who they were, and turn them into a private website your relatives will want to open.

![The example atlas: a tree that fills the screen, and a life told beside its map and records](guide/example.jpg)

It holds two things: a guide that teaches an AI how to research a family without fooling itself, and a finished site for it to fill in. The family in the pictures is invented.

**It is a head start, not a rulebook.** Keep the design, change it, or have your AI build something completely different on top of the research. A book, a map, a wall chart: it is your family, so your way wins.

## Start

**1. Get an AI that can use your browser and your files.** Either one works, on a paid plan:

- [Claude desktop](https://claude.com/download), in the Code tab, with the [Claude in Chrome](https://support.claude.com/en/articles/12012173-getting-started-with-claude-in-chrome) extension.
- [ChatGPT desktop](https://learn.chatgpt.com/docs/chrome-extension), in Codex, with its Chrome extension.

**2. Open a new empty folder in it and paste this:**

```text
Help me build my family's atlas. Use https://github.com/moomoodacow/family-atlas
as a starting point and read its AGENTS.md first. It is a template, so where I want
something different, go my way. Make me my own private copy, check that you can use
my Chrome browser, tell me what to sign in to, then interview me.
```

**3. Answer its questions.** Have the names, dates and towns of your grandparents ready if you know them. A photo of the back of an old picture is worth more than you would think.

You do the sign-ins, the payments and the "are you human" checks. The AI does the rest.

## What it costs

Nothing, if you start with FamilySearch, which is free. If you want to go faster, Ancestry has a 14-day free trial of All Access, which also opens Newspapers.com and Fold3. It renews by itself at $61.99 a month, so cancel by day 11. [How to use the two weeks well](guide/setup.md#the-14-day-plan).

## What you end up with

- A tree that fills the screen, on a phone too.
- A page for each life: dated moments, a map, and the record behind every sentence.
- A map of everywhere they lived, a timeline, and a library of documents you can zoom into.
- The questions nobody has answered yet, each told as a trail of clues. Relatives love to solve these.
- Colors and a mark that come from your own family's story.

That is the version in the box. If you picture something else, say so at the start, and your AI can use the research and the records and build that instead.

Your copy starts private. From there it is up to you: keep it on your computer, share a link with the family, or open it to the world.

## Only have a normal chat window?

It can still guide the research, and you do the clicking. Paste this:

```text
Read https://raw.githubusercontent.com/moomoodacow/family-atlas/main/AGENTS.md and the
guide files it links to. You cannot use my browser or my files, so tell me one search at
a time what to look for and where, and I will paste back what I find. Interview me first.
```

## For the curious

Plain files, no framework, nothing tracked. `npm install`, then `npm run dev` shows the example at http://localhost:4190. The code is [MIT](LICENSE). Maps are made with Natural Earth, flags are from [flag-icons](https://github.com/lipis/flag-icons), and the type is EB Garamond and DM Sans.

Made by [Kevin Boyle](https://krboyle.com)
