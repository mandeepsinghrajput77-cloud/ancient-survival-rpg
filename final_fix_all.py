# 1. Fix ProGuard rules so Release APK NEVER strips UnityAdsBridge or Unity Ads SDK
proguard_path = "android/app/proguard-rules.pro"
proguard_rules = """
-keepclassmembers class com.ancient.survivalrpg.MainActivity$UnityAdsJSBridge {
    public *;
}
-keepattributes JavascriptInterface
-keepattributes *Annotation*
-keep class com.unity3d.ads.** { *; }
-keep class com.unity3d.services.** { *; }
-dontwarn com.unity3d.**
"""
with open(proguard_path, "a") as f:
    f.write(proguard_rules)
print("✅ proguard-rules.pro updated (UnityAdsBridge & Unity SDK protected)")

# 2. Update www/index.html: Add 4s safety fallback for Ads + live auto-sync for real mobile time
html_path = "www/index.html"
html = open(html_path).read()

# Replace triggerAdWeapon with safety fallback timer so weapon ALWAYS unlocks even if ad fails/times out
old_trigger_start = html.index("function triggerAdWeapon(wKey){")
old_trigger_end = html.index("function tryBuildStructure(type){")

new_trigger = """let adTimeoutId = null;
  function triggerAdWeapon(wKey){
    if(!wSpecs[wKey]) return;
    if(adTimeoutId) clearTimeout(adTimeoutId);
    if(window.UnityAdsBridge && typeof window.UnityAdsBridge.showRewarded === "function"){
      pendingRewardKey = wKey;
      showGameMsg("📺 Loading rewarded video...");
      // Safety fallback: if video takes >4s or fails silently, open 3s preview so weapon always unlocks
      adTimeoutId = setTimeout(() => {
        if(pendingRewardKey === wKey){
          failPending("timeout");
        }
      }, 4000);
      try {
        window.UnityAdsBridge.showRewarded();
      } catch(e) {
        clearTimeout(adTimeoutId);
        failPending("err");
      }
    } else {
      showGameMsg("Unity Ads not ready — free 3s preview.");
      showAdOverlay(wKey, grantTimedWeapon);
    }
  }

  """

html = html[:old_trigger_start] + new_trigger + html[old_trigger_end:]

# Clear adTimeoutId when Unity ad actually starts/completes/fails
html = html.replace(
    "window.onUnityRewardEarned = () => { grantPending(); };",
    "window.onUnityRewardEarned = () => { if(adTimeoutId) clearTimeout(adTimeoutId); grantPending(); };"
).replace(
    "window.onUnityRewardDismissed = () => {",
    "window.onUnityRewardDismissed = () => { if(adTimeoutId) clearTimeout(adTimeoutId);"
).replace(
    "window.onUnityRewardFailed = (msg) => { failPending(msg || \"show\"); };",
    "window.onUnityRewardFailed = (msg) => { if(adTimeoutId) clearTimeout(adTimeoutId); failPending(msg || \"show\"); };"
)

# Force automatic real-time clock sync every 5 seconds so Day/Evening/Night changes automatically with mobile time
auto_time_code = """document.getElementById("timeName").innerText = timeLabels[timePhase];
  setInterval(() => {
    if(!manualTimeOverride){
      const realNow = getRealTimePhase();
      if(timePhase !== realNow){
        timePhase = realNow;
        const tn = document.getElementById("timeName");
        if(tn) tn.innerText = timeLabels[timePhase];
      }
    }
  }, 5000);"""

if 'document.getElementById("timeName").innerText = timeLabels[timePhase];' in html:
    html = html.replace('document.getElementById("timeName").innerText = timeLabels[timePhase];', auto_time_code, 1)
    print("✅ Auto mobile time sync (every 5s) added")

with open(html_path, "w") as f:
    f.write(html)
print("✅ index.html updated with Unity Ads timeout safety + live time sync")
