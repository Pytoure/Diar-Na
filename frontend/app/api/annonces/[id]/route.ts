import dbConnect from "@/lib/mongodb";
import Annonce from "@/models/Annonce";
import { NextResponse } from "next/server";

export async function PATCH(request: Request, { params }: { params: any }) {
  try {
    await dbConnect();
    
    const { id } = await params; 
    const body = await request.json();

    console.log(`Tentative PATCH sur ID: ${id}`, body);

    // Si le client tente d'envoyer "ville" par mégarde, on fait la conversion vers "localisation"
    if (body.ville && !body.localisation) {
      body.localisation = body.ville;
      delete body.ville;
    }

    // OPTIMISATION : Utilisation de returnDocument: 'after' pour supprimer le warning
    // et .lean() pour garantir que l'objet JS possède bien toutes les propriétés
    const annonceModifiee = await Annonce.findOneAndUpdate(
      { _id: id },
      { $set: body },
      { 
        returnDocument: 'after', 
        runValidators: true 
      }
    ).lean();

    if (!annonceModifiee) {
      return NextResponse.json({ error: "Annonce introuvable" }, { status: 404 });
    }

    // Le log affichera maintenant la valeur réelle car .lean() a "aplati" l'objet
    console.log(`Succès : Annonce ${id} est maintenant :`, annonceModifiee.statut);
    
    return NextResponse.json(annonceModifiee, { status: 200 });
  } catch (error) {
    console.error("ERREUR PATCH:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: any }) {
  try {
    await dbConnect();
    const { id } = await params; 
    const annonceSupprimee = await Annonce.findByIdAndDelete(id);
    if (!annonceSupprimee) return NextResponse.json({ error: "Inexistante" }, { status: 404 });
    return NextResponse.json({ message: "Supprimée" }, { status: 200 });
  } catch (error) {
    console.error("ERREUR DELETE:", error);
    return NextResponse.json({ error: "Erreur" }, { status: 500 });
  }
}