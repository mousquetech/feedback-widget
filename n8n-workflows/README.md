# Workflow n8n : Feedback Widget → Linear

Ce workflow n8n reçoit les feedbacks du widget, les analyse avec Gemini, upload les screenshots vers S3 Scaleway, et crée automatiquement des issues Linear.

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐     ┌─────────────┐
│   Widget    │────▶│   Webhook    │────▶│   Vérif.    │────▶│   Gemini    │
│  Frontend   │     │    n8n       │     │   Origine   │     │   2.0 Flash │
└─────────────┘     └──────────────┘     └─────────────┘     └─────────────┘
                                                                    │
                    ┌──────────────┐     ┌─────────────┐            │
                    │    Linear    │◀────│  S3 Upload  │◀───────────┘
                    │    Issue     │     │  (si image) │
                    └──────────────┘     └─────────────┘
```

## Fonctionnalités

- **Sécurité** : Vérification du domaine d'origine (header Origin/Referer)
- **IA** : Analyse Gemini pour catégoriser (bug/improvement), définir la priorité, et enrichir la description
- **Screenshots** : Upload automatique vers S3 Scaleway avec URL publique
- **Multi-projets** : Support de plusieurs projets Linear via `projectId`

## Installation

### 1. Importer le workflow

1. Ouvrir n8n
2. Aller dans **Workflows** → **Import from file**
3. Sélectionner `feedback-to-linear.json`

### 2. Configurer les variables d'environnement

Dans n8n, aller dans **Settings** → **Variables** et créer :

| Variable | Description | Exemple |
|----------|-------------|---------|
| `ALLOWED_DOMAINS` | Domaines autorisés (séparés par virgules) | `*.mousquetech.fr,app.example.com` |
| `S3_BUCKET_NAME` | Nom du bucket S3 Scaleway | `feedback-screenshots` |
| `S3_REGION` | Région Scaleway | `fr-par` |
| `LINEAR_TEAM_ID` | ID de l'équipe Linear | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |
| `LINEAR_DEFAULT_PROJECT_ID` | Projet par défaut si non spécifié | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |
| `LINEAR_LABEL_BUG` | ID du label "Bug" | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |
| `LINEAR_LABEL_IMPROVEMENT` | ID du label "Improvement" | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |

### 3. Configurer les credentials

#### Gemini API Key

1. Aller dans **Credentials** → **Add credential**
2. Type : **Query Auth**
3. Nom : `Gemini API Key`
4. Parameter Name : `key`
5. Value : Votre clé API Gemini (depuis [Google AI Studio](https://aistudio.google.com/apikey))

#### S3 Scaleway

1. Aller dans **Credentials** → **Add credential**
2. Type : **S3**
3. Nom : `Scaleway S3`
4. Configuration :
   - **Region** : `fr-par` (ou votre région)
   - **Endpoint** : `https://s3.fr-par.scw.cloud`
   - **Access Key ID** : Votre access key Scaleway
   - **Secret Access Key** : Votre secret key Scaleway
   - **Force Path Style** : `true`

#### Linear API Key

1. Aller dans **Credentials** → **Add credential**
2. Type : **Header Auth**
3. Nom : `Linear API Key`
4. Name : `Authorization`
5. Value : Votre clé API Linear (depuis [Linear Settings → API](https://linear.app/settings/api))

### 4. Mettre à jour les IDs de credentials

Dans le fichier JSON du workflow, remplacer :
- `GEMINI_CREDENTIALS_ID` → ID de votre credential Gemini
- `S3_CREDENTIALS_ID` → ID de votre credential S3
- `LINEAR_CREDENTIALS_ID` → ID de votre credential Linear

Ou configurer directement dans l'interface n8n après import.

## Comment récupérer les IDs Linear

### Team ID

```bash
# Via l'API Linear
curl -X POST https://api.linear.app/graphql \
  -H "Authorization: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"query": "{ teams { nodes { id name } } }"}'
```

### Project IDs

```bash
curl -X POST https://api.linear.app/graphql \
  -H "Authorization: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"query": "{ projects { nodes { id name } } }"}'
```

### Label IDs

```bash
curl -X POST https://api.linear.app/graphql \
  -H "Authorization: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"query": "{ issueLabels { nodes { id name } } }"}'
```

## Intégration du widget

```html
<script
  src="https://cdn.jsdelivr.net/gh/mousquetech/feedback-widget@main/feedback-widget.min.js"
  data-webhook="https://votre-n8n.com/webhook/feedback"
  data-app="Mon Application"
  data-project-id="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
></script>
```

## Sécurité

### Domaines autorisés

Le workflow vérifie le header `Origin` ou `Referer` de chaque requête. Configurez `ALLOWED_DOMAINS` avec :

- Domaines exacts : `app.example.com`
- Wildcards : `*.mousquetech.fr` (accepte tous les sous-domaines)

**Mode développement** : Si `ALLOWED_DOMAINS` est vide, toutes les requêtes sont acceptées (utile pour les tests).

### Recommandations

1. **Toujours configurer les domaines autorisés** en production
2. **Utiliser HTTPS** pour le webhook
3. **Limiter les permissions** des clés API (lecture/écriture minimale)

## Priorités Linear

L'IA Gemini analyse le message et les logs pour déterminer la priorité :

| Priorité | Valeur | Critères |
|----------|--------|----------|
| Urgent | 1 | Bloque l'utilisateur, perte de données, erreur critique |
| High | 2 | Fonctionnalité majeure cassée, impact important |
| Medium | 3 | Bug mineur, amélioration utile |
| Low | 4 | Cosmétique, nice-to-have |

## Types d'issues

- **Bug** : Quelque chose ne fonctionne pas comme prévu, erreur, crash
- **Improvement** : Nouvelle fonctionnalité, amélioration UX, suggestion

## Structure de l'issue créée

```markdown
# [Titre généré par Gemini]

[Description enrichie par Gemini basée sur le message et les logs]

---

## Informations techniques

- **Application**: Mon App
- **URL**: https://app.example.com/page
- **Timestamp**: 2025-01-15T10:30:00.000Z
- **User Agent**: Mozilla/5.0...
- **Viewport**: 1920x1080
- **Langue**: fr-FR

## Capture d'écran

![Screenshot](https://bucket.s3.fr-par.scw.cloud/feedback/mon-app/2025-01-15T10-30-00.jpg)
```

## Dépannage

### Le webhook ne reçoit pas de requêtes

1. Vérifier que le workflow est activé
2. Vérifier l'URL du webhook dans le widget
3. Vérifier les logs n8n pour les erreurs

### Erreur "Origin not allowed"

1. Vérifier la variable `ALLOWED_DOMAINS`
2. S'assurer que le domaine du site est dans la liste
3. Pour tester, laisser `ALLOWED_DOMAINS` vide temporairement

### Upload S3 échoue

1. Vérifier les credentials S3
2. Vérifier que le bucket existe et est accessible
3. Vérifier les permissions (ACL public-read si nécessaire)

### Issue Linear non créée

1. Vérifier les credentials Linear
2. Vérifier que `LINEAR_TEAM_ID` est correct
3. Vérifier les logs pour les erreurs GraphQL

## Changelog

### v1.0.0

- Version initiale
- Support Gemini 2.0 Flash
- Upload S3 Scaleway
- Création issues Linear
- Vérification domaine d'origine
