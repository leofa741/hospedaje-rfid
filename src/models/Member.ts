import mongoose, { Schema, model, models, Types } from 'mongoose';

// Modelo Member
const MemberSchema = new Schema({
  nombre: { type: String, required: true },
  apellido: { type: String, required: true },
  dni: { type: String, required: true, unique: true },
});

const Member = models.Member || model('Member', MemberSchema);