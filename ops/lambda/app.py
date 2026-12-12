import json
import boto3
import os
import random

dynamodb = boto3.resource('dynamodb')
jokes_table = dynamodb.Table(os.environ['JOKES_TABLE'])
visitors_table = dynamodb.Table(os.environ['VISITORS_TABLE'])

# Allow-listed browser origins (comma-separated ALLOWED_ORIGINS env var). The API
# stays reachable by non-browser clients regardless — CORS is browser-enforced
# only, so curl always gets 200 — but this stops other websites from calling it
# from their visitors' browsers. CloudFront forwards the viewer Origin header
# (AllViewerExceptHost policy), so the Lambda echoes an allow-listed origin per
# request. The first entry is the default returned for absent/disallowed origins.
ALLOWED_ORIGINS = [
    o.strip()
    for o in os.environ.get('ALLOWED_ORIGINS', '').split(',')
    if o.strip()
]


def cors_headers(event):
    headers = (event or {}).get('headers') or {}
    origin = next(
        (v for k, v in headers.items() if k.lower() == 'origin'), ''
    )
    allow = (
        origin
        if origin in ALLOWED_ORIGINS
        else (ALLOWED_ORIGINS[0] if ALLOWED_ORIGINS else '')
    )
    return {
        'Access-Control-Allow-Headers': '*',
        'Access-Control-Allow-Methods': 'GET,OPTIONS',
        'Access-Control-Allow-Origin': allow,
        'Vary': 'Origin'
    }

# Neither endpoint may be cached: get_joke() returns a RANDOM joke on every call
# (the refresh button must show a new one each click) and record_visit() mutates
# the counter. CloudFront honors these Cache-Control values. Abuse cost is bounded
# by the API Gateway throttle (5 rps / 10 burst) and the Lambda concurrency cap,
# not by caching.
NO_STORE = 'no-store'


def get_joke():
    size_item = jokes_table.get_item(Key={'week': 0})
    number = random.randint(1, int(size_item['Item']['size']))
    response = jokes_table.get_item(Key={'week': number})
    return json.dumps({number: str(response['Item']['joke'])}, ensure_ascii=False)


def record_visit():
    response = visitors_table.update_item(
        Key={'URL': 'gumbs.me'},
        UpdateExpression='SET numVisits = if_not_exists(numVisits, :start) + :inc',
        ExpressionAttributeValues={':inc': 1, ':start': 0},
        ReturnValues='UPDATED_NEW'
    )
    return json.dumps({'gumbs.me': int(response['Attributes']['numVisits'])})


def lambda_handler(event, context):
    headers = cors_headers(event)
    # Paths are served under /api/* (fronted by CloudFront); endswith keeps this
    # tolerant of the prefix and of any direct (non-fronted) invocation.
    path = event.get('path', '')
    if path.endswith('/jokes'):
        body = get_joke()
        cache_control = NO_STORE
    elif path.endswith('/visit'):
        body = record_visit()
        cache_control = NO_STORE
    else:
        return {
            'statusCode': 404,
            'headers': headers,
            'body': json.dumps({'error': 'Not found'})
        }
    return {
        'isBase64Encoded': False,
        'statusCode': 200,
        'headers': {**headers, 'Cache-Control': cache_control},
        'body': body
    }
