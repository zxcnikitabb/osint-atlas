#!/bin/bash
set -eu
T=${TOOLS:?Set TOOLS directory}
export LD_LIBRARY_PATH=$T
mkdir -p out/classes
java -jar "$T"/ecj*.jar -proc:none -1.7 -cp "$T/api.jar" -d out/classes Main.java
java -cp "$T"/dalvik*.jar com.android.dx.command.Main --dex --output=out/classes.dex out/classes
"$T/aapt2" compile --dir res -o out/res.zip
"$T/aapt2" link -I "$T/api.jar" --manifest AndroidManifest.xml -A assets -o out/base.apk out/res.zip
(cd out && zip -q base.apk classes.dex)
"$T/zipalign" -f 4 out/base.apk out/aligned.apk
if [ ! -f "$T/atlas.p12" ]; then openssl rand -hex 24 > "$T/passfile"; keytool -genkeypair -alias atlas -keystore "$T/atlas.p12" -storepass:file "$T/passfile" -keyalg RSA -validity 10000 -dname CN=Atlas; fi
java -jar "$T/apksigner.jar" sign --ks "$T/atlas.p12" --ks-pass file:"$T/passfile" --out Atlas.apk out/aligned.apk
java -jar "$T/apksigner.jar" verify -v Atlas.apk
