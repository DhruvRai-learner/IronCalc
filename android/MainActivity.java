package app.ironcalc.training;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.BinaryBitmap;
import com.google.zxing.DecodeHintType;
import com.google.zxing.LuminanceSource;
import com.google.zxing.PlanarYUVLuminanceSource;
import com.google.zxing.ReaderException;
import com.google.zxing.Result;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.oned.MultiFormatUPCEANReader;
import com.google.zxing.oned.UPCEReader;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Base64;
import java.util.Collections;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.net.ssl.HttpsURLConnection;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String START = ORIGIN + "/index.html";
    private static final String LOOKUP = "https://ironcalc-iota.vercel.app/api/foods";
    private static final int CAMERA = 101, OPEN = 102, SAVE = 103;
    private static final int FILE_LIMIT = 50 * 1024 * 1024;
    private final ExecutorService tasks = Executors.newSingleThreadExecutor();
    private WebView web;
    private WebMessagePort bridge;
    private PermissionRequest pendingCamera;
    private ValueCallback<Uri[]> pendingOpen;
    private File output;
    private String filename;
    private int expectedLength;
    private boolean choosingDestination;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // The document picker can outlive a background process. Never reuse an
        // abandoned export after the Android process has been recreated.
        File[] abandoned = getCacheDir().listFiles((dir, name) ->
                name.startsWith("ironcalc-export-") && name.endsWith(".part"));
        if (abandoned != null) for (File file : abandoned) file.delete();

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(246, 245, 241));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(246, 245, 241));
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        applyInsets(root);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new SiteClient());
        web.setWebChromeClient(new DeviceChrome());
        web.loadUrl(START);
    }

    @SuppressWarnings("deprecation")
    private void applyInsets(FrameLayout root) {
        Window window = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
            WindowInsetsController bars = window.getInsetsController();
            int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (bars != null) bars.setSystemBarsAppearance(light, light);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
            root.requestApplyInsets();
        } else {
            window.setStatusBarColor(Color.rgb(246, 245, 241));
            window.setNavigationBarColor(Color.rgb(246, 245, 241));
            window.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                    | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }

    private static boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) &&
                "appassets.androidplatform.net".equals(uri.getEncodedAuthority());
    }

    private final class SiteClient extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            Uri uri = req.getUrl();
            if (req.isForMainFrame() && START.equals(uri.toString())) return false;
            if (req.isForMainFrame() && req.hasGesture() && "https".equals(uri.getScheme())
                    && !local(uri)) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri)
                            .addCategory(Intent.CATEGORY_BROWSABLE));
                } catch (ActivityNotFoundException e) {
                    note("No browser available");
                }
            }
            return true;
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri uri = req.getUrl();
            if (!local(uri) || !"GET".equals(req.getMethod())) return failure(403);
            String path = uri.getPath();
            if (path == null) return failure(404);
            if ("/api/foods".equals(path) && !req.isForMainFrame()) return lookup(uri);
            if (req.isForMainFrame() && !"/index.html".equals(path)) return failure(403);
            if (!path.matches("/(index[.]html|manifest[.]webmanifest|(assets|fonts|icons|exercises)/[a-zA-Z0-9._-]+)")
                    || path.contains("..")) return failure(404);
            String mime = mimeFor(path);
            String encoding = (mime.startsWith("image/") || mime.startsWith("font/")) ? null : "UTF-8";
            try {
                WebResourceResponse res = new WebResourceResponse(
                        mime, encoding, getAssets().open("web" + path));
                if (path.endsWith(".html")) {
                    res.setResponseHeaders(Collections.singletonMap("Content-Security-Policy",
                        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
                        + "connect-src 'self'; img-src 'self' data:; media-src 'self' blob:; "
                        + "frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"));
                }
                return res;
            } catch (IOException e) {
                return failure(404);
            }
        }

        @Override public void onPageFinished(WebView view, String url) {
            if (!START.equals(url) || !START.equals(view.getUrl()) || web == null) return;
            if (bridge != null) return;
            WebMessagePort[] pair = view.createWebMessageChannel();
            bridge = pair[0];
            bridge.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
                @Override public void onMessage(WebMessagePort port, WebMessage event) {
                    String data = event.getData();
                    if (port != bridge || data == null || data.length() > 260000) return;
                    receive(port, data);
                }
            });
            view.postWebMessage(new WebMessage("ironcalc-android-v1",
                    new WebMessagePort[]{pair[1]}), Uri.parse(ORIGIN));
        }

        @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
            closeBridge();
        }
    }

    private static String mimeFor(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "application/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".webmanifest")) return "application/manifest+json";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".gif")) return "image/gif";
        return "text/plain";
    }

    private static WebResourceResponse failure(int status) {
        return json(status, "{\"foods\":[]}".getBytes(StandardCharsets.UTF_8));
    }

    private static WebResourceResponse json(int status, byte[] bytes) {
        return new WebResourceResponse("application/json", "UTF-8", status,
                status == 200 ? "OK" : "Unavailable", Collections.singletonMap(
                "Cache-Control", "private, no-store"), new ByteArrayInputStream(bytes));
    }

    // Only the two allowed query shapes can leave this app, to one fixed host.
    private static WebResourceResponse lookup(Uri uri) {
        String key = uri.getQueryParameter("code") == null ? "q" : "code";
        String term = uri.getQueryParameter(key);
        if (term == null || uri.getQueryParameterNames().size() != 1
                || uri.getQueryParameters(key).size() != 1
                || ("code".equals(key) ? !term.matches("([0-9]{8}|[0-9]{12,14})")
                                      : term.trim().length() < 2 || term.length() > 100)) {
            return failure(400);
        }
        HttpsURLConnection connection = null;
        try {
            URL url = new URL(LOOKUP + "?" + key + "=" + Uri.encode(term));
            connection = (HttpsURLConnection) url.openConnection();
            connection.setUseCaches(false);
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(3000);
            connection.setReadTimeout(7000);
            connection.setRequestProperty("Accept", "application/json");
            int code = connection.getResponseCode();
            if (code == 429) return failure(429);
            if (code == 400) return failure(400);
            if (code != 200 || connection.getContentType() == null
                    || !connection.getContentType().startsWith("application/json")) return failure(502);
            try (InputStream body = connection.getInputStream()) {
                ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int count;
                while ((count = body.read(buf)) != -1) {
                    if (bytes.size() + count > 512 * 1024) return failure(502);
                    bytes.write(buf, 0, count);
                }
                return json(200, bytes.toByteArray());
            }
        } catch (IOException e) {
            return failure(503);
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private final class DeviceChrome extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest request) {
            if (!local(request.getOrigin()) || web == null || !START.equals(web.getUrl())
                    || pendingCamera != null || !Arrays.asList(request.getResources())
                        .contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) {
                request.deny();
                return;
            }
            if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            } else {
                pendingCamera = request;
                requestPermissions(new String[]{Manifest.permission.CAMERA}, CAMERA);
            }
        }

        @Override public void onPermissionRequestCanceled(PermissionRequest request) {
            if (pendingCamera == request) pendingCamera = null;
        }

        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> reply,
                                                    FileChooserParams params) {
            if (!START.equals(view.getUrl()) || pendingOpen != null) return false;
            pendingOpen = reply;
            Intent open = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                    .putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                        "application/json", "text/json", "text/plain", "application/octet-stream"});
            try {
                startActivityForResult(open, OPEN);
            } catch (ActivityNotFoundException e) {
                pendingOpen = null;
                reply.onReceiveValue(null);
                note("Install an Android document picker to open a backup");
            }
            return true;
        }
    }

    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] grants) {
        super.onRequestPermissionsResult(request, permissions, grants);
        if (request != CAMERA || pendingCamera == null) return;
        PermissionRequest pending = pendingCamera;
        pendingCamera = null;
        if (grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED
                && web != null && START.equals(web.getUrl())) {
            pending.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        } else pending.deny();
    }

    private void receive(WebMessagePort port, String message) {
        final JSONObject data;
        try {
            data = new JSONObject(message);
        } catch (JSONException e) {
            return;
        }
        final int id = data.optInt("id");
        final String type = data.optString("type");
        if ("scan".equals(type)) {
            tasks.execute(() -> {
                String code;
                try {
                    code = LocalDecoder.decode(data.optInt("w"), data.optInt("h"), data.optString("pixels"));
                } catch (RuntimeException e) {
                    code = "";
                }
                final String result = code;
                runOnUiThread(() -> respond(port, id, result, null));
            });
            return;
        }
        try {
            switch (type) {
                case "keepAwake":
                    if (data.optBoolean("enabled")) {
                        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    } else {
                        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    }
                    break;
                case "begin":
                    if (choosingDestination) throw new IOException();
                    discardOutput();
                    filename = data.getString("name");
                    expectedLength = data.getInt("size");
                    if (!filename.matches("[a-zA-Z0-9_ -]{1,128}[.](json|csv|txt|md)")
                            || expectedLength <= 0 || expectedLength > FILE_LIMIT) throw new IOException();
                    output = File.createTempFile("ironcalc-export-", ".part", getCacheDir());
                    break;
                case "append":
                    if (choosingDestination || output == null) throw new IOException();
                    byte[] block = Base64.getDecoder().decode(data.getString("data"));
                    if (block.length > 24576 || output.length() + block.length > expectedLength)
                        throw new IOException();
                    try (FileOutputStream stream = new FileOutputStream(output, true)) {
                        stream.write(block);
                    }
                    break;
                case "save":
                    if (choosingDestination || output == null || output.length() != expectedLength)
                        throw new IOException();
                    String mime = filename.endsWith(".json") ? "application/json"
                            : filename.endsWith(".csv") ? "text/csv" : "text/plain";
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                            .addCategory(Intent.CATEGORY_OPENABLE).setType(mime)
                            .putExtra(Intent.EXTRA_TITLE, filename), SAVE);
                    choosingDestination = true;
                    break;
                default:
                    return;
            }
            respond(port, id, "", null);
        } catch (IOException | JSONException | RuntimeException e) {
            if (!choosingDestination) discardOutput();
            respond(port, id, "", "Check available storage and the 50 MB size limit.");
        }
    }

    private void respond(WebMessagePort port, int id, String value, String error) {
        if (bridge != port) return;
        try {
            JSONObject reply = new JSONObject().put("id", id).put("value", value);
            if (error != null) reply.put("error", error);
            port.postMessage(new WebMessage(reply.toString()));
        } catch (JSONException | IllegalStateException ignored) {
            // The document was closed.
        }
    }

    @Override protected void onActivityResult(int request, int status, Intent intent) {
        super.onActivityResult(request, status, intent);
        Uri uri = status == RESULT_OK && intent != null ? intent.getData() : null;
        boolean selected = uri != null && "content".equals(uri.getScheme());
        if (request == OPEN && pendingOpen != null) {
            ValueCallback<Uri[]> receiver = pendingOpen;
            pendingOpen = null;
            receiver.onReceiveValue(selected ? new Uri[]{uri} : null);
        }
        if (request == SAVE) {
            choosingDestination = false;
            if (!selected || output == null) {
                if (selected) note("Export interrupted. Please save again.");
                discardOutput();
                return;
            }
            File copy = output;
            output = null;
            tasks.execute(() -> {
                try (FileInputStream input = new FileInputStream(copy);
                     OutputStream target = getContentResolver().openOutputStream(uri, "wt")) {
                    if (target == null) throw new IOException();
                    byte[] buf = new byte[65536];
                    int count;
                    while ((count = input.read(buf)) != -1) target.write(buf, 0, count);
                } catch (IOException | RuntimeException e) {
                    runOnUiThread(() -> note("Export failed. Check storage and save again."));
                    return;
                } finally {
                    copy.delete();
                }
                runOnUiThread(() -> note("File saved"));
            });
        }
    }

    private void note(String text) {
        if (!isFinishing() && !isDestroyed()) Toast.makeText(this, text, Toast.LENGTH_LONG).show();
    }

    private void discardOutput() {
        if (output != null) output.delete();
        output = null;
    }

    private void closeBridge() {
        if (bridge != null) bridge.close();
        bridge = null;
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        if (web == null) return;
        web.evaluateJavascript("window.ironCalcBack && window.ironCalcBack()", result -> {
            if (!"true".equals(result)) moveTaskToBack(true);
        });
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override protected void onDestroy() {
        closeBridge();
        if (pendingOpen != null) pendingOpen.onReceiveValue(null);
        if (pendingCamera != null) pendingCamera.deny();
        discardOutput();
        tasks.shutdown();
        if (web != null) {
            ((FrameLayout) web.getParent()).removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}

// This part is plain Java so the identical reader can be tested on a desktop JVM.
final class LocalDecoder {
    private LocalDecoder() {}

    static String decode(int width, int height, String pixels) {
        if (width < 80 || width > 1024 || height < 8 || height > 160) return "";
        byte[] y = Base64.getDecoder().decode(pixels);
        if (y.length != width * height) return "";
        LuminanceSource luma = new PlanarYUVLuminanceSource(
                y, width, height, 0, 0, width, height, false);
        Map<DecodeHintType, Object> hints =
                Collections.singletonMap(DecodeHintType.TRY_HARDER, Boolean.TRUE);
        MultiFormatUPCEANReader reader = new MultiFormatUPCEANReader(hints);
        for (int pass = 0; pass < 2; pass++) {
            try {
                Result result = reader.decode(new BinaryBitmap(new HybridBinarizer(luma)), hints);
                String code = result.getText();
                if (result.getBarcodeFormat() == BarcodeFormat.UPC_E) {
                    code = UPCEReader.convertUPCEtoUPCA(code);
                }
                return code.matches("([0-9]{8}|[0-9]{12,14})") ? code : "";
            } catch (ReaderException noMatch) {
                reader.reset();
                luma = luma.invert();
            }
        }
        return "";
    }
}
