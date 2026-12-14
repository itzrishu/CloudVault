# CloudVault testing report

## Automated checks included

- Frontend utility tests (`npm test --prefix frontend`)
- Backend validation/CORS tests (`npm test --prefix backend`)
- Frontend production build (`npm run build --prefix frontend`)
- Terraform validation (`terraform validate`)

## AWS integration tests required before deployment is considered complete

The following tests require deployed AWS resources and real Cognito credentials:

- Registration and email verification
- Invalid login
- Protected route redirection
- Forgot/reset password
- Upload one and multiple files
- Download and preview
- Rename, star, move, soft delete, restore, permanent delete
- Folder create/rename/delete/navigation
- Search, type filter, and sort
- Storage quota enforcement
- Unauthorized token rejection
- Cross-user file access prevention
- Lambda error logging and CloudWatch alarms

## Deployment status

AWS deployment was completed successfully in account `622019393816`, region `ap-south-1`.

- S3 website: http://cloudvault-77324698.s3-website.ap-south-1.amazonaws.com
- Lambda Function URL: https://btzfouqwkv3upm7krz4co5qppi0ajjug.lambda-url.ap-south-1.on.aws/
- Live Cognito login: verified with a temporary test user.
- Live upload: verified with a real S3 presigned PUT.
- Live listing: verified with DynamoDB metadata.
- Live dashboard statistics: verified with a real file and folder.
- Live folder creation/move: verified.
- Live download: verified by fetching the presigned S3 URL.
- Live soft-delete and restore: verified.
- Unauthorized API request: verified to return HTTP 401.
