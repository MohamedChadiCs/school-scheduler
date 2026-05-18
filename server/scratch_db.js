import { db, initDb } from './src/db.js';

async function run() {
  await initDb();
  const groups = await db.group.findMany({
    include: {
      weeklyRequirements: {
        include: { activity: true }
      }
    }
  });

  for (const g of groups) {
      console.log(`Group: ${g.name}`);
      console.log(`  Allowed Start: ${g.allowedStart}, End: ${g.allowedEnd}`);
      console.log(`  Allowed Days: ${g.allowedDays}`);
      console.log(`  Weekly Limit: ${g.weeklyHoursLimit}`);
      console.log(`  Requirements:`);
      for (const req of g.weeklyRequirements) {
        console.log(`    - ${req.activity?.name}: ${req.sessionsPerWeek} sessions of ${req.activity?.durationMinutes} mins`);
      }
  }
}

run().catch(console.error).finally(() => process.exit(0));
