# AccessFlow — Render-ready Expo Web App

Includes onboarding, register/login, local demo session, role-specific dashboards and logout.

## Render Static Site settings
- Branch: `main`
- Root Directory: `onboarding_auth_rbac_app` if repository contains the outer folder; otherwise leave blank
- Build Command: `npm install && npx expo export --platform web`
- Publish Directory: `dist`

## Run locally
Install Node.js LTS and open the project folder in VS Code terminal:
```bash
npm install
npx expo start
```
For web export: `npm run build:web`

## Security warning
This is a demo starter that stores demo passwords locally. Do not use real passwords or sensitive data. Production authentication and role checks must use a secure backend. Public signup creates only the standard user role.
