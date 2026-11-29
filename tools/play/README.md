# Playing 抗戰到底 by hand

A way for a person, or an AI agent, to play the resistance game one command at a time without the
interface, and to see how it plays. The game is seeded, so every run replays the whole game from a
log of commands and prints the position: the date, the capital, the troop totals, what happened
last month, the news and decisions waiting, Japan's supply line, every province's garrisons, the
chance of each Japanese attack that could come, and your units with the odds of each attack.

```sh
tools/play/play.sh /absolute/path/to/game "A hebei henan 15" "E"
```

The first argument is a directory that keeps `log.txt` (the commands so far) and `report.txt`.
`PLAY_SEED=2` picks another game. Delete the directory to start again.

| Command                  | Does                                                                            |
| ------------------------ | ------------------------------------------------------------------------------- |
| `A <from> <to> <troops>` | Moves or attacks with that many of the government's troops                      |
| `Q <from> <to> <troops>` | Only asks the chance of such an attack (the answer of the last line is shown)   |
| `P resist` or `P talks`  | Changes the posture towards Japan                                               |
| `C <choice>`             | Answers a decision that is waiting                                              |
| `E`                      | Ends the month: the allied armies and then Japan move, and the next month opens |

`C` first reads any news that stands ahead of the decision. A rejected command is reported as a `NOTE` line. A force that has attacked may only move until the
next month is out, and troops that move into it join it, so check `acted` and the list of units.

Without `PLAY_DIR` the file `play.test.ts` is skipped, so `npm test` does not touch it.
