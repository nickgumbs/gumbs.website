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

# Jokes change weekly and are identical for every visitor, so let CloudFront
# cache them hard — most requests then never reach Lambda/DynamoDB, which keeps
# cost bounded under abuse. The visit counter mutates on every call, so it must
# never be cached.
JOKES_CACHE = 'public, max-age=86400'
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
        cache_control = JOKES_CACHE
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
