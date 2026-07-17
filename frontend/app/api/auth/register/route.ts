import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  await dbConnect();
  try {
    const { nom, tel, password } = await request.json();

    // 1. Vérifier si le numéro existe déjà
    const userExists = await User.findOne({ tel });
    if (userExists) {
      return NextResponse.json(
        { error: "Ce numéro est déjà utilisé" }, 
        { status: 400 }
      );
    }

    // 2. Hachage du mot de passe
    // Le "salt" de 10 est le standard équilibrant vitesse et sécurité
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Création de l'utilisateur avec le mot de passe protégé
    const newUser = await User.create({ 
      nom, 
      tel, 
      password: hashedPassword 
    });

    // 4. Réponse sécurisée
    // On ne renvoie que l'essentiel, jamais le hash
    return NextResponse.json({ 
      success: true,
      nom: newUser.nom, 
      tel: newUser.tel,
      id: newUser._id 
    }, { status: 201 });

  } catch (error) {
    console.error("Register Error:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'inscription" }, 
      { status: 500 }
    );
  }
}