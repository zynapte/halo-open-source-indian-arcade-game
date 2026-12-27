#!/usr/bin/env bash
# Load scripts/publish/.env (the single source of truth for store/publish settings) into the environment.
# Real environment variables win over the file, so CI can override. ${PUBLISH_DIR} expands to the
# folder holding the file. Lines are read as KEY=VALUE text and never executed.
#
#   source scripts/lib/publish-env.sh && load_publish_env scripts/publish/.env

load_publish_env() {
  local file="$1" dir line key val
  [ -f "$file" ] || return 0
  dir="$(cd "$(dirname "$file")" && pwd)"
  while IFS= read -r line || [ -n "$line" ]; do
    case "$line" in '' | '#'*) continue ;; esac
    key="${line%%=*}"
    val="${line#*=}"
    [[ "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || continue
    val="${val//\$\{PUBLISH_DIR\}/$dir}"
    val="${val%\"}"
    val="${val#\"}"
    [ -n "$val" ] || continue
    [ -z "$(printenv "$key")" ] && export "$key=$val"
  done <"$file"
  return 0
}

# Use the Firebase Android config kept in scripts/publish/firebase/ (HALO_FIREBASE_JSON overrides the path):
# copy it where Gradle looks for it (turns on Analytics, Crashlytics, Messaging) and fill the web settings the
# app needs for sign-in and Firestore when they are not already set. Does nothing when the file is missing.
use_firebase_config() {
  local json="${HALO_FIREBASE_JSON:-scripts/publish/firebase/google-services-halo.json}"
  [ -f "$json" ] || return 0
  cp "$json" src-tauri/gen/android/app/google-services.json
  local line key val
  while IFS='=' read -r key val; do
    [ -n "$val" ] && [ -z "$(printenv "$key")" ] && export "$key=$val"
  done < <(python3 - "$json" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
p, c = d["project_info"], d["client"][0]
print("VITE_FIREBASE_PROJECT_ID=" + p["project_id"])
print("VITE_FIREBASE_AUTH_DOMAIN=" + p["project_id"] + ".firebaseapp.com")
print("VITE_FIREBASE_STORAGE_BUCKET=" + p.get("storage_bucket", ""))
print("VITE_FIREBASE_MESSAGING_SENDER_ID=" + p["project_number"])
print("VITE_FIREBASE_APP_ID=" + c["client_info"]["mobilesdk_app_id"])
print("VITE_FIREBASE_API_KEY=" + c["api_key"][0]["current_key"])
web = [o["client_id"] for o in c.get("oauth_client", []) if o.get("client_type") == 3]
print("HALO_GOOGLE_WEB_CLIENT_ID=" + (web[0] if web else ""))
PY
  )
  return 0
}
