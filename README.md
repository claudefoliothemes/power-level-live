# Power Level Live

A live theme for the Claude Code desktop app: a rocky wasteland at dusk, seven glowing orbs, and a power level that goes over 9000 when you press.

![A rocky wasteland at dusk with mesas and tall spires of rock, seven orange orbs with red stars on a flat rock under a readout that says POWER LEVEL with a number well over 9000, and at the right a tall gold flame rising from a crater with lightning beside it](assets/preview.gif)

> **Unofficial fan theme.** This is fan art after the mood of Dragon Ball Z. It is not made by, endorsed by, or affiliated with Toei Animation, Shueisha, or Bird Studio, and nothing from the show is in it: no characters, no logo, no lettering, no sound. Every shape is drawn from scratch.

## What it does

- **The wasteland.** Mesas and spires of rock stand against a huge streaked sky over a cracked plain.
- **The flame.** A column of aura flame rises out of a crater with nobody inside it, and pebbles and boulders lift off the ground around it.
- **The orbs.** Seven orange orbs with small red stars rest together on a flat rock, under a readout of the power level.
- **At rest** the readout says 9000 and the flame is a pale shimmer.
- **Press anywhere, or hold,** and it goes over 9000: the number climbs as high as 28,060, the flame grows and turns gold, lightning crackles beside it, the cloud rings back from it, and the rocks float higher.
- **Leave it alone** and it settles back to 9000 over about half a minute. Now and then it powers up by itself.
- **Your pointer** stirs up dust and a few sparks.
- **Sound** is off until you turn it on: a low wind, a deep hum, and a rising tone when you press.
- **Where things sit.** The scene is dimmed behind your chat and behind the sidebar, so text stays easy to read.

Use dark mode.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install power-level-live --marketplace claudefoliothemes/power-level-live
```

From a shell:

```
claude plugin install power-level-live --marketplace claudefoliothemes/power-level-live
```

In the desktop app, click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `claudefoliothemes/power-level-live`, then **Add plugin**. Restart the app if the theme does not show straight away.

To remove it:

```
claude plugin uninstall power-level-live
```

## What is in it

| File | What it does |
| --- | --- |
| `hooks/shader.ts` | The whole moving scene, drawn by your graphics card |
| `hooks/scene.js` | A simpler picture of it, for machines where shaders do not play |
| `hooks/register.tsx` | Sets the colors, the backdrop, and the sound |
| `hooks/make-colors.js` | Builds the full color set from a few base colors |

The theme runs no commands and makes no network calls.

## More themes

This one stands on its own. The ClaudeFolio collection of original themes is at [claudefolio.com/themes](https://claudefolio.com/themes).

## License

The code is MIT licensed. The license covers the code and the drawing; it grants nothing in the show, its name, or its brands, which belong to their owners.
