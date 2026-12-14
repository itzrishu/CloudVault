# CloudVault deployment guide

## Prerequisites

- AWS account with permissions to create IAM, Lambda, S3, DynamoDB, Cognito, SNS, and CloudWatch resources.
- AWS CLI configured for `ap-south-1`.
- Terraform 1.5 or newer.
- Node.js 22 and npm 10.

## 1. Configure AWS credentials

Use a named profile or environment variables. Do not place credentials in source files.

```powershell
aws configure --profile cloudvault
$env:AWS_PROFILE = "cloudvault"
$env:AWS_REGION = "ap-south-1"
aws sts get-caller-identity
```

## 2. Install dependencies

```powershell
npm install --prefix backend
npm install --prefix frontend
```

## 3. Create infrastructure

```powershell
Copy-Item infrastructure/terraform/terraform.tfvars.example infrastructure/terraform/terraform.tfvars
Set-Location infrastructure/terraform
terraform init
terraform validate
terraform plan
terraform apply
```

Set `enable_local_cors=true` only when local development is needed. The deployed S3 website origin is automatically allowed.

## 4. Build the frontend

Save Terraform output:

```powershell
terraform output -raw frontend_env | Set-Content ../../frontend/.env.production
Set-Location ../../frontend
npm run build
```

## 5. Upload the React website

```powershell
$bucket = terraform -chdir=../infrastructure/terraform output -raw frontend_bucket_name
aws s3 sync dist "s3://$bucket" --delete
aws s3 website "s3://$bucket" --index-document index.html --error-document index.html
terraform -chdir=../infrastructure/terraform output frontend_website_url
```

The primary endpoint is:

`http://BUCKET-NAME.s3-website.ap-south-1.amazonaws.com`

## 6. Verify

Open the Terraform website URL from another device. Register a user, verify email, sign in, upload a file, list it, download it, create a folder, move the file, and delete/restore it.

Run the health endpoint:

```powershell
curl https://YOUR_FUNCTION_URL.lambda-url.ap-south-1.on.aws/health
```

## Cleanup

```powershell
Set-Location infrastructure/terraform
terraform destroy
```

Both S3 buckets must be empty before destroy. Delete frontend assets and private file objects using the S3 console or `aws s3 rm "s3://BUCKET" --recursive`, then run destroy.

## Cost notes

- DynamoDB uses on-demand billing.
- Lambda, S3 storage, Cognito, logs, and data transfer may incur charges.
- CloudFront is intentionally not required.
- SNS email subscriptions are optional.
- Terraform destroy removes resources, but S3 objects are not deleted automatically.
