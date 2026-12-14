# CloudVault architecture

```mermaid
flowchart LR
  User[Browser] -->|Cognito SDK| Cognito[Amazon Cognito]
  User -->|HTTPS + JWT| Lambda[Lambda Function URL]
  User -->|Presigned PUT/GET| S3Files[Private S3 file bucket]
  Lambda -->|JWT JWKS verification| Cognito
  Lambda -->|Metadata CRUD| DynamoDB[(DynamoDB)]
  Lambda -->|Presigned URLs / object checks| S3Files
  Lambda -->|Logs| CloudWatch[CloudWatch Logs + Alarms]
  User -->|HTTP S3 website endpoint| S3Web[Public frontend bucket]
  S3Web -->|React static assets| User
```

## Request flow

1. Cognito signs up and authenticates the user.
2. The React app sends the Cognito access token to the Lambda Function URL.
3. Lambda verifies the RS256 signature against Cognito JWKS, issuer, `token_use`, `client_id`, and expiry.
4. Lambda derives `sub` from the verified token; it never trusts a frontend user ID.
5. Upload initialization validates file metadata and quota, creates pending DynamoDB metadata, and returns a short-lived S3 presigned PUT URL.
6. The browser uploads directly to the private bucket.
7. Upload completion verifies object size/type with S3 HEAD and activates metadata.
8. Downloads use short-lived presigned GET URLs after ownership checks.

## Data model

The `CloudVaultMetadata` table uses `PK` and `SK`:

- `USER#<sub>` / `USER#<sub>`: profile and quota
- `USER#<sub>` / `FILE#<file-id>`: file metadata
- `USER#<sub>` / `FOLDER#<folder-id>`: folder metadata

GSI1 uses `GSI1PK=USER#<sub>` and `GSI1SK=FILE#ACTIVE#<timestamp>#<id>` or `FILE#TRASH#...`.

## Security boundaries

- Private file bucket has Block Public Access enabled.
- Frontend bucket is public only for `s3:GetObject` website assets.
- Lambda validates JWT signatures and claims inside the function.
- IAM policies are resource-specific.
- Presigned URLs expire in 300 seconds for upload and 60 seconds for download.
- Backend enforces extension, MIME, individual file size, and per-user storage quota.
- CORS uses exact frontend origins.
