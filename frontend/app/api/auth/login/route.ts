import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  await dbConnect();
  try {
    const { tel, password } = await request.json();

    // 1. Chercher l'utilisateur par son numéro
    const user = await User.findOne({ tel });

    if (!user) {
      return NextResponse.json(
        { error: "Identifiants incorrects" }, 
        { status: 401 }
      );
    }

    // 2. Comparer le mot de passe saisi avec le HASH stocké en base
    // bcrypt.compare prend (mot_de_passe_clair, mot_de_passe_haché)
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return NextResponse.json(
        { error: "Identifiants incorrects" }, 
        { status: 401 }
      );
    }

    // 3. Succès : On retourne les infos (SANS le mot de passe)
    // Conseil de Mentor : On ne renvoie jamais le champ password au frontend
    return NextResponse.json(
      { 
        nom: user.nom, 
        tel: user.tel,
        id: user._id 
      }, 
      { status: 200 }
    );

  } catch (error) {
    console.error("Login Error:", error);
    return NextResponse.json(
      { error: "Une erreur technique est survenue" }, 
      { status: 500 }
    );
  }
}