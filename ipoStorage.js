const db = require('./db');
const pool = db.pool;

// Clean and prepare IPO record (remove HTML, action, lm fields that are generated)
function prepareIPORecord(ipo) {
    const {
        id,
        name,
        open,
        close,
        start_time,
        end_time,
        script_code,
        icon_url,
        min_price,
        max_price,
        lot_size,
        premium,
        allotment_date,
        listing_date,
        allotment_link,
        is_buyer,
        is_seller,
        is_pre_apply,
        issue_size,
        current_status,
        ipo_type,
        listing_price,
        slug,
        lead_managers
    } = ipo;

    // Extract clean name from HTML if needed
    let cleanName = name;
    if (typeof name === 'string' && name.includes('<a')) {
        const match = name.match(/<a[^>]*>([^<]+)<\/a>/);
        if (match) {
            cleanName = match[1];
        }
    }

    return {
        id,
        name: cleanName,
        open,
        close,
        start_time,
        end_time,
        script_code,
        icon_url,
        min_price,
        max_price,
        lot_size,
        premium,
        allotment_date,
        listing_date,
        allotment_link,
        is_buyer: Boolean(is_buyer),
        is_seller: Boolean(is_seller),
        is_pre_apply: Boolean(is_pre_apply),
        issue_size,
        current_status,
        ipo_type: ipo_type || null,
        listing_price: listing_price || null,
        slug: slug || '',
        lead_managers: lead_managers || []
    };
}

// Insert or update lead manager
async function upsertLeadManager(leadManager) {
    const {
        id,
        name,
        about_section,
        logo,
        address,
        email,
        phone,
        website,
        created_at,
        updated_at
    } = leadManager;

    const connection = await pool.getConnection();
    try {
        await connection.execute(
            `INSERT INTO lead_managers 
            (id, name, about_section, logo, address, email, phone, website, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            about_section = VALUES(about_section),
            logo = VALUES(logo),
            address = VALUES(address),
            email = VALUES(email),
            phone = VALUES(phone),
            website = VALUES(website),
            updated_at = VALUES(updated_at)`,
            [id, name, about_section, logo, address, email, phone, website, created_at, updated_at]
        );
    } finally {
        connection.release();
    }
}

// Insert IPO-Lead Manager relationship
async function insertIPOLeadManagerRelation(ipoId, leadManagerId) {
    const connection = await pool.getConnection();
    try {
        await connection.execute(
            `INSERT IGNORE INTO ipo_lead_manager (ipo_id, lead_manager_id)
            VALUES (?, ?)`,
            [ipoId, leadManagerId]
        );
    } finally {
        connection.release();
    }
}

