import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { initStore } from './store.js';
import { ensureMongoSeeded } from './seedMongo.js';
import app from './app.js';

const port = Number(process.env.PORT) || 4000;
const mongoUri = process.env.MONGODB_URI;

initStore();
const connected = await connectDatabase(mongoUri);
if (connected) {
  await ensureMongoSeeded();
}

const server = app.listen(port, '0.0.0.0', () => {
  console.info(`[Niwas Backend] API listening on http://localhost:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    server.close();
    await disconnectDatabase();
    process.exit(0);
  });
}
