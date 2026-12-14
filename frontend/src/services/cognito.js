import {
  AuthenticationDetails,
  CognitoUser,
  CognitoUserAttribute,
  CognitoUserPool,
} from 'amazon-cognito-identity-js'

const region = import.meta.env.VITE_AWS_REGION || 'ap-south-1'
const poolId = import.meta.env.VITE_COGNITO_USER_POOL_ID
const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID

export const isCognitoConfigured = Boolean(poolId && clientId)

export const userPool = isCognitoConfigured
  ? new CognitoUserPool({
      UserPoolId: poolId,
      ClientId: clientId,
      Storage: window.localStorage,
    })
  : null

const asPromise = (callback) =>
  new Promise((resolve, reject) => callback(resolve, reject))

export function signUp({ email, password, name }) {
  if (!userPool) throw new Error('Cognito is not configured')
  const attributes = [new CognitoUserAttribute({ Name: 'email', Value: email })]
  if (name) attributes.push(new CognitoUserAttribute({ Name: 'name', Value: name }))
  return asPromise((resolve, reject) =>
    userPool.signUp(email, password, attributes, null, (error, result) =>
      error ? reject(error) : resolve(result),
    ),
  )
}

export function confirmSignUp(email, code) {
  if (!userPool) throw new Error('Cognito is not configured')
  const user = new CognitoUser({ Username: email, Pool: userPool })
  return asPromise((resolve, reject) =>
    user.confirmRegistration(code, true, (error, result) =>
      error ? reject(error) : resolve(result),
    ),
  )
}

export function signIn(email, password) {
  if (!userPool) throw new Error('Cognito is not configured')
  const user = new CognitoUser({ Username: email, Pool: userPool })
  const details = new AuthenticationDetails({ Username: email, Password: password })
  return asPromise((resolve, reject) =>
    user.authenticateUser(details, {
      onSuccess: resolve,
      onFailure: reject,
      newPasswordRequired: () =>
        reject(new Error('A new password is required for this account')),
    }),
  )
}

export function getCurrentSession() {
  if (!userPool) return Promise.resolve(null)
  const user = userPool.getCurrentUser()
  if (!user) return Promise.resolve(null)
  return asPromise((resolve, reject) =>
    user.getSession((error, session) => (error ? reject(error) : resolve(session))),
  )
}

export function signOut() {
  userPool?.getCurrentUser()?.signOut()
}

export function forgotPassword(email) {
  if (!userPool) throw new Error('Cognito is not configured')
  const user = new CognitoUser({ Username: email, Pool: userPool })
  return asPromise((resolve, reject) =>
    user.forgotPassword({
      onSuccess: resolve,
      onFailure: reject,
    }),
  )
}

export function resetPassword(email, code, password) {
  if (!userPool) throw new Error('Cognito is not configured')
  const user = new CognitoUser({ Username: email, Pool: userPool })
  return asPromise((resolve, reject) =>
    user.confirmPassword(code, password, {
      onSuccess: resolve,
      onFailure: reject,
    }),
  )
}

export function sessionToUser(session) {
  const payload = session.getIdToken().payload
  return {
    sub: payload.sub,
    email: payload.email,
    name: payload.name || payload.email?.split('@')[0] || 'CloudVault user',
    accessToken: session.getAccessToken().getJwtToken(),
  }
}

export const cognitoRegion = region
