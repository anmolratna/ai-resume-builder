# AI Resume Builder

**Overview**
- **Project**: An AI-powered resume builder that parses user profile data, analyzes resumes for ATS compatibility, and generates or converts resume content. The repository contains a Node.js backend and an Angular frontend.

**Features**
- **Parse & store profile data**: backend persists profile data in [backend/data/profile.json](backend/data/profile.json).
- **Resume analysis**: ATS-checker component in the frontend inspects resume content for compatibility.
- **Resume conversion & templates**: frontend includes templates and a converter component.

**Architecture**
- **Backend**: Node.js server (see [backend/server.js](backend/server.js)) with services in [backend/services](backend/services).
- **Frontend**: Angular app under [frontend/src](frontend/src) with UI components in [frontend/src/app/components](frontend/src/app/components).

**Quick Start**

Prerequisites:
- Node.js (18+ recommended)
- npm or yarn
- Angular CLI (optional, for local frontend development)

Run the backend:

```bash
cd backend
npm install
# start the server directly
node server.js
# or use any npm script provided in backend/package.json, e.g.:
npm start
```

Run the frontend (development):

```bash
cd frontend
npm install
# if Angular CLI is installed:
ng serve --open
# or use the project's start script (if defined):
npm start
```

Open the app at `http://localhost:4200` (default Angular dev server) and confirm the backend API is running on its configured port.

**Data & Models**
- Profile data: [backend/data/profile.json](backend/data/profile.json)
- Profile model: [backend/models/Profile.model.js](backend/models/Profile.model.js)

**Key files**
- Backend entry: [backend/server.js](backend/server.js)
- Backend package: [backend/package.json](backend/package.json)
- Services: [backend/services/geminiService.js](backend/services/geminiService.js), [backend/services/parserService.js](backend/services/parserService.js), [backend/services/pdfService.js](backend/services/pdfService.js), [backend/services/scraperService.js](backend/services/scraperService.js)
- Frontend main: [frontend/src/main.ts](frontend/src/main.ts)
- Frontend app config: [frontend/src/app/app.ts](frontend/src/app/app.ts)
- Components: [frontend/src/app/components](frontend/src/app/components)

**Development notes**
- Environment variables: check `server.js` and any configuration files for required env vars.
- If you update data models, restart the backend to pick up changes.

**Contributing**
- Open issues and PRs; run linting/tests if present before submitting.

**License**
- Add a license file if needed (e.g., `LICENSE`).
