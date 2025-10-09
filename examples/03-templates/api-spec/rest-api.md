# API Specification: {{endpointName}}

## Endpoint Overview
{{description}}

## Endpoint Details

### HTTP Method and Path
```
{{httpMethod}} {{path}}
```

### Authentication
{{#if authentication}}
**Authentication Required:** Yes
- Authentication type: [Bearer Token/API Key/OAuth2/etc.]
- Required permissions: [list permissions]
{{else}}
**Authentication Required:** No
{{/if}}

### Rate Limiting
{{#if rateLimit}}
**Rate Limits:** {{rateLimit}}
{{else}}
**Rate Limits:** Standard API rate limits apply
{{/if}}

## Request Specification

### Headers
```
Content-Type: application/json
{{#if authentication}}
Authorization: Bearer <token>
{{/if}}
Accept: application/json
```

### Path Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | string | Yes | Unique identifier |
| [param] | [type] | [Yes/No] | [Description] |

### Query Parameters
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| limit | integer | No | 20 | Maximum number of results |
| offset | integer | No | 0 | Number of results to skip |
| [param] | [type] | [Yes/No] | [default] | [Description] |

### Request Body
{{#if httpMethod == 'POST' || httpMethod == 'PUT' || httpMethod == 'PATCH'}}
```json
{
  "field1": "string",
  "field2": 123,
  "field3": {
    "nested": "object"
  },
  "field4": ["array", "of", "values"]
}
```

#### Request Body Schema
| Field | Type | Required | Description | Validation |
|-------|------|----------|-------------|------------|
| field1 | string | Yes | Description of field1 | Max length: 255 |
| field2 | integer | Yes | Description of field2 | Min: 1, Max: 1000 |
| field3 | object | No | Description of field3 | - |
| field4 | array | No | Description of field4 | Max items: 10 |
{{else}}
This endpoint does not require a request body.
{{/if}}

## Response Specification

### Success Response (200/201)
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "field1": "value",
    "field2": 123,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  },
  "meta": {
    "total": 100,
    "count": 20,
    "page": 1
  }
}
```

### Response Schema
| Field | Type | Description |
|-------|------|-------------|
| success | boolean | Indicates if the request was successful |
| data | object/array | The main response data |
| meta | object | Metadata about the response (pagination, etc.) |

### Error Responses

#### 400 Bad Request
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": {
      "field1": ["Field is required"],
      "field2": ["Must be a positive integer"]
    }
  }
}
```

#### 401 Unauthorized
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
}
```

#### 403 Forbidden
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Insufficient permissions"
  }
}
```

#### 404 Not Found
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Resource not found"
  }
}
```

#### 429 Too Many Requests
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. Try again later."
  }
}
```

#### 500 Internal Server Error
```json
{
  "success": false,
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An internal server error occurred"
  }
}
```

## Usage Examples

### cURL Example
```bash
curl -X {{httpMethod}} \
  '{{path}}' \
  -H 'Content-Type: application/json' \
{{#if authentication}}
  -H 'Authorization: Bearer YOUR_TOKEN' \
{{/if}}
{{#if httpMethod == 'POST' || httpMethod == 'PUT' || httpMethod == 'PATCH'}}
  -d '{
    "field1": "example value",
    "field2": 123
  }'
{{/if}}
```

### JavaScript Example
```javascript
// Using fetch API
const response = await fetch('{{path}}', {
  method: '{{httpMethod}}',
  headers: {
    'Content-Type': 'application/json',
{{#if authentication}}
    'Authorization': 'Bearer ' + token,
{{/if}}
  },
{{#if httpMethod == 'POST' || httpMethod == 'PUT' || httpMethod == 'PATCH'}}
  body: JSON.stringify({
    field1: 'example value',
    field2: 123
  })
{{/if}}
});

const data = await response.json();
console.log(data);
```

### Python Example
```python
import requests

url = '{{path}}'
{{#if authentication}}
headers = {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
}
{{else}}
headers = {'Content-Type': 'application/json'}
{{/if}}

{{#if httpMethod == 'POST' || httpMethod == 'PUT' || httpMethod == 'PATCH'}}
data = {
    'field1': 'example value',
    'field2': 123
}

response = requests.{{httpMethod | lower}}(url, headers=headers, json=data)
{{else}}
response = requests.{{httpMethod | lower}}(url, headers=headers)
{{/if}}

if response.status_code == 200:
    result = response.json()
    print(result)
else:
    print(f"Error: {response.status_code}")
    print(response.text)
```

## Validation Rules

### Input Validation
- Field1: Required, string, max length 255 characters
- Field2: Required, integer, range 1-1000
- Field3: Optional, object with nested validation
- Field4: Optional, array with max 10 items

### Business Rules
- Rule 1: Specific business logic constraint
- Rule 2: Data integrity requirement
- Rule 3: Authorization rule

## Performance Considerations

### Expected Performance
- Response time: < 200ms (95th percentile)
- Throughput: 1000 requests/second
- Payload size: Max 1MB request body

### Caching
- Response caching: 5 minutes for GET requests
- Cache headers: Cache-Control, ETag
- Cache invalidation: On data modification

## Security Considerations

### Data Sensitivity
- PII data handling requirements
- Data encryption in transit and at rest
- Data retention policies

### Access Control
- Role-based permissions
- Resource-level access control
- Audit logging requirements

## Monitoring and Logging

### Metrics to Track
- Request count and response times
- Error rates by status code
- Authentication failures
- Rate limit violations

### Logging Requirements
- Request/response logging level
- Error logging details
- Audit trail requirements

---

## Additional Notes

### Related Endpoints
- GET /api/v1/related-resource
- POST /api/v1/another-endpoint

### Dependencies
- External service dependencies
- Database requirements
- Third-party API dependencies

### Version History
| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 1.0 | [Date] | Initial API specification | [Author] |

### Review and Approval
- [ ] Backend Developer: ________________
- [ ] Frontend Developer: ________________
- [ ] API Architect: ________________
- [ ] Product Owner: ________________