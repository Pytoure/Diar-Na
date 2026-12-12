# Diar na · Le marché des étudiants de l'UIDT

**Diar na** est une plateforme de petites annonces entre étudiants de l'Université Iba Der Thiam de Thiès (UIDT). On publie un article en quelques secondes (1 à 4 photos). Les autres le trouvent par recherche, par catégorie ou par lieu sur le campus, puis contactent le vendeur directement sur WhatsApp.

> L'inscription est réservée aux étudiants qui ont une adresse universitaire **@univ-thies.sn**.

## Fonctionnalités

- **Annonces** : publication avec 1 à 4 photos, modification, suppression, partage (aperçu WhatsApp).
- **Recherche** : par mot-clé, catégorie et lieu sur le campus.
- **Contact** : bouton WhatsApp vers le vendeur. Le numéro n'est visible que par les membres connectés.
- **Compte** : inscription, vérification de l'email universitaire, favoris, « mes annonces », déconnexion de tous les appareils.
- **Signalements** : tout membre peut signaler une annonce abusive.
- **Espace admin** (`/admin`) : tableau de bord avec statistiques, modération des annonces et des signalements, gestion des utilisateurs, journal des actions.

## Stack technique

| Couche | Outils |
|---|---|
| Application | [Next.js 16](https://nextjs.org) (App Router) + React 19, TypeScript |
| Interface | Tailwind CSS 4, composants Radix / shadcn, icônes Lucide |
| Base de données | MongoDB (Atlas) via Mongoose |
| Sécurité | sessions JWT (`jose`), `bcryptjs`, validation `zod` |
| Photos | `sharp` (recompression en WebP, suppression des métadonnées EXIF) |
| Tests | Vitest |
| Hébergement | [Render](https://render.com) (Blueprint `render.yaml`) |

## Démarrage rapide

Prérequis : Node.js 20.9 ou plus récent (22 recommandé) et une base MongoDB (un cluster Atlas M0 gratuit suffit).

```bash
git clone https://github.com/Pytoure/Diar-Na.git
cd Diar-Na/frontend
cp .env.example .env.local   # puis renseigne MONGODB_URI (et ADMIN_PASSWORD pour l'espace admin)
npm install
npm run dev                  # http://localhost:3000
```

Les collections et les index MongoDB sont créés automatiquement au premier lancement.

### Variables d'environnement

| Variable | Obligatoire | Rôle |
|---|---|---|
| `MONGODB_URI` | oui | Chaîne de connexion MongoDB, avec le nom de la base (`…mongodb.net/diarna?…`). |
| `AUTH_SECRET` | non | Clé de signature des sessions (32 caractères min.). Sinon dérivée de `MONGODB_URI`. |
| `NEXT_PUBLIC_SITE_URL` | non | Adresse publique du site (liens et aperçus de partage). |
| `ADMIN_EMAIL` | non | Email du compte super-admin. |
| `ADMIN_PASSWORD` | pour `/admin` | Mot de passe du super-admin (12 caractères min.). |

Ne committe jamais ton fichier `.env.local` : il est déjà ignoré par Git.

### Commandes utiles

```bash
npm test             # tests (Vitest)
npm run lint         # ESLint
npm run typecheck    # vérification TypeScript
npm run build        # build de production
```

## Déploiement sur Render

Le fichier [`render.yaml`](render.yaml) décrit le service. Pour déployer :

1. Sur Render, crée un **Blueprint** à partir de ce dépôt.
2. Renseigne à la main `MONGODB_URI` et `ADMIN_PASSWORD` (les autres valeurs sont préremplies ou générées).
3. Dans MongoDB Atlas, *Network Access*, autorise `0.0.0.0/0` : Render n'a pas d'adresse IP fixe.

La route `/api/health` renvoie `{"status":"ok","db":"up"}` quand le site et la base répondent.

Le guide pas à pas (création de la base Atlas incluse) se trouve dans [`frontend/README.md`](frontend/README.md).

## Structure du dépôt

```
Diar-Na/
├── render.yaml            # configuration de déploiement Render
└── frontend/              # application Next.js (site + API)
    ├── app/
    │   ├── (site)/        # pages publiques et espace membre
    │   ├── admin/         # espace d'administration
    │   └── api/           # routes API (auth, annonces, images, admin, santé)
    ├── components/        # composants React (annonces, compte, admin, UI)
    ├── lib/               # utilitaires partagés
    │   └── server/        # code exclusivement serveur : base, sessions, droits, photos
    ├── proxy.ts           # protection des pages privées
    └── test/              # tests Vitest
```

## Sécurité

- Sessions signées dans un cookie `HttpOnly`, `Secure`, `SameSite=Lax`, révocables.
- Mots de passe hachés avec bcrypt. Limitation des tentatives de connexion, d'inscription et de publication.
- Validation stricte de toutes les entrées et filtres MongoDB assainis contre l'injection NoSQL.
- Photos vérifiées et recompressées, **position GPS et métadonnées EXIF supprimées**.
- En-têtes de sécurité (CSP, HSTS, `X-Frame-Options`, etc.) et protection CSRF.

Le détail des mesures est dans [`frontend/README.md`](frontend/README.md#sécurité).

Tu as trouvé une faille ? Merci de ne pas ouvrir d'issue publique : contacte directement le mainteneur via son profil GitHub ([@Pytoure](https://github.com/Pytoure)).

## Contribuer

Les contributions sont les bienvenues :

1. Fork le dépôt et crée une branche (`git checkout -b ma-fonctionnalite`).
2. Vérifie que `npm test`, `npm run lint` et `npm run typecheck` passent.
3. Ouvre une pull request en décrivant ta modification.

## Auteur

Projet créé par [Pytoure](https://github.com/Pytoure).
