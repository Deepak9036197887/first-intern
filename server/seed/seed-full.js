// seed/seed-full.js — seeds example admins and interns (destructive: clears those collections)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

console.log('running full seed (will clear `admins` and `interns`)...');

// safety: require explicit confirmation unless FORCE_SEED=1 is set
const proceedWithSeed = async () => {
  if (process.env.FORCE_SEED === '1') return true;
  const rl = require('readline').createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question("Type 'YES' to confirm destructive seeding (case-insensitive): ", (answer) => {
      rl.close();
      resolve(answer.trim().toUpperCase() === 'YES');
    });
  });
};

(async () => {
  const ok = await proceedWithSeed();
  if (!ok) {
    console.log('Aborted seed — no changes made. Set FORCE_SEED=1 to skip this prompt.');
    process.exit(0);
  }
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    const db = mongoose.connection;

    console.log('✅ Connected to MongoDB');

    const adminsCol = db.collection('admins');
    const internsCol = db.collection('interns');

    // Clear old data
    await adminsCol.deleteMany({});
    await internsCol.deleteMany({});
    console.log('🧹 Cleared old data from `admins` and `interns`');

    // Build sample admins using the exact domain values expected by the login flow
    const DOMAIN_EMPLOYEE = [
      { domain: 'Mern', employeeId: 'EMP10123' },
      { domain: 'Python', employeeId: 'EMP10124' },
      { domain: 'Flutter', employeeId: 'EMP10128' },
      { domain: 'Java', employeeId: 'EMP10125' },
      { domain: 'NodeJS', employeeId: 'EMP10131' },
      { domain: 'Django', employeeId: 'EMP10132' },
      { domain: 'Angular', employeeId: 'EMP10130' },
      { domain: 'DevOps', employeeId: 'EMP10126' },
      { domain: 'React', employeeId: 'EMP10129' },
      { domain: 'DataScience', employeeId: 'EMP10127' }
    ];

    const admins = [];
    for (let i = 0; i < DOMAIN_EMPLOYEE.length; i++) {
      const { domain, employeeId } = DOMAIN_EMPLOYEE[i];
      const plain = 'Admin@123';
      const password = await bcrypt.hash(plain, 10);
      admins.push({
        employeeId,
        name: `Admin ${domain}`,
        domain,
        password,
        role: 'admin',
        createdAt: new Date(),
      });
    }

    // Build sample interns
    const domains = ['Mern', 'Python', 'Data', 'DevOps'];
    const interns = [];
    for (let i = 0; i < 100; i++) {
      const internId = `INT${1000 + i}`;
      interns.push({
        internId,
        username: `intern${i + 1}`,
        name: `Intern ${i + 1}`,
        domain: domains[i % domains.length],
        email: `intern${i + 1}@example.com`,
        createdAt: new Date(),
      });
    }

    // Insert
    await adminsCol.insertMany(admins);
    await internsCol.insertMany(interns);

    console.log('🎉 DATABASE SEEDED SUCCESSFULLY');
    console.log('Admin sample credentials (plain password for all): Admin@123');
    console.log('Example admin employeeIds:', admins.slice(0, 3).map(a => a.employeeId).join(', '));
    console.log('Example admin domains:', admins.slice(0, 3).map(a => a.domain).join(', '));

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err.message || err);
    process.exit(1);
  }
})();
