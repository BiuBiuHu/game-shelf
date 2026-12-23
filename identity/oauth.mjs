import * as oauth from 'oauth4webapi';
import { hash, requireThat } from './store.mjs';

// Endpoint metadata is supplied by server code only. Local fixtures keep their own origins.
export function authorization({ issuer, clientId, secret, callback, oidc, transport, endpoints }) {
  const as = {
    issuer,
    authorization_endpoint: endpoints?.authorize ?? issuer + '/authorize',
    token_endpoint: endpoints?.token ?? issuer + '/token',
    jwks_uri: endpoints?.keys ?? issuer + '/keys',
  };
  const client = { client_id: clientId, ...(oidc ? { id_token_signed_response_alg: 'RS256' } : {}) };
  const options = { [oauth.customFetch]: transport, signal: () => AbortSignal.timeout(8000) };
  return {
    async begin() {
      const state = oauth.generateRandomState(),
        verifier = oauth.generateRandomCodeVerifier(),
        nonce = oauth.generateRandomNonce();
      const url = new URL(as.authorization_endpoint);
      url.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: callback,
        response_type: 'code',
        ...(oidc ? { scope: 'openid' } : {}),
        state,
        code_challenge: await oauth.calculatePKCECodeChallenge(verifier),
        code_challenge_method: 'S256',
        ...(oidc ? { nonce } : {}),
      });
      return { url, state, verifier, nonce };
    },
    async finish(url, flow) {
      requireThat(url.origin + url.pathname === callback && url.searchParams.getAll('state').length === 1);
      requireThat(url.searchParams.getAll('code').length === 1 && !url.searchParams.has('error'));
      // Only a single, unexpired flow bound to this browser may reach this point.
      requireThat(hash(url.searchParams.get('state')) === flow.hash);
      const params = oauth.validateAuthResponse(as, client, url, url.searchParams.get('state'));
      const response = await oauth.authorizationCodeGrantRequest(
        as,
        client,
        oauth.ClientSecretPost(secret),
        params,
        callback,
        flow.verifier,
        options,
      );
      const tokens = await oauth.processAuthorizationCodeResponse(
        as,
        client,
        response,
        oidc ? { expectedNonce: flow.nonce, requireIdToken: true } : {},
      );
      if (oidc) {
        await oauth.validateApplicationLevelSignature(as, response, options);
        const claims = oauth.getValidatedIdTokenClaims(tokens);
        requireThat(typeof claims.sub === 'string' && claims.sub.length > 0 && claims.sub.length <= 255);
        requireThat(claims.azp === undefined || claims.azp === clientId);
        return { subject: claims.sub, name: claims.name || 'Google 玩家' };
      }
      // The dedicated GitHub application never needs private profile or repository scopes.
      requireThat(!tokens.scope && !tokens.refresh_token);
      const r = await oauth.protectedResourceRequest(
        tokens.access_token,
        'GET',
        new URL(endpoints?.user ?? issuer + '/user'),
        { Accept: 'application/vnd.github+json', 'User-Agent': 'Game-Shelf-Identity' },
        null,
        options,
      );
      requireThat(r.ok);
      const user = await r.json();
      requireThat(Number.isSafeInteger(user.id) && user.id > 0);
      return { subject: String(user.id), name: user.login };
    },
  };
}
