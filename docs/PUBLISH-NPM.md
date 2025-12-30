# Publishing to npm

Step-by-step guide to publish the Feedback Widget to npm.

## Prerequisites

- Node.js installed (v16+)
- A free npm account

## Step 1: Create an npm account

1. Go to https://www.npmjs.com/signup
2. Create a free account
3. Verify your email

## Step 2: Login to npm

```bash
npm login
```

You will need to enter:
- Username
- Password
- Email
- OTP (if 2FA enabled)

## Step 3: Verify the package

```bash
# Check what will be published
npm pack --dry-run
```

You should see:
```
npm notice 📦  @mousquetech/feedback-widget@1.0.0
npm notice Tarball Contents
npm notice 27.2kB feedback-widget.js
npm notice 21.2kB feedback-widget.min.js
npm notice 1.1kB  package.json
```

## Step 4: Publish

```bash
# First publication (scoped package = @mousquetech/...)
npm publish --access public
```

## Step 5: Verify

Go to https://www.npmjs.com/package/@mousquetech/feedback-widget

---

## Future Updates

### Update the version

```bash
# Patch (1.0.0 -> 1.0.1) - bug fixes
npm version patch

# Minor (1.0.0 -> 1.1.0) - new features
npm version minor

# Major (1.0.0 -> 2.0.0) - breaking changes
npm version major
```

### Republish

```bash
npm run build   # Regenerate the minified file
npm publish
```

---

## Usage After Publishing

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

## Command Reference

| Action | Command |
|--------|---------|
| Login | `npm login` |
| Preview publish | `npm pack --dry-run` |
| Publish | `npm publish --access public` |
| Bump patch version | `npm version patch` |
| Bump minor version | `npm version minor` |
| Bump major version | `npm version major` |
| Unpublish (24h max) | `npm unpublish @mousquetech/feedback-widget@1.0.0` |

---

## Troubleshooting

### Error "402 Payment Required"

You forgot `--access public`. Scoped packages (@org/name) are private by default.

```bash
npm publish --access public
```

### Error "403 Forbidden"

The package name is already taken. Change the name in `package.json`.

### Error "E401 Unauthorized"

You are not logged in or your session has expired.

```bash
npm login
```
