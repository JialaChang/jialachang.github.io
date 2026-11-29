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
| `A <from> <to> <troops>` | Orders that many of the government's troops to move or attack when the month ends |
| `X <from> <to>`          | Takes back the orders from one province to another                              |
| `Q <from> <to> <troops>` | Only asks the chance of such an attack (the answer of the last line is shown)   |
| `P resist` or `P talks`  | Changes the posture towards Japan                                               |
| `C <choice>`             | Answers a decision that is waiting                                              |
| `E`                      | Ends the month: the allied armies and Japan give their orders, everything is carried out together, and the next month opens |

`C` first reads any news that stands ahead of the decision. A rejected command is reported as a `NOTE` line.
Orders only count when the month ends: several provinces may attack one together, a province may split its
troops over several orders, and troops that set out no longer defend the province they left. Check the list of
orders and of units with troops still to order.

`play.sh` bundles `play.ts` with rolldown and runs it with node, so no test runner is needed (a sandboxed agent cannot always start one).

The report shows only what a player sees on the map and in the panels. `PLAY_INSIDER=1` adds the chance of every Japanese attack that could come, for judging the game rather than playing it.
