#!/bin/sh
# Builds the Android app from the web game. Needs aapt2 (pip install aapt2) and, from Ubuntu:
#   apt install default-jdk apksigner zipalign zip unzip dalvik-exchange libandroid-23-java
# Usage: KEY=upload.jks PASS=password sh android/build.sh <output folder> [versionCode] [versionName]
set -e
here=$(cd "$(dirname "$0")" && pwd); root=$(dirname "$here"); out=$(mkdir -p "$1" && cd "$1" && pwd); code=${2:-1}; name=${3:-1.0.0}
sdk=/usr/lib/android-sdk/platforms/android-23/android.jar; aapt2=${AAPT2:-aapt2}; w=$(mktemp -d)
# the game, without the website's visit counter
mkdir -p "$w/assets/www/icons"; cp "$root"/*.js "$root"/index.html "$root"/manifest.webmanifest "$w/assets/www/"; cp -r "$root/vendor" "$w/assets/www/"; cp "$root"/icons/*.png "$w/assets/www/icons/"
python3 "$here/strip.py" "$w/assets/www/index.html"
# code
mkdir -p "$w/cls" "$w/stub"
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$sdk" -d "$w/stub" $(find "$here/stubs" -name '*.java')
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$sdk" -cp "$w/stub" -d "$w/cls" $(find "$here/src" -name '*.java')
(cd "$w/cls" && dalvik-exchange --dex --min-sdk-version=24 --output="$w/classes.dex" .)
# resources
"$aapt2" compile --dir "$here/res" -o "$w/res.zip"
link() { "$aapt2" link "$@" -I "$sdk" --manifest "$here/AndroidManifest.xml" --min-sdk-version 24 --target-sdk-version 36 --version-code "$code" --version-name "$name" --auto-add-overlay "$w/res.zip"; }
# an APK to install directly
link -o "$w/a.apk" -A "$w/assets"; (cd "$w" && zip -q a.apk classes.dex); zipalign -f 4 "$w/a.apk" "$out/negus-chess-$name.apk"
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --min-sdk-version 24 --v4-signing-enabled false "$out/negus-chess-$name.apk"
# a bundle for Google Play
link --proto-format -o "$w/p.apk"; mkdir -p "$w/b/base/manifest" "$w/b/base/dex"; (cd "$w/b/base" && unzip -q ../../p.apk && mv AndroidManifest.xml manifest/); cp "$w/classes.dex" "$w/b/base/dex/"; cp -r "$w/assets" "$w/b/base/"
printf '\012\010\022\0061.17.2' > "$w/b/BundleConfig.pb"
(cd "$w/b" && zip -qrD "$w/app.aab" BundleConfig.pb base)
jarsigner -keystore "$KEY" -storepass "$PASS" -sigalg SHA256withRSA -digestalg SHA-256 "$w/app.aab" upload > /dev/null
cp "$w/app.aab" "$out/negus-chess-$name.aab"; ls -la "$out"
