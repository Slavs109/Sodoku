#!/usr/bin/env bash
# No downloads, no paid services, never use an Arcade signing key.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"
: "${ANDROID_SDK_ROOT:?Set Android SDK directory}" "${ECJ_JAR:?Set verified Eclipse compiler jar}" "${PREVIEW_KEY_DIR:?Set private dedicated preview key directory}"
bt="$ANDROID_SDK_ROOT/build-tools/36.1.0"
jar="$ANDROID_SDK_ROOT/platforms/android-36/android.jar"
out="$root/out"
mkdir -p "$out/classes" "$out/dex"
# Read package and version from explicit subproject Gradle metadata.
package=$(sed -n "s/.*applicationId = '\([^']*\)'.*/\1/p" app/build.gradle)
code=$(sed -n 's/.*versionCode = \([0-9]*\).*/\1/p' app/build.gradle)
version=$(sed -n "s/.*versionName = '\([^']*\)'.*/\1/p" app/build.gradle)
[[ "$package" == com.slavs109.premiumsudoku ]]
sed "s/<manifest xmlns:android=/<manifest package=\"$package\" xmlns:android=/" app/src/main/AndroidManifest.xml > "$out/AndroidManifest.xml"
"$bt/aapt2" compile --dir app/src/main/res -o "$out/resources.zip"
"$bt/aapt2" link --manifest "$out/AndroidManifest.xml" --min-sdk-version 24 --target-sdk-version 35 --version-code "$code" --version-name "$version" -I "$jar" -A app/src/main/assets -o "$out/base.apk" "$out/resources.zip"
java -jar "$ECJ_JAR" -8 -proc:none -encoding UTF-8 -classpath "$jar" -d "$out/classes" $(find app/src/main/java -name '*.java')
mapfile -t classes < <(find "$out/classes" -type f -name '*.class')
"$bt/d8" --lib "$jar" --min-api 24 --output "$out/dex" "${classes[@]}"
(cd "$out/dex"; zip -q "$out/base.apk" classes.dex)
"$bt/zipalign" -f -P 16 4 "$out/base.apk" "$out/aligned.apk"
# Caller must provision a dedicated private preview key. No credential values in arguments/logs.
[[ -f "$PREVIEW_KEY_DIR/preview.p12" && -f "$PREVIEW_KEY_DIR/pass" ]]
apk="$out/premium-sudoku-${version}-${code}-preview.apk"
"$bt/apksigner" sign --ks "$PREVIEW_KEY_DIR/preview.p12" --ks-key-alias sudoku-preview --ks-pass "file:$PREVIEW_KEY_DIR/pass" --out "$apk" "$out/aligned.apk"
"$bt/apksigner" verify --verbose --print-certs "$apk" > "$out/signature.txt"
"$bt/aapt" dump badging "$apk" > "$out/badging.txt"
"$bt/aapt" dump permissions "$apk" > "$out/permissions.txt"
unzip -t "$apk" > "$out/zip-integrity.txt"
"$bt/zipalign" -c -P 16 4 "$apk"
sha256sum "$apk" > "$out/apk.sha256"
cat "$out/signature.txt" "$out/permissions.txt" "$out/apk.sha256"
