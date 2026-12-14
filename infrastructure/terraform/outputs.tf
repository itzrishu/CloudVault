output "frontend_bucket_name" {
  value       = aws_s3_bucket.frontend.id
  description = "S3 bucket containing the React website."
}

output "frontend_website_url" {
  value       = "http://${aws_s3_bucket.frontend.id}.s3-website.${var.aws_region}.amazonaws.com"
  description = "Primary public S3 Static Website Hosting endpoint."
}

output "file_bucket_name" {
  value       = aws_s3_bucket.files.id
  description = "Private S3 bucket for user files."
}

output "dynamodb_table_name" {
  value       = aws_dynamodb_table.metadata.name
  description = "CloudVault metadata table."
}

output "cognito_user_pool_id" {
  value       = aws_cognito_user_pool.main.id
  description = "Cognito User Pool ID."
}

output "cognito_user_pool_client_id" {
  value       = aws_cognito_user_pool_client.main.id
  description = "Cognito web app client ID."
}

output "lambda_function_url" {
  value       = aws_lambda_function_url.api.function_url
  description = "Deployed Lambda Function URL."
}

output "frontend_env" {
  value       = local.frontend_env
  description = "Environment variables to place in frontend/.env.production."
  sensitive   = false
}
