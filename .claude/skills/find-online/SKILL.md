---
name: find-online
description: Finds the best source, tool, model, voice, dataset, service, supplier, price or fact on the internet and proves it is usable. Searches wide in one go, opens the original pages, reads the licence or terms word for word, tries the finalists for real, and answers with one pick and a short comparison. Use whenever the user wants something found, compared or sourced online, such as "find me other voices", "is there a free or open source...", "what is the best / cheapest / newest...", "where can I get data for...", "do a web search", "who else does this", "find the best sources", "is this allowed for business", even if they don't say "research". For a long written report on a topic, a deep-research skill fits better.
---

# Find it online

The user wants something they can **use**, not a list of links. So the work is less searching than checking: most pages about "the best X" copy each other, and the
thing that rules a candidate out (a licence, a missing language, a dead project) is rarely in the article that recommends it.

## 1. Say what would make a find usable

Before searching, write down for yourself, in a few lines:
- **What it is for**, from the conversation and the project, not only from the last message.
- **What rules a candidate out**: may it be used for business, does it cover every item asked for, does it run where it has to run, what may it cost.
- **What "best" means here**: how it sounds, how fast, how exact, how cheap. Pick the one or two that decide.

If the user gave a list with "and other common ones", choose the others by a reason (what their customers use most) and say the reason. Ask only if the answer would
change what you look for and nothing at hand answers it.

If something like this was found before in the project, read that first (notes, earlier choices, tools already installed). The old winner may already do the new job.

## 2. Search wide, all at once

Send 4 to 6 searches in the same step, each from another side, because one phrasing finds one bubble:
- the thing itself, with this year and the hard conditions in it ("open weights, commercial use, CPU")
- **one per hard item** (the rare language, the odd format): the easy ones turn up by themselves
- a **test or comparison** made by somebody who ran the things ("benchmark", "bake-off", "leaderboard", "license audit")
- the place where such things live, asked directly: Hugging Face, GitHub, a package index, a price page, an official register. Their search and file lists
  (`https://huggingface.co/api/models?search=...`, `.../api/models/<name>?blobs=true`) show things no article mentions

Search words leave the building. Keep the user's name, company, project and unpublished ideas out of them.

A search summary is a lead, not a fact. Two summaries that disagree are useful: they show what to look up.

## 3. Open the original

For each candidate worth a second look, open its own page: model card, repository, price list, law, terms. Not a blog about it. Several pages can go to one reading
helper, with exact questions and "say what you could not read". Note for each:

| Check | Because |
|---|---|
| **Licence, the exact words**, of the code, of the data or weights, **and of the parts inside** | "MIT" on the front page can hold a part under stricter terms. Code and weights often differ |
| What the terms forbid, and what they demand (a credit, a notice, saying it is a machine) | This use may be named there |
| Does it really cover every item asked for | Look in the file or language list, not the headline |
| Alive or dead: last change, archived, "support has ended" | Usable is not the same as looked after. Say it, then let the user weigh it |
| Speed and quality: measured by whom, on what machine | The maker's figure and yours can differ tenfold |

"Free", "open" and "free for business" are three different things. No clear licence counts as not allowed.

## 4. Try the finalists

If it can be tried here, at no cost and without an account, try the best one or two on **the user's own case**, small. One real try settles what ten articles can't.
- Downloaded things are strangers' things: into a folder of their own, plain data and weights rather than programs where there is a choice, nothing run that you haven't
  read, no safety check switched off. If running it needs the user's word, ask.
- Check the result by something other than your own hope: a second program that listens back, a count, a comparison with what is used today.
- **A bad first try may be your own mistake.** Run the maker's own example first. If that works, the find is weak at your case; if it doesn't, your set-up is wrong.
- Can't be tried (account, payment, too large)? Say so: "found, not tried". Never sign up, pay or fill in a form for the user.

## 5. Try to prove yourself wrong

Take the two or three claims the decision hangs on and look once more for the opposite: "<name> license problem", "<name> discontinued", the issues list, a newer version.
If the pick falls, say why it fell; that saves the user from finding it again.

## 6. Answer

The pick first, then why, then the rest. Keep to the user's own words and length. In this order:

1. **The answer in one or two sentences**: what to use for what.
2. **A table, one row per item asked for** (every one, also those without a good find): the pick, may it be used for business, tried or only read, the catch.
3. **What was ruled out and why**, only the ones the user is likely to hear of.
4. **What is not certain**, and what needs a person: a lawyer, a native speaker, an account.
5. **Sources** as links, the original pages, not the articles that led there.

If a find is something to see or hear, show it: sound to play, a picture, a page. Where the project keeps notes, save there what was found, with date, exact names, licences and
how it was tried, so that the next search begins from it.

**Tried** and **read** are different words. Use each only where it is true.

## Example

Asked: "find Italian, German, Russian, Hebrew voices and other common ones" (for a commercial phone product).

- The articles agreed on two or three famous models. Asking for each rare language by itself, and once more for the weakest gap, turned up a small one that the first articles had not named.
- A well-known Russian voice was called "MIT" by one page. Its package page lists the voices as non-commercial. Out.
- A Hebrew model said MIT. Its licence file showed one part inside under other terms, with a list of forbidden uses. That goes into the table as the catch.
- Another had been archived by its makers. The files stay usable, so it stayed in, and the answer said that nobody will repair it.
- The first try of the new small model gave babble in Hebrew. The maker's English example worked in the same set-up, and so did Spanish and French: the model was weak in that one language, not
  the find as a whole. A separate speech recogniser wrote down every clip, so this was counted and not guessed.
