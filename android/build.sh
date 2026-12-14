#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
mkdir -p build/{sdk,classes,res/drawable-nodpi,assets/www,dex} release
cp public/icon.png build/res/drawable-nodpi/apex.png
node --input-type=module -e "import {rm,cp} from 'node:fs/promises';await rm('build/assets/www',{recursive:true,force:true});await cp('build/www','build/assets/www',{recursive:true,filter:file=>!file.endsWith('/_next')})"
node --input-type=module -e "import {rm,cp} from 'node:fs/promises'; await rm('build/assets/www/audio',{recursive:true});await cp('public/audio','build/assets/www/audio',{recursive:true})"
sed -E 's/<div id="splash" hidden(="")?/<div id="splash"/;s|href="./icon.png"|href="./icon-192.png"|' build/offline.html > build/assets/www/index.html
# The launcher icon is already stored in res/drawable-nodpi.
unlink build/assets/www/icon.png
cd build/sdk
fetch(){
  local url=$1 dest=${1##*/}
  if [ ! -f "$dest" ]; then curl -fSL --retry 2 "$url" -o "$dest"; fi
  echo "$2  $dest" | sha256sum -c -
}
m=https://repo.maven.apache.org/maven2
fetch https://dl.google.com/android/repository/build-tools_r35_linux.zip bd3a4966912eb8b30ed0d00b0cda6b6543b949d5ffe00bea54c04c81e1561d88
fetch https://dl.google.com/android/repository/platform-35_r02.zip 0988cacad01b38a18a47bac14a0695f246bc76c1b06c0eeb8eb0dc825ab0c8e0
fetch "$m/com/google/zxing/core/3.5.3/core-3.5.3.jar" 8d8064c1636fdaef7189dd9055c7d59950a8940a12f2293956446ec3c109fd82
fetch "$m/org/eclipse/jdt/ecj/3.39.0/ecj-3.39.0.jar" 01f5a92ac19bb2b3bf85e295a68f2c73c264369109158b566ce9b490af982948
fetch "$m/org/java-websocket/Java-WebSocket/1.5.7/Java-WebSocket-1.5.7.jar" 28d8392a882660e636603c0a72d3e1ed5da1993210214645754e93655c0d806a
fetch "$m/org/slf4j/slf4j-api/2.0.16/slf4j-api-2.0.16.jar" a12578dde1ba00bd9b816d388a0b879928d00bab3c83c240f7013bf4196c579a
fetch "$m/org/slf4j/slf4j-nop/2.0.16/slf4j-nop-2.0.16.jar" deca6c04ed35515a0a911fa44c0e836bee92c0c59d2e8fa9bab8ffbc464a9ba7
test -x android-15/aapt || unzip -qo build-tools_r35_linux.zip
test -f android-35/android.jar || unzip -qo platform-35_r02.zip
cd ..
tools=sdk/android-15
platform=sdk/android-35/android.jar
jars=(sdk/core-3.5.3.jar sdk/Java-WebSocket*.jar sdk/slf4j*.jar)
cp_jars=$(IFS=:;echo "${jars[*]}")
java -jar sdk/ecj-3.39.0.jar -1.8 -proc:none -bootclasspath "$platform:$tools/core-lambda-stubs.jar" -cp "$cp_jars" -d classes ../android/MainActivity.java
"$tools"/d8 --min-api 26 --lib "$platform" --output dex classes/id/peter/apexrush/*.class "${jars[@]}"
"$tools"/aapt package -f -M ../android/AndroidManifest.xml -S res -A assets -I "$platform" -F game.apk
(cd dex && ../sdk/android-15/aapt add ../game.apk classes.dex)
"$tools"/zipalign -f 4 game.apk aligned.apk
if [ -z "${APEX_KEYSTORE:-}" ];then
  export APEX_KEYSTORE=local.jks
  export APEX_PASS=android
  if [ ! -f "$APEX_KEYSTORE" ];then
    keytool -genkeypair -keystore "$APEX_KEYSTORE" -storepass:env APEX_PASS -keypass:env APEX_PASS -alias apex -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Apex Rush Local Build'
  fi
fi
apk=../release/ApexRush.apk
"$tools"/apksigner sign --ks "$APEX_KEYSTORE" --ks-pass env:APEX_PASS --v4-signing-enabled false --out "$apk" aligned.apk
"$tools"/apksigner verify --verbose "$apk"
bytes=$(stat -c %s "$apk")
echo "APK $bytes bytes"
if [ "$bytes" -gt 100000000 ]; then echo "APK exceeds 100 MB" >&2; exit 1; fi
"$tools"/aapt dump badging "$apk" | grep -E '^package:|^launchable-activity'
