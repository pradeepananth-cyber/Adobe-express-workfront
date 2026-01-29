# Workfront Campaign Uploader — Adobe Express Add-on

An Adobe Express add-on that exports the current document and uploads it to an Adobe Workfront project (campaign).

## How It Works

1. **Connect** — Enter your Workfront domain and API access token. The add-on verifies the connection.
2. **Configure** — Provide the Workfront Project/Campaign ID, a file name, and choose an export format (PDF, PNG, or JPEG).
3. **Save** — The add-on exports the current Adobe Express document and uploads it to Workfront as a document attached to the specified project.

## Project Structure

```
src/
  index.html            UI panel loaded inside Adobe Express
  index.js              Main entry point — connects UI events to SDK and API calls
  styles.css            Panel styling
  export-document.js    Exports the current Express document via the Add-on UI SDK
  workfront-client.js   Workfront REST API client (upload + document creation)
manifest.json           Adobe Express add-on manifest
```

## Prerequisites

- Node.js 18+ and npm
- An Adobe Express account
- An Adobe Workfront account with API access (personal API key or OAuth token)

## Local Development

```bash
# Load the add-on in Adobe Express via the Add-on Developer Tools.
# Point the tool at the src/ directory or start a local HTTPS server:
npm start
```

The add-on panel will be available at `https://localhost:5241`.

## Workfront Setup

1. Obtain an API access token from your Workfront instance:
   - Go to **Setup → System → OAuth2 Applications** (or use a personal API key under your user profile).
2. Find the **Project ID** for the campaign you want to upload to:
   - Open the project in Workfront and copy the ID from the URL or the project detail panel.

## API Details

The add-on uses the Workfront REST API v17.0 two-step upload process:

1. `POST /attask/api/v17.0/upload` — uploads the file binary and returns a temporary handle.
2. `POST /attask/api/v17.0/document` — creates a Document object attached to the project using that handle.

Documents are attached with `docObjCode: "PROJ"` since Workfront campaigns are managed as projects.
