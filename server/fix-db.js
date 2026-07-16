// Run this ONCE to add missing fields to all existing interns
// Command: node fix-db.js (from inside server/ folder)

require('dotenv').config();
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGO_URI).then(async () => {
  console.log('✅ Connected to MongoDB');

  const result = await mongoose.connection.collection('interns').updateMany(
    {
      $or: [
        { questionFromIntern: { $exists: false } },
        { answerFromAdmin:    { $exists: false } },
        { feedback:           { $exists: false } },
        { submissions:        { $exists: false } },
      ]
    },
    {
      $set: {
        questionFromIntern: [],
        answerFromAdmin:    [],
        feedback:           [],
        submissions:        [],
      }
    }
  );

  console.log(`✅ Fixed ${result.modifiedCount} intern records`);
  console.log('🎉 All interns now have questionFromIntern, answerFromAdmin, feedback fields');
  process.exit(0);
}).catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});