import {
  DeleteObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  GetObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { config } from './config.js'

const s3 = new S3Client({ region: config.region })

export async function presignUpload({ objectKey, mimeType, fileSize }) {
  return getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: config.fileBucket,
      Key: objectKey,
      ContentType: mimeType,
      ContentLength: fileSize,
    }),
    { expiresIn: config.uploadExpirySeconds },
  )
}

export async function headObject(objectKey) {
  return s3.send(new HeadObjectCommand({ Bucket: config.fileBucket, Key: objectKey }))
}

export async function presignDownload({ objectKey, fileName }) {
  const safeName = fileName.replace(/["\r\n]/g, '_')
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: config.fileBucket,
      Key: objectKey,
      ResponseContentDisposition: `attachment; filename="${safeName}"`,
    }),
    { expiresIn: config.downloadExpirySeconds },
  )
}

export async function deleteObject(objectKey) {
  await s3.send(new DeleteObjectCommand({ Bucket: config.fileBucket, Key: objectKey }))
}
