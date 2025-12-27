# Publier sur npm

Guide pas à pas pour publier le Feedback Widget sur npm.

## Prérequis

- Node.js installé (v16+)
- Un compte npm gratuit

## Étape 1 : Créer un compte npm

1. Va sur https://www.npmjs.com/signup
2. Crée un compte gratuit
3. Vérifie ton email

## Étape 2 : Se connecter à npm

```bash
npm login
```

Tu devras entrer :
- Username
- Password
- Email
- OTP (si 2FA activé)

## Étape 3 : Vérifier le package

```bash
# Vérifier ce qui sera publié
npm pack --dry-run
```

Tu devrais voir :
```
npm notice 📦  @mousquetech/feedback-widget@1.0.0
npm notice Tarball Contents
npm notice 24.3kB feedback-widget.js
npm notice 17.3kB feedback-widget.min.js
npm notice 1.1kB  package.json
```

## Étape 4 : Publier

```bash
# Première publication (package scoped = @mousquetech/...)
npm publish --access public
```

## Étape 5 : Vérifier

Va sur https://www.npmjs.com/package/@mousquetech/feedback-widget

---

## Mises à jour futures

### Mettre à jour la version

```bash
# Patch (1.0.0 -> 1.0.1) - bug fixes
npm version patch

# Minor (1.0.0 -> 1.1.0) - nouvelles fonctionnalités
npm version minor

# Major (1.0.0 -> 2.0.0) - breaking changes
npm version major
```

### Republier

```bash
npm run build   # Régénérer le fichier minifié
npm publish
```

---

## Utilisation après publication

### Via npm

```bash
npm install @mousquetech/feedback-widget
```

### Via CDN (unpkg)

```html
<script src="https://unpkg.com/@mousquetech/feedback-widget"></script>
```

### Via CDN (jsDelivr)

```html
<script src="https://cdn.jsdelivr.net/npm/@mousquetech/feedback-widget"></script>
```

---

## Commandes récapitulatives

| Action | Commande |
|--------|----------|
| Se connecter | `npm login` |
| Voir ce qui sera publié | `npm pack --dry-run` |
| Publier | `npm publish --access public` |
| Bump version patch | `npm version patch` |
| Bump version minor | `npm version minor` |
| Bump version major | `npm version major` |
| Dépublier (24h max) | `npm unpublish @mousquetech/feedback-widget@1.0.0` |

---

## Troubleshooting

### Erreur "402 Payment Required"

Tu as oublié `--access public`. Les packages scoped (@org/name) sont privés par défaut.

```bash
npm publish --access public
```

### Erreur "403 Forbidden"

Le nom du package est déjà pris. Change le nom dans `package.json`.

### Erreur "E401 Unauthorized"

Tu n'es pas connecté ou ta session a expiré.

```bash
npm login
```
