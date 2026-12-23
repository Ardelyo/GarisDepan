package com.ardelyo.garisdepan;

import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

/** Layar penuh, layar menyala selama dimainkan, tidur sungguhan di latar belakang, dan tombol kembali diserahkan ke permainan lebih dulu. */
public class MainActivity extends BridgeActivity {
    /** Waktu bagi halaman untuk menulis simpanan setelah tersembunyi, sebelum timer JavaScript dihentikan. */
    private static final long JEDA_SIMPAN = 5_000;
    /** Tanpa sentuhan selama ini layar boleh mati sesuai setelan HP. */
    private static final long LAYAR_NYALA = 10 * 60_000;
    private static long mesinMati = -60_000;

    private final Handler jam = new Handler(Looper.getMainLooper());
    private boolean nyala;
    private final Runnable tidur = () -> { WebView w = web(); if (w != null) w.pauseTimers(); };
    private final Runnable redup = () -> { nyala = false; getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); };

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        penuh();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView w = web();
                if (w == null) { moveTaskToBack(true); return; }
                w.evaluateJavascript("!!(window.perang && window.perang.kembali())", hasil -> {
                    if (!"true".equals(hasil)) moveTaskToBack(true);
                });
            }
        });
        WebView w = web();
        if (w == null) return; // perangkat tanpa WebView: Capacitor sudah menampilkan pesannya
        w.getSettings().setTextZoom(100); // huruf besar sistem membuat teks HUD keluar dari kotaknya
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // Android membunuh mesin halaman saat memori sempit. Tanpa jawaban true seluruh aplikasi ikut ditutup paksa; buka lagi dari simpanan otomatis.
                long kini = SystemClock.elapsedRealtime(), selang = kini - mesinMati;
                mesinMati = kini;
                if (selang < 20_000) return false; // mati berulang: jangan berputar tanpa akhir
                recreate();
                return true;
            }
        });
    }

    @Override
    public void onStart() {
        super.onStart();
        jam.removeCallbacks(tidur);
        WebView w = web();
        if (w != null) { w.onResume(); w.resumeTimers(); }
        jagaLayar();
    }

    /**
     * Capacitor membiarkan WebView hidup di latar (KeepRunning). WebView.onPause langsung membuat halaman "hidden",
     * jadi permainan menyimpan, menjeda, dan menidurkan suaranya; sesudah simpanan sempat ditulis, timer JavaScript ikut dihentikan.
     */
    @Override
    public void onStop() {
        super.onStop();
        jam.removeCallbacks(redup);
        WebView w = web();
        if (w == null) return;
        w.onPause();
        jam.postDelayed(tidur, JEDA_SIMPAN);
    }

    @Override
    public void onDestroy() {
        jam.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    @Override
    public void onUserInteraction() {
        super.onUserInteraction();
        jagaLayar();
    }

    @Override
    public void onWindowFocusChanged(boolean fokus) {
        super.onWindowFocusChanged(fokus);
        if (fokus) penuh();
    }

    private WebView web() {
        return getBridge() == null ? null : getBridge().getWebView();
    }

    private void jagaLayar() {
        jam.removeCallbacks(redup);
        jam.postDelayed(redup, LAYAR_NYALA);
        if (!nyala) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); // hanya saat berubah: tiap panggilan menata ulang jendela
        nyala = true;
    }

    private void penuh() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }
}
