import dbConnect from "@/lib/mongodb";
import Annonce from "@/models/Annonce";
import { NextResponse } from "next/server";

// Définition propre du type du contexte dynamique pour Next.js 15+
interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    await dbConnect();
    
    // Résolution correcte de la promesse de paramètres
    const { id } = await context.params; 
    const body = await request.json();

    console.log(`Tentative PATCH sur ID: ${id}`, body);

    // Conversion automatique ville -> localisation si nécessaire
    if (body.ville && !body.localisation) {
      body.localisation = body.ville;
      delete body.ville;
    }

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

    // Le typage sécurisé sur l'objet lean nécessite une assertion ou une vérification générique
    console.log(`Succès : Annonce ${id} modifiée`);
    
    return NextResponse.json(annonceModifiee, { status: 200 });
  } catch (error) {
    console.error("ERREUR PATCH:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    await dbConnect();
    const { id } = await context.params; 
    
    const annonceSupprimee = await Annonce.findByIdAndDelete(id);
    if (!annonceSupprimee) {
      return NextResponse.json({ error: "Inexistante" }, { status: 404 });
    }
    
    return NextResponse.json({ message: "Supprimée" }, { status: 200 });
  } catch (error) {
    console.error("ERREUR DELETE:", error);
    return NextResponse.json({ error: "Erreur" }, { status: 500 });
  }
}