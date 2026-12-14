#!/bin/bash
set -eu

if [ -n "${TOOLS:-}" ]; then
  T="$TOOLS"
  export LD_LIBRARY_PATH=$T
  mkdir -p out/classes
  java -jar "$T"/ecj*.jar -proc:none -1.7 -cp "$T/api.jar" -d out/classes Main.java
  java -cp "$T"/dalvik*.jar com.android.dx.command.Main --dex --output=out/classes.dex out/classes
  "$T/aapt2" compile --dir res -o out/res.zip
  "$T/aapt2" link -I "$T/api.jar" --manifest AndroidManifest.xml -A assets -o out/base.apk out/res.zip
  (cd out && zip -q base.apk classes.dex)
  "$T/zipalign" -f 4 out/base.apk out/aligned.apk
  if [ ! -f "$T/atlas.p12" ]; then openssl rand -hex 24 > "$T/passfile"; keytool -genkeypair -alias atlas -keystore "$T/atlas.p12" -storepass:file "$T/passfile" -keyalg RSA -validity 10000 -dname CN=Atlas; fi
  java -jar "$T/apksigner.jar" sign --ks "$T/atlas.p12" --ks-pass file:"$T/passfile" --out Atlas-2.0.apk out/aligned.apk
  java -jar "$T/apksigner.jar" verify -v Atlas-2.0.apk
else
  SDK_JAR="${ANDROID_JAR:-/data/user/0/com.agy/files/.gemini/antigravity-app/scratch/android-sdk/android.jar}"
  rm -rf out
  mkdir -p out/classes out/dex
  javac -source 11 -target 11 -cp "$SDK_JAR" -d out/classes Main.java
  d8 --min-api 26 --lib "$SDK_JAR" --output out/dex $(find out/classes -name "*.class")
  aapt2 compile --dir res -o out/res.zip
  aapt2 link -I "$SDK_JAR" --manifest AndroidManifest.xml -A assets -o out/base.apk out/res.zip
  (cd out/dex && zip -q ../base.apk classes.dex)
  KEYSTORE="${ATLAS_KEYSTORE:-$HOME/.gemini/atlas-signing.p12}"
  if [ ! -f "$KEYSTORE" ]; then
    keytool -genkeypair -alias atlas -keystore "$KEYSTORE" -storepass android -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Osint Atlas,O=Android,C=US"
  fi
  apksigner sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android --out Atlas-2.0.apk out/base.apk
  apksigner verify --verbose Atlas-2.0.apk
fi
