import { DEFAULT_BASE_URL } from '../core/client.js';
import { MetError } from '../core/errors.js';

/** La autorización ocurre en la aplicación web (login + consentimiento), no en la API. */
const DEFAULT_AUTHORIZE_URL = 'https://met.meteor.com.co/oauth/authorize';

export interface OAuthOptions {
  /** Base de la API. Default: producción. */
  baseUrl?: string;
  /** URL de consentimiento. Default: aplicación web de Meteor en producción. */
  authorizeUrl?: string;
  /** `fetch` inyectable (tests / entornos sin fetch global). */
  fetch?: typeof fetch;
}

export interface AuthorizeUrlParams {
  clientId: string;
  redirectUri: string;
  /** Scopes solicitados (array o string separado por espacios). */
  scope?: string | string[];
  /** Anti-CSRF: te vuelve verbatim en el callback. */
  state?: string;
  /** PKCE obligatorio: `base64url(SHA-256(code_verifier))`. */
  codeChallenge: string;
  codeChallengeMethod?: 'S256';
}

export interface OAuthTokens {
  /** Es una API key `met_`: pásala a `new Met(access_token)`. */
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
}

export interface ExchangeCodeParams {
  clientId: string;
  /** Secreto de cliente (apps confidenciales). Omitir en apps públicas con PKCE. */
  clientSecret?: string;
  code: string;
  redirectUri: string;
  /** PKCE obligatorio: el `code_verifier` del challenge enviado en authorize. */
  codeVerifier: string;
}

export interface RefreshTokenParams {
  clientId: string;
  clientSecret?: string;
  refreshToken: string;
}

/**
 * Helper del flujo OAuth 2.0 (Authorization Code + PKCE) para apps de terceros.
 *
 * No necesita una API key: el `access_token` que devuelve **es** una key `met_`
 * que puedes pasar directo a `new Met(access_token)` para operar la API en nombre
 * del usuario que consintió.
 *
 * ```ts
 * const oauth = new OAuth();
 * // 1. redirige al usuario
 * location = oauth.authorizeUrl({ clientId, redirectUri, scope: ['runs:execute'], state, codeChallenge });
 * // 2. en el callback
 * const { access_token } = await oauth.exchangeCode({ clientId, code, redirectUri, codeVerifier });
 * const met = new Met(access_token);
 * ```
 */
export class OAuth {
  private readonly baseUrl: string;
  private readonly authorizeUrlBase: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: OAuthOptions = {}) {
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    // `baseUrl` sigue siendo la API (token/revoke). El consentimiento necesita la
    // app web para preservar login y return-to; un entorno no productivo puede
    // pasar su propia URL explícitamente.
    this.authorizeUrlBase = (options.authorizeUrl ?? (options.baseUrl ? `${this.baseUrl}/oauth/authorize` : DEFAULT_AUTHORIZE_URL)).replace(/\/+$/, '');
    const f = options.fetch ?? globalThis.fetch;
    if (!f) throw new Error('OAuth: no hay `fetch` disponible. Usa Node ≥20 o pasa opts.fetch.');
    this.fetchImpl = f;
  }

  /** URL a la que rediriges al usuario para pedir su consentimiento. */
  authorizeUrl(params: AuthorizeUrlParams): string {
    const url = new URL(this.authorizeUrlBase);
    const q = url.searchParams;
    q.set('response_type', 'code');
    q.set('client_id', params.clientId);
    q.set('redirect_uri', params.redirectUri);
    if (params.scope) q.set('scope', Array.isArray(params.scope) ? params.scope.join(' ') : params.scope);
    if (params.state) q.set('state', params.state);
    q.set('code_challenge', params.codeChallenge);
    q.set('code_challenge_method', params.codeChallengeMethod ?? 'S256');
    return url.toString();
  }

  /** Canjea el `code` del callback por tokens. */
  exchangeCode(params: ExchangeCodeParams): Promise<OAuthTokens> {
    return this.token(
      {
        grant_type: 'authorization_code',
        code: params.code,
        redirect_uri: params.redirectUri,
        code_verifier: params.codeVerifier,
      },
      params.clientId,
      params.clientSecret,
    );
  }

  /** Renueva el access token con un refresh token (el servidor rota el refresh). */
  refresh(params: RefreshTokenParams): Promise<OAuthTokens> {
    return this.token(
      { grant_type: 'refresh_token', refresh_token: params.refreshToken },
      params.clientId,
      params.clientSecret,
    );
  }

  /** Revoca un access o refresh token. */
  async revoke(token: string, client: { clientId: string; clientSecret?: string }): Promise<void> {
    await this.post('/oauth/token/revoke', { token }, client.clientId, client.clientSecret);
  }

  private async token(
    fields: Record<string, string | undefined>,
    clientId: string,
    clientSecret?: string,
  ): Promise<OAuthTokens> {
    return (await this.post('/oauth/token', fields, clientId, clientSecret)) as OAuthTokens;
  }

  private async post(
    path: string,
    fields: Record<string, string | undefined>,
    clientId: string,
    clientSecret?: string,
  ): Promise<unknown> {
    const form = new URLSearchParams();
    for (const [k, v] of Object.entries(fields)) if (v !== undefined) form.set(k, v);

    const headers: Record<string, string> = {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    };
    // Cliente confidencial → Basic auth (RFC 6749 §2.3.1); público (PKCE) → client_id en el body.
    if (clientSecret) headers.Authorization = `Basic ${btoa(`${clientId}:${clientSecret}`)}`;
    else form.set('client_id', clientId);

    const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers,
      body: form.toString(),
    });
    const text = await res.text();
    let json: any;
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = {};
    }
    if (!res.ok || json?.error) {
      throw new MetError(res.status, {
        type: 'invalid_request_error',
        code: json?.error ?? 'oauth_error',
        message: json?.error_description ?? json?.error ?? `OAuth ${res.status}`,
      });
    }
    return json;
  }
}
