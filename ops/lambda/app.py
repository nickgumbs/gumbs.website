import json
import boto3
import os
import random

dynamodb = boto3.resource('dynamodb')
jokes_table = dynamodb.Table(os.environ['JOKES_TABLE'])
visitors_table = dynamodb.Table(os.environ['VISITORS_TABLE'])

CORS_HEADERS = {
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': '*'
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
            'headers': CORS_HEADERS,
            'body': json.dumps({'error': 'Not found'})
        }
    return {
        'isBase64Encoded': False,
        'statusCode': 200,
        'headers': {**CORS_HEADERS, 'Cache-Control': cache_control},
        'body': body
    }