// Insert a single IPO record
async function insertSingleIPO(ipoData) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const preparedIPO = prepareIPORecord(ipoData);

        // Check if IPO exists
        const [existing] = await connection.execute(
            'SELECT id FROM ipos WHERE id = ?',
            [preparedIPO.id]
        );

        const isUpdate = existing.length > 0;

        // Insert or update IPO
        await connection.execute(
            `INSERT INTO ipos (
                id, name, open, close, start_time, end_time, script_code, icon_url,
                min_price, max_price, lot_size, premium, allotment_date, listing_date,
                allotment_link, is_buyer, is_seller, is_pre_apply, issue_size,
                current_status, ipo_type, listing_price, slug
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                open = VALUES(open),
                close = VALUES(close),
                start_time = VALUES(start_time),
                end_time = VALUES(end_time),
                script_code = VALUES(script_code),
                icon_url = VALUES(icon_url),
                min_price = VALUES(min_price),
                max_price = VALUES(max_price),
                lot_size = VALUES(lot_size),
                premium = VALUES(premium),
                allotment_date = VALUES(allotment_date),
                listing_date = VALUES(listing_date),
                allotment_link = VALUES(allotment_link),
                is_buyer = VALUES(is_buyer),
                is_seller = VALUES(is_seller),
                is_pre_apply = VALUES(is_pre_apply),
                issue_size = VALUES(issue_size),
                current_status = VALUES(current_status),
                ipo_type = VALUES(ipo_type),
                listing_price = VALUES(listing_price),
                slug = VALUES(slug)`,
            [
                preparedIPO.id,
                preparedIPO.name,
                preparedIPO.open,
                preparedIPO.close,
                preparedIPO.start_time,
                preparedIPO.end_time,
                preparedIPO.script_code,
                preparedIPO.icon_url,
                preparedIPO.min_price,
                preparedIPO.max_price,
                preparedIPO.lot_size,
                preparedIPO.premium,
                preparedIPO.allotment_date,
                preparedIPO.listing_date,
                preparedIPO.allotment_link,
                preparedIPO.is_buyer,
                preparedIPO.is_seller,
                preparedIPO.is_pre_apply,
                preparedIPO.issue_size,
                preparedIPO.current_status,
                preparedIPO.ipo_type,
                preparedIPO.listing_price,
                preparedIPO.slug
            ]
        );

        // Handle lead managers
        if (preparedIPO.lead_managers && preparedIPO.lead_managers.length > 0) {
            // Delete existing relationships
            await connection.execute(
                'DELETE FROM ipo_lead_manager WHERE ipo_id = ?',
                [preparedIPO.id]
            );

            // Insert lead managers and relationships
            for (const lm of preparedIPO.lead_managers) {
                await upsertLeadManager({
                    id: lm.id,
                    name: lm.name,
                    about_section: lm.about_section,
                    logo: lm.logo,
                    address: lm.address,
                    email: lm.email,
                    phone: lm.phone,
                    website: lm.website,
                    created_at: lm.created_at || null,
                    updated_at: lm.updated_at || null
                });
                await insertIPOLeadManagerRelation(preparedIPO.id, lm.id);
            }
        }

        await connection.commit();

        // Fetch the complete IPO record with lead managers
        const ipoRecord = await getIPOById(preparedIPO.id);

        return {
            success: true,
            message: isUpdate ? 'IPO updated successfully' : 'IPO inserted successfully',
            data: ipoRecord
        };
    } catch (error) {
        await connection.rollback();
        console.error('Error inserting IPO:', error);
        return {
            success: false,
            message: 'Error inserting IPO: ' + error.message
        };
    } finally {
        connection.release();
    }
}

// Insert multiple IPO records
async function insertMultipleIPOs(iposData) {
    if (!Array.isArray(iposData)) {
        return {
            success: false,
            message: 'Expected an array of IPO records'
        };
    }

    const results = {
        success: true,
        inserted: 0,
        updated: 0,
        failed: 0,
        errors: []
    };

    // Process each IPO
    for (let index = 0; index < iposData.length; index++) {
        try {
            const result = await insertSingleIPO(iposData[index]);
            if (result.success) {
                // Check if it was an update or insert by checking the message
                if (result.message.includes('updated')) {
                    results.updated++;
                } else {
                    results.inserted++;
                }
            } else {
                results.failed++;
                results.errors.push({
                    index,
                    id: iposData[index].id || 'unknown',
                    error: result.message
                });
            }
        } catch (error) {
            results.failed++;
            results.errors.push({
                index,
                id: iposData[index].id || 'unknown',
                error: error.message
            });
        }
    }

    return {
        ...results,
        message: `Processed ${iposData.length} records: ${results.inserted} inserted, ${results.updated} updated, ${results.failed} failed`,
        total: iposData.length
    };
}

// Get IPO by ID with lead managers
async function getIPOById(ipoId) {
    const connection = await pool.getConnection();
    try {
        const [ipos] = await connection.execute(
            'SELECT * FROM ipos WHERE id = ?',
            [ipoId]
        );

        if (ipos.length === 0) {
            return null;
        }

        const ipo = ipos[0];

        // Get lead managers
        const [leadManagers] = await connection.execute(
            `SELECT lm.*, 
                    ilm.created_at as pivot_created_at,
                    ilm.updated_at as pivot_updated_at
             FROM lead_managers lm
             INNER JOIN ipo_lead_manager ilm ON lm.id = ilm.lead_manager_id
             WHERE ilm.ipo_id = ?`,
            [ipoId]
        );

        // Format lead managers with pivot data
        ipo.lead_managers = leadManagers.map(lm => ({
            id: lm.id,
            name: lm.name,
            about_section: lm.about_section,
            logo: lm.logo,
            address: lm.address,
            email: lm.email,
            phone: lm.phone,
            website: lm.website,
            created_at: lm.created_at,
            updated_at: lm.updated_at,
            pivot: {
                ipo_id: ipoId,
                lead_manager_id: lm.id,
                created_at: lm.pivot_created_at,
                updated_at: lm.pivot_updated_at
            }
        }));

        return ipo;
    } finally {
        connection.release();
    }
}

// Helper: Attach lead managers to IPO records
async function attachLeadManagersToIPOs(connection, ipos) {
    for (const ipo of ipos) {
        const [leadManagers] = await connection.execute(
            `SELECT lm.*, 
                    ilm.created_at as pivot_created_at,
                    ilm.updated_at as pivot_updated_at
             FROM lead_managers lm
             INNER JOIN ipo_lead_manager ilm ON lm.id = ilm.lead_manager_id
             WHERE ilm.ipo_id = ?`,
            [ipo.id]
        );

        ipo.lead_managers = leadManagers.map(lm => ({
            id: lm.id,
            name: lm.name,
            about_section: lm.about_section,
            logo: lm.logo,
            address: lm.address,
            email: lm.email,
            phone: lm.phone,
            website: lm.website,
            created_at: lm.created_at,
            updated_at: lm.updated_at,
            pivot: {
                ipo_id: ipo.id,
                lead_manager_id: lm.id,
                created_at: lm.pivot_created_at,
                updated_at: lm.pivot_updated_at
            }
        }));
    }
}

// Read all IPO records
async function readAllIPOs() {
    const connection = await pool.getConnection();
    try {
        const [ipos] = await connection.execute('SELECT * FROM ipos ORDER BY id');
        await attachLeadManagersToIPOs(connection, ipos);
        return ipos;
    } catch (error) {
        console.error('Error reading IPO data:', error);
        return [];
    } finally {
        connection.release();
    }
}

// Read IPO records with pagination (limit is required by the API route)
async function readAllIPOsPaginated(page = 1, limit) {
    const connection = await pool.getConnection();
    try {
        page = Math.max(1, parseInt(page, 10) || 1);
        const parsedLimit = parseInt(limit, 10);
        if (isNaN(parsedLimit) || parsedLimit < 1) {
            throw new Error('limit must be a positive number');
        }
        limit = Math.min(100, parsedLimit);
        const offset = (page - 1) * limit;

        const limitNum = Number(limit);
        const offsetNum = Number(offset);
        const sql = `SELECT * FROM ipos ORDER BY created_at DESC, id DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;
        console.log('[readAllIPOsPaginated] page=%s limit=%s offset=%s sql=%s', page, limitNum, offsetNum, sql);

        // Get total count
        const [countRows] = await connection.execute(
            'SELECT COUNT(*) as total FROM ipos'
        );
        const total = Number(countRows[0].total);

        // Use .query() so LIMIT/OFFSET are applied (execute() can ignore them in some drivers)
        const [ipos] = await connection.query(sql);
        console.log('[readAllIPOsPaginated] got %s rows from db', ipos.length);

        await attachLeadManagersToIPOs(connection, ipos);

        const totalPages = Math.ceil(total / limit);

        return {
            data: ipos,
            pagination: {
                total,
                page,
                limit,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1
            }
        };
    } catch (error) {
        console.error('Error reading IPO data with pagination:', error);
        return {
            data: [],
            pagination: {
                total: 0,
                page: 1,
                limit: 10,
                totalPages: 0,
                hasNextPage: false,
                hasPrevPage: false
            }
        };
    } finally {
        connection.release();
    }
}

module.exports = {
    insertSingleIPO,
    insertMultipleIPOs,
    readAllIPOs,
    readAllIPOsPaginated
};
