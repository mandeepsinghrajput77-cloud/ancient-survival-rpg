java_path = "android/app/src/main/java/com/ancient/survivalrpg/MainActivity.java"

java_code = """package com.ancient.survivalrpg;

import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.annotation.Keep;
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
    private static final boolean TEST_MODE = true;
    private boolean bridgeAdded = false;
    private boolean rewardedLoaded = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        initUnity();
    }

    private void initUnity() {
        UnityAds.initialize(getApplicationContext(), GAME_ID, TEST_MODE, new IUnityAdsInitializationListener() {
            @Override
            public void onInitializationComplete() {
                loadRewarded(false);
            }

            @Override
            public void onInitializationFailed(UnityAds.UnityAdsInitializationError error, String message) {
                runJS("if(window.onUnityRewardFailed) window.onUnityRewardFailed('Init: " + error.name() + "');");
            }
        });
    }

    @Override
    public void onStart() {
        super.onStart();
        if (!bridgeAdded && getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.getSettings().setJavaScriptEnabled(true);
            webView.addJavascriptInterface(new UnityAdsJSBridge(), "UnityAdsBridge");
            bridgeAdded = true;
        }
    }

    private void loadRewarded(final boolean autoShowAfterLoad) {
        UnityAds.load(REWARDED_ID, new IUnityAdsLoadListener() {
            @Override
            public void onUnityAdsAdLoaded(String placementId) {
                rewardedLoaded = true;
                runJS("if(window.onUnityAdLoaded) window.onUnityAdLoaded('" + placementId + "');");
                if (autoShowAfterLoad) {
                    displayRewardedNow();
                }
            }

            @Override
            public void onUnityAdsFailedToLoad(String placementId, UnityAds.UnityAdsLoadError error, String message) {
                rewardedLoaded = false;
                if (autoShowAfterLoad) {
                    runJS("if(window.onUnityRewardFailed) window.onUnityRewardFailed('Load: " + error.name() + "');");
                }
            }
        });
    }

    private void displayRewardedNow() {
        runOnUiThread(() -> {
            rewardedLoaded = false;
            UnityAds.show(MainActivity.this, REWARDED_ID, new UnityAdsShowOptions(), new IUnityAdsShowListener() {
                @Override
                public void onUnityAdsShowFailure(String placementId, UnityAds.UnityAdsShowError error, String message) {
                    runJS("if(window.onUnityRewardFailed) window.onUnityRewardFailed('Show: " + error.name() + "');");
                    loadRewarded(false);
                }

                @Override
                public void onUnityAdsShowStart(String placementId) {
                    runJS("if(window.adTimeoutId) clearTimeout(window.adTimeoutId);");
                }

                @Override
                public void onUnityAdsShowClick(String placementId) {}

                @Override
                public void onUnityAdsShowComplete(String placementId, UnityAds.UnityAdsShowCompletionState state) {
                    if (state == UnityAds.UnityAdsShowCompletionState.COMPLETED) {
                        runJS("if(window.onUnityRewardEarned) window.onUnityRewardEarned();");
                    } else {
                        runJS("if(window.onUnityRewardDismissed) window.onUnityRewardDismissed();");
                    }
                    loadRewarded(false);
                }
            });
        });
    }

    private void runJS(String script) {
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().post(() ->
                getBridge().getWebView().evaluateJavascript(script, null)
            );
        }
    }

    @Keep
    public class UnityAdsJSBridge {
        @Keep
        @JavascriptInterface
        public boolean isReady() {
            return rewardedLoaded;
        }

        @Keep
        @JavascriptInterface
        public void showRewarded() {
            runOnUiThread(() -> {
                if (!UnityAds.isInitialized()) {
                    initUnity();
                    runJS("if(window.onUnityRewardFailed) window.onUnityRewardFailed('Initializing, tap again in 2s');");
                    return;
                }
                if (rewardedLoaded) {
                    displayRewardedNow();
                } else {
                    loadRewarded(true);
                }
            });
        }

        @Keep
        @JavascriptInterface
        public void showInterstitial() {}
    }
}
"""
with open(java_path, "w") as f:
    f.write(java_code)
print("✅ MainActivity updated with auto-load + instant show!")
