# تطبيق «بحوث التشاديين» لأندرويد

تطبيق أندرويد يفتح موقع https://chad-theses.github.io داخله.

## البناء
يحتاج إلى Android SDK (المنصة 35) وJDK 17 أو أحدث وGradle 8.9 أو أحدث.

```bash
echo "sdk.dir=/path/to/android-sdk" > local.properties
KEYSTORE=/path/to/release.jks KS_PASS='كلمة المرور' gradle assembleRelease
```

يخرج الملف في `app/build/outputs/apk/release/app-release.apk`.

مفتاح التوقيع (`release.jks`) وكلمة مروره لا يُحفظان في المستودع، فاحفظهما عندك: تحديثات التطبيق كلها يجب أن توقَّع بالمفتاح نفسه.

عند كل تحديث زِد `versionCode` و`versionName` في `app/build.gradle`.
