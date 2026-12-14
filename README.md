# Game Shelf

An open, curated directory of browser games. Collect and share the joy people create.

[Play on Game Shelf](https://biubiuhu.github.io/game-shelf/) · First pick: [Cloudtail Courier](https://yxl-lab.github.io/Cloudtail/).

**Add a game:** send a pull request with one JSON file under `games/`. [Submission guide](CONTRIBUTING.md)

```sh
python3 build.py
python3 -m http.server 8000 --directory _site
```

Deploy with **Settings → Pages → Source → GitHub Actions**. Pull requests validate the catalog; pushes to `main` deploy. For another domain or repository, update `BASE` and `REPOSITORY` in `build.py` first.

MIT for this directory’s code and original assets. Listed games are not included and remain subject to their creators’ rights and terms.
