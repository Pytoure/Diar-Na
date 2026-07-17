import dbConnect from "@/lib/mongodb";
import Annonce from "@/models/Annonce";
import { NextResponse } from "next/server";

// SÉCURITÉ MENTOR : On force le dynamisme pour que chaque vente soit instantanée
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const maxDuration = 60;

// 1. PUBLIER (POST)
export async function POST(request) {
  try {
    await dbConnect();
    const data = await request.json();

    const cleanData = {
      titre: data.titre.trim().toUpperCase(),
      prix: Math.round(Math.abs(Number(data.prix))),
      ville: data.ville,
      image: data.image,
      whatsapp: data.whatsapp,
      vendeur: data.vendeur,
      statut: "disponible", // On s'assure de l'état initial
      description: data.description ? data.description.substring(0, 500) : ""
    };

    const nouvelleAnnonce = await Annonce.create(cleanData);
    return NextResponse.json(nouvelleAnnonce, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Erreur Publication" }, { status: 500 });
  }
}

// 2. RÉCUPÉRER (GET) - VERSION "VÉRITÉ ABSOLUE"
export async function GET() {
  try {
    await dbConnect();

    // STRATÉGIE DE FIABILITÉ :
    // - On inclut impérativement "statut" dans le .select()
    // - On trie par date de création
    const annonces = await Annonce.find({})
      .sort({ createdAt: -1 })
      .select("titre prix image ville whatsapp statut") // NE PAS OUBLIER LE STATUT ICI
      .lean(); 

    // ANTICACHE RADICAL : On interdit au navigateur et au serveur de mémoriser
    return new NextResponse(JSON.stringify(annonces), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error) {
    return NextResponse.json({ error: "Erreur Récupération" }, { status: 500 });
  }
}