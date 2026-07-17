import mongoose from "mongoose";

const AnnonceSchema = new mongoose.Schema({
  titre: { 
    type: String, 
    required: true,
    trim: true 
  },
  prix: { 
    type: Number, 
    required: true,
    set: v => Math.round(v), 
    min: 0
  },
  // PIVOT UNIVERSITAIRE : Remplacement de "ville" par "localisation"
  localisation: { 
    type: String, 
    required: true,
    default: "HORS CAMPUS"
  },
  description: { 
    type: String,
    default: "" 
  },
  image: { 
    type: String, 
    required: true 
  },
  whatsapp: { 
    type: String, 
    required: true 
  },
  vendeur: { 
    type: String, 
    required: true 
  },
  // Gestion de l'état de l'annonce
  statut: {
    type: String,
    enum: ["disponible", "vendu"],
    default: "disponible"
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
});

// Nettoyage de l'objet lors de l'envoi au frontend
AnnonceSchema.set("toJSON", {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    ret.prix = Math.round(ret.prix);
    return ret;
  },
});

export default mongoose.models.Annonce || mongoose.model("Annonce", AnnonceSchema);