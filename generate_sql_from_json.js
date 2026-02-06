const fs = require('fs');
const path = require('path');

const INPUT_PATH = path.join(__dirname, 'Data_json.json');
const OUTPUT_PATH = path.join(__dirname, 'bulk_insert.sql');

function esc(str) {
  if (str === null || str === undefined) return 'NULL';
  return `'${String(str).replace(/'/g, "''")}'`;
}

// Convert ISO-like string "2025-04-23T11:25:26.000000Z" -> "2025-04-23 11:25:26"
function toMySqlDatetime(str) {
  if (!str) return 'NULL';
  // Strip Z and fractional seconds
  const m = str.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})/);
  if (!m) return esc(str); // fallback
  return esc(`${m[1]} ${m[2]}`);
}

function main() {
  const raw = fs.readFileSync(INPUT_PATH, 'utf8');
  const json = JSON.parse(raw);
  const records = json.data || [];
  const lines = [];

  lines.push('USE ipo_db;');
  lines.push('');

  records.forEach((ipo, index) => {
    // ---- IPO INSERT (no id, AUTO_INCREMENT) ----
    // Clean name (strip anchor if present)
    let cleanName = ipo.name;
    if (typeof cleanName === 'string' && cleanName.includes('<a')) {
      const m = cleanName.match(/<a[^>]*>([^<]+)<\/a>/i);
      if (m) cleanName = m[1];
    }

    lines.push(`-- IPO ${index + 1}: external id ${ipo.id}`);
    lines.push('INSERT INTO ipos (');
    lines.push('    name, open, close, start_time, end_time,');
    lines.push('    script_code, icon_url,');
    lines.push('    min_price, max_price, lot_size, premium,');
    lines.push('    allotment_date, listing_date, allotment_link,');
    lines.push('    is_buyer, is_seller, is_pre_apply,');
    lines.push('    issue_size, current_status, ipo_type,');
    lines.push('    listing_price, slug');
    lines.push(') VALUES (');
    lines.push(`    ${esc(cleanName)},`);
    lines.push(`    ${esc(ipo.open)},`);
    lines.push(`    ${esc(ipo.close)},`);
    lines.push(`    ${esc(ipo.start_time)},`);
    lines.push(`    ${esc(ipo.end_time)},`);
    lines.push(`    ${esc(ipo.script_code)},`);
    lines.push(`    ${esc(ipo.icon_url)},`);
    lines.push(`    ${ipo.min_price != null ? ipo.min_price : 'NULL'},`);
    lines.push(`    ${ipo.max_price != null ? ipo.max_price : 'NULL'},`);
    lines.push(`    ${ipo.lot_size != null ? ipo.lot_size : 'NULL'},`);
    lines.push(`    ${esc(ipo.premium)},`);
    lines.push(`    ${esc(ipo.allotment_date)},`);
    lines.push(`    ${esc(ipo.listing_date)},`);
    lines.push(`    ${esc(ipo.allotment_link)},`);
    lines.push(`    ${ipo.is_buyer ? 1 : 0},`);
    lines.push(`    ${ipo.is_seller ? 1 : 0},`);
    lines.push(`    ${ipo.is_pre_apply ? 1 : 0},`);
    lines.push(`    ${esc(ipo.issue_size)},`);
    lines.push(`    ${esc(ipo.current_status)},`);
    lines.push(`    ${esc(ipo.ipo_type)},`);
    lines.push(`    ${ipo.listing_price != null ? ipo.listing_price : 'NULL'},`);
    lines.push(`    ${esc(ipo.slug || '')}`);
    lines.push(');');
    lines.push('SET @ipo_id = LAST_INSERT_ID();');
    lines.push('');

    // ---- Lead managers & pivot ----
    (ipo.lead_managers || []).forEach((lm, lmIndex) => {
      lines.push(`-- Lead manager ${lmIndex + 1} for IPO external id ${ipo.id}`);
      lines.push('INSERT INTO lead_managers (');
      lines.push('    name, about_section, logo, address,');
      lines.push('    email, phone, website, created_at, updated_at');
      lines.push(') VALUES (');
      lines.push(`    ${esc(lm.name)},`);
      lines.push(`    ${esc(lm.about_section)},`);
      lines.push(`    ${esc(lm.logo)},`);
      lines.push(`    ${esc(lm.address)},`);
      lines.push(`    ${esc(lm.email)},`);
      lines.push(`    ${esc(lm.phone)},`);
      lines.push(`    ${esc(lm.website)},`);
      lines.push(`    ${toMySqlDatetime(lm.created_at)},`);
      lines.push(`    ${toMySqlDatetime(lm.updated_at)}`);
      lines.push(');');
      lines.push('SET @lm_id = LAST_INSERT_ID();');

      const pivot = lm.pivot || {};
      lines.push('INSERT INTO ipo_lead_manager (');
      lines.push('    ipo_id, lead_manager_id, created_at, updated_at');
      lines.push(') VALUES (');
      lines.push('    @ipo_id,');
      lines.push('    @lm_id,');
      lines.push(`    ${toMySqlDatetime(pivot.created_at)},`);
      lines.push(`    ${toMySqlDatetime(pivot.updated_at)}`);
      lines.push(');');
      lines.push('');
    });

    lines.push('-- ------------------------------------------------------------');
    lines.push('');
  });

  fs.writeFileSync(OUTPUT_PATH, lines.join('\n'), 'utf8');
  console.log(`Written SQL for ${records.length} IPO records to ${OUTPUT_PATH}`);
}

main();