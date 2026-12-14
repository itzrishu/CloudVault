variable "aws_region" {
  type        = string
  default     = "ap-south-1"
  description = "AWS region for CloudVault resources."
}

variable "project_name" {
  type        = string
  default     = "cloudvault"
  description = "Project name used for resource naming."
}

variable "frontend_bucket_name" {
  type        = string
  default     = null
  description = "Optional globally unique frontend bucket name. A random name is generated when omitted."
}

variable "file_bucket_name" {
  type        = string
  default     = null
  description = "Optional globally unique private file bucket name."
}

variable "table_name" {
  type        = string
  default     = "CloudVaultMetadata"
  description = "DynamoDB metadata table name."
}

variable "max_file_size_bytes" {
  type        = number
  default     = 26214400
  description = "Maximum individual file size in bytes."
}

variable "max_storage_bytes" {
  type        = number
  default     = 104857600
  description = "Default per-user storage quota in bytes."
}

variable "allowed_extensions" {
  type        = string
  default     = "jpg,jpeg,png,gif,webp,pdf,txt,doc,docx,xls,xlsx,ppt,pptx,csv,zip"
  description = "Comma-separated allowed file extensions."
}

variable "allowed_mime_types" {
  type        = string
  default     = "image/*,application/pdf,text/*,application/msword,application/vnd.openxmlformats-officedocument.*,application/vnd.ms-excel,application/vnd.ms-powerpoint,application/zip"
  description = "Comma-separated MIME patterns."
}

variable "additional_allowed_origins" {
  type        = list(string)
  default     = []
  description = "Additional exact frontend origins allowed by Lambda and S3 CORS."
}

variable "enable_local_cors" {
  type        = bool
  default     = false
  description = "Allow Vite localhost origins for local development."
}

variable "alarm_email" {
  type        = string
  default     = null
  description = "Optional email for CloudWatch alarm notifications."
}

variable "tags" {
  type = map(string)
  default = {
    Project = "CloudVault"
  }
  description = "Tags applied to supported resources."
}
