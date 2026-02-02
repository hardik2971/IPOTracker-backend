# Postman Collection Setup Guide

## Import the Collection

1. Open Postman
2. Click **Import** button (top left)
3. Select **File** tab
4. Choose `IPO_API.postman_collection.json` file
5. Click **Import**

## Collection Variables

The collection uses a variable `base_url` which is set to `http://localhost:3000` by default.

To change it:
1. Click on the collection name
2. Go to **Variables** tab
3. Update the `base_url` value
4. Click **Save**

## Available Requests

### 1. Insert Single IPO
- **Method**: POST
- **URL**: `{{base_url}}/api/ipo`
- **Body**: Single IPO JSON object with all fields including lead_managers array

### 2. Insert Multiple IPOs
- **Method**: POST
- **URL**: `{{base_url}}/api/ipos`
- **Body**: Array of IPO JSON objects

### 3. Get All IPOs
- **Method**: GET
- **URL**: `{{base_url}}/api/ipos`
- Returns all IPO records with their lead managers

### 4. Root Endpoint
- **Method**: GET
- **URL**: `{{base_url}}/`
- Health check endpoint

## Example Response

**Success Response (Single IPO):**
```json
{
  "success": true,
  "message": "IPO inserted successfully",
  "data": {
    "id": 32,
    "name": "EP Bio Composites Limited",
    ...
  }
}
```

**Success Response (Multiple IPOs):**
```json
{
  "success": true,
  "inserted": 2,
  "updated": 0,
  "failed": 0,
  "errors": [],
  "message": "Processed 2 records: 2 inserted, 0 updated, 0 failed",
  "total": 2
}
```

## Testing Tips

1. Make sure your server is running (`npm start` or `npm run dev`)
2. Ensure MySQL database is accessible
3. Start with the "Get All IPOs" request to see existing data
4. Use "Insert Single IPO" to test single record insertion
5. Use "Insert Multiple IPOs" to test bulk insertion
