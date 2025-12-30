# N8N Workflow: Feedback Widget → Linear Issue

This document explains how to configure an n8n workflow to automatically create Linear issues from the feedback widget.

## Architecture

```
Widget → n8n Webhook → [S3 Upload (optional)] → Linear Create Issue
```

## Workflow Overview

The repository includes a ready-to-import workflow in `n8n-workflows/feedback-to-linear.json` that uses AI to analyze feedback and create properly formatted Linear issues.

### Quick Start

1. Import `n8n-workflows/feedback-to-linear.json` into your n8n instance
2. Configure the **Configuration** node with your Linear IDs
3. Set up your credentials (Gemini API, Linear OAuth2)
4. Activate the workflow

## Manual Setup

### 1. Webhook Trigger

**Node: Webhook**
- Method: POST
- Path: `/webhook/feedback`
- Authentication: None (or Basic Auth as needed)

Expected payload structure:
```json
{
  "app": "MyApp",
  "projectId": "optional-linear-project-uuid",
  "title": "Button doesn't work",
  "description": "Detailed problem description...",
  "screenshot": "data:image/jpeg;base64,...",
  "logs": [
    {
      "time": "2025-01-15T10:30:00Z",
      "level": "error",
      "message": "TypeError: Cannot read property..."
    }
  ],
  "url": "https://example.com/page",
  "userAgent": "Mozilla/5.0 ...",
  "viewport": { "width": 1920, "height": 1080 },
  "screen": { "width": 2560, "height": 1440 },
  "timestamp": "2025-01-15T10:30:15Z",
  "language": "en-US"
}
```

### 2. (Optional) S3 Presign URL Generator

If you want to upload screenshots to S3:

**Node: AWS S3 - Generate Presigned URL**
- Operation: Generate Presigned URL
- Method: PUT
- Bucket Name: `your-bucket-name`
- File Key: `feedback-screenshots/{{ $json.filename }}`
- Expiration: 3600 (1 hour)

**Expected response for the widget:**
```json
{
  "url": "https://s3.amazonaws.com/presigned-url...",
  "key": "feedback-screenshots/feedback-1234567890.jpg"
}
```

### 3. Format Description for Linear

**Node: Code (JavaScript)**

```javascript
const data = $input.first().json;

// Format description with all information
let description = `${data.description}\n\n`;

// Add contextual information
description += `## Context\n`;
description += `- **URL**: ${data.url}\n`;
description += `- **App**: ${data.app}\n`;
description += `- **Timestamp**: ${data.timestamp}\n`;
description += `- **User Agent**: ${data.userAgent}\n`;
description += `- **Viewport**: ${data.viewport.width}x${data.viewport.height}\n`;
description += `- **Screen**: ${data.screen.width}x${data.screen.height}\n`;
description += `- **Language**: ${data.language}\n\n`;

// Add screenshot if available
if (data.screenshot) {
  description += `## Screenshot\n`;
  if (data.screenshot.startsWith('http')) {
    description += `![Screenshot](${data.screenshot})\n\n`;
  } else {
    // Embed base64 directly - Linear will process it
    description += `![Screenshot](${data.screenshot})\n\n`;
  }
}

// Add console logs
if (data.logs && data.logs.length > 0) {
  description += `## Console Logs (last ${data.logs.length} entries)\n\n`;
  description += '```\n';
  data.logs.forEach(log => {
    description += `[${log.time}] ${log.level.toUpperCase()}: ${log.message}\n`;
  });
  description += '```\n';
}

return {
  title: data.title,
  description: description,
  screenshot: data.screenshot,
  projectId: data.projectId,
  url: data.url,
  app: data.app
};
```

### 4. Create Linear Issue

**Node: Linear - Create Issue**

Configuration:
- **Team**: Select your Linear team
- **Title**: `{{ $json.title }}`
- **Description**: `{{ $json.description }}`
- **Labels**: Add a "feedback" or "bug" label
- **Priority**: Default "Normal" (3)
- **State**: "Backlog" or "Todo"

Additional options:
- **Project**: Use `{{ $json.projectId }}` to assign to a specific project
- **Links**: Add the page URL `{{ $json.url }}`

### 5. (Optional) Send Confirmation

**Node: HTTP Request** (optional)
If you want to confirm creation to the widget or send a notification.

## Widget Configuration

### With S3

```html
<script
  src="./feedback-widget.js"
  data-webhook="https://your-n8n.com/webhook/feedback"
  data-s3-presign-url="https://your-n8n.com/webhook/s3-presign"
  data-app="MyApp"
  data-project-id="your-linear-project-uuid"
  data-color="#10b981"
  data-position="bottom-right"
  data-mode="floating"
  data-lang="en"
></script>
```

### Without S3 (dataURL in payload)

```html
<script
  src="./feedback-widget.js"
  data-webhook="https://your-n8n.com/webhook/feedback"
  data-app="MyApp"
  data-project-id="your-linear-project-uuid"
  data-color="#10b981"
  data-position="bottom-right"
  data-mode="floating"
  data-lang="en"
></script>
```

## Widget Parameters

| Parameter | Description | Required | Example |
|-----------|-------------|----------|---------|
| `data-webhook` | n8n webhook URL | Yes | `https://your-n8n.com/webhook/feedback` |
| `data-s3-presign-url` | URL to get S3 presigned URLs | No | `https://your-n8n.com/webhook/s3-presign` |
| `data-app` | Application name | No | `MyApp` |
| `data-project-id` | Linear project UUID | No | `abc-123-def-456` |
| `data-color` | Widget color | No | `#10b981` |
| `data-position` | Widget position | No | `bottom-right`, `bottom-left`, `top-right`, `top-left` |
| `data-mode` | Display mode | No | `floating`, `tab` |
| `data-lang` | Language | No | `en`, `fr` |

## Possible Enhancements

1. **Automatic Issue Type Detection**
   - Use AI to automatically classify (bug, feature request, question)
   - Automatically assign appropriate labels

2. **Smart Routing**
   - Create rules to assign to different teams based on context
   - Use `data-project-id` to route to the correct Linear project

3. **Deduplication**
   - Check if a similar issue already exists
   - Add a comment instead of creating a duplicate

4. **Notifications**
   - Send a Slack/Discord notification when an issue is created
   - Notify the user by email about the issue creation

5. **Analytics**
   - Store metrics in a database
   - Create dashboards to analyze feedback

## Security Recommendations

- Use HTTPS for all endpoints
- Add authentication to the n8n webhook
- Limit payload size (max 5MB recommended)
- Validate S3 presigned URLs
- Add rate limiting
- Sanitize inputs before creating issues
- Never expose API keys or credentials in client-side code

## Support

For questions or issues:
- GitHub Issues: [your repository URL]
- Linear Documentation: https://linear.app/docs
- n8n Documentation: https://docs.n8n.io
