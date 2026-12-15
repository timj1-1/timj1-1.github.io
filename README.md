# OptiFi

Application personnelle de suivi de budget et de plan d'épargne (LEP, PEA, enveloppes du Livret A), en français.

- Application web installable (PWA) : écran d'accueil de l'iPhone, Dock ou Chrome sur ordinateur. Fonctionne hors ligne.
- **Aucune donnée personnelle dans ce dépôt.** Les montants, noms et réglages de l'utilisateur sont saisis dans l'app et enregistrés soit sur l'appareil, soit dans un compte Firebase (connexion Google), protégé par des règles de sécurité qui n'autorisent que le propriétaire.
- Sauvegarde et restauration dans un fichier depuis Réglages.

## Structure

- `index.html`, `css/styles.css`, `js/01-…14-*.js` : l'app (scripts classiques, chargés dans l'ordre).
- `manifest.webmanifest`, `sw.js`, `icons/` : installation et mode hors ligne.
- `vendor/firebase/` : SDK Firebase (compat) 13.5.1, licence Apache 2.0.
- `.github/workflows/deploy.yml` : publication sur GitHub Pages, avec copie des pages de connexion Firebase (`/__/auth/`).

La clé d'API Firebase présente dans le code est publique par nature : elle identifie le projet, elle ne donne aucun droit. L'accès aux données est contrôlé par les règles de sécurité de Firestore.
