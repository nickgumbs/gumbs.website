resource "aws_cloudfront_distribution" "website_cloudfront_distribution" {
  origin {
    domain_name              = var.s3_bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.website_oac.id
    origin_id                = var.s3_bucket_id
  }

  # API Gateway origin for the /api/* behavior, so the raw execute-api URL is
  # never exposed to the browser (requests go to the site's own domain).
  origin {
    domain_name = var.api_origin_domain_name
    origin_id   = "api-gateway"
    origin_path = var.api_origin_path

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  enabled             = true
  is_ipv6_enabled     = true
  comment             = var.root_domain
  default_root_object = var.index_page

  aliases = ["www.${var.root_domain}", var.root_domain]

  default_cache_behavior {
    cache_policy_id        = data.aws_cloudfront_cache_policy.website_cache_policy.id
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    viewer_protocol_policy = "redirect-to-https"
    target_origin_id       = var.s3_bucket_id
  }

  # /api/* -> API Gateway. Caching is driven by the origin's Cache-Control
  # header (jokes cache hard, visits send no-store), so one behavior serves both.
  ordered_cache_behavior {
    path_pattern             = var.api_path_pattern
    target_origin_id         = "api-gateway"
    allowed_methods          = ["GET", "HEAD", "OPTIONS"]
    cached_methods           = ["GET", "HEAD"]
    viewer_protocol_policy   = "redirect-to-https"
    compress                 = true
    cache_policy_id          = aws_cloudfront_cache_policy.api.id
    origin_request_policy_id = data.aws_cloudfront_origin_request_policy.all_viewer_except_host.id
  }

  # Typo'd / deep static paths return 403 from S3 (OAC grants GetObject only, so
  # a missing key is AccessDenied, not 404). Serve the site instead of raw S3 XML.
  # Only 403 is remapped — NOT 404 — so the API's JSON 404 for unknown /api routes
  # passes through unchanged (custom error responses are distribution-wide).
  custom_error_response {
    error_code            = 403
    response_code         = 200
    response_page_path    = "/${var.index_page}"
    error_caching_min_ttl = 10
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
      locations        = []
    }
  }

  viewer_certificate {
    acm_certificate_arn      = var.acm_certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }
}

resource "aws_cloudfront_origin_access_control" "website_oac" {
  name                              = "${var.bucket_name}-oac"
  description                       = "Origin Access Control for ${var.environment} environment"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

data "aws_cloudfront_cache_policy" "website_cache_policy" {
  name = var.cache_policy_name
}

# Cache key is the path only (no cookies/query/headers). TTLs let the origin's
# Cache-Control decide: jokes (max-age) cache up to a day; visits (no-store)
# never cache.
resource "aws_cloudfront_cache_policy" "api" {
  name        = "${var.bucket_name}-api-cache"
  min_ttl     = 0
  default_ttl = 0
  max_ttl     = 86400

  parameters_in_cache_key_and_forwarded_to_origin {
    enable_accept_encoding_brotli = true
    enable_accept_encoding_gzip   = true

    cookies_config {
      cookie_behavior = "none"
    }
    headers_config {
      header_behavior = "none"
    }
    query_strings_config {
      query_string_behavior = "none"
    }
  }
}

# Forwards viewer headers to API Gateway except Host (API GW needs its own host).
data "aws_cloudfront_origin_request_policy" "all_viewer_except_host" {
  name = "Managed-AllViewerExceptHostHeader"
}
