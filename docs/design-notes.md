# What's the wifi? Design notes

Notes to share. Based on Rooi's "What's the Wifi?" devlog post (Patreon, Nov 19 2026) and our follow-up discussion.

## Key concepts

- **You correct, you don't recall.** The employee already knows the password, so the challenge is fixing what the customer typed. It is never "type the password from memory".
- **One password per day.** A café wouldn't change its wifi password per customer. It changes day to day for variety and stays fixed within a day.
- **Customers' mistakes are the content.** Each attempt is a small joke about how people mishear, misread, or over-follow instructions. The actions stay the same and the joke changes every time. That is the defence against the "gets old after 20 reps" problem that sank the crayon and charger quirks.
- **Every mistake reduces to a few edits.** Change, add, remove, or swap, applied to letters or whole words. Fred Damerau's 1964 study found over 80% of real misspellings are a single one of these at the letter level. One minigame built on these actions covers every error type.
- **Edit distance gives a free difficulty knob.** The minimum number of edits from attempt to password can be computed automatically. Use it for time limits now, and later for par or star scores.

### Error types and the fix each needs

| Error | Example | Fix |
|---|---|---|
| Typo or lookalike | coffee → voffee, c0ff3e | change a letter |
| Wrong case | coffee → COFFEE | change a letter |
| Missing or extra letter | cofeeshop, duckhunted | add or remove letters |
| Swapped letters | nightshfit | swap |
| Homophone | night shift → knight shift | change or remove letters |
| Similar word | duck hunt → goose hunt | replace a word |
| Spacing | coffeeshop → coffee shop | remove the space |
| Literal instructions | "duck hunt, no spaces" → duckhuntnospaces | remove words |

### Issues with the original idea

- The player supplies raw input to "What's the password?", which doesn't fit the fiction: the employee knows it.
- The password changed every time, which isn't believable for a café.
- Typing a password from scratch exercises recall and typing speed. It has no room for the comedy of customers getting it wrong.

## Current prototype decisions

- The view is a laptop screen inside the game screen. The screen shows only a slashed wifi icon, a countdown (one decimal, top right), "Password", the dotted password box, and "Enter".
- Each letter is a free-floating tile. There are no slots. A tile counts if its centre is inside the box, and counted tiles are read left to right. Uncounted tiles are translucent.
- **Tile design:** a cream letter face (the drag handle) with a brass dial on its right side, like one wheel of a letter lock seen from the front. The dial shows the current letter in a window, with the previous and next letters peeking above and below.
- **The dial ring is short:** the letter, its other case, lookalikes, and neighbouring keys (at most 8). Real word locks also have about 10 letters per wheel. A short ring keeps rolling fast and makes the dial a hint about plausible mix-ups. Any letter not on the ring comes from the keyboard.
- The customer's keyboard sits below the screen, the same width as the lid. Only a blurred strip of it peeks out, and its keys can't be clicked until you look down.
- Click anywhere below the screen to look down (the camera pans). Click the strip of screen still visible above the keyboard to look back up. The timer keeps running, so adding letters costs time.
- Clicked keys sink in and a tile floats up into the screen. New tiles land under the box (uncounted, no dial).
- The player's real keyboard can't add tiles, because that made new letters too cheap. Enter still submits.
- On Enter, counted tiles snap into a row (about 260 ms), then the check runs. A wrong answer shakes the box and you can keep editing. A right answer connects the wifi icon.
- Time limit: 10 s + 1.5 s per required edit, capped at 20 s.
- Outside the laptop, a speech bubble shows the customer's excuse and a sticky note shows today's password.

## Art style variations

All four share one game. 3D pixel is the chosen direction and the default; the others stay reachable with `?style=cozy`, `?style=pixel`, or `?style=classic`.

- **Cozy** (default): flat pastel fills, thick brown outlines, flat offset shadows, rounded type (Fredoka). Sunny café wall, window, shelf, pendant lamp. Closest to Unpacking or A Little to the Left.
- **Pixel**: 2D pixel art. Hard outlines with notched corners, pixel font (Pixelify Sans), rainy night café with a neon sign. Closest to Coffee Talk.
- **3D pixel**: low-poly, cel-shaded café in three.js, rendered at about 1/3 resolution and scaled up without smoothing. The laptop screen and the key letters render at full resolution on top, so text stays sharp while the room stays chunky. Looking down is a real camera tilt to a 3D keyboard.
- **Original**: the first prototype's look, kept for comparison.

## Open questions

- Should a wrong Enter cost something (time, patience, a try), or stay free while the timer runs?
- Should dials be on every original tile, or only on tiles that are actually wrong? Dials everywhere hide the answer but add visual noise.
- Should the dial ring be the full alphabet (lock-like, slower) or the short mix-up ring (current)?
- Is "left to right by centre" the right reading rule, or should a vertical offset matter (two rows)?
- Should tiles snap back into a row on release, or stay messy until Enter (current)?
- Spaces are explicit tiles. Is that readable, or should gaps between tiles become spaces?

## Parked for later

- Use the player's real keyboard as input. Tried and removed: it made new letters too cheap. It could return with a cost, such as only while looking down.
- References for the look-down physicality: the camera tablet in Five Nights at Freddy's, the desk-and-window split in Papers, Please, and looking between the table and the room in Inscryption.
- Replace tiles with a real text input that the player corrects by clicking, highlighting, arrow keys, and typing.
- Use fixed slots that tiles fall into, instead of free positioning. Easier, less fiddly.
- Limit swaps or actions instead of time, like [Waffle](https://wafflegame.net/) (15 swaps, stars for swaps left over).
- A letter-board variant: a kid or the café cat keeps knocking the wifi password letters off the café's letter board, and a customer asks you to fix it. Same unjumbling, different framing. Compare [A Little to the Left](https://mcvuk.com/business-news/when-we-made-a-little-to-the-left/) and its mischievous cat.
- Lean harder into comic misinterpretation, like Keep Talking and Nobody Explodes' [Who's on First](https://ktane.fandom.com/wiki/Who%27s_on_First) (there / they're / their, "UR" vs "YOU ARE").
- Controller support. The likely mapping: D-pad or stick to move focus between tiles, A to pick up or drop, stick to carry, up/down or shoulder buttons to roll the dial, a face button to look down, Start to submit.
