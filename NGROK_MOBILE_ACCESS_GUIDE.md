# Ngrok Mobile Access Guide

## Problem
When accessing the application through ngrok on mobile, the frontend can't reach the backend API because:
1. The Vite dev server proxy only works for local access
2. Mobile devices can't access `localhost:3000` on your computer

## Solution: Two Ngrok Tunnels

You need to run TWO ngrok tunnels - one for frontend and one for backend.

### Step 1: Start Backend Ngrok Tunnel

Open a new terminal and run:
```bash
ngrok http 3000
```

This will give you a URL like: `https://xxxx-xxx-xxx-xxx.ngrok-free.app`

**Copy this backend ngrok URL!**

### Step 2: Update Frontend Environment

Edit `msme-smart-logistics/frontend/.env` and set:
```
VITE_API_URL=https://YOUR-BACKEND-NGROK-URL/api
```

Replace `YOUR-BACKEND-NGROK-URL` with the URL from Step 1.

### Step 3: Add Backend Ngrok URL to CORS

Edit `msme-smart-logistics/backend/api-server/src/app.ts` and add your backend ngrok URL to the allowed origins:

```typescript
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'https://9891-103-177-237-130.ngrok-free.app', // Frontend ngrok
  'https://YOUR-BACKEND-NGROK-URL', // Backend ngrok - ADD THIS
  process.env.CORS_ORIGIN
].filter(Boolean);
```

### Step 4: Rebuild and Restart

```bash
# Rebuild backend
cd msme-smart-logistics/backend/api-server
npm run build

# Restart both servers (they should already be running)
```

### Step 5: Restart Frontend

Stop and restart the frontend dev server to pick up the new environment variable.

### Step 6: Access from Mobile

Now you can access the frontend ngrok URL from your mobile device:
```
https://9891-103-177-237-130.ngrok-free.app
```

The frontend will make API calls to the backend ngrok URL, which will work from mobile.

## Alternative: Simpler Single Ngrok Solution

If you don't want to manage two ngrok tunnels, you can:

1. Keep the frontend using relative URLs (`/api`)
2. Set up ngrok to forward BOTH frontend and backend on the same tunnel
3. Use ngrok's path-based routing or run a reverse proxy

However, the two-tunnel approach above is simpler for development.

## Current Configuration

- Frontend Ngrok: `https://9891-103-177-237-130.ngrok-free.app`
- Backend: Needs ngrok tunnel on port 3000
- Frontend .env: Currently set to `/api` (needs backend ngrok URL)

## Testing

After setup, test the login from mobile:
1. Open frontend ngrok URL on mobile
2. Try logging in with: `maheenmeshram.skill02@gmail.com` / your password
3. Check browser console for any API errors
