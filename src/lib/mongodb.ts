import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_CNN || '';

if (!MONGODB_URI) {
  throw new Error('⚠️ Falta la variable de entorno MONGODB_CNN');
}

export const connectMongo = async () => {
  if (mongoose.connection.readyState >= 1) return;

  return mongoose.connect(MONGODB_URI, {
    dbName: 'bdrfid',
  });
};
