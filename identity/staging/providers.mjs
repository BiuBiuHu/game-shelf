import { authorization } from '../oauth.mjs';
import { requireThat } from '../store.mjs';

const google = {
  issuer: 'https://accounts.google.com',
  endpoints: {
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    keys: 'https://www.googleapis.com/oauth2/v3/certs',
  },
};
const github = {
  issuer: 'https://github.com/login/oauth',
  endpoints: {
    authorize: 'https://github.com/login/oauth/authorize',
    token: 'https://github.com/login/oauth/access_token',
    user: 'https://api.github.com/user',
  },
};
export function provider(env, name) {
  requireThat(name === 'google' || name === 'github');
  const metadata = name === 'google' ? google : github;
  const clientId = env[name.toUpperCase() + '_CLIENT_ID'];
  const secret = env[name.toUpperCase() + '_CLIENT_SECRET'];
  requireThat(clientId && secret && !/\s/.test(clientId + secret), 503);
  return authorization({
    ...metadata,
    clientId,
    secret,
    oidc: name === 'google',
    callback:
      (env.MODE === 'gameshelf-production' ? 'https://play.gameshelf.top' : env.STAGING_ORIGIN) +
      '/v1/callback/' +
      name,
    transport: async (url, init) => {
      const { token, keys, user } = metadata.endpoints;
      requireThat(
        url === token ? init.method === 'POST' : (url === keys || url === user) && init.method === 'GET',
      );
      const response = await fetch(url, { ...init, redirect: 'manual' });
      requireThat(response.status < 300 || response.status >= 400);
      return response;
    },
  });
}
