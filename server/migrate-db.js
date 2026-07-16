// server/migrate-db.js  ← RUN ONCE: node migrate-db.js

require('dotenv').config()
const mongoose = require('mongoose')
const Intern   = require('./models/Intern')

async function migrate() {
  await mongoose.connect(process.env.MONGO_URI)
  console.log('✅ Connected to MongoDB')

  // Add missing fields to ALL existing interns that don't have them
  const result = await Intern.updateMany(
    {
      $or: [
        { questionFromIntern: { $exists: false } },
        { answerFromAdmin:    { $exists: false } },
        { feedback:           { $exists: false } },
      ]
    },
    {
      $set: {
        questionFromIntern: [],
        answerFromAdmin:    [],
        feedback:           [],
      }
    }
  )

  console.log(`✅ Migrated ${result.modifiedCount} interns — added Q&A + feedback fields`)
  console.log('🎉 Migration complete! You can now use Q&A and Feedback.')
  process.exit(0)
}

migrate().catch(err => { console.error('❌ Migration error:', err); process.exit(1) })
