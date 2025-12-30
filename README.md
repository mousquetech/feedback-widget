# Feedback Widget

A lightweight, accessible, and customizable feedback widget for any web application. Capture user feedback with screenshots and console logs, and send it to your webhook.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![Size](https://img.shields.io/badge/gzip-~6.5KB-green.svg)
![License](https://img.shields.io/badge/license-MIT-brightgreen.svg)

## Features

- **Screenshot Capture** - Capture the current page state with one click (powered by html2canvas)
- **Console Logs** - Automatically captures the last 30 seconds of console logs
- **Fully Accessible** - WCAG 2.1 compliant with ARIA attributes, focus trap, and screen reader support
- **Responsive Design** - Works on desktop and mobile devices
- **Draggable UI** - Users can reposition the widget anywhere on the screen
- **Minimizable** - Clean, non-intrusive interface
- **Internationalization** - Built-in support for English and French
- **Zero Dependencies** - Only uses html2canvas for screenshots (lazy-loaded)
- **Customizable** - Configure colors, position, and language via data attributes
- **Payload Limits** - Automatic screenshot compression and message length validation

## Quick Start

Add this single line before the closing `</body>` tag:

```html
<script
  src="https://cdn.example.com/feedback-widget.min.js"
  data-webhook="https://your-server.com/webhook/feedback"
  data-app="MyApp"
></script>
```

That's it! The feedback button will appear in the bottom-right corner of your page.

## Installation

### Option 1: CDN (Recommended)

```html
<script
  src="https://cdn.jsdelivr.net/gh/mousquetech/feedback-widget@main/feedback-widget.min.js"
  data-webhook="YOUR_WEBHOOK_URL"
></script>
```

### Option 2: Self-hosted

1. Download `feedback-widget.min.js`
2. Host it on your server
3. Include it in your HTML:

```html
<script
  src="/path/to/feedback-widget.min.js"
  data-webhook="YOUR_WEBHOOK_URL"
></script>
```

### Option 3: npm (coming soon)

```bash
npm install @mousquetech/feedback-widget
```

## Configuration

Configure the widget using `data-*` attributes on the script tag:

| Attribute | Description | Default | Required |
|-----------|-------------|---------|----------|
| `data-webhook` | URL to receive feedback POST requests | - | Yes |
| `data-app` | Application name included in payload | `location.hostname` | No |
| `data-project-id` | Project ID for issue tracking (e.g., Linear) | - | No |
| `data-color` | Primary color (hex) | `#6366f1` | No |
| `data-position` | Widget position | `bottom-right` | No |
| `data-mode` | Display mode (`floating` or `tab`) | `floating` | No |
| `data-lang` | Language (`en` or `fr`) | `en` | No |

### Display Modes

| Mode | Description |
|------|-------------|
| `floating` | Round floating button (default). Draggable, with hover dismiss. |
| `tab` | Vertical tab fixed to the edge. More discreet, ideal for e-commerce. |

**Note:** Users can dismiss the widget by clicking the close button (appears on hover). The widget will reappear on page reload.

### Position Options

- `bottom-right` (default)
- `bottom-left`
- `top-right`
- `top-left`

### Example with All Options

```html
<script
  src="feedback-widget.min.js"
  data-webhook="https://n8n.example.com/webhook/feedback"
  data-app="My Awesome App"
  data-project-id="PRJ-123"
  data-color="#10b981"
  data-position="bottom-left"
  data-mode="floating"
  data-lang="en"
></script>
```

### Tab Mode Example

```html
<script
  src="feedback-widget.min.js"
  data-webhook="https://n8n.example.com/webhook/feedback"
  data-mode="tab"
  data-position="bottom-right"
></script>
```

## Webhook Payload

When a user submits feedback, the widget sends a `POST` request with this JSON payload:

```json
{
  "app": "MyApp",
  "projectId": "PRJ-123",
  "title": "Issue title from user",
  "description": "User's detailed feedback message",
  "screenshot": "data:image/jpeg;base64,...",
  "logs": [
    {
      "time": "2025-01-15T10:30:00.000Z",
      "level": "error",
      "message": "Error: Something went wrong"
    }
  ],
  "url": "https://example.com/page",
  "userAgent": "Mozilla/5.0...",
  "viewport": { "width": 1920, "height": 1080 },
  "screen": { "width": 2560, "height": 1440 },
  "timestamp": "2025-01-15T10:30:15.000Z",
  "language": "en-US"
}
```

### Payload Fields

| Field | Type | Description |
|-------|------|-------------|
| `app` | string | Application name |
| `projectId` | string | Project ID for issue tracking (Linear, etc.) |
| `title` | string | Issue title (max 200 chars) |
| `description` | string | User's detailed feedback (max 5000 chars) |
| `screenshot` | string\|null | Base64 JPEG image (max ~150KB) |
| `logs` | array | Console logs from the last 30 seconds |
| `url` | string | Current page URL |
| `userAgent` | string | Browser user agent |
| `viewport` | object | Browser viewport dimensions |
| `screen` | object | Screen dimensions |
| `timestamp` | string | ISO 8601 timestamp |
| `language` | string | Browser language |

## Integrations

### n8n Webhook

1. Create a new workflow in n8n
2. Add a **Webhook** node as trigger
3. Copy the webhook URL to `data-webhook`
4. Process the feedback (save to database, send to Slack, etc.)

### Make (Integromat)

1. Create a new scenario
2. Add a **Webhooks > Custom webhook** module
3. Copy the webhook URL to `data-webhook`

### Zapier

1. Create a new Zap
2. Choose **Webhooks by Zapier > Catch Hook** as trigger
3. Copy the webhook URL to `data-webhook`

### Custom Backend

```javascript
// Express.js example
app.post('/webhook/feedback', express.json({ limit: '2mb' }), async (req, res) => {
  const { app, title, description, screenshot, logs, url, timestamp } = req.body;

  // Save to database
  await db.feedback.create({
    app,
    title,
    description,
    screenshot,
    logs: JSON.stringify(logs),
    url,
    createdAt: new Date(timestamp)
  });

  res.json({ success: true });
});
```

## Accessibility

The widget follows WCAG 2.1 guidelines:

- **Keyboard Navigation** - Full keyboard support with Tab navigation
- **Focus Trap** - Focus stays within the dialog when open
- **ARIA Labels** - All interactive elements have proper labels
- **Screen Reader** - Live regions announce status changes
- **Escape Key** - Close the dialog with Escape
- **Focus Management** - Focus moves to textarea when opened

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+
- iOS Safari 11+
- Android Chrome 60+

**Note:** Internet Explorer is not supported.

## Security

- **Payload Limits** - Screenshots are automatically compressed to ~150KB, titles limited to 200 characters, descriptions limited to 5000 characters
- **No External Tracking** - No analytics or tracking scripts
- **CORS** - Ensure your webhook allows requests from your domain
- **Content Security Policy** - Add `cdn.jsdelivr.net` to your `script-src` if using CSP

### Recommended Server-Side Validation

```javascript
// Always validate on server
const MAX_MESSAGE = 5000;
const MAX_SCREENSHOT = 1000000; // 1MB

if (message.length > MAX_MESSAGE) {
  return res.status(400).json({ error: 'Message too long' });
}

if (screenshot && screenshot.length > MAX_SCREENSHOT) {
  return res.status(400).json({ error: 'Screenshot too large' });
}
```

## Customization

### CSS Custom Properties

The widget uses CSS custom properties that you can override:

```css
#fw-container {
  --fw-color: #your-color;
  --fw-radius: 12px;
  --fw-shadow: 0 10px 40px rgba(0,0,0,.15);
}
```

### Adding Languages

Currently supports `fr` and `en`. To add more languages, fork the repository and extend the `i18n` object in the source code.

## Development

### Build from Source

```bash
# Clone the repository
git clone https://github.com/mousquetech/feedback-widget.git
cd feedback-widget

# Minify (requires Node.js)
npx terser feedback-widget.js -c -m -o feedback-widget.min.js
```

### File Structure

```
feedback-widget/
├── feedback-widget.js      # Source code (readable)
├── feedback-widget.min.js  # Minified for production
├── demo.html               # Demo page
└── README.md               # This file
```

## Changelog

### v1.0.0

- Initial release
- Screenshot capture with html2canvas
- Console logs capture (last 30 seconds)
- ARIA accessibility support
- Focus trap implementation
- Payload size limits
- Responsive design
- Drag and drop positioning
- French and English translations

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Credits

- [html2canvas](https://html2canvas.hertzen.com/) - Screenshot capture library
- Built with love by [Mousquetech](https://github.com/mousquetech)

---

**Need help?** Open an issue on [GitHub](https://github.com/mousquetech/feedback-widget/issues)
