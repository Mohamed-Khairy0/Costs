# Android release build

MoneyPilot AI supports signed release APK/AAB builds through environment variables.

## Create a keystore

```powershell
keytool -genkeypair -v -keystore E:\Costs\release\moneypilot-release.jks -alias moneypilot -keyalg RSA -keysize 2048 -validity 10000
```

Keep the keystore and passwords private. Losing this file means you cannot publish updates signed with the same key.

## Build signed release

```powershell
$env:JAVA_HOME='C:\Program Files\Java\jdk-21.0.11'
$env:Path="$env:JAVA_HOME\bin;$env:Path"
$env:MONEYPILOT_KEYSTORE_FILE='E:\Costs\release\moneypilot-release.jks'
$env:MONEYPILOT_KEYSTORE_PASSWORD='your-store-password'
$env:MONEYPILOT_KEY_ALIAS='moneypilot'
$env:MONEYPILOT_KEY_PASSWORD='your-key-password'
npm run cap:sync
npm run android:release
npm run android:bundle
```

Outputs:

- APK: `android/app/build/outputs/apk/release/app-release.apk`
- AAB: `android/app/build/outputs/bundle/release/app-release.aab`
