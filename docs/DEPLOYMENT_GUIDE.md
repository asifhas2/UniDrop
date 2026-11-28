# UniDrop Deployment Guide: Vercel (Frontend) & Render (Backend)

This guide walks you through deploying **UniDrop** with the **frontend hosted on Vercel** and the **backend hosted on Render**.

---

## 🔍 Why Deployment Previously Failed & What Was Fixed

1. **Missing `build` script on Server**: When setting Render's Root Directory to `server`, Render automatically runs `npm run build`. Previously, `server/package.json` had no `build` script, causing immediate build termination (`npm ERR! Missing script: "build"`).  
   *Fixed:* Added `"build": "node -e \"console.log('UniDrop server ready')\""` in `server/package.json`.
2. **Postinstall conflict on Render**: Root `package.json` had `"postinstall": "npm --prefix client run build"`, which triggered unnecessary and memory-heavy frontend builds during backend installation on Render free tier.  
   *Fixed:* Removed postinstall and streamlined root build commands.
3. **CORS & WebSocket Rejection for Vercel**: The backend previously did not recognize `.vercel.app` domains, causing browsers to block API calls and Socket.IO handshakes with CORS errors.  
   *Fixed:* Added automatic whitelist support for all `*.vercel.app` and `*.onrender.com` domains, plus support for comma-separated `CLIENT_URL` entries.
4. **Hardcoded API & Socket.IO Endpoints**: The client was calling `/api` and connecting to `window.location` for WebSockets. When deployed to Vercel, requests were sent to Vercel (which has no backend server) instead of Render.  
   *Fixed:* `client/src/services/api.js` and `client/src/services/socket.js` now dynamically connect to `VITE_API_URL`.
5. **SPA 404 Routing on Vercel**: Direct navigation or refreshing `/join`, `/transfer`, or `/admin` produced 404 errors.  
   *Fixed:* Added `vercel.json` rewrite configuration for seamless client-side routing.
6. **Server Host Binding**: Render requires web servers to bind to `0.0.0.0`.  
   *Fixed:* `server/src/server.js` now explicitly listens on `0.0.0.0`.

---

## 📋 Step-by-Step Deployment Walkthrough

### Part 1: MongoDB Atlas Preparation (Crucial ⚠️)

Render servers run on dynamic cloud IPs. If your MongoDB Atlas cluster only allows your home computer's IP, Render will be blocked and the server will crash on startup.

1. Open [MongoDB Atlas](https://cloud.mongodb.com/).
2. In the left navigation, go to **Security** -> **Network Access**.
3. Check your IP Access List:
   - If `0.0.0.0/0` is not listed, click **+ Add IP Address**.
   - Select **Allow Access from Anywhere** (`0.0.0.0/0`).
   - Click **Confirm**.
4. In **Security** -> **Database Access**, verify your database user credentials (username and password).

---

### Part 2: Deploy Backend to Render

1. Log in to your [Render Dashboard](https://dashboard.render.com/).
2. Click **New +** -> **Web Service**.
3. Select **Build and deploy from a Git repository** and connect your `UniDrop` GitHub repository.
4. Configure the Web Service settings:
   - **Name**: `unidrop-backend` (or any name you choose)
   - **Region**: Oregon (US West) or Frankfurt (choose whichever is closer to you)
   - **Branch**: `main`
   - **Root Directory**: `server`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`
5. Scroll down to **Environment Variables** and add the following keys:
   | Key | Value | Notes |
   | :--- | :--- | :--- |
   | `NODE_ENV` | `production` | Enables production mode |
   | `MONGODB_URI` | `mongodb+srv://<user>:<password>@cluster0.mongodb.net/unidrop?retryWrites=true&w=majority` | Your MongoDB Atlas connection string |
   | `SESSION_SECRET` | *(Generate a 32+ character random string)* | Cryptographic session salt |
   | `ADMIN_JWT_SECRET` | *(Generate a 32+ character random string)* | JWT signing secret |
   | `ADMIN_JWT_EXPIRES_IN` | `8h` | Admin token validity |
   | `CLIENT_URL` | `https://your-unidrop-app.vercel.app` | *Can be filled after Vercel deployment* |
   | `DEFAULT_ADMIN_USERNAME`| `admin` | Default admin username |
   | `DEFAULT_ADMIN_PASSWORD`| `UniDropAdmin2026!` | Default admin password |
   | `FILE_MAX_SIZE_BYTES` | `104857600` | 100MB cap |
   | `RATE_LIMIT_MAX_REQUESTS`| `500` | Request rate cap |

6. Click **Deploy Web Service**.
7. Once deployed, Render will display your backend URL at the top (e.g., `https://unidrop-backend.onrender.com`).
   - Test it by opening `https://unidrop-backend.onrender.com/api/health` in your browser. You should see `{"status":"healthy","services":{"database":"connected"}}`.

---

### Part 3: Deploy Frontend to Vercel

1. Log in to [Vercel](https://vercel.com/).
2. Click **Add New...** -> **Project**.
3. Import your `UniDrop` repository.
4. In the configuration screen:
   - **Project Name**: `unidrop` (or your preferred name)
   - **Framework Preset**: `Vite`
   - **Root Directory**: Click **Edit** and choose `client`
   - **Build and Output Settings**: Default (`npm run build`, output: `dist`)
5. Open **Environment Variables** and add:
   | Key | Value |
   | :--- | :--- |
   | `VITE_API_URL` | `https://unidrop-backend.onrender.com` *(Your Render backend URL without trailing slash)* |

6. Click **Deploy**.
7. In ~1 minute, Vercel will complete the build and assign your domain (e.g., `https://unidrop-xxx.vercel.app`).

---

### Part 4: Final Linkage

1. Copy your Vercel deployment URL (e.g., `https://unidrop-xxx.vercel.app`).
2. Go back to your [Render Dashboard](https://dashboard.render.com/) -> Select your `unidrop-backend` service -> **Environment**.
3. Set or update `CLIENT_URL` to your Vercel URL:
   ```
   CLIENT_URL=https://unidrop-xxx.vercel.app
   ```
4. Click **Save Changes**. Render will automatically restart with the updated configuration.

---

## 🚀 Verification Checklist
- [ ] Open Vercel URL -> Landing page loads with dark academic styling.
- [ ] Open `/lab` -> Session generates, QR code displays.
- [ ] Scan QR on mobile phone -> Mobile phone pairs cleanly over Socket.IO and WebRTC.
- [ ] Open `/admin/login` -> Authenticates with default admin credentials (`admin` / `UniDropAdmin2026!`).
- [ ] File transfer completes both via direct WebRTC DataChannel and fallback server relay.
