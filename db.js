const mysql = require('mysql2/promise');
require('dotenv').config();

// Database configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ipo_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// Create connection pool (will be initialized after database is created)
let pool = null;

// Get or create pool
function getPool() {
    if (!pool) {
        pool = mysql.createPool(dbConfig);
    }
    return pool;
}

// Test connection
async function testConnection() {
    try {
        // First ensure database exists
        const tempPool = mysql.createPool({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });

        await tempPool.execute(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``);
        await tempPool.end();

        // Now create the main pool
        pool = mysql.createPool(dbConfig);
        const connection = await pool.getConnection();
        console.log('Database connected successfully');
        connection.release();
        return true;
    } catch (error) {
        console.error('Database connection error:', error.message);
        return false;
    }
}

// Initialize database and create tables
async function initializeDatabase() {
    try {
        // First, create database if it doesn't exist
        const tempPool = mysql.createPool({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });

        await tempPool.execute(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``);
        await tempPool.end();

        // Now create tables (pool should already be initialized by testConnection)
        const connection = await getPool().getConnection();

        // Create IPOs table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS ipos (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(500),
                open VARCHAR(50),
                close VARCHAR(50),
                start_time TIME,
                end_time TIME,
                script_code VARCHAR(50),
                icon_url TEXT,
                min_price DECIMAL(10, 2),
                max_price DECIMAL(10, 2),
                lot_size INT,
                premium TEXT,
                allotment_date VARCHAR(50),
                listing_date VARCHAR(50),
                allotment_link TEXT,
                is_buyer BOOLEAN DEFAULT FALSE,
                is_seller BOOLEAN DEFAULT FALSE,
                is_pre_apply BOOLEAN DEFAULT FALSE,
                issue_size VARCHAR(50),
                current_status VARCHAR(50),
                ipo_type VARCHAR(50) NULL,
                listing_price DECIMAL(10, 2) NULL,
                slug VARCHAR(255) DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_script_code (script_code),
                INDEX idx_current_status (current_status)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        // Create lead_managers table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS lead_managers (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(500),
                about_section TEXT,
                logo TEXT,
                address TEXT,
                email VARCHAR(255),
                phone VARCHAR(50),
                website VARCHAR(500),
                created_at TIMESTAMP NULL,
                updated_at TIMESTAMP NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        // Create pivot table for IPO and Lead Manager relationship
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS ipo_lead_manager (
                ipo_id INT,
                lead_manager_id INT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY (ipo_id, lead_manager_id),
                FOREIGN KEY (ipo_id) REFERENCES ipos(id) ON DELETE CASCADE,
                FOREIGN KEY (lead_manager_id) REFERENCES lead_managers(id) ON DELETE CASCADE,
                INDEX idx_ipo_id (ipo_id),
                INDEX idx_lead_manager_id (lead_manager_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        connection.release();
        console.log('Database tables created successfully');
        return true;
    } catch (error) {
        console.error('Error initializing database:', error);
        return false;
    }
}

module.exports = {
    get pool() { return getPool(); },
    testConnection,
    initializeDatabase
};
