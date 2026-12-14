# CloudVault — Serverless File Storage Platform

CloudVault is a production-style serverless file storage application built with React, AWS Lambda, Amazon S3, DynamoDB, and Cognito. It provides private file storage, folder organization, search/filtering, starred and recent files, Trash/restore, storage quotas, and JWT-protected APIs.

> **Live AWS S3 endpoint:** http://cloudvault-77324698.s3-website.ap-south-1.amazonaws.com

The AWS deployment is live in `ap-south-1`.

- Lambda Function URL: https://btzfouqwkv3upm7krz4co5qppi0ajjug.lambda-url.ap-south-1.on.aws/
- Cognito User Pool: `ap-south-1_fLXnhk9sc`
- DynamoDB table: `CloudVaultMetadata`
- Private file bucket: `cloudvault-files-77324698`

## Objectives

- Demonstrate a real serverless architecture without EC2.
- Use Cognito-issued access tokens and backend JWT verification.
- Keep user files private in a dedicated S3 bucket.
- Use DynamoDB for metadata and per-user ownership.
- Deploy the frontend to S3 Static Website Hosting with a public HTTP website endpoint.
- Keep infrastructure reproducible with Terraform.

## Features

- Cognito sign-up, email verification, sign-in, logout, forgot password, and reset password.
- Protected React routes and persisted Cognito sessions.
- Real dashboard statistics from DynamoDB metadata.
- Multiple-file upload with progress.
- Server-side file extension, MIME, individual-size, and storage-quota enforcement.
- Presigned upload and download URLs with short expiry.
- Search, type filtering, date/size/name sorting.
- Image/PDF preview and document details.
- Folder creation, rename, delete, navigation, and file move.
- Star/unstar, recent files, Trash, restore, and permanent delete.
- User profile and storage quota display.
- CloudWatch logs and error/throttle alarms.

## Technology

| Area | Technology |
|---|---|
| Frontend | React 19, Vite 8, JavaScript, Tailwind CSS 4, Lucide |
| Authentication | Amazon Cognito User Pools + amazon-cognito-identity-js |
| Backend | Node.js 22, AWS Lambda, Lambda Function URLs |
| AWS SDK | AWS SDK for JavaScript v3 |
| Database | Amazon DynamoDB on-demand |
| Storage | Amazon S3 private file bucket + public website bucket |
| Infrastructure | Terraform |
| Monitoring | Amazon CloudWatch Logs and alarms |
| CI/CD | GitHub Actions |

## Architecture

```mermaid
flowchart LR
  Browser[React SPA] -->|Cognito sign-in| Cognito[Amazon Cognito]
  Browser -->|Bearer access token| Lambda[Lambda Function URL]
  Browser -->|Presigned PUT / GET| S3Files[Private S3 files]
  Lambda -->|Verify JWKS and claims| Cognito
  Lambda -->|Metadata CRUD| DynamoDB[(DynamoDB)]
  Lambda -->|S3 HEAD / DELETE| S3Files
  Lambda -->|Logs| CloudWatch[CloudWatch]
  S3Web[Public S3 website bucket] -->|Static assets| Browser
```

The primary deployment endpoint is the S3 website endpoint:

`http://cloudvault-77324698.s3-website.ap-south-1.amazonaws.com`

CloudFront is optional and intentionally not required.

## Project structure

```text
frontend/             React application
backend/              Lambda API source and tests
infrastructure/       Terraform AWS resources
.github/workflows/    Frontend build/deploy workflow
docs/                 Architecture, deployment, testing
```

## Local development

Requirements: Node.js 22+, npm 10+.

```powershell
npm install --prefix frontend
Copy-Item frontend/.env.example frontend/.env
npm run dev --prefix frontend
```

The Vite app runs at `http://localhost:5173`.

Backend unit tests:

```powershell
npm install --prefix backend
npm test --prefix backend
```

The Lambda handler requires AWS resources and environment variables. It is not a local Express server.

## AWS deployment

See [docs/deployment.md](docs/deployment.md).

