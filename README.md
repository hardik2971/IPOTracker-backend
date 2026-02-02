# IPO API Server

A Node.js Express API server for managing IPO (Initial Public Offering) records with database storage.

## Features

- Insert single IPO record via POST `/api/ipo`
- Insert multiple IPO records via POST `/api/ipos`
- Get all IPO records via GET `/api/ipos`
- Automatic database schema initialization
- Support for nested lead managers data
- Transaction-based data integrity

## Prerequisites

- Node.js (v14 or higher)
- MySQL Server (v5.7 or higher)

## Installation

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the root directory:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=ipo_db
```

3. Make sure MySQL is running and accessible with the credentials provided in `.env`

## Database Setup

The database and tables will be automatically created when you start the server. The following tables will be created:

- `ipos` - Main IPO records table
- `lead_managers` - Lead manager information
- `ipo_lead_manager` - Pivot table for IPO-Lead Manager relationships

## Running the Server

Development mode (with auto-reload):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

The server will start on `http://localhost:3000`

## API Endpoints

### POST `/api/ipo`
Insert a single IPO record.

**Request Body:**
```json
{
  "id": 32,
  "name": "EP Bio Composites Limited",
  "open": "Aug 29, 2022",
  "close": "Sep 5, 2022",
  "start_time": "10:00:00",
  "end_time": "17:00:00",
  "script_code": "EPBIO",
  "icon_url": "https://...",
  "min_price": 126,
  "max_price": 126,
  "lot_size": 1000,
  "premium": "33 (26.2%)",
  "allotment_date": "Sep 8, 2022",
  "listing_date": "Sep 13, 2022",
  "allotment_link": "https://...",
  "is_buyer": false,
  "is_seller": true,
  "is_pre_apply": false,
  "issue_size": "6.35",
  "current_status": "closed",
  "listing_price": null,
  "slug": "",
  "lead_managers": [
    {
      "id": 15,
      "name": "Aryaman Financial Services Limited",
      "about_section": "...",
      "logo": "https://...",
      "address": "...",
      "email": "info@afsl.co.in",
      "phone": "912262166999",
      "website": "http://...",
      "created_at": null,
      "updated_at": "2025-05-09 20:12:09"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "message": "IPO inserted successfully",
  "data": { ... }
}
```

### POST `/api/ipos`
Insert multiple IPO records.

**Request Body:**
```json
[
  { "id": 32, "name": "...", ... },
  { "id": 33, "name": "...", ... }
]
```

**Response:**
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

### GET `/api/ipos`
Get all IPO records.

**Response:**
```json
{
  "success": true,
  "count": 10,
  "data": [ ... ]
}
```

## Notes

- If an IPO with the same `id` already exists, it will be updated instead of creating a duplicate
- Lead managers are automatically linked to IPOs through the pivot table
- HTML tags in the `name` field are automatically cleaned
- All database operations use transactions for data integrity
