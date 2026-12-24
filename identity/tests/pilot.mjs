// Offline provider/Access fixtures. Miniflare intercepts every Worker subrequest.
import { readFileSync } from 'node:fs';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { SignJWT, generateKeyPair, exportJWK } from 'jose';
import { calculatePKCECodeChallenge } from 'oauth4webapi';
import { build } from 'esbuild';
import { random } from '../store.mjs';
import assert from 'node:assert/strict';

export const origin = 'https://gs-id-stg.test-team.workers.dev';
const google = 'https://accounts.google.com',
  team = 'https://test-team.cloudflareaccess.com',
  aud = 'a'.repeat(64);
export async function pilot(overrides = {}) {
  const cfg = {
    STAGING_ORIGIN: origin,
    ACCESS_ISSUER: team,
    ACCESS_AUD: aud,
    SESSION_SECRET: random(),
    MODE: 'identity-staging',
    EPOCH: random(),
    ENABLED: '1',
    WINDOW_START_MS: String(Date.now()),
    GOOGLE_CLIENT_ID: 'demo.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: random(),
    GITHUB_CLIENT_ID: 'demo-github',
    GITHUB_CLIENT_SECRET: random(),
    ...overrides,
  };
  const access = await generateKeyPair('RS256'),
    oidc = await generateKeyPair('RS256');
  const jwks = async (pair) =>
    Response.json({
      keys: [{ ...(await exportJWK(pair.publicKey)), kid: 'test', alg: 'RS256', use: 'sig' }],
    });
  const sign = (key, issuer, audience, sub, other = {}) =>
    new SignJWT(other)
      .setProtectedHeader({ alg: 'RS256', kid: 'test' })
      .setIssuer(issuer)
      .setSubject(sub)
      .setAudience(audience)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(key.privateKey);
  const assertion = (sub = 'tester', audience = aud) => sign(access, team, audience, sub, { type: 'app' });
  const token = await assertion();
  const githubToken = random(),
    codes = new Map(),
    requests = [];
  const grant = (url, mode = 'ok') => {
    const { origin: host, pathname, searchParams: p } = new URL(url);
    const g = host === google;
    const name = g ? 'google' : 'github';
    assert.equal(
      host + pathname,
      g ? google + '/o/oauth2/v2/auth' : 'https://github.com/login/oauth/authorize',
    );
    assert.equal(p.get('client_id'), cfg[name.toUpperCase() + '_CLIENT_ID']);
    assert.equal(p.get('scope'), g ? 'openid' : null);
    assert.equal(p.get('code_challenge_method'), 'S256');
    assert.equal(p.has('nonce'), g);
    assert.equal(p.get('response_type'), 'code');
    assert(!p.has('client_secret') && !p.has('code_verifier'));
    const cb = new URL(p.get('redirect_uri'));
    assert.equal(cb.href, origin + '/v1/callback/' + name);
    cb.searchParams.set('state', p.get('state'));
    if (!g) cb.searchParams.set('iss', 'https://github.com/login/oauth');
    if (mode === 'cancel') cb.searchParams.set('error', 'access_denied');
    else {
      const code = random();
      codes.set(code, { p, mode });
      cb.searchParams.set('code', code);
    }
    return cb.href;
  };
  async function outbound(req) {
    const url = req.url;
    requests.push(url);
    if (url === team + '/cdn-cgi/access/certs') return jwks(access);
    if (url === 'https://www.googleapis.com/oauth2/v3/certs') return jwks(oidc);
    if (url === 'https://api.github.com/user') {
      assert.equal(req.headers.get('authorization'), 'Bearer ' + githubToken);
      assert(req.headers.get('user-agent'));
      return Response.json({ id: 82931, login: 'never-show' });
    }
    const g = url === 'https://oauth2.googleapis.com/token';
    assert(g || url === 'https://github.com/login/oauth/access_token');
    assert.equal(req.method, 'POST');
    assert.match(req.headers.get('accept'), /application\/json/);
    const params = new URLSearchParams(await req.text());
    const code = params.get('code'),
      { p, mode } = codes.get(code);
    codes.delete(code);
    assert.equal(params.get('client_secret'), g ? cfg.GOOGLE_CLIENT_SECRET : cfg.GITHUB_CLIENT_SECRET);
    assert.equal(params.get('client_id'), p.get('client_id'));
    assert.equal(params.get('redirect_uri'), p.get('redirect_uri'));
    assert.equal(await calculatePKCECodeChallenge(params.get('code_verifier')), p.get('code_challenge'));
    if (mode === 'outage') return new Response(null, { status: 503 });
    if (mode === 'redirect') return Response.redirect('https://wrong.invalid/');
    const data = {
      token_type: 'bearer',
      access_token: g ? random() : githubToken,
      scope: mode === 'extra' ? 'repo' : '',
    };
    if (g)
      data.id_token = await sign(
        mode === 'signature' ? access : oidc,
        google,
        mode === 'aud' ? 'other' : cfg.GOOGLE_CLIENT_ID,
        '82931',
        { nonce: mode === 'nonce' ? 'wrong' : p.get('nonce') },
      );
    return Response.json(data);
  }
  const bundle = await build({
    entryPoints: ['staging/worker.mjs'],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    external: ['node:crypto'],
  });
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      host: '127.0.0.1',
      cf: false,
      modules: true,
      compatibilityDate: '2026-12-14',
      compatibilityFlags: ['nodejs_compat'],
      script: bundle.outputFiles[0].text,
      outboundService: outbound,
      bindings: cfg,
      d1Databases: ['PILOT_DB'],
    }),
  );
  try {
    const db = await mf.getD1Database('PILOT_DB');
    await db.exec(
      readFileSync('staging/schema.sql', 'utf8')
        .replace(/^--.*$/gm, '')
        .replace(/\s+/g, ' ')
        .replaceAll(';', ';\n')
        .trim(),
    );
    await db.prepare('INSERT INTO pilot_guard VALUES(1,?,?)').bind(origin, cfg.EPOCH).run();
    function fetch(path = '/', cookie = '', form, who = token, from = origin) {
      const headers = { cookie, 'cf-access-jwt-assertion': who };
      const init = { headers, redirect: 'manual' };
      if (form !== undefined) {
        init.method = 'POST';
        init.body = new URLSearchParams(form).toString();
        headers.origin = from;
        headers['content-type'] = 'application/x-www-form-urlencoded';
      }
      return mf.dispatchFetch(new URL(path, origin).href, init);
    }
    return { fetch, db, grant, requests, assertion, close: () => mf.dispose() };
  } catch (err) {
    await mf.dispose();
    throw err;
  }
}