1. Configure AWS CLI credentials for `ap-south-1`.
2. Install Terraform 1.5+.
3. Copy `infrastructure/terraform/terraform.tfvars.example` to `terraform.tfvars`.
4. Run `terraform init`, `terraform validate`, `terraform plan`, and `terraform apply`.
5. Save `terraform output -raw frontend_env` into `frontend/.env.production`.
6. Run `npm run build --prefix frontend`.
7. Sync `frontend/dist` to the Terraform frontend bucket.
8. Open the Terraform `frontend_website_url` output.

Terraform creates:

- Public S3 frontend website bucket.
- Private S3 file bucket with Block Public Access and AES-256 encryption.
- DynamoDB metadata table and GSI.
- Cognito User Pool and web client.
- Lambda function and Function URL.
- IAM least-privilege role.
- CloudWatch logs and error/throttle alarms.

## Environment variables

Frontend:

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Lambda Function URL |
| `VITE_COGNITO_USER_POOL_ID` | Cognito User Pool ID |
| `VITE_COGNITO_CLIENT_ID` | Cognito web app client ID |
| `VITE_AWS_REGION` | AWS region |

Backend:

| Variable | Purpose |
|---|---|
| `TABLE_NAME` | DynamoDB table |
| `FILE_BUCKET` | Private S3 bucket |
| `USER_POOL_ID` | Cognito pool |
| `USER_POOL_CLIENT_ID` | Cognito app client |
| `FRONTEND_ORIGINS` | Exact comma-separated allowed origins |
| `MAX_FILE_SIZE_BYTES` | Individual file limit |
| `MAX_STORAGE_BYTES` | Default per-user quota |
| `ALLOWED_EXTENSIONS` | Allowed extensions |
| `ALLOWED_MIME_TYPES` | Allowed MIME wildcard patterns |

No AWS secret access key is used by the frontend.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Public health check |
| POST | `/upload/init` | Validate metadata and create presigned upload |
| POST | `/upload/complete` | Verify S3 object and activate metadata |
| GET | `/files` | List/search/filter files |
| GET | `/files/{id}/download` | Generate presigned download URL |
| PATCH | `/files/{id}` | Rename/star/move |
| DELETE | `/files/{id}` | Move to Trash or permanently delete |
| POST | `/files/{id}/restore` | Restore from Trash |
| GET | `/folders` | List folders |
| POST | `/folders` | Create folder |
| PATCH | `/folders/{id}` | Rename folder |
| DELETE | `/folders/{id}` | Delete folder and move files to root |
| GET | `/dashboard` | Dashboard statistics |
| GET | `/profile` | Profile and storage |

All protected routes require `Authorization: Bearer <Cognito access token>`.

## Security

- Private S3 bucket has all public access blocked.
- Frontend bucket allows public `GET` only for website assets.
- Lambda verifies Cognito RS256 JWKS signatures, issuer, `token_use`, client ID, and expiry.
- Lambda derives ownership from verified `sub`.
- S3 keys are namespaced by user ID and file ID.
- Presigned URLs expire quickly.
- Backend validates file extension, MIME, size, and quota.
- CORS allows exact origins only.
- IAM grants resource-specific S3, DynamoDB, Cognito, and logs access.
- CloudWatch logs never contain access tokens or credentials.

## Testing

```powershell
npm test --prefix frontend
npm test --prefix backend
npm run build --prefix frontend
```

See [docs/testing-report.md](docs/testing-report.md). Real AWS integration tests remain required after deployment.

## Screenshots

Screenshots should be captured after the real S3 deployment:

- Registration/sign-in
- Dashboard
- File manager
- Folder view
- Profile/storage

Place captures in `docs/screenshots/` and reference them here. This repository intentionally does not claim screenshots from an undeployed environment.

## Cost and cleanup

- DynamoDB is on-demand.
- Lambda and S3 use pay-as-you-go billing.
- Cognito, CloudWatch logs, SNS email, and data transfer may incur charges.
- No EC2 or NAT Gateway is used.
- CloudFront is optional.
- Run `terraform destroy` in `infrastructure/terraform` after emptying the private file bucket.

## Why serverless instead of EC2?

Serverless removes OS patching, fleet capacity planning, and continuously running instances. Lambda scales per request and bills for execution time; S3 and DynamoDB scale independently. This is a better fit for a student portfolio and low-traffic file platform than EC2, which would require a server, security patching, scaling configuration, and ongoing cost even when idle.

## Repository

GitHub repository: `https://github.com/itzrishu/FoodMood`
