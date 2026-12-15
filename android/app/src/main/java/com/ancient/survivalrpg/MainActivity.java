package com.ancient.survivalrpg;

import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.unity3d.ads.IUnityAdsInitializationListener;
import com.unity3d.ads.IUnityAdsLoadListener;
import com.unity3d.ads.IUnityAdsShowListener;
import com.unity3d.ads.UnityAds;
import com.unity3d.ads.UnityAdsShowOptions;

public class MainActivity extends BridgeActivity {
    private static final String GAME_ID = "800531955";
    private static final String REWARDED_ID = "BP_Rewarded_Android";
    private static final String INTERSTITIAL_ID = "BP_Interstitial_Android";
    private static final boolean TEST_MODE = true; // Final APK se pehle false karein

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        UnityAds.initialize(getApplicationContext(), GAME_ID, TEST_MODE, new IUnityAdsInitializationListener() {
            @Override
            public void onInitializationComplete() {
                loadRewarded();
                loadInterstitial();
            }

            @Override
            public void onInitializationFailed(UnityAds.UnityAdsInitializationError error, String message) {}
        });

        WebView webView = getBridge().getWebView();
        webView.addJavascriptInterface(new UnityAdsJSBridge(), "UnityAdsBridge");
    }

    private void loadRewarded() {
        UnityAds.load(REWARDED_ID, new IUnityAdsLoadListener() {
            @Override
            public void onUnityAdsAdLoaded(String placementId) {
                runJS("if(window.onUnityAdLoaded) window.onUnityAdLoaded('" + placementId + "');");
            }
            @Override
            public void onUnityAdsFailedToLoad(String placementId, UnityAds.UnityAdsLoadError error, String message) {
                runJS("if(window.onUnityAdFailed) window.onUnityAdFailed('" + message.replace("'", "") + "');");
            }
        });
    }

    private void loadInterstitial() {
        UnityAds.load(INTERSTITIAL_ID, new IUnityAdsLoadListener() {
            @Override public void onUnityAdsAdLoaded(String placementId) {}
            @Override public void onUnityAdsFailedToLoad(String placementId, UnityAds.UnityAdsLoadError error, String message) {}
        });
    }

    private void runJS(String script) {
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().post(() ->
                getBridge().getWebView().evaluateJavascript(script, null)
            );
        }
    }

    public class UnityAdsJSBridge {
        @JavascriptInterface
        public boolean isReady() {
            return UnityAds.isInitialized();
        }

        @JavascriptInterface
        public void showRewarded() {
            runOnUiThread(() -> {
                UnityAds.show(MainActivity.this, REWARDED_ID, new UnityAdsShowOptions(), new IUnityAdsShowListener() {
                    @Override
                    public void onUnityAdsShowFailure(String placementId, UnityAds.UnityAdsShowError error, String message) {
                        runJS("if(window.onUnityRewardFailed) window.onUnityRewardFailed('" + message.replace("'", "") + "');");
                        loadRewarded();
                    }
                    @Override public void onUnityAdsShowStart(String placementId) {}
                    @Override public void onUnityAdsShowClick(String placementId) {}
                    @Override
                    public void onUnityAdsShowComplete(String placementId, UnityAds.UnityAdsShowCompletionState state) {
                        if (state == UnityAds.UnityAdsShowCompletionState.COMPLETED) {
                            runJS("if(window.onUnityRewardEarned) window.onUnityRewardEarned();");
                        } else {
                            runJS("if(window.onUnityRewardDismissed) window.onUnityRewardDismissed();");
                        }
                        loadRewarded();
                    }
                });
            });
        }

        @JavascriptInterface
        public void showInterstitial() {
            runOnUiThread(() -> {
                UnityAds.show(MainActivity.this, INTERSTITIAL_ID, new UnityAdsShowOptions(), new IUnityAdsShowListener() {
                    @Override public void onUnityAdsShowFailure(String placementId, UnityAds.UnityAdsShowError error, String message) { loadInterstitial(); }
                    @Override public void onUnityAdsShowStart(String placementId) {}
                    @Override public void onUnityAdsShowClick(String placementId) {}
                    @Override public void onUnityAdsShowComplete(String placementId, UnityAds.UnityAdsShowCompletionState state) { loadInterstitial(); }
                });
            });
        }
    }
}
