const { runMigrations } = require('../migrations/migrate');
const { seedCustomers } = require('./seed-customers');
const { seedProducts } = require('./seed-products');
const { seedOrders } = require('./seed-orders');

async function seedAll() {
  await runMigrations();
  await seedCustomers();
  await seedProducts();
  await seedOrders();
  console.log('[seed-all] Database migration and all seeds completed successfully.');
}

if (require.main === module) {
  seedAll()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[seed-all] Failed:', err);
      process.exit(1);
    });
}

module.exports = { seedAll };
