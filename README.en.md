<p align="center">
  <a href="https://itchson.github.io/jima/"><img src="docs/images/jima-title.webp" width="100%" alt="Play JIMA. A little wooden house rests on the back of a giant crab by the sea."></a>
</p>

<h1 align="center">JIMA</h1>

<p align="center">
  <strong>A first-person island mystery by <a href="https://x.com/itchson">itchson</a></strong><br>
  <a href="https://itchson.github.io/jima/"><strong>Play in your browser ↗</strong></a> &nbsp; · &nbsp;
  <a href="#first-steps">First steps</a> &nbsp; · &nbsp;
  <a href="#run-locally">Run locally</a> &nbsp; · &nbsp;
  <a href="#inside-the-game">Inside the game</a>
</p>

You set out from Okinawa to photograph a creature no one can name. A storm takes your boat. When you wake on a strange shore, the first house you find is breathing.

Her name is Momo. Ask Nao for a lift to Haven and climb aboard. While she steers, walk around the cabin. Look out the window as the coast slips past. Take a closer look at the chart on the bench.

<p align="center">
  <img src="docs/images/cabin-glow.webp" width="49%" alt="The view through the curved wooden window of Momo’s lantern-lit cabin.">
  <img src="docs/images/haven-lane.webp" width="49%" alt="A sunlit lane through Haven, with a waterfall and a house spanning the road.">
  <br><sub>Inside Momo’s cabin &nbsp; · &nbsp; The road through Haven</sub>
</p>

Nobody in Haven remembers the last time a stranger washed ashore. Find out what the people here know, what they’ve forgotten, and why someone on this island was looking for a way home long before you arrived.

## First steps

[Open the game](https://itchson.github.io/jima/) in a browser with WebGL 2 and hardware acceleration. For a first visit, try a desktop, a mouse and headphones. On a phone, turn to landscape and drag on the left to move or the right to look.

| Action | Keyboard and mouse |
| --- | --- |
| Look around | Click the scene, then move the mouse. Hold right click or **Q** to zoom. |
| Move | **WASD** to walk, **Shift** to run, **Space** to jump |
| Talk | Approach someone and press **E**. Choose a reply or type your own and press **Enter**. |
| Interact with objects | **E** or left click |
| Field journal and map | **B** |
| Camera and postcards | **C** in the world or journal. Save a picture as a PNG. |
| Pause, settings and save slots | **P** |
| Sound | **M** to mute |
| Opening film | **C** for captions, **K** or **Esc** to skip. The opening contains flashes and sudden motion. |

<details>
<summary>Need a hand getting aboard?</summary>

Walk up to Nao and ask her to take you to Haven. Give her room to climb up, then take a short running jump onto Momo’s first step. Inside, press **E** by Nao or the pearl and choose **Ride to Haven**. You can walk around while she pilots.

</details>

Your voyage stays in this browser profile. There’s an autosave and three manual slots. Clearing site data can erase them. If the browser releases the pointer, click the game once to resume looking around.

<p align="center">
  <a href="https://itchson.github.io/jima/"><img src="docs/images/dusk.webp" width="100%" alt="A sky ray skims the water beneath a peach and lavender sunset."></a>
  <br><sub>Shell Beach at dusk · Captured in the browser</sub>
</p>

## Run locally

Use **Node.js 24** and **pnpm 11**. The checkout includes the browser playback files for the film and score.

~~~sh
git clone https://github.com/itchson/jima-source.git
cd jima-source
pnpm install --frozen-lockfile
pnpm build
pnpm start
~~~

Open [localhost on port 4173](http://127.0.0.1:4173/). The local server exposes only the built game in `dist/`. To host it elsewhere, publish the contents of that directory together over HTTPS. Keep video byte ranges enabled for seeking and playback.

Run `pnpm check` for TypeScript and `pnpm test` for gameplay regression tests. Rebuild after changing the source.

## Inside the game

- **A moving home.** [Momo’s voyage](src/voyage.ts) coordinates the pilot, the player and the cabin. The player can walk across the moving floor while Nao takes the island road.
- **A changing island.** [Moon Cape](src/moonwatch.ts) and the [tide turtle](src/turtle-voyage.ts) use the light and time of day as parts of their puzzles. The source contains story spoilers.
- **Conversations on your device.** [Chat](src/edge-chat.ts) uses SmolLM2 and [voices](src/edge-kokoro.ts) use Kokoro in browser workers. The first run can download about 162 MB for chat and 130 MB for voice from Hugging Face, plus runtime files from jsDelivr. The browser can cache them when space allows. No inference server or API key is required. Story replies remain available while models load or if they’re turned off.
- **Performance.** The game targets 30 FPS by default. Try 60 FPS under **Settings → Graphics & camera**. Use **Settings → On-device AI** to manage model downloads.

## Credits and license

Created by [itchson](https://x.com/itchson) for the Astra 12-Day Challenge. Built with TypeScript and Three.js, with Astra 6.3 and Codex. Original score created in ACE Studio.

JIMA’s original game code is open source under the [MIT License](LICENSE). The film, score, artwork, story, character designs and other media have separate terms. See [asset credits and third-party notices](THIRD_PARTY.md) before redistributing them.

**[Play JIMA ↗](https://itchson.github.io/jima/)**
