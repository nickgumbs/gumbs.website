variable "function_name" {
  description = "Name of the Lambda function"
  type        = string
}

variable "handler" {
  description = "Lambda handler entrypoint"
  type        = string
  default     = "app.lambda_handler"
}

variable "source_dir" {
  description = "Path to Lambda source directory"
  type        = string
}

variable "runtime" {
  description = "Lambda runtime"
  type        = string
  default     = "python3.12"
}

variable "environment_variables" {
  description = "Environment variables for Lambda function"
  type        = map(string)
  default     = {}
}

variable "dynamodb_table_arns" {
  description = "List of DynamoDB table ARNs for IAM policy"
  type        = list(string)
  default     = []
}

variable "environment" {
  description = "Environment name (prod, staging, etc.)"
  type        = string
}

variable "timeout" {
  description = "Function timeout in seconds. Kept low so a hung/abusive request can't bill long."
  type        = number
  default     = 5
}

variable "reserved_concurrent_executions" {
  description = "Hard ceiling on concurrent executions (bounds Lambda + downstream DynamoDB cost under abuse). -1 disables the reservation. Default is -1 because this account's total concurrency limit is 10 and AWS requires >=10 unreserved, leaving no headroom to reserve; the account cap of 10 plus the API Gateway throttle already bound concurrency. Set a positive value once the account limit is raised."
  type        = number
  default     = -1
}
