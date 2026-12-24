# abcdesktop-ws-test.js — Install k6 and run the test on Ubuntu

This document explains how to install [k6](https://grafana.com/docs/k6/latest/) on Ubuntu and run the `abcdesktop-ws-test.js` script. The script performs the following steps:

1. Authenticates with the ABCDesktop API (`/API/auth/auth`).
2. Provisions a desktop (`/API/composer/launchdesktop`).
3. Opens a WebSocket on `/websockify` and performs the RFB 3.8 handshake, with VNC authentication (SecurityType 2) when a VNC password is provided.
4. Keeps the session open for `HOLD_DURATION_MS`.

## Prerequisites

- **Operating system**: Ubuntu 24.04 (tested with Ubuntu 24.04.5 LTS, x86_64). The apt procedure also works on other recent versions of Ubuntu and Debian.
- **k6**: v1.x (validated version: v1.8.3).
- **System dependencies**: `curl`, `gnupg`, and `ca-certificates`. If any are missing:

  ```bash
  sudo apt-get update
  sudo apt-get install -y curl gnupg ca-certificates
  ```

- **No Node.js or npm dependencies**: the script only uses modules built into k6 (`k6`, `k6/http`, `k6/websockets`, `k6/timers`).
- **Network**: HTTP(S) and WS(S) access to the target ABCDesktop server.

## 1. Install k6

### 1.1 Check whether k6 is already installed

```bash
command -v k6 && k6 version
```

If k6 is already installed, go to section 2.

### 1.2 Install from the official apt repository (recommended)

Official Grafana commands:

```bash
curl -fsSL https://dl.k6.io/key.gpg | sudo gpg --dearmor -o /usr/share/keyrings/k6-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

### 1.3 Verify the installation

```bash
k6 version
```

The output should look like `k6 v1.8.3 (...)` (or a later v1.x version).

## 2. Verify the script

Place `abcdesktop-ws-test.js` in a directory of your choice, then validate it:

```bash
k6 inspect abcdesktop-ws-test.js
```

The command displays the test options (`"vus": 1`, `"duration": "2m0s"`, thresholds) without contacting the server. Any syntax errors will be reported here.

## 3. Configure the test

The script reads its configuration from environment variables (`__ENV`):

| Variable | Default value in the script | Description |
|---|---|---|
| `BASE_URL` | `https://example.com` | ABCDesktop base URL, for example `https://abcdesktop.example.org` or `http://localhost:30443`. The script converts it to `ws://` or `wss://` for the WebSocket. **Required.** |
| `AUTH_MANAGER` | `explicit` | Authentication manager: `explicit` or `implicit`. |
| `PROVIDER` | `ldap` | Identity provider, depending on the server configuration (for example, `ldap`, `ad`, `anonymous`). |
| `USERNAME` | `balloon` | Test user name. |
| `PASSWORD` | demo value | Test user password. |
| `HOLD_DURATION_MS` | `45000` | How long, in milliseconds, to keep the WebSocket session open. |

The test runs for 2 minutes (`duration: '2m'`). Keep `HOLD_DURATION_MS` below `120000`.

You do not need to configure the VNC password: the script reads it from the API response (`vncpassword` or `password`).

## 4. Run the test

The `run.sh` file in this directory contains credentials in plain text: remove them before sharing or committing the file.

```bash
k6 run \
  -e BASE_URL="http://localhost:30443" \
  -e AUTH_MANAGER="explicit" \
  -e PROVIDER="planet" \
  -e USERNAME="Hermes Conrad" \
  -e PASSWORD="hermes" \
  -e HOLD_DURATION_MS="60000" \
  abcdesktop-ws-test.js
```


If the server uses an untrusted TLS certificate (for example, a self-signed certificate), add `--insecure-skip-tls-verify`. Use this only in test environments.


```

         /\      Grafana   /‾‾/  
    /\  /  \     |\  __   /  /   
   /  \/    \    | |/ /  /   ‾‾\ 
  /          \   |   (  |  (‾)  |
 / __________ \  |_|\_\  \_____/ 


     execution: local
        script: abcdesktop-ws-test.js
        output: -

     scenarios: (100.00%) 1 scenario, 1 max VUs, 2m30s max duration (incl. graceful stop):
              * default: 1 looping VUs for 2m0s (gracefulStop: 30s)

INFO[0000] Preparing the authentication request...       source=console
INFO[0000] Authentication in progress...                 source=console
INFO[0000] Retrieving the user JWT token...              source=console
INFO[0007] [VU 1] Pod ready. VNC password received: YES (15 chars)  source=console
INFO[0007] [VU 1] Socket opened, starting RFB handshake...  source=console
INFO[0007] [VU 1] VNC authentication succeeded!          source=console
INFO[0007] [VU 1] Desktop initialized (1024x768). Starting video stream.  source=console
WARN[0150] No script iterations fully finished, consider making the test duration longer 


  █ THRESHOLDS 

    http_req_failed
    ✓ 'rate<0.01' rate=0.00%

    ws_connecting
    ✓ 'p(95)<1500' p(95)=7.36ms


  █ TOTAL RESULTS 

    checks_total.......: 4       0.026666/s
    checks_succeeded...: 100.00% 4 out of 4
    checks_failed......: 0.00%   0 out of 4

    ✓ Auth HTTP 200
    ✓ User JWT present
    ✓ LaunchDesktop HTTP 200
    ✓ Desktop token present

    HTTP
    http_req_duration..............: avg=3.88s  min=157.86ms med=3.88s  max=7.61s  p(90)=6.86s  p(95)=7.24s 
      { expected_response:true }...: avg=3.88s  min=157.86ms med=3.88s  max=7.61s  p(90)=6.86s  p(95)=7.24s 
    http_req_failed................: 0.00%  0 out of 2
    http_reqs......................: 2      0.013333/s

    EXECUTION
    vus............................: 1      min=1      max=1
    vus_max........................: 1      min=1      max=1

    NETWORK
    data_received..................: 1.5 MB 9.9 kB/s
    data_sent......................: 12 kB  77 B/s

    WEBSOCKET
    ws_connecting..................: avg=7.36ms min=7.36ms   med=7.36ms max=7.36ms p(90)=7.36ms p(95)=7.36ms
    ws_msgs_received...............: 582    3.879946/s
    ws_msgs_sent...................: 571    3.806614/s
    ws_sessions....................: 1      0.006667/s




running (2m30.0s), 0/1 VUs, 0 complete and 1 interrupted iterations
default ✓ [======================================] 1 VUs  2m0s
```


## 5. Read the results

Console messages are prefixed with `[VU 1]`. A successful test displays, among other messages, the following in order:

- `Preparing the authentication request...` then `Retrieving the user JWT token...`
- `Pod ready. VNC password received: YES (<n> chars)` or `NO (no-password mode)`
- `Socket opened, starting RFB handshake...`
- `VNC authentication succeeded!`
- `Desktop initialized (<width>x<height>). Starting video stream.`
- `Session ended (<n> KB received).`
- `WebSocket closed (code: 1000)`

The test thresholds are:

- `http_req_failed` < 1%;
- `ws_connecting` p(95) < 1500 ms.

Exit codes: `0` if the thresholds are met, `99` if a threshold is exceeded (k6 indicates this in the summary).

Check that the socket on tcp port `6081` is `ESTABLISHED`

Replace `hermes-c4e0a` by the name of your hermes pod.

```
kubectl  exec -it hermes-c4e0a  -n abcdesktop -- /composer/connectcount.sh
Defaulted container "x-graphical" out of: x-graphical, c-printer, s-sound, f-filer, i-init (init)
1
```

You can also check by running the `netstat` command line inside the hermes's pod.

```
kubectl  exec -it hermes-c4e0a  -n abcdesktop -- netstat -n -t
Defaulted container "x-graphical" out of: x-graphical, c-printer, s-sound, f-filer, i-init (init)
Active Internet connections (w/o servers)
Proto Recv-Q Send-Q Local Address           Foreign Address         State      
tcp        0      0 10.0.0.151:6081         10.0.0.12:42136         ESTABLISHED
```


## 6. Troubleshooting

| Symptom | Likely cause and action |
|---|---|
| `k6: command not found` | Incomplete installation: repeat the steps in section 1, then check `echo $PATH`. |
| `Auth failed (0)` and `connection refused` | `BASE_URL` is unreachable. Test it with `curl -v "$BASE_URL"`, then check the port and firewall. |
| `Auth failed (4xx)` | Incorrect credentials, `PROVIDER`, or `AUTH_MANAGER`. |
| `x509: certificate signed by unknown authority` | Untrusted certificate. Add the CA to the system, or use `--insecure-skip-tls-verify` (for testing only). |
| `Launch desktop failed` | The pod was not created. Check the server-side logs (maximum wait: 60 s). |
| `The VNC server refused the connection.` | The VNC server refused the connection. |
| `Security types supported by VNC: [...], none compatible.` | The server requires VNC authentication, but the API did not return a password. |
| `VNC authentication failed (code: 1)` | Incorrect VNC password: check the field returned by `launchdesktop`. |
| `WebSocket error:` | The WebSocket (`ws://` or `wss://`) is unreachable, or a proxy is not forwarding the upgrade request. |
| Thousands of iterations in a few seconds | The script does not pause after a failure. If the server is unreachable, it will loop through iterations continuously. Stop the test with `Ctrl+C` and fix the configuration. |

## 7. Update k6

```bash
sudo apt-get update
sudo apt-get install k6
```

## References

- [Install k6](https://grafana.com/docs/k6/latest/set-up/install-k6/)
- [`k6/websockets` module](https://grafana.com/docs/k6/latest/javascript-api/k6-websockets/)
- [`k6/timers` module](https://grafana.com/docs/k6/latest/javascript-api/k6-timers/)
