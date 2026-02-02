require('dotenv').config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const app = express();
const { insertSingleIPO, insertMultipleIPOs, readAllIPOs } = require("./ipoStorage");
const { testConnection, initializeDatabase } = require("./db");

const PORT = process.env.PORT || 33669;

// CORS – allow frontend (e.g. Chrome fetch) to call this API
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "OPTIONS", "PUT", "PATCH", "DELETE"],
    allowedHeaders: [
      "Origin",
      "X-Requested-With",
      "Content-Type",
      "Accept",
      "Authorization",
      "access-token",
    ],
  })
);
app.use(morgan("dev"));

// Middleware to parse JSON bodies (higher limit for bulk IPO uploads)
app.use(express.json({ limit: "200mb" }));
app.use(express.urlencoded({ extended: true, limit: "200mb" }));

// Root route
app.get("/", (req, res) => {
  res.send("Node project is running 🚀");
});

// POST /api/ipo - Insert a single IPO record
app.post("/api/ipo", async (req, res) => {
  try {
    const ipoData = req.body;

    if (!ipoData || Object.keys(ipoData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "IPO data is required in the request body"
      });
    }

    const result = await insertSingleIPO(ipoData);

    if (result.success) {
      res.status(201).json(result);
    } else {
      res.status(500).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error: " + error.message
    });
  }
});

// POST /api/ipos - Insert multiple IPO records
app.post("/api/ipos", async (req, res) => {
  try {
    const iposData = req.body;

    // Check if body is an array
    if (!Array.isArray(iposData)) {
      return res.status(400).json({
        success: false,
        message: "Expected an array of IPO records in the request body"
      });
    }

    if (iposData.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Array cannot be empty"
      });
    }

    const result = await insertMultipleIPOs(iposData);

    if (result.success) {
      res.status(201).json(result);
    } else {
      res.status(500).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error: " + error.message
    });
  }
});

// GET /api/ipos - Get all IPO records (optional helper endpoint)
app.get("/api/ipos", async (req, res) => {
  try {
    const ipos = await readAllIPOs();
    res.json({
      success: true,
      count: ipos.length,
      data: ipos
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error reading IPO data: " + error.message
    });
  }
});

// Initialize database and start server
async function startServer() {
  try {
    // Test database connection
    const connected = await testConnection();
    if (!connected) {
      console.error('Failed to connect to database. Please check your database configuration.');
      process.exit(1);
    }

    // Initialize database tables
    await initializeDatabase();

    // Start server - listen on 0.0.0.0 to accept external connections
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on http://0.0.0.0:${PORT}`);
      console.log(`Server accessible at http://localhost:${PORT}`);
      console.log(`API Endpoints:`);
      console.log(`  POST /api/ipo - Insert single IPO record`);
      console.log(`  POST /api/ipos - Insert multiple IPO records`);
      console.log(`  GET /api/ipos - Get all IPO records`);
    });
  } catch (error) {
    console.error('Error starting server:', error);
    process.exit(1);
  }
}

startServer();