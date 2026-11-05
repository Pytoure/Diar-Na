# Diar na · Le marché des étudiants

Petites annonces entre étudiants : on publie un article (1 à 4 photos), les autres le trouvent par recherche, catégorie ou lieu sur le campus, et contactent le vendeur sur WhatsApp.

## Déployer sur Render (une seule variable)

1. **MongoDB Atlas** : crée un cluster gratuit (M0).
   - *Database Access* → *Add New Database User* : un utilisateur avec un mot de passe (rôle « Read and write to any database »).
   - *Network Access* → *Add IP Address* → **Allow access from anywhere** (`0.0.0.0/0`) : Render n'a pas d'adresse IP fixe.
   - *Database* → *Connect* → *Drivers* : copie l'URL `mongodb+srv://…` et remplace `<password>` par le mot de passe de l'utilisateur.
   - Ajoute le nom de la base juste avant le `?` : `…mongodb.net/diarna?retryWrites=true&w=majority`.
2. **Render** → ton service web → *Environment* → ajoute :

   | Variable | Valeur |
   |---|---|
   | `MONGODB_URI` | l'URL Atlas ci-dessus |

   Facultatif : `AUTH_SECRET` (clé des sessions, 32 caractères min.). Sans elle, la clé est dérivée de `MONGODB_URI`. `NEXT_PUBLIC_SITE_URL` si ton adresse n'est pas `https://diar-na.onrender.com`.
3. Réglages du service (déjà décrits dans `render.yaml` à la racine du dépôt) :
   - *Root Directory* : `frontend`
   - *Build Command* : `npm ci && npm run build`
   - *Start Command* : `npm run start`
   - *Health Check Path* : `/api/health` (renvoie `{"status":"ok","db":"up"}` quand la base répond)

Les collections et index sont créés automatiquement au premier lancement.

## Développement

```bash
cd frontend
cp .env.example .env.local   # puis renseigne MONGODB_URI
npm install
npm run dev                  # http://localhost:3000
npm test                     # tests (Vitest)
npm run lint && npm run typecheck
```

## Architecture

- **Next.js 16 (App Router) + React 19**, pages rendues côté serveur (données lues directement en base, sans aller-retour HTTP), composants client seulement pour l'interactif.
- **MongoDB / Mongoose** : `User`, `Annonce`, `AnnonceImage` (photos séparées, listes légères).
- `lib/server/` : code exclusivement serveur (`server-only`) : base, sessions, validation des droits, photos.
- `proxy.ts` : garde des pages privées (redirection vers la connexion).

## Sécurité

- Sessions : jeton signé (HS256) dans un cookie `HttpOnly`, `Secure`, `SameSite=Lax`, révocable (« se déconnecter de tous les appareils »).
- Mots de passe : bcrypt (coût 12), 8 caractères min. avec lettre et chiffre ; temps de réponse identique pour un numéro inconnu.
- Anti force brute : 5 essais par numéro et 20 par adresse IP toutes les 15 min ; limites sur l'inscription et la publication.
- Droits : seul le vendeur modifie ou supprime son annonce ; vendeur et numéro WhatsApp viennent toujours du compte, jamais du formulaire ; liste blanche des champs modifiables.
- Validation stricte (zod) de toutes les entrées, filtres MongoDB assainis (`sanitizeFilter`) contre l'injection NoSQL.
- Photos : contenu réellement vérifié, recompressées en WebP, **métadonnées EXIF supprimées (dont la position GPS)**.
- Numéros des vendeurs visibles uniquement par les membres connectés (anti-aspiration).
- En-têtes : CSP, `X-Frame-Options: DENY`, HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy` ; protection CSRF par vérification d'origine.
- Erreurs : jamais de détail interne renvoyé au navigateur.
