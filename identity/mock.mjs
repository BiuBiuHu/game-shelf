// In-process token endpoint fixtures. This adapter cannot reach the internet.
import { generateKeyPair, exportJWK, SignJWT } from 'jose';
import { calculatePKCECodeChallenge } from 'oauth4webapi';
import { authorization } from './oauth.mjs';
import { random, requireThat } from './store.mjs';

export async function mockProviders(hub, login) {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid: 'fixture', alg: 'RS256', use: 'sig' };
  const providers = new Map();
  for (const name of ['google', 'github']) {
    const issuer = login + '/' + name,
      callback = hub + '/v1/callback/' + name,
      clientId = 'local-' + name,
      secret = random();
    const codes = new Map(),
      access = new Map();
    async function transport(url, init) {
      if (url === issuer + '/keys') return Response.json({ keys: [jwk] });
      if (url === issuer + '/user') {
        const key = new Headers(init.headers).get('authorization')?.split(' ')[1];
        const account = access.get(key);
        requireThat(account);
        access.delete(key);
        return Response.json({ id: account.id, login: account.name });
      }
      requireThat(url === issuer + '/token');
      const body = new URLSearchParams(init.body),
        code = body.get('code'),
        item = codes.get(code);
      codes.delete(code);
      requireThat(
        item &&
          item.exp > Date.now() &&
          body.get('client_secret') === secret &&
          body.get('client_id') === clientId &&
          body.get('redirect_uri') === callback &&
          (await calculatePKCECodeChallenge(body.get('code_verifier'))) === item.challenge,
      );
      const token = { access_token: random(), token_type: 'Bearer', expires_in: 60 };
      if (name === 'google') {
        token.id_token = await new SignJWT({ name: item.account.name, nonce: item.nonce })
          .setProtectedHeader({ alg: 'RS256', kid: 'fixture' })
          .setIssuer(issuer)
          .setAudience(clientId)
          .setSubject(String(item.account.id))
          .setIssuedAt()
          .setExpirationTime('1m')
          .sign(privateKey);
      } else access.set(token.access_token, item.account);
      return Response.json(token);
    }
    function grant(params, who) {
      requireThat(
        params.get('client_id') === clientId &&
          params.get('redirect_uri') === callback &&
          params.get('code_challenge_method') === 'S256' &&
          params.get('response_type') === 'code',
      );
      const back = new URL(callback);
      back.searchParams.set('state', params.get('state'));
      if (who === 'cancel') back.searchParams.set('error', 'access_denied');
      else {
        const account = { a: { id: 101, name: '星野' }, b: { id: 102, name: '小满' } }[who];
        requireThat(account?.id);
        for (const [key, val] of codes) if (val.exp <= Date.now()) codes.delete(key);
        const code = random();
        codes.set(code, {
          account,
          nonce: params.get('nonce'),
          challenge: params.get('code_challenge'),
          exp: Date.now() + 60000,
        });
        back.searchParams.set('code', code);
      }
      return back;
    }
    providers.set(name, {
      ...authorization({ issuer, clientId, secret, callback, oidc: name === 'google', transport }),
      grant,
    });
  }
  return providers;
}
