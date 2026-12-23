<div align="center">
  <a href="https://gameshelf.top/"><img src="assets/game-shelf-mark.svg" width="76" height="76" alt="Game Shelf logo"></a>

  <h1>Game Shelf</h1>
  <p><strong>Collect and share the joy people create.</strong></p>
  <p>Game Shelf is a community-curated directory of AI-made browser games, including GPT-6.3 Astra, Claude Opus 5.6, and Gemini 4. We did not make the games listed here.<br>We credit the people who made them and link to their original releases.</p>
  <p>游戏由各自的创作者制作。Game Shelf 只做收录和展示，注明作者与出处，并链接到原版。</p>
  <p>
    <a href="https://gameshelf.top/"><strong>▶ Browse &amp; play</strong></a> ·
    <a href="https://github.com/BiuBiuHu/game-shelf/issues/new?template=submit-game.yml">Submit a game</a> ·
    <a href="https://gameshelf.top/zh/">中文站</a>
  </p>
</div>

## GPT-6.3 Astra games you can play

Start with **[the GPT-6.3 Astra browser games collection](https://gameshelf.top/gpt-6-3-astra-games/)** ([中文](https://gameshelf.top/zh/gpt-6-3-astra-games/)). Every listing names the creator, points to the original release, and links to the source for its model attribution.

- **[Read the creators’ original prompts](https://gameshelf.top/gpt-6-3-astra-games/#creator-prompts):** see the actual briefs for Storm Run and Sunwind.
- **[Try four AI racers built from the same brief](https://gameshelf.top/ai-racing-game-comparison/):** compare the games by playing them, not by watching demos.

## Claude Opus 5.6 games you can play

Explore **[Claude Opus 5.6 browser games](https://gameshelf.top/claude-opus-5-6-games/)** ([中文](https://gameshelf.top/zh/claude-opus-5-6-games/) · [Español](https://gameshelf.top/es/claude-opus-5-6-games/) · [Türkçe](https://gameshelf.top/tr/claude-opus-5-6-games/) · [日本語](https://gameshelf.top/ja/claude-opus-5-6-games/)).

- [TIRE MONEY](https://gameshelf.top/games/tire-money/) — desktop 3D drifting by Danteboiz420.
- [Last Rewind Video](https://gameshelf.top/games/last-rewind-video/) — manage a retro video store, by Kyrob321.
- [Vapurda Simit](https://gameshelf.top/tr/games/vapurda-simit-opus/) — serve simit on a Karaköy ferry, by yapaymesai.
- [The Lights of Hodomari](https://gameshelf.top/ja/games/hodomari-lights/) — non-combat pixel RPG by Isusun.

Original playable releases, actual gameplay images and creator model credits accompany the listings.

## A couple of games to try

<table>
  <tr>
    <td width="50%">
      <a href="https://gameshelf.top/games/storm-run/"><img src="assets/previews/storm-run.webp" width="480" alt="Storm Run: a fishing boat approaching a lighthouse in a storm"></a><br>
      <strong><a href="https://gameshelf.top/games/storm-run/">Storm Run</a></strong> · <a href="https://github.com/StarKnightt/storm-run">Prasenjit</a><br>
      Steer a fishing boat into harbour at night.
    </td>
    <td width="50%">
      <a href="https://gameshelf.top/games/slopwater/"><img src="assets/previews/slopwater.webp" width="480" alt="Slopwater: glowing jellyfish in an underwater world"></a><br>
      <strong><a href="https://gameshelf.top/games/slopwater/">Slopwater</a></strong> · <a href="https://x.com/theo/status/2131472985521607127">Theo</a><br>
      Pilot a tiny submarine through glowing waters.
    </td>
  </tr>
</table>

Browse by genre, model, or device. Curious what different models make from the same brief? Explore the [Same-Brief Challenges column](https://gameshelf.top/same-brief-challenges/), including [Ramen Rush](https://gameshelf.top/ramen-rush-model-comparison/) and [Blizzard Drift](https://gameshelf.top/blizzard-drift-model-comparison/), or try the [racing comparison](https://gameshelf.top/ai-racing-game-comparison/) or the [tower defense comparison](https://gameshelf.top/ai-tower-defense-comparison/).

## Put a game on the shelf

Made a game or found one worth sharing? [Submit a link with GitHub](https://github.com/BiuBiuHu/game-shelf/issues/new?template=submit-game.yml), or [open a PR with a catalog entry](CONTRIBUTING.md). Include the original playable URL, creator credit, and a public source if you name a model. Submissions are reviewed before listing.

If you found a game you enjoyed, a ★ on this repository helps others discover the shelf.

<details>
<summary><strong>Run locally or deploy a fork</strong></summary>

```sh
python3 build.py
python3 -m http.server 8000 --directory _site
```

Open <http://localhost:8000>. To check your changes, run `node --test tests/*.test.cjs` after building.

For editorially verified same-brief rounds, add the shared source, title, and existing game slugs to `same_brief_rounds.json`. The build includes only documented versions with real gameplay previews, then generates the localized round, source links, and round/model/game cross-links. Do not infer a shared prompt from matching game names.

For a fork, set **Settings → Pages → Source → GitHub Actions**. Update `BASE` and `REPOSITORY` in `build.py` for your domain and repository. Pull requests validate the catalog; pushes to `main` deploy.

For Game Shelf production only, the `INDEXNOW_KEY` repository Actions secret enables a domain ownership file in the production artifact. After a successful main deployment, the IndexNow job verifies the live ownership proof and sitemap, then notifies participating engines of new, changed, and removed canonical URLs. The first integration deploy sends the current sitemap once; manual redeploy does not submit again unless the explicit recovery input is selected. No IndexNow write occurs during a pull request or on a fork. HTTP 200/202 is a notification receipt, not proof of indexing.

</details>

---

[MIT License](LICENSE) covers this repository’s code and original assets. Listed games remain with their respective creators and rights holders; Game Shelf links to the original releases rather than bundling the games. See [Rights &amp; removal](https://gameshelf.top/rights/).
