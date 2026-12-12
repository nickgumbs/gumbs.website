output "api_base_url" {
  description = "Base URL of the API Gateway"
  value       = aws_api_gateway_stage.stage.invoke_url
}

output "invoke_domain_name" {
  description = "execute-api host for the API, used as a CloudFront custom origin."
  value       = "${aws_api_gateway_rest_api.api.id}.execute-api.${data.aws_region.current.name}.amazonaws.com"
}

output "stage_path" {
  description = "Stage path prefix to use as the CloudFront origin_path (e.g. /prod)."
  value       = "/${aws_api_gateway_stage.stage.stage_name}"
}
