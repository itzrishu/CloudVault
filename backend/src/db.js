import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb'
import { getCognitoProfile } from './auth.js'
import { config } from './config.js'

const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: config.region }), {
  marshallOptions: { removeUndefinedValues: true },
})

const userPk = (sub) => `USER#${sub}`
const userSk = (sub) => `USER#${sub}`
const fileSk = (fileId) => `FILE#${fileId}`
const folderSk = (folderId) => `FOLDER#${folderId}`

async function getRecord(PK, SK) {
  const result = await client.send(new GetCommand({ TableName: config.tableName, Key: { PK, SK } }))
  return result.Item || null
}

async function putRecord(Item, conditionExpression) {
  await client.send(
    new PutCommand({
      TableName: config.tableName,
      Item,
      ...(conditionExpression ? { ConditionExpression: conditionExpression } : {}),
    }),
  )
}

async function updateRecord(PK, SK, values, remove = []) {
  const names = {}
  const expressionValues = {}
  const setParts = []
  const removeParts = []
  Object.entries(values).forEach(([key, value], index) => {
    names[`#k${index}`] = key
    expressionValues[`:${index}`] = value
    setParts.push(`#k${index} = :${index}`)
  })
  remove.forEach((key, index) => {
    names[`#r${index}`] = key
    removeParts.push(`#r${index}`)
  })
  const parts = []
  if (setParts.length) parts.push(`SET ${setParts.join(', ')}`)
  if (removeParts.length) parts.push(`REMOVE ${removeParts.join(', ')}`)
  const result = await client.send(
    new UpdateCommand({
      TableName: config.tableName,
      Key: { PK, SK },
      UpdateExpression: parts.join(' '),
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: Object.keys(expressionValues).length ? expressionValues : undefined,
      ReturnValues: 'ALL_NEW',
    }),
  )
  return result.Attributes
}

export async function getUserRecord(sub) {
  return getRecord(userPk(sub), userSk(sub))
}

export async function ensureUser(identity) {
  let user = await getUserRecord(identity.sub)
  if (!user) {
    const profile = await getCognitoProfile(identity.accessToken)
    const now = new Date().toISOString()
    user = {
      PK: userPk(identity.sub),
      SK: userSk(identity.sub),
      recordType: 'USER',
      userId: identity.sub,
      email: profile.email,
      name: profile.name,
      createdAt: now,
      quotaBytes: config.maxStorageBytes,
    }
    try {
      await putRecord(user, 'attribute_not_exists(PK)')
    } catch (error) {
      if (error.name !== 'ConditionalCheckFailedException') throw error
      user = await getUserRecord(identity.sub)
    }
  }
  if (user.quotaBytes !== config.maxStorageBytes) {
    user = await updateRecord(user.PK, user.SK, { quotaBytes: config.maxStorageBytes })
  }
  return user
}

export async function getFile(sub, fileId) {
  return getRecord(userPk(sub), fileSk(fileId))
}

export async function putPendingFile({ sub, fileId, fileName, objectKey, fileSize, mimeType, folderId, uploadedAt }) {
  const item = {
    PK: userPk(sub),
    SK: fileSk(fileId),
    recordType: 'FILE',
    fileId,
    userId: sub,
    fileName,
    objectKey,
    fileSize,
    mimeType,
    folderId: folderId || null,
    starred: false,
    status: 'pending',
    uploadedAt,
    updatedAt: uploadedAt,
  }
  await putRecord(item)
  return item
}

export async function completeFile(sub, fileId, uploadedAt) {
  return updateRecord(userPk(sub), fileSk(fileId), {
    status: 'active',
    GSI1PK: userPk(sub),
    GSI1SK: `FILE#ACTIVE#${uploadedAt}#${fileId}`,
    uploadedAt,
    updatedAt: uploadedAt,
  })
}

export async function queryFiles(sub, status = 'active') {
  const result = await client.send(
    new QueryCommand({
      TableName: config.tableName,
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk AND begins_with(GSI1SK,:prefix)',
      ExpressionAttributeValues: {
        ':pk': userPk(sub),
        ':prefix': `FILE#${status.toUpperCase()}#`,
      },
      ScanIndexForward: false,
    }),
  )
  return result.Items || []
}

export async function queryAllFiles(sub) {
  const result = await client.send(
    new QueryCommand({
      TableName: config.tableName,
      KeyConditionExpression: 'PK = :pk AND begins_with(SK,:prefix)',
      ExpressionAttributeValues: {
        ':pk': userPk(sub),
        ':prefix': 'FILE#',
      },
    }),
  )
  return result.Items || []
}

export async function updateFile(sub, fileId, values) {
  return updateRecord(userPk(sub), fileSk(fileId), {
    ...values,
    updatedAt: new Date().toISOString(),
  })
}

export async function softDeleteFile(sub, fileId, uploadedAt) {
  const now = new Date().toISOString()
  return updateRecord(userPk(sub), fileSk(fileId), {
    status: 'trash',
    GSI1SK: `FILE#TRASH#${uploadedAt}#${fileId}`,
    deletedAt: now,
    updatedAt: now,
  })
}

export async function restoreFile(sub, fileId, uploadedAt) {
  const now = new Date().toISOString()
  return updateRecord(userPk(sub), fileSk(fileId), {
    status: 'active',
    GSI1SK: `FILE#ACTIVE#${uploadedAt}#${fileId}`,
    updatedAt: now,
  }, ['deletedAt'])
}

export async function deleteFileRecord(sub, fileId) {
  await client.send(new DeleteCommand({ TableName: config.tableName, Key: { PK: userPk(sub), SK: fileSk(fileId) } }))
}

export async function listFolders(sub) {
  const result = await client.send(
    new QueryCommand({
      TableName: config.tableName,
      KeyConditionExpression: 'PK = :pk AND begins_with(SK,:prefix)',
      ExpressionAttributeValues: { ':pk': userPk(sub), ':prefix': 'FOLDER#' },
    }),
  )
  return result.Items || []
}

export async function getFolder(sub, folderId) {
  return getRecord(userPk(sub), folderSk(folderId))
}

export async function putFolder(sub, folderId, folderName, createdAt) {
  const item = {
    PK: userPk(sub),
    SK: folderSk(folderId),
    recordType: 'FOLDER',
    folderId,
    userId: sub,
    folderName,
    createdAt,
    updatedAt: createdAt,
  }
  await putRecord(item)
  return item
}

export async function updateFolder(sub, folderId, folderName) {
  return updateRecord(userPk(sub), folderSk(folderId), {
    folderName,
    updatedAt: new Date().toISOString(),
  })
}

export async function deleteFolderRecord(sub, folderId) {
  await client.send(new DeleteCommand({ TableName: config.tableName, Key: { PK: userPk(sub), SK: folderSk(folderId) } }))
}

export async function moveFilesFromFolder(sub, folderId) {
  const files = [...(await queryFiles(sub, 'active')), ...(await queryFiles(sub, 'trash'))]
  await Promise.all(
    files
      .filter((file) => file.folderId === folderId)
      .map((file) => updateFile(sub, file.fileId, { folderId: null })),
  )
}
