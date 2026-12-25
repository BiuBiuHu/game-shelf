# Submit a browser game

1. Fork this repository and copy `games/cloudtail.json` to `games/your-game.json`.
2. Set `slug` to the filename without `.json`. Fill in the title, short English description, direct HTTPS play URL, creator and 1–5 tags. Other fields are optional. If English isn't supported in-game, say so in `language_note`.
python3 -m pip install -r requirements.txt
3. Add the slug to `discovery.py` in `ADDED` with the verified listing date and time (Beijing time, `YYYY-MM-DDTHH:MM`). This ensures the new game can appear under Recently added. Run `python3 build.py`, then open a pull request. In the PR, say whether you made the game or are recommending it, and list the devices or browsers you tried.

Submit links to playable games, not game ZIP files, scripts, or third-party assets. Links should work without an install, undisclosed account requirement or a paywall. Give accurate creator credit. Do not submit deceptive pages, unauthorized mirrors, or copied assets. Anyone may propose a link; maintainers decide what to list and can remove broken or disputed links.

Submitting a link does not transfer ownership. We do not copy or host game code or playable assets. Each new listing needs a representative gameplay screenshot with its original source and a clear basis for display. Prefer a creator-provided screenshot. Upload a small WebP in `assets/previews/<slug>.webp` and set `preview_source` to the original source page. Do not submit title screens, generated lookalikes, or screenshots you are not permitted to share. Third-party screenshots are not covered by the repository’s MIT license. Only sourced gameplay screenshots qualify a game for homepage picks. Mark illustration-only art with `preview_kind: cover`; games without gameplay screenshots remain discoverable at the end of the catalog.

For large detail views, preserve the original 16:9 gameplay framing and use a separate 1280px-wide WebP derived from a source of at least that width when available. Do not upscale thumbnails as a substitute. For pixel art, retain the game's native capture dimensions and use lossless encoding. List or editorial sources remain small; the large file is limited to the detail page. Preserve the source and applicable notices for both sizes.

## Genre and model attribution

- Set `genre` to one catalog type: `platformer`, `exploration`, `racing`, `shooter`, `puzzle`, or `other`.
- Use `models` for the specific models used to create the game. Include an `evidence_url` to the creator’s README, development log, or original public post naming those models. Omit both when the model has not been disclosed. An editor or coding tool by itself is not a model.
- The catalog links to your original playable page, including a standalone HTML page served on an HTTPS host. It does not mirror executables or game archives.

You can also use the [public submission form](https://github.com/BiuBiuHu/game-shelf/issues/new?template=submit-game.yml). GitHub sign-in is required to submit; submissions are reviewed before being added. See our [rights and removal page](https://biubiuhu.github.io/game-shelf/rights/).

For the card’s device badge, set `devices` to `["pc"]`, `["mobile"]`, or `["pc", "mobile"]`. Record only platforms supported by the creator’s documentation or verified play controls. A game loading on a phone does not establish touch support. For editorial intake, record structured `device_verification` (e.g. `{"pc": "verified_browser", "mobile": "creator_documented_unverified"}`). When present, only verified devices enter the badge and filter; keep creator-documented but untested support in the description. Emulated and physical-device checks must be labeled separately.

If the author’s GitHub account is public and confirmed, add their handle (without `@`) as `creator_github`. Keep `creator_url` for the original project or creator site, and do not guess an account.

### Creation model filters

When adding a model ID, add its provider prefix and verified release date to
`model_filter.py` when available. The default is newest verified release first;
undated models follow dated ones. Provider grouping uses the same model chips
and order within a provider. This is discovery, not a cross-model quality ranking.

### Creator prompts

If a creator publishes a prompt, retain its first-party source and reviewed text in `creator_prompts.json` for the matching slug. Use `original` for an exact text you have permission to republish, including the applicable full license notice; use `template` for the creator's reusable, licensed template (not a claim that it is the actual generation prompt). Short quotations (up to 25 words total per source) use `quote`. Use `adapted` for an independently worded, useful reconstruction of a publicly documented brief when exact republication is not permitted; label it explicitly. If no actual prompt/brief is verified, keep the original source link and do not invent prompt text from gameplay. Content is displayed as escaped text, never run as code. The original link stays available for provenance; all 15 languages use localized headings and copy feedback.

### Multiple model editions on an author's shared play page

Normally every game requires a different creator play URL. If the creator explicitly exposes independently playable versions via a visible model selector on the same page, keep that exact same original URL for each edition. Add the visible selector text as `launch_variant`, explain which button to choose in localized descriptions and controls, and register an explicit `shared_launch: true` same-brief round covering exactly those editions (same creator and source, distinct models, real screenshots). Do not manufacture a URL fragment or tracking parameter to create a second entry.
