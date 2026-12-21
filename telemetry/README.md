# Game Shelf featured metrics

Do not call this game starts, return rate, or playtime. It counts an impression once per featured card per homepage document (at least 50% intersection in a visible tab, or a trusted activation), and at most one original play link click per attributed detail document. Desktop mouse/middle click and keyboard activation work with the normal new-tab links; external game servers receive no tracking parameters. A remembered/copy-pasted detail URL without the originating homepage referrer does not count.

Each row stores only event type, game slug, source language, slot, and coarse viewport (≤700 px or wider). No login, user identifier, cookie, IP or UA field is collected by this feature. Browser metrics are best-effort; blocked or stripped requests are undercounted. Expressions of interest are not necessarily from unique users. Origin checks reduce unintended submissions but are not a bot-proof attestation.

## Enable deliberately

1. Deploy the account's Worker with the supplied Analytics Engine binding and attach an owned Game Shelf custom domain such as `events.gameshelf.top` in the Cloudflare dashboard. Use the owner's existing approval channel; do not paste credentials into code, chat, or GitHub. Leave the existing website deploy and DNS unchanged. The path must end in `/featured-event`.
2. The production Pages workflow defaults to `https://events.gameshelf.top/featured-event`. Set the public Actions variable `FEATURED_TELEMETRY_ENDPOINT` to `off` and redeploy to stop collection. Pull-request builds never send events. The collector has no public read endpoint.
3. Verify desktop and touch-sized browser activation into the real endpoint before comparing games. Keep the impression and click denominators in a matching time window. Bot filtering is not a substitute for sanity-checking spikes.

Read aggregate counts using the authenticated [Analytics Engine SQL API](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/) with a read-only account credential. Do not put it in client code:

```sql
SELECT blob2 AS game, blob3 AS lang, blob4 AS viewport, double1 AS slot,
       blob1 AS event_name, SUM(_sample_interval) AS total
FROM gameshelf_featured_v1
WHERE timestamp >= NOW() - INTERVAL '7' DAY AND blob2 <> 'qa-gameshelf'
GROUP BY game, lang, viewport, slot, event_name
ORDER BY game, lang, viewport, slot, event_name
```

For matched groups: 100 × `featured_play_click` / `featured_impression`. Do not rank sparse buckets; use editorial rotation until you have useful counts in the same slot and audience. Only change one position at a time. These metrics start after deployment, with no historical backfill.
