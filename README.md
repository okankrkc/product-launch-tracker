# Product Launch Tracker

Shows which stage every new product is in, how long it has waited and who acts next.

**Okan Karakoç** · [LinkedIn](https://www.linkedin.com/in/okankarakoc/) · [All projects](https://github.com/okankrkc/commerce-toolkit)

**[Open the live demo](https://okankrkc.github.io/product-launch-tracker/)**

![Product table with stage indicators and waiting times](screenshots/table.png)

## Why it exists

New products passed through photo shoots, image editing and online launch, tracked in a wide spreadsheet. The file held the dates but not the answer to the daily question: "What is stuck, and who has it?" Products could wait for days without anyone noticing.

## What I built

- Four stages, with waiting time that turns yellow, orange and red
- Late products always at the top
- Table and drag-and-drop Kanban views
- Quick actions with undo, notes, problem reports and full history

![Kanban board by stage](screenshots/kanban.png)

![Product detail panel](screenshots/detail.png)

## What changed along the way

The first design had small stage dots that people had to learn. They were replaced with labeled icons. The tool also moved from a hosted prototype to the team's own spreadsheet, because that was where everyone already worked.

## Limits and next steps

- **This is the first version.** The later spreadsheet version, with login and email, is not in this repository.
- **Demo storage.** Changes stay in your browser. A team needs a shared database.
- **One fixed process.** Stages are written in the code. Letting teams edit them would make it useful elsewhere.

## Türkçe hikâye

Yeni ürünler fotoğraf, görsel ve online açılış aşamalarından geçiyor, hepsi geniş bir Excel'de tutuluyordu. Tarihler vardı ama "ne takıldı, kimde bekliyor?" sorusunun cevabı yoktu. Bu panel yalnızca o soruya cevap vermek için yapıldı.

## Technical notes

Plain JavaScript with no build step. `local-store.js` replaces the hosted database for the demo. Serve the folder with any static server.

Built in December 2026.

## About this repository

- Brand names, credentials and business data have been removed. Products, prices and people are fictional, and product photos are replaced with drawings.
- Interface text and code comments are in Turkish, as in the original.
- I defined the need, the rules and the priorities, reviewed each version and made the decisions. Code and visuals were developed with Claude (AI).
- No license is granted yet. Please contact me before reusing the code.
