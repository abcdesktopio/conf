k6 run \
  -e BASE_URL="http://localhost:30443" \
  -e AUTH_MANAGER="explicit" \
  -e PROVIDER="planet" \
  -e USERNAME="Hermes Conrad" \
  -e PASSWORD="hermes" \
  -e HOLD_DURATION_MS="60000" \
  abcdesktop-ws-test.js
