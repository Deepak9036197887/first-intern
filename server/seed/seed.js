// seed/seed.js — safe DB connection test only (does NOT modify data)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');

console.log('running seed (connection test)...');

(async () => {
	try {
		await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
		console.log('✅ Connected to MongoDB (no changes will be made)');
		await mongoose.disconnect();
		process.exit(0);
	} catch (err) {
		console.error('❌ Connection error:', err.message || err);
		process.exit(1);
	}
})();
