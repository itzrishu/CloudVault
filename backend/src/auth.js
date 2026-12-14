import { CognitoIdentityProviderClient, GetUserCommand } from '@aws-sdk/client-cognito-identity-provider'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { config } from './config.js'
import { HttpError } from './utils.js'

const cognito = new CognitoIdentityProviderClient({ region: config.region })
const jwks = config.userPoolId
  ? createRemoteJWKSet(new URL(`https://cognito-idp.${config.region}.amazonaws.com/${config.userPoolId}/.well-known/jwks.json`))
  : null

export async function verifyAccessToken(token) {
  if (!token) throw new HttpError(401, 'Authorization token is required')
  if (!jwks) throw new Error('Cognito is not configured')
  const issuer = `https://cognito-idp.${config.region}.amazonaws.com/${config.userPoolId}`
  const { payload } = await jwtVerify(token, jwks, {
    issuer,
    algorithms: ['RS256'],
    clockTolerance: 5,
  })
  if (payload.token_use !== 'access') throw new HttpError(401, 'An access token is required')
  if (payload.client_id !== config.userPoolClientId) throw new HttpError(401, 'The token client ID is invalid')
  if (!payload.sub) throw new HttpError(401, 'The token subject is missing')
  return {
    sub: payload.sub,
    username: payload.username,
    accessToken: token,
  }
}

export async function getCognitoProfile(accessToken) {
  const result = await cognito.send(new GetUserCommand({ AccessToken: accessToken }))
  const attributes = Object.fromEntries(
    (result.UserAttributes || []).map(({ Name, Value }) => [Name, Value]),
  )
  return {
    email: attributes.email || '',
    name: attributes.name || attributes.email?.split('@')[0] || 'CloudVault user',
  }
}
