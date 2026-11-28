import os from 'os';

/**
 * Get the local IPv4 address of this machine on the active LAN / Wi-Fi network
 */
export const getLocalNetworkIp = () => {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      // Skip over non-IPv4 and internal (i.e. 127.0.0.1) addresses
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return 'localhost';
};

/**
 * Validate incoming CORS and WebSocket origin against local development patterns
 * and production deployment hosts (Vercel, Render, custom domains).
 */
export const isOriginAllowed = (origin, configuredClientUrl = '', env = 'development') => {
  if (!origin) return true;

  const cleanOrigin = origin.trim().replace(/\/+$/, '');

  // Local development LAN / loopback checks
  if (env === 'development') {
    if (
      cleanOrigin.includes('localhost') ||
      cleanOrigin.includes('127.0.0.1') ||
      cleanOrigin.includes('192.168.') ||
      cleanOrigin.startsWith('http://10.') ||
      cleanOrigin.startsWith('http://172.')
    ) {
      return true;
    }
  }

  // Parse comma-separated or single CLIENT_URL values
  const allowedList = configuredClientUrl
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (allowedList.includes(cleanOrigin)) {
    return true;
  }

  // Automatic platform support for cloud hosting (Vercel & Render)
  if (
    cleanOrigin.endsWith('.vercel.app') ||
    cleanOrigin.endsWith('.onrender.com') ||
    cleanOrigin.includes('localhost') ||
    cleanOrigin.includes('127.0.0.1')
  ) {
    return true;
  }

  return false;
};
