# 242 Pronostics

Application française d'analyse statistique et de suivi du football.

## Architecture cible
- Frontend React / Vite.
- API autonome Cloudflare Workers.
- Stockage Cloudflare D1.
- Secrets fournisseurs conservés côté serveur.
- Projet indépendant de STREAM242.

## État de migration
Le code source historique a été importé depuis Base44 pour servir de base à la migration. Il contient encore des dépendances Base44 qui doivent être remplacées avant tout déploiement public. Aucun compte, aucune donnée de production ni aucune clé API Base44 n'est transféré automatiquement.

## Principes produit
- Aucune statistique ou prédiction inventée.
- Refus d'une analyse lorsque les données sont insuffisantes.
- Confiance estimée, jamais garantie.
- Historique de prédiction immuable après le coup d'envoi.
- Les clés API restent dans les secrets Cloudflare.

## Développement
`npm install`
`npm run dev`
`npm run build`

Le déploiement public sera activé après la migration de l'authentification, des fonctions métier, du schéma D1 et les tests de bout en bout.