import http from 'k6/http';
import { check } from 'k6';
import { WebSocket } from 'k6/websockets';
import { setTimeout } from 'k6/timers';

export const options = {
  vus: 1,
  duration: '2m',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    ws_connecting: ['p(95)<1500'],
  },
};

// Environment parameters
const BASE_URL = __ENV.BASE_URL || 'https://example.com';
const WS_BASE_URL = BASE_URL.replace(/^http/, 'ws');
const AUTH_MANAGER = __ENV.AUTH_MANAGER || 'explicit'; // 'explicit' or 'implicit'
const PROVIDER = __ENV.PROVIDER || 'ldap';         // e.g. 'ldap', 'ad', 'anonymous'
const USERNAME = __ENV.USERNAME || 'balloon';
const PASSWORD = __ENV.PASSWORD || 'lollol';
const HOLD_DURATION_MS = parseInt(__ENV.HOLD_DURATION_MS || '45000', 10);




// ===========================================================================
// Pure JS DES implementation for the VNC challenge (RFB SecurityType 2)
// ===========================================================================
// ===========================================================================
// Complete DES tables + implementation for the VNC challenge (SecurityType 2)
// ===========================================================================
const PC1 = [
  57, 49, 41, 33, 25, 17, 9,  1,  58, 50, 42, 34, 26, 18,
  10, 2,  59, 51, 43, 35, 27, 19, 11, 3,  60, 52, 44, 36,
  63, 55, 47, 39, 31, 23, 15, 7,  62, 54, 46, 38, 30, 22,
  14, 6,  61, 53, 45, 37, 29, 21, 13, 5,  28, 20, 12, 4
];

const PC2 = [
  14, 17, 11, 24, 1,  5,  3,  28, 15, 6,  21, 10,
  23, 19, 12, 4,  26, 8,  16, 7,  27, 20, 13, 2,
  41, 52, 31, 37, 47, 55, 30, 40, 51, 45, 33, 48,
  44, 49, 39, 56, 34, 53, 46, 42, 50, 36, 29, 32
];

const SHIFTS = [
  1, 1, 2, 2, 2, 2, 2, 2,
  1, 2, 2, 2, 2, 2, 2, 1
];

const IP = [
  58, 50, 42, 34, 26, 18, 10, 2,  60, 52, 44, 36, 28, 20, 12, 4,
  62, 54, 46, 38, 30, 22, 14, 6,  64, 56, 48, 40, 32, 24, 16, 8,
  57, 49, 41, 33, 25, 17, 9,  1,  59, 51, 43, 35, 27, 19, 11, 3,
  61, 53, 45, 37, 29, 21, 13, 5,  63, 55, 47, 39, 31, 23, 15, 7
];

const FP = [
  40, 8,  48, 16, 56, 24, 64, 32, 39, 7,  47, 15, 55, 23, 63, 31,
  38, 6,  46, 14, 54, 22, 62, 30, 37, 5,  45, 13, 53, 21, 61, 29,
  36, 4,  44, 12, 52, 20, 60, 28, 35, 3,  43, 11, 51, 19, 59, 27,
  34, 2,  42, 10, 50, 18, 58, 26, 33, 1,  41, 9,  49, 17, 57, 25
];

const E = [
  32, 1,  2,  3,  4,  5,  4,  5,  6,  7,  8,  9,
  8,  9,  10, 11, 12, 13, 12, 13, 14, 15, 16, 17,
  16, 17, 18, 19, 20, 21, 20, 21, 22, 23, 24, 25,
  24, 25, 26, 27, 28, 29, 28, 29, 30, 31, 32, 1
];

const P = [
  16, 7,  20, 21, 29, 12, 28, 17,
  1,  15, 23, 26, 5,  18, 31, 10,
  2,  8,  24, 14, 32, 27, 3,  9,
  19, 13, 30, 6,  22, 11, 4,  25
];

const SBOX = [
  [[14,4,13,1,2,15,11,8,3,10,6,12,5,9,0,7],[0,15,7,4,14,2,13,1,10,6,12,11,9,5,3,8],[4,1,14,8,13,6,2,11,15,12,9,7,3,10,5,0],[15,12,8,2,4,9,1,7,5,11,3,14,10,0,6,13]],
  [[15,1,8,14,6,11,3,4,9,7,2,13,12,0,5,10],[3,13,4,7,15,2,8,14,12,0,1,10,6,9,11,5],[0,14,7,11,10,4,13,1,5,8,12,6,9,3,2,15],[13,8,10,1,3,15,4,2,11,6,7,12,0,5,14,9]],
  [[10,0,9,14,6,3,15,5,1,13,12,7,11,4,2,8],[13,7,0,9,3,4,6,10,2,8,5,14,12,11,15,1],[13,6,4,9,8,15,3,0,11,1,2,12,5,10,14,7],[1,10,13,0,6,9,8,7,4,15,14,3,11,5,2,12]],
  [[7,13,14,3,0,6,9,10,1,2,8,5,11,12,4,15],[13,8,11,5,6,15,0,3,4,7,2,12,1,10,14,9],[10,6,9,0,12,11,7,13,15,1,3,14,5,2,8,4],[3,15,0,6,10,1,13,8,9,4,5,11,12,7,2,14]],
  [[2,12,4,1,7,10,11,6,8,5,3,15,13,0,14,9],[14,11,2,12,4,7,13,1,5,0,15,10,3,9,8,6],[4,2,1,11,10,13,7,8,15,9,12,5,6,3,0,14],[11,8,12,7,1,14,2,13,6,15,0,9,10,4,5,3]],
  [[12,1,10,15,9,2,6,8,0,13,3,4,14,7,5,11],[10,15,4,2,7,12,9,5,6,1,13,14,0,11,3,8],[9,14,15,5,2,8,12,3,7,0,4,10,1,13,11,6],[4,3,2,12,9,5,15,10,11,14,1,7,6,0,8,13]],
  [[4,11,2,14,15,0,8,13,3,12,9,7,5,10,6,1],[13,0,11,7,4,9,1,10,14,3,5,12,2,15,8,6],[1,4,11,13,12,3,7,14,10,15,6,8,0,5,9,2],[6,11,13,8,1,4,10,7,9,5,0,15,14,2,3,12]],
  [[13,2,8,4,6,15,11,1,10,9,3,14,5,0,12,7],[1,15,13,8,10,3,7,4,12,5,6,11,0,14,9,2],[7,11,4,1,9,12,14,2,0,6,10,13,15,3,5,8],[2,1,14,7,4,10,8,13,15,12,9,0,3,5,6,11]]
];


function bytesToBits(bytes) {
  const bits = [];
  for (let i = 0; i < bytes.length; i++) {
    for (let b = 7; b >= 0; b--) bits.push((bytes[i] >> b) & 1);
  }
  return bits;
}

function bitsToBytes(bits) {
  const bytes = new Uint8Array(bits.length / 8);
  for (let i = 0; i < bytes.length; i++) {
    let val = 0;
    for (let b = 0; b < 8; b++) val = (val << 1) | bits[i * 8 + b];
    bytes[i] = val;
  }
  return bytes;
}

function permute(bits, table) {
  return table.map((pos) => bits[pos - 1]);
}

function generateSubkeys(vncPassword) {
  // VNC truncates/pads the password to 8 bytes and reverses the bits of each byte
  const keyBytes = new Uint8Array(8);
  for (let i = 0; i < 8; i++) {
    const c = i < vncPassword.length ? vncPassword.charCodeAt(i) : 0;
    let rev = 0;
    for (let b = 0; b < 8; b++) {
      if ((c >> b) & 1) rev |= 1 << (7 - b);
    }
    keyBytes[i] = rev;
  }

  const keyBits = permute(bytesToBits(keyBytes), PC1);
  let C = keyBits.slice(0, 28);
  let D = keyBits.slice(28, 56);
  const subkeys = [];

  for (let round = 0; round < 16; round++) {
    const s = SHIFTS[round];
    C = C.slice(s).concat(C.slice(0, s));
    D = D.slice(s).concat(D.slice(0, s));
    subkeys.push(permute(C.concat(D), PC2));
  }
  return subkeys;
}

function desEncryptBlock(block8Bytes, subkeys) {
  const bits = permute(bytesToBits(block8Bytes), IP);
  let L = bits.slice(0, 32);
  let R = bits.slice(32, 64);

  for (let round = 0; round < 16; round++) {
    const expandedR = permute(R, E);
    const xored = expandedR.map((bit, idx) => bit ^ subkeys[round][idx]);
    const sboxOut = [];
    for (let box = 0; box < 8; box++) {
      const chunk = xored.slice(box * 6, box * 6 + 6);
      const row = (chunk[0] << 1) | chunk[5];
      const col = (chunk[1] << 3) | (chunk[2] << 2) | (chunk[3] << 1) | chunk[4];
      const val = SBOX[box][row][col];
      for (let b = 3; b >= 0; b--) sboxOut.push((val >> b) & 1);
    }
    const fOut = permute(sboxOut, P);
    const nextR = L.map((bit, idx) => bit ^ fOut[idx]);
    L = R;
    R = nextR;
  }
  return bitsToBytes(permute(R.concat(L), FP));
}

function encryptVncChallenge(challengeBuffer, vncPassword) {
  const challenge = new Uint8Array(challengeBuffer);
  const subkeys = generateSubkeys(vncPassword);
  const response = new Uint8Array(16);
  response.set(desEncryptBlock(challenge.slice(0, 8), subkeys), 0);
  response.set(desEncryptBlock(challenge.slice(8, 16), subkeys), 8);
  return response.buffer;
}

// ===========================================================================
// RFB 3.8 message helpers
// ===========================================================================

function buildSetEncodings() {
  const encodings = [7, 1, 0, -26, 50];
  const buffer = new ArrayBuffer(4 + encodings.length * 4);
  const view = new DataView(buffer);
  view.setUint8(0, 2);
  view.setUint8(1, 0);
  view.setUint16(2, encodings.length, false);
  encodings.forEach((enc, i) => view.setInt32(4 + i * 4, enc, false));
  return buffer;
}

function buildFramebufferUpdateRequest(incremental, x, y, width, height) {
  const buffer = new ArrayBuffer(10);
  const view = new DataView(buffer);
  view.setUint8(0, 3);
  view.setUint8(1, incremental ? 1 : 0);
  view.setUint16(2, x, false);
  view.setUint16(4, y, false);
  view.setUint16(6, width, false);
  view.setUint16(8, height, false);
  return buffer;
}


export default function () {
  const jsonHeaders = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  // ---------------------------------------------------------------------------
  // 1. Authentication (/API/auth/auth) -> Retrieve the user JWT
  // ---------------------------------------------------------------------------
  const authPayload = JSON.stringify({
    manager: AUTH_MANAGER,
    provider: PROVIDER,
    userid: USERNAME,
    password: PASSWORD,
  });

  console.log( 'Preparing the authentication request...' );
  const authRes = http.post(`${BASE_URL}/API/auth/auth`, authPayload, {
    headers: jsonHeaders,
  });

  console.log( 'Authentication in progress...' );
  const authOk = check(authRes, {
    'Auth HTTP 200': (r) => r.status === 200,
    'User JWT present': (r) => Boolean(r.json('result.jwt_user_token')),
  });

  if (!authOk) {
    console.error(`[VU ${__VU}] Auth failed (${authRes.status}): ${authRes.body}`);
    return;
  }

  console.log( 'Retrieving the user JWT token...' );
  const userJwt = authRes.json('result.jwt_user_token');
  const authHeaders = {
    ...jsonHeaders,
    'ABCAuthorization': `Bearer ${userJwt}`,
  };

  // debug authentication headers
  // console.log( authHeaders );
  
  // ---------------------------------------------------------------------------
  // 2. Provisioning the desktop pod (/API/composer/launchdesktop)
  // ---------------------------------------------------------------------------
  const launchPayload = JSON.stringify({
    width: 1920,
    height: 1080
  });

  const launchRes = http.post(`${BASE_URL}/API/composer/launchdesktop`, launchPayload, {
    headers: authHeaders,
    timeout: '60s', // Generous timeout for Kubernetes pod creation
  });

  const launchOk = check(launchRes, {
    'LaunchDesktop HTTP 200': (r) => r.status === 200,
    'Desktop token present': (r) => Boolean(r.json('result.authorization')),
  });

  if (!launchOk) {
    console.error(`[VU ${__VU}] Launch desktop failed (${launchRes.status}): ${launchRes.body}`);
    return;
  }

  // In 4.x, the signed token for the router is returned in `result.authorization`
  const result = launchRes.json('result');
  const desktopJwt = launchRes.json('result.authorization');
  const vncPassword = result.vncpassword || result.password || '';
  const wsUrl = `${WS_BASE_URL}/websockify?jwt_token=${encodeURIComponent(desktopJwt)}`;

  console.log(`[VU ${__VU}] Pod ready. VNC password received: ${vncPassword ? 'YES (' + vncPassword.length + ' chars)' : 'NO (no-password mode)'}`);

/*
  // only if you want to probe the router with an HTTP GET before establishing the WebSocket connection
  const http_get = `${BASE_URL}/websockify?jwt_token=${encodeURIComponent(desktopJwt)}`;
  console.log( http_get );
  const probe = http.get(http_get, {
    headers: {
      'Connection': 'Upgrade',
      'Upgrade': 'websocket',
      'Sec-WebSocket-Version': '13',
      'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ=='
    },
  });
  console.log(`[DEBUG] HTTP status from the router on /websockify: ${probe.status} | Body: ${probe.body}`);
*/




  // 3. WebSocket connection and RFB 3.8 state machine
  const ws = new WebSocket(wsUrl, ['binary']);

  ws.binaryType = 'arraybuffer';

  // Handshake states: 'VERSION' -> 'SECURITY' -> 'SECURITY_RESULT' -> 'SERVER_INIT' -> 'STREAMING'
  let rfbState = 'VERSION';
  let fbWidth = 1920;
  let fbHeight = 1080;
  let receivedBytes = 0;

  ws.onopen = () => {
    console.log(`[VU ${__VU}] Socket opened, starting RFB handshake...`);

    setTimeout(() => {
      if (ws.readyState === WebSocket.OPEN) {
        console.log(`[VU ${__VU}] Session ended (${(receivedBytes / 1024).toFixed(1)} KB received).`);
        ws.close(1000, 'Session completed');
      }
    }, HOLD_DURATION_MS);
  };

ws.onmessage = (event) => {

  if (!(event.data instanceof ArrayBuffer)) return;

  const data = event.data;
  const view = new DataView(data);
  receivedBytes += data.byteLength;

  switch (rfbState) {
    case 'VERSION':
      if (data.byteLength === 12) {
        ws.send(data);
        rfbState = 'SECURITY';
      }
      break;
  
    case 'SECURITY':
      if (data.byteLength >= 2) {
        const numTypes = view.getUint8(0);
        if (numTypes === 0) {
          console.error(`[VU ${__VU}] The VNC server refused the connection.`);
          ws.close();
          return;
        }
        // Security types offered by the server (1 = None, 2 = VNC Auth)
        const types = [];
        for (let i = 1; i <= numTypes && i < data.byteLength; i++) {
          types.push(view.getUint8(i));
        }
        if (types.includes(2) && vncPassword) {
          // Selecting type 2 (VNC Authentication)
          ws.send(new Uint8Array([2]).buffer);
          rfbState = 'VNC_CHALLENGE';
        } 
        else if (types.includes(1)) {
          // Selecting type 1 (None)
          ws.send(new Uint8Array([1]).buffer);
          rfbState = 'SECURITY_RESULT';
        } 
        else {
          console.error(`[VU ${__VU}] Security types supported by VNC: [${types.join(', ')}], none compatible.`);
          ws.close();
        }
      }
      break;

    

    case 'VNC_CHALLENGE':
      // Received the 16-byte challenge -> DES encryption with vncPassword
      if (data.byteLength === 16) {
        const encryptedChallenge = encryptVncChallenge(data, vncPassword);
        ws.send(encryptedChallenge);
        rfbState = 'SECURITY_RESULT';
      }
      break;

    case 'SECURITY_RESULT':
      if (data.byteLength >= 4) {
        const status = view.getUint32(0, false);
        if (status === 0) {
          console.log(`[VU ${__VU}] VNC authentication succeeded!`);
          ws.send(new Uint8Array([1]).buffer); // ClientInit (shared = 1)
          rfbState = 'SERVER_INIT';
        } 
        else {
          console.error(`[VU ${__VU}] VNC authentication failed (code: ${status}). Check the vncpassword field.`);
          ws.close();
        }
      }
      break;

    case 'SERVER_INIT':
      if (data.byteLength >= 24) {
        fbWidth = view.getUint16(0, false);
        fbHeight = view.getUint16(2, false);
        console.log(`[VU ${__VU}] Desktop initialized (${fbWidth}x${fbHeight}). Starting video stream.`);
        ws.send(buildSetEncodings());
        ws.send(buildFramebufferUpdateRequest(false, 0, 0, fbWidth, fbHeight));
        rfbState = 'STREAMING';
      }
      break;

    case 'STREAMING':
      if (data.byteLength >= 1 && view.getUint8(0) === 0) {
        ws.send(buildFramebufferUpdateRequest(true, 0, 0, fbWidth, fbHeight));
      }
      break;
  }
};

ws.onerror = (err) => {
  console.error(`[VU ${__VU}] WebSocket error:`, err);
};

ws.onclose = (event) => {
  console.log(`[VU ${__VU}] WebSocket closed (code: ${event.code})`);
};

}



