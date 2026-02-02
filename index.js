const express = require("express");
const app = express();
const { insertSingleIPO, insertMultipleIPOs, readAllIPOs, readAllIPOsPaginated } = require("./ipoStorage");
const { testConnection, initializeDatabase } = require("./db");

const PORT = 3000;

// Middleware to parse JSON bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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

// GET /api/ipos - Get IPO records with pagination
// Query params: page (default 1), limit (default 10, max 100)
app.get("/api/ipos", async (req, res) => {
  try {
    const page = req.query.page;
    const limit = req.query.limit;

    const result = await readAllIPOsPaginated(page, limit);
    res.json({
      success: true,
      count: result.data.length,
      data: result.data,
      pagination: result.pagination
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

    // Start server
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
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