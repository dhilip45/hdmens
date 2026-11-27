const fs = require('fs');
const path = require('path');

function loadModule(pkgName) {
  const localPath = path.resolve(__dirname, `../../backend/node_modules/${pkgName}`);
  if (fs.existsSync(localPath)) {
    return require(localPath);
  }
  return require(pkgName);
}

const dotenv = loadModule('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const mysql = loadModule('mysql2/promise');
const bcrypt = loadModule('bcryptjs');

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
  'Shaurya', 'Atharv', 'Advik', 'Pranav', 'Rohan', 'Karthik', 'Siddharth', 'Rahul', 'Vikram', 'Nikhil',
  'Kunal', 'Manish', 'Rajesh', 'Suresh', 'Deepak', 'Ankit', 'Gaurav', 'Harsh', 'Yash', 'Varun',
  'Tanmay', 'Dev', 'Kabir', 'Omkar', 'Pratik', 'Sanket', 'Mayank', 'Nitin', 'Piyush', 'Rishabh',
  'Shubham', 'Tarun', 'Uday', 'Vinay', 'Abhishek', 'Akash', 'Amit', 'Ashish', 'Bhavesh', 'Chirag'
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Patel', 'Reddy', 'Nair', 'Iyer', 'Kulkarni', 'Deshmukh', 'Joshi', 'Mehta',
  'Gupta', 'Agarwal', 'Malhotra', 'Kapoor', 'Khanna', 'Bhatia', 'Chopra', 'Singhania', 'Rao', 'Menon',
  'Pillai', 'Shetty', 'Choudhary', 'Jain', 'Shah', 'Tiwari', 'Mishra', 'Pandey', 'Dubey', 'Saxena',
  'Bansal', 'Garg', 'Mittal', 'Goel', 'Srivastava', 'Chauhan', 'Rathore', 'Thakur', 'Yadav', 'Solanki'
];

const CITIES = [
  { city: 'Mumbai', state: 'Maharashtra', pin: '400001' },
  { city: 'Pune', state: 'Maharashtra', pin: '411001' },
  { city: 'Bengaluru', state: 'Karnataka', pin: '560001' },
  { city: 'Hyderabad', state: 'Telangana', pin: '500001' },
  { city: 'Chennai', state: 'Tamil Nadu', pin: '600001' },
  { city: 'New Delhi', state: 'Delhi', pin: '110001' },
  { city: 'Ahmedabad', state: 'Gujarat', pin: '380001' },
  { city: 'Jaipur', state: 'Rajasthan', pin: '302001' },
  { city: 'Kochi', state: 'Kerala', pin: '682001' },
  { city: 'Kolkata', state: 'West Bengal', pin: '700001' },
  { city: 'Surat', state: 'Gujarat', pin: '395003' },
  { city: 'Chandigarh', state: 'Chandigarh', pin: '160001' },
  { city: 'Indore', state: 'Madhya Pradesh', pin: '452001' },
  { city: 'Lucknow', state: 'Uttar Pradesh', pin: '226001' }
];

const STREETS = [
  'MG Road', 'Station Road', 'Brigade Avenue', 'Park Street', 'Civil Lines',
  'Linking Road', 'Residency Road', 'Jubilee Hills Road', 'Banjara Enclave', 'Model Town'
];

async function seedCustomers(existingConnection = null) {
  const connection =
    existingConnection ||
    (await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'hd_mens_collections',
    }));

  try {
    // 1. Seed default Admin User
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@hdmenscollections.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@HD2026!';
    const adminName = process.env.ADMIN_NAME || 'HD Store Administrator';
    const adminHash = await bcrypt.hash(adminPassword, 10);

    await connection.query(
      `INSERT INTO admin_users (full_name, email, password_hash, role, is_active)
       VALUES (?, ?, ?, 'super_admin', 1)
       ON DUPLICATE KEY UPDATE full_name = VALUES(full_name)`,
      [adminName, adminEmail, adminHash]
    );

    // 2. Check existing customer count
    const [countRows] = await connection.query('SELECT COUNT(*) AS total FROM users');
    if (countRows[0].total >= 100) {
      console.log(`[seed-customers] Skipping customer seed (${countRows[0].total} customers already exist).`);
      return;
    }

    // Shared fast bcrypt hash for all 100 test customers ("Customer@123")
    const customerPasswordHash = await bcrypt.hash('Customer@123', 10);
    const now = Date.now();

    for (let i = 1; i <= 100; i++) {
      const first = FIRST_NAMES[(i - 1) % FIRST_NAMES.length];
      const last = LAST_NAMES[((i - 1) * 3 + Math.floor((i - 1) / 10)) % LAST_NAMES.length];
      const fullName = `${first} ${last}`;
      const padded = String(i).padStart(4, '0');
      const customerCode = `HDC-${padded}`;
      const email = `${first.toLowerCase()}.${last.toLowerCase()}.${padded}@example.in`;
      // Safe fictional 555/90000-series test phone numbers
      const phone = `+91900000${String(1000 + i)}`;
      const status = i % 25 === 0 ? 'inactive' : 'active';
      const daysAgo = (100 - i) % 90;
      const createdAt = new Date(now - daysAgo * 86400000 - (i * 3600000) % 43200000);

      const [userRes] = await connection.query(
        `INSERT INTO users (customer_code, full_name, email, phone, password_hash, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE full_name = VALUES(full_name)`,
        [customerCode, fullName, email, phone, customerPasswordHash, status, createdAt]
      );

      let userId = userRes.insertId;
      if (!userId) {
        const [existing] = await connection.query('SELECT id FROM users WHERE email = ?', [email]);
        userId = existing[0].id;
      }

      // Ensure cart and wishlist exist
      await connection.query('INSERT IGNORE INTO carts (user_id) VALUES (?)', [userId]);
      await connection.query('INSERT IGNORE INTO wishlists (user_id) VALUES (?)', [userId]);

      // Ensure at least 1 customer address exists
      const [addrCount] = await connection.query(
        'SELECT COUNT(*) AS cnt FROM customer_addresses WHERE user_id = ?',
        [userId]
      );
      if (addrCount[0].cnt === 0) {
        const loc = CITIES[i % CITIES.length];
        const street = STREETS[i % STREETS.length];
        await connection.query(
          `INSERT INTO customer_addresses
           (user_id, full_name, phone, address_line1, address_line2, city, state, postal_code, country, address_type, is_default)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'India', ?, 1)`,
          [
            userId,
            fullName,
            phone,
            `${10 + i}, ${street}`,
            `Sector ${(i % 18) + 1}, Near Central Plaza`,
            loc.city,
            loc.state,
            loc.pin,
            i % 3 === 0 ? 'work' : 'home',
          ]
        );
      }
    }

    console.log('[seed-customers] Inserted 100 sample Indian customers, addresses, carts, wishlists & admin user.');
  } finally {
    if (!existingConnection) {
      await connection.end();
    }
  }
}

if (require.main === module) {
  seedCustomers()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[seed-customers] Failed:', err);
      process.exit(1);
    });
}

module.exports = { seedCustomers };
