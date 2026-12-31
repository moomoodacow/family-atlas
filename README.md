# Family atlas

Paste one message into your AI. It asks about your family, searches the records with you, proves who your ancestors were, and builds a private website your relatives will want to open.

![The example atlas: a tree that fills the screen, and a life told beside its map and records](guide/example.jpg)

The family in the picture is invented. **It is a head start, not a rulebook:** keep the design, change it, or make a book instead.

## Start

You need a Windows or Mac computer, Google Chrome and a paid Claude or ChatGPT plan. No code and no GitHub account needed.

**1. Install two things** and sign in to both with the same account: [Claude desktop](https://claude.com/download) and the [Claude in Chrome](https://support.claude.com/en/articles/12012173-getting-started-with-claude-in-chrome) extension. (Or [ChatGPT desktop](https://learn.chatgpt.com/docs/chrome-extension), using Codex, with its Chrome extension.)

**2. Open a new folder.** In Claude, click the **Code** tab. Under the message box choose **Local**, then **Open folder**, and make a new folder called Family atlas. In the same row, set the permission mode to **Auto**, so that it does not stop to ask you at every small step.

**3. Paste this:**

```text
Help me build my family tree from real records, as a private website on this computer.
I have never used a tool like this. Use plain words and do the technical parts yourself.

Your guide is https://github.com/moomoodacow/family-atlas. Put its files straight into
this folder, read AGENTS.md, and start with "The first ten minutes".

Ask me a few questions at a time, and show me my tree as soon as it has names in it.
Then connect to my Chrome, search the free records first, and tell me when Ancestry's
free trial is worth starting. Where I want something different from the guide, go my way.
```

It will download the guide, and may install Node, a free program that runs the site. If Windows asks, press Yes. You may have to close the app and open it once.

**4. Answer its questions.** Guesses are fine, and so is "I don't know". You do the sign-ins, the payments and the "are you human" checks.

**Another day,** open the same folder and type: carry on.

## What it costs

Nothing beyond your [Claude](https://claude.com/pricing) or [ChatGPT](https://chatgpt.com/pricing) plan, if you stay with the free records. If you reach your plan's limit, nothing is lost: come back later and type: carry on.

Ancestry's 14-day free trial of **All Access** also opens Newspapers.com and Fold3. It renews by itself at $61.99 a month, so [decide by day 11](guide/setup.md#the-14-day-plan).

## What you end up with

- A tree that fills the screen, on a phone too.
- A page for each life: dated moments, a map, and the record behind every sentence.
- A map of everyone, with each side of the family in its own color, a timeline, and a library of documents, each shown whole with its words beside it.
- The questions nobody has answered yet, each told as a trail of clues. Relatives love to solve these.
- Colors and a mark that come from your own family's story.

Only you can see it, until you choose to share it.

## Only have a normal chat window?

It can still guide the research, and you do the clicking. Turn on web search in the chat, then paste this:

```text
Read these three pages first:
https://raw.githubusercontent.com/moomoodacow/family-atlas/main/AGENTS.md
https://raw.githubusercontent.com/moomoodacow/family-atlas/main/guide/research.md
https://raw.githubusercontent.com/moomoodacow/family-atlas/main/guide/sources.md
Help me research my family with them. You cannot use my browser or my files, so ask me a
few questions, then give me one search at a time: which site, what to type, what to look
for. I will paste back what I find. End each day with a summary I can save and paste
tomorrow.
```

## For the curious

Nothing is tracked. The code is [MIT](LICENSE). Maps are made with Natural Earth, flags are from [flag-icons](https://github.com/lipis/flag-icons), and the type is EB Garamond and DM Sans.

Made by [Kevin Boyle](https://krboyle.com)
