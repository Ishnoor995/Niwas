import dns from 'node:dns';
import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  if (!uri) {
    console.info('[Niwas Backend] No MONGODB_URI configured. Running with embedded storage.');
    return false;
  }

  const normalizedUri = String(uri).trim().replace('retrywrites=', 'retryWrites=');
  const timeoutMs = Number(process.env.MONGO_CONNECT_TIMEOUT_MS) || 10000;
  const maxAttempts = normalizedUri.startsWith('mongodb+srv://') ? 3 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await mongoose.connect(normalizedUri, {
        serverSelectionTimeoutMS: timeoutMs,
        connectTimeoutMS: timeoutMs,
        socketTimeoutMS: 20000,
      });
      console.info(`[Niwas Backend] Connected to MongoDB Atlas (${mongoose.connection.name})`);
      return true;
    } catch (error) {
      mongoose.connection.close(false).catch(() => {});
      const isTransientSrv =
        attempt < maxAttempts &&
        /querySrv|ETIMEOUT|ESERVFAIL|EAI_AGAIN|ENOTFOUND|ECONNREFUSED/i.test(error.message);
      if (isTransientSrv) {
        if (attempt === 2 && normalizedUri.startsWith('mongodb+srv://')) {
          try {
            dns.setServers(['1.1.1.1', '8.8.8.8']);
          } catch {
            // Ignore resolver override issues
          }
        }
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      console.warn(`[Niwas Backend] MongoDB unreachable (${error.message}). Running with embedded storage.`);
      return false;
    }
  }
  return false;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState === 1) {
    await mongoose.disconnect();
  }
}
