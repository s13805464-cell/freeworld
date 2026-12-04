// يعدّل مشروع أندرويد المولَّد تلقائياً: أفقي + ملء الشاشة + أيقونة + شاشة بدء + رقم الإصدار
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const android = path.join(root, 'android');
const main = path.join(android, 'app', 'src', 'main');
const res = path.join(main, 'res');
const log = (m) => console.log('[customize] ' + m);

if (!fs.existsSync(main)) { console.error('مشروع android غير موجود'); process.exit(1); }

// 1) الاتجاه الأفقي
const manifestPath = path.join(main, 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');
if (!manifest.includes('screenOrientation')) {
  manifest = manifest.replace('<activity', '<activity android:screenOrientation="sensorLandscape"');
  fs.writeFileSync(manifestPath, manifest);
  log('تم تثبيت الاتجاه الأفقي');
}

// 2) ملء الشاشة + إبقاء الشاشة مضاءة
const javaDir = path.join(main, 'java', 'com', 'freeworld', 'game');
fs.mkdirSync(javaDir, { recursive: true });
fs.writeFileSync(path.join(javaDir, 'MainActivity.java'), `package com.freeworld.game;

import android.os.Bundle;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideBars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    private void hideBars() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (c == null) return;
        c.hide(WindowInsetsCompat.Type.systemBars());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
}
`);
log('تم إنشاء MainActivity (ملء الشاشة)');

// 3) الأيقونات
fs.cpSync(path.join(root, 'resources', 'android-res'), res, { recursive: true });
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
const any26 = path.join(res, 'mipmap-anydpi-v26');
fs.mkdirSync(any26, { recursive: true });
fs.writeFileSync(path.join(any26, 'ic_launcher.xml'), adaptive);
fs.writeFileSync(path.join(any26, 'ic_launcher_round.xml'), adaptive);
log('تم تركيب أيقونة اللعبة');

// 4) شاشة البدء: لون اللعبة بدل شعار Capacitor
const splash = path.join(root, 'resources', 'splash.png');
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'splash.png') fs.copyFileSync(splash, p);
  }
})(res);
log('تم تعديل شاشة البدء');

// 5) رقم الإصدار
const gradlePath = path.join(android, 'app', 'build.gradle');
let gradle = fs.readFileSync(gradlePath, 'utf8');
const code = process.env.GITHUB_RUN_NUMBER || '1';
gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${code}`).replace(/versionName\s+"[^"]*"/, 'versionName "5.0.' + code + '"');
fs.writeFileSync(gradlePath, gradle);
log('versionCode=' + code);
