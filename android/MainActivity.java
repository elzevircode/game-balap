package id.peter.apexrush;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.net.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.java_websocket.WebSocket;
import org.java_websocket.server.WebSocketServer;
import org.java_websocket.handshake.ClientHandshake;
import org.java_websocket.drafts.Draft_6455;
import org.java_websocket.extensions.DefaultExtension;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView page;
    private ValueCallback<Uri[]> image;
    private volatile String invitation;
    private static final String DIRECTORY =
        "https://raw.githubusercontent.com/elzevircode/game-balap/main/online.json";

    // Only a small JSON response can enter the bundled UI, never remote HTML or scripts.
    private WebResourceResponse directory(){
        HttpURLConnection connection=null;
        try {
            connection=(HttpURLConnection)new URL(DIRECTORY).openConnection();
            connection.setConnectTimeout(3000);
            connection.setReadTimeout(2200);
            connection.setInstanceFollowRedirects(false);
            connection.setUseCaches(false);
            if(connection.getResponseCode()==200){
                try(InputStream in=connection.getInputStream()){
                    ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                    byte[] buf=new byte[256];
                    int n;
                    while((n=in.read(buf))!=-1){
                        if(bytes.size()+n>1024)throw new IOException("Oversized directory");
                        bytes.write(buf,0,n);
                    }
                    return new WebResourceResponse("application/json","UTF-8",
                        new ByteArrayInputStream(bytes.toByteArray()));
                }
            }
        }catch(IOException ignored){}
        finally{if(connection!=null)connection.disconnect();}
        return new WebResourceResponse("application/json","UTF-8",503,"Unavailable",null,null);
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);
        if(Intent.ACTION_VIEW.equals(intent.getAction())){
            invitation=intent.getDataString();
            page.evaluateJavascript("window.apexInvitation?.()",null);
        }
    }
    private final LocalNetwork lan = new LocalNetwork();

    private void fullscreen() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if(focus) fullscreen();
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        invitation=getIntent().getDataString();
        fullscreen();
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        page = new WebView(this);
        setContentView(page);
        WebSettings settings = page.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        page.addJavascriptInterface(lan, "ApexLAN");
        page.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> result,FileChooserParams params){
                if(image!=null) image.onReceiveValue(null);
                image=result;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE),55);
                } catch(Exception e){ image.onReceiveValue(null);image=null; }
                return true;
            }
        });
        // Serve bundled files only. Never expose the LAN bridge to external pages.
        page.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req){
                Uri uri=req.getUrl();
                String path=uri.getPath();
                if("apex.local".equals(uri.getHost()) && path!=null && !path.contains("..")){
                    if("/online.json".equals(path) && !req.isForMainFrame())return directory();
                    String mime=path.endsWith(".js")?"text/javascript":path.endsWith(".html")?"text/html":
                        path.endsWith(".css")?"text/css":path.endsWith(".woff2")?"font/woff2":
                        path.endsWith(".webp")?"image/webp":path.endsWith(".png")?"image/png":
                        path.endsWith(".flac")?"audio/flac":path.endsWith(".ogg")?"audio/ogg":"application/octet-stream";
                    try{return new WebResourceResponse(mime,null,getAssets().open("www"+path));}
                    catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not found",null,null);
            }
        });
        page.loadUrl("http://apex.local/index.html");
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==55 && image!=null){
            image.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));
            image=null;
        }
    }
    // Decode the full NV21 luminance plane offline. No camera image is saved,
    // transmitted or exposed to the WebView. Only the decoded string crosses it.
    private android.hardware.Camera cameraDevice;
    private android.widget.FrameLayout finder;
    private final java.util.concurrent.ExecutorService decoding =
        java.util.concurrent.Executors.newSingleThreadExecutor();
    private boolean detecting;
    private long nextScan;

    private void finishScan(String value){
        if(cameraDevice!=null){
            cameraDevice.setPreviewCallback(null);
            cameraDevice.release();
            cameraDevice=null;
        }
        if(finder!=null){
            ((android.view.ViewGroup)finder.getParent()).removeView(finder);
            finder=null;
        }
        if(value!=null && !isDestroyed()){
            page.evaluateJavascript("window.qrResult?.("+JSONObject.quote(value)+")",null);
        }
    }
    private void beginScan(){
        if(finder!=null || isDestroyed() || isFinishing())return;
        if(checkSelfPermission(android.Manifest.permission.CAMERA)!=android.content.pm.PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{android.Manifest.permission.CAMERA},57);
            return;
        }
        finder=new android.widget.FrameLayout(this);
        finder.setBackgroundColor(0xff090d12);
        android.view.TextureView preview=new android.view.TextureView(this);
        finder.addView(preview);
        android.widget.Button close=new android.widget.Button(this);
        close.setText("Tutup  ×    •    Arahkan kamera ke QR room");
        close.setOnClickListener(v->finishScan(null));
        finder.addView(close,new android.widget.FrameLayout.LayoutParams(-2,-2,android.view.Gravity.TOP|android.view.Gravity.CENTER_HORIZONTAL));
        addContentView(finder,new android.view.ViewGroup.LayoutParams(-1,-1));
        preview.setSurfaceTextureListener(new android.view.TextureView.SurfaceTextureListener(){
            public void onSurfaceTextureUpdated(android.graphics.SurfaceTexture t){}
            public void onSurfaceTextureSizeChanged(android.graphics.SurfaceTexture t,int w,int h){}
            public boolean onSurfaceTextureDestroyed(android.graphics.SurfaceTexture t){return true;}
            public void onSurfaceTextureAvailable(android.graphics.SurfaceTexture texture,int width,int height){
                if(finder==null)return;
                try {
                    android.hardware.Camera.CameraInfo info=new android.hardware.Camera.CameraInfo();
                    int id=0;
                    for(int n=0;n<android.hardware.Camera.getNumberOfCameras();n++){
                        android.hardware.Camera.getCameraInfo(n,info);
                        if(info.facing==android.hardware.Camera.CameraInfo.CAMERA_FACING_BACK){id=n;break;}
                    }
                    android.hardware.Camera.getCameraInfo(id,info);
                    android.hardware.Camera cam=android.hardware.Camera.open(id);
                    cameraDevice=cam;
                    cam.setDisplayOrientation((info.orientation-getWindowManager().getDefaultDisplay().getRotation()*90+360)%360);
                    android.hardware.Camera.Parameters params=cam.getParameters();
                    android.hardware.Camera.Size best=Collections.min(params.getSupportedPreviewSizes(),
                        (a,b)->Integer.compare(Math.abs(a.width-1280)+Math.abs(a.height-720),Math.abs(b.width-1280)+Math.abs(b.height-720)));
                    params.setPreviewSize(best.width,best.height);
                    params.setPreviewFormat(android.graphics.ImageFormat.NV21);
                    String focus=android.hardware.Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE;
                    if(params.getSupportedFocusModes().contains(focus))params.setFocusMode(focus);
                    cam.setParameters(params);
                    cam.setPreviewTexture(texture);
                    nextScan=0;
                    cam.setPreviewCallback((data,source)->{
                        long now=android.os.SystemClock.uptimeMillis();
                        if(source!=cameraDevice || detecting || now<nextScan || data==null)return;
                        detecting=true;
                        nextScan=now+150;
                        decoding.execute(()->{
                            String value=null;
                            try{
                                com.google.zxing.LuminanceSource lum=new com.google.zxing.PlanarYUVLuminanceSource(
                                    data,best.width,best.height,0,0,best.width,best.height,false);
                                com.google.zxing.BinaryBitmap bitmap=new com.google.zxing.BinaryBitmap(
                                    new com.google.zxing.common.HybridBinarizer(lum));
                                value=new com.google.zxing.qrcode.QRCodeReader().decode(bitmap).getText();
                            }catch(Exception ignored){}
                            final String result=value;
                            runOnUiThread(()->{
                                detecting=false;
                                if(source==cameraDevice && result!=null)finishScan(result);
                            });
                        });
                    });
                    cam.startPreview();
                }catch(Exception e){finishScan("");}
            }
        });
    }
    @Override public void onRequestPermissionsResult(int request,String[] perms,int[] results){
        super.onRequestPermissionsResult(request,perms,results);
        if(request==57){
            if(results.length>0 && results[0]==android.content.pm.PackageManager.PERMISSION_GRANTED)beginScan();
            else finishScan("");
        }
    }
    @Override protected void onPause(){
        finishScan(null);
        super.onPause();
    }
    @Override public void onBackPressed(){
        if(finder!=null){finishScan(null);return;}
        page.evaluateJavascript("document.querySelector('.racing #pause,#back,#login')?.click()",null);
    }
    @Override protected void onDestroy(){
        lan.stop();
        decoding.shutdownNow();
        page.destroy();
        super.onDestroy();
    }

    private String lanAddress() throws SocketException {
        String fallback="";
        for(NetworkInterface n:Collections.list(NetworkInterface.getNetworkInterfaces())){
            if(!n.isUp())continue;
            for(InetAddress a:Collections.list(n.getInetAddresses())){
                if(a instanceof Inet4Address && a.isSiteLocalAddress()){
                    String ip=a.getHostAddress();
                    if(n.getName().startsWith("ap")||n.getName().contains("softap")) return ip;
                    if(ip.startsWith("192.168.")||fallback.isEmpty()) fallback=ip;
                }
            }
        }
        return fallback;
    }
    private final class LocalNetwork {
        private volatile WebSocketServer server;
        private final Map<Integer,WebSocket> clients=new ConcurrentHashMap<>();
        private final AtomicInteger serial=new AtomicInteger();

        void dispatch(final int id,final String payload){
            runOnUiThread(()->{
                if(server!=null && !isDestroyed())
                    page.evaluateJavascript("window.lanEvent("+id+","+(payload==null?"null":JSONObject.quote(payload))+")",null);
            });
        }
        @JavascriptInterface public synchronized String takeInvitation(){
            String value=invitation;
            invitation=null;
            return value;
        }
        @JavascriptInterface public void camera(){
            runOnUiThread(MainActivity.this::beginScan);
        }
        @JavascriptInterface public synchronized String start(){
            stop();
            try {
                String ip=lanAddress();
                if(ip.isEmpty())return "";
                Draft_6455 draft=new Draft_6455(Collections.singletonList(new DefaultExtension()),Collections.singletonList(new org.java_websocket.protocols.Protocol("")),4096);
                server=new WebSocketServer(new InetSocketAddress(8787),2,Collections.singletonList(draft)){
                    @Override public void onOpen(WebSocket socket,ClientHandshake h){
                        if(clients.size()>=10||!"/race".equals(h.getResourceDescriptor())){socket.close();return;}
                        int id=serial.incrementAndGet();
                        socket.setAttachment(id);
                        clients.put(id,socket);
                    }
                    @Override public void onMessage(WebSocket socket,String data){
                        Integer id=socket.getAttachment();
                        if(id!=null&&data.length()<=2048)dispatch(id,data);
                    }
                    @Override public void onClose(WebSocket socket,int code,String reason,boolean remote){
                        Integer id=socket.getAttachment();
                        if(id!=null && clients.remove(id)!=null)dispatch(id,null);
                    }
                    @Override public void onError(WebSocket socket,Exception error){if(socket==null)dispatch(-1,"");}
                    @Override public void onStart(){setConnectionLostTimeout(10);}
                };
                server.setReuseAddr(true);
                server.start();
                return ip;
            } catch(Exception e){stop();return "";}
        }
        @JavascriptInterface public void send(int id,String data){
            WebSocket socket=clients.get(id);
            if(socket!=null&&socket.isOpen())socket.send(data);
        }
        @JavascriptInterface public synchronized void stop(){
            WebSocketServer old=server;
            server=null;
            clients.clear();
            if(old!=null)new Thread(()->{try{old.stop(300);}catch(InterruptedException e){Thread.currentThread().interrupt();}}).start();
        }
    }
}
