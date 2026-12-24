import mongoose, { Schema, model, models, Types } from 'mongoose';

// Modelo Member
const MemberSchema = new Schema({
  nombre: { type: String, required: true },
  apellido: { type: String, required: true },
  dni: { type: String, required: true, unique: true },
});

const Member = models.Member || model('Member', MemberSchema);

// Modelo Uid
const UidSchema = new Schema({
  uid: { type: String, required: true, unique: true },
  timestamp: { type: Date, required: true },
  accessGranted: { type: Boolean, required: true, default: true },
  allowedDoors: { type: [String], default: [] },
  memberId: { type: Types.ObjectId, ref: 'Member' }, // ref exacta
});

const Uid = models.Uid || model('Uid', UidSchema);

export { Uid, Member };
