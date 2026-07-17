import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  tel: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false }, // ← ICI : select: false empêche Mongoose de le retourner par défaut
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.User || mongoose.model("User", UserSchema);