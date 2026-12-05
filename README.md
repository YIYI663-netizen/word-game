# word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/YIYI663-netizen/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/YIYI663-netizen/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Chainspell** — an original word game: a word-chain duel against the clock. A word is dealt (say, SPELL); cast a word that opens with its last two letters (LLAMA follows speLL), then keep the chain alive for 60 seconds. Longer words score more, the rare letters Q·Z·X·J are golden and pay bonus points, and casting fast grows a combo multiplier up to ×4 — but every link burns a fuse that shrinks as the chain grows, and a wrong word or a burnt fuse breaks the streak. End a word on a dead link — two letters no word in the 9,300-word hoard opens with — and the next link turns WILD: any word opening with just the last letter saves the chain. Every cast buys a little clock back. When time runs out, the game lays out your whole chain, link letters in gold, with your score, longest streak and best word. The game shows all of this on its own how-to-play screen, plays in a desktop browser from static files with no network requests, and is played entirely on the keyboard: type, ENTER casts, ⌫ erases.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 — or serve game/ with any static server and open index.html

mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# hands the entry in: copies game/ and screenshots/ to out/ and writes out/dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=3jrr018z&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
