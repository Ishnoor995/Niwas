import express from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { isFirebaseAdminConfigured } from './config/firebaseAdmin.js';
import { Inquiry, Property, Report, VerificationHistory, VerifierVisit, Visit, isMongoConnected } from './models.js';
import User from './models/User.js';
import { imageRoot } from './controllers/upload.controller.js';
import authRoutes from './routes/auth.routes.js';
import propertyRoutes from './routes/property.routes.js';
import leadRoutes from './routes/lead.routes.js';
import userRoutes from './routes/user.routes.js';
import adminRoutes from './routes/admin.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import verificationRoutes from './routes/verification.routes.js';
import verifierRoutes from './routes/verifier.routes.js';
import { asyncRoute } from './utils/http.js';

const app = express();

app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(express.json({ limit: '2mb' }));

app.use(
  '/uploads/images',
  express.static(imageRoot, {
    fallthrough: false,
    immutable: true,
    maxAge: '1d',
    dotfiles: 'deny',
  })
);

app.get(
  '/api/health',
  asyncRoute(async (_req, res) => {
    const databaseConnected = isMongoConnected();
    const [properties, users, reports, inquiries, visits, verifierVisits, history] = await Promise.all([
      Property.countDocuments(),
      User.countDocuments(),
      Report.countDocuments(),
      Inquiry.countDocuments(),
      Visit.countDocuments(),
      VerifierVisit.countDocuments(),
      VerificationHistory.countDocuments(),
    ]);

    res.status(200).json({
      status: 'ok',
      storage: databaseConnected ? 'mongodb' : 'embedded',
      database: databaseConnected ? 'connected' : 'embedded',
      databaseConnected,
      authenticationConfigured: true,
      firebaseConfigured: isFirebaseAdminConfigured,
      uptimeSeconds: Math.round(process.uptime()),
      counts: {
        properties,
        users,
        reports,
        inquiries,
        visits,
        verifierVisits,
        history,
      },
    });
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/properties', leadRoutes);
app.use('/api/users', userRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/verifier', verifierRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/uploads', uploadRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      error:
        error.code === 'LIMIT_FILE_SIZE'
          ? 'The file exceeds the upload size limit.'
          : error.message,
    });
  }
  if (error.status === 404 && error.path?.startsWith('/uploads/images/')) {
    return res.status(404).json({ error: 'Image not found.' });
  }
  if (error.statusCode) {
    return res.status(error.statusCode).json({ error: error.message });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ error: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ error: 'This account already exists.' });
  }
  if (error.message?.includes('must be JPG')) {
    return res.status(400).json({ error: error.message });
  }
  if (error.message?.includes('ECONNREFUSED') || error.name === 'MongooseServerSelectionError') {
    return res
      .status(503)
      .json({ error: 'MongoDB is unavailable. Check MONGODB_URI and database access.' });
  }
  console.error('API request failed:', error);
  return res.status(500).json({ error: 'The server could not complete this request.' });
});

export default app;
