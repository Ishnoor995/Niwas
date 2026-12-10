import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { ensureMongoSeeded } from './seedMongo.js';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/niwas';
const connected = await connectDatabase(uri);

if (!connected) {
  console.error('[Niwas Seed] Could not connect to MongoDB. Check MONGODB_URI and Atlas IP whitelist.');
  process.exit(1);
}

await ensureMongoSeeded({ forceUpsert: true });
await disconnectDatabase();
console.info('[Niwas Seed] MongoDB seed finished.');
