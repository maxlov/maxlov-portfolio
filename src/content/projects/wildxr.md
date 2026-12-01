---
title: WildXR
slug: wildxr
summary: Educational conservation virtual reality experience deployed in zoos and aquariums.
coverImage: "[[cover.png]]"
gallery: []
itchUrl:
steamUrl:
otherUrls:
  - https://www.meta.com/en-gb/experiences/wildxr/3634799699973926/
  - https://www.wildlifeprotectionsolutions.org/our-work/wildxr
tags:
  - Unity
  - CSharp
  - XR
videoId:
videoUrl: https://media.maxlov.dev/wildxr-trailer.mp4
date: 2026-11-30
featured: true
order: 1
---

WildXR is an immersive educational experience built for zoos and aquariums by Wildlife Protection Solutions. Visitors are educated through a XR navigated library of stereoscopic or 360 documentaries and films our team captured in wildlife reserves around the world.

**Role:** Mid-level Unity XR Developer · **Team:** Wildlife Protection Solutions · **Platforms:** Meta Quest, Pico, Windows, visionOS

## My Work
- Lorem ipsum dolor sit amet, consectetur adipiscing elit.
- Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
- Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.

## Slot-based spatial UI + ModuleBaker

![Lorem ipsum](./assets/wildxr/slot-ui.png)

Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.

```csharp
// NavigationProvider: decide where each newly opened module goes
// based on other module's slots
private void PublishNavEvent(NavEvent navEvent)
{
    // ... update OpenModules from the Open / Close / CloseAll request ...

    SyncActiveSlots(navEvent);   // rebuild the slot set from all open modules

    var modulesToClose = new List<ModuleData>();
    if (navEvent.type == NavEventActionType.Open && newModules.Count > 0)
    {
        var filled = new HashSet<SlotData>();
        FillEmptySlots(newModules, filled);                    // 1. empty slots first
        SwapOccupiedSlots(newModules, filled, modulesToClose); // 2. then displace
    }

    navEvent.ActivatedSlots = ActiveSlots
        .Where(slot => slot.currentModule != null)
        .ToDictionary(slot => slot.currentModule);

    navEvent.Publish();                    // modules tween themselves into place
    ClosePushedOutModules(modulesToClose); // displaced modules get a Close request
}

private void SwapOccupiedSlots(List<ModuleData> newModules, HashSet<SlotData> filled,
                               List<ModuleData> modulesToClose)
{
    foreach (var slot in ActiveSlots.Where(s => s.currentModule && !filled.Contains(s)))
    {
        var fits = newModules.FirstOrDefault(m => slot.modulesThatFit.Contains(m));
        if (fits == null || fits == slot.currentModule) continue;

        modulesToClose.Add(slot.currentModule);
        slot.currentModule = fits;
        filled.Add(slot);
        newModules.Remove(fits);
    }
}

// ModuleBaker (editor tool): designers lay a module out in the scene, then bake
// its pose and slot transforms into a GUID-keyed ModuleData asset.
public void Bake()
{
    var module = GetComponent<Module>();
    var data = module.Data ?? CreateModuleDataAsset(module); // creates + assigns asset

    var slots = Slots
        .Select(s => new SlotData(s.transform.position, s.transform.eulerAngles, s.modulesThatFit))
        .ToList();

    data.Setup(transform.position, transform.rotation.eulerAngles, slots, Prefab, overrideID);
    EditorUtility.SetDirty(data);
    AssetDatabase.SaveAssets();
}
```

## Resumable downloads + offline metadata

![Lorem ipsum](./assets/wildxr/downloads.png)

Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.

```csharp
// DownloadProvider: resume a partial file with an HTTP Range request,
// abort on stalls, and verify the size before moving the file into place.
private async UniTask DownloadVideoAsync(Guid videoId, string url, CancellationToken ct)
{
    using var request = UnityWebRequest.Get(url);

    long totalBytes = await VideoHeaderCheck(videoId, url, ct); // HEAD: size, disk space, user confirm
    string tempPath = $"{_tempDownloadPath}/{videoId}.mp4";

    if (File.Exists(tempPath))
    {
        long resumeOffset = new FileInfo(tempPath).Length;
        if (resumeOffset == totalBytes) { OnDownloadFinish(tempPath, videoId); return; }

        request.SetRequestHeader("Range", $"bytes={resumeOffset}-{totalBytes - 1}");
    }

    request.downloadHandler = new DownloadHandlerFile(tempPath, append: true);

    await UniTask.WhenAny(
        request.SendWebRequest().ToUniTask(progress: progress, cancellationToken: ct),
        MonitorStall(request, stallSeconds: 30));

    if (ct.IsCancellationRequested) { request.Abort(); PublishStatus(DownloadStatus.Canceled); return; }

    var file = new FileInfo(tempPath);
    if (request.result != UnityWebRequest.Result.Success || !file.Exists || file.Length != totalBytes)
    {
        file.Delete();
        CancelDownload("Download did not complete successfully. Please try again.", showError: true);
        return;
    }

    OnDownloadFinish(tempPath, videoId); // move temp -> downloads, publish Completed
}

// DataProvider: load the cached database first, then race the live API
// against a timeout. If it loses, fall back to the cache.
public async UniTask Initialize()
{
    await LoadCachedVideoData();

    if (_session.IsOffline) { InitializeOffline(); return; }

    try
    {
        await InitializeOnline().Timeout(TimeSpan.FromSeconds(_config.MetaDataTimeoutSeconds));
        await SaveDatabaseToDisk(); // refresh the offline cache
    }
    catch (Exception e)
    {
        Logger.Log(e is TimeoutException
            ? "Online metadata timed out, using offline cache."
            : "Online metadata failed, using offline cache.");
        InitializeOffline();
    }
}
```

## Event/provider architecture & async boot

![Lorem ipsum](./assets/wildxr/architecture.png)

Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.

```csharp
// Events are ScriptableObjects published on a UniRx message bus, so they can be
// created at runtime or authored as assets and wired up in the inspector.
public abstract class GameEvent : ScriptableObject, IMessage
{
    public virtual void Publish() => MessageBroker.Default.PublishMessage(this);
}

// Providers are plain C# services: subscribe in Initialize, dispose together.
public abstract class Provider
{
    protected CompositeDisposable compositeDisposable = new();
    public abstract Task Initialize();
}

// Awaitable result: callers can simply `await` a yes/no.
public DialogBoxEvent SetupYesNo(string text, UnityAction yes = null, UnityAction no = null)
{
    Text = text;
    Mode = DialogBoxModes.YesNo;
    ButtonClicked = new UniTaskCompletionSource<bool>();
    YesAction = yes + (() => ButtonClicked.TrySetResult(true));
    NoAction  = no  + (() => ButtonClicked.TrySetResult(false));
    return this;
}

dialog.SetupYesNo($"{video.Name} is {sizeMb} MB.\nDownload?").Publish();
if (!await dialog.ButtonClicked.Task) throw new OperationCanceledException();

// StartUpDriver: ordered async boot; each stage sends progress to the loading screen.
public async void Awake()
{
    SendProgress(0.03f, "Initializing session...");
    await AppSessionState.Instance.Initialize();

    SendProgress(0.07f, "Initializing network state...");
    await new NetworkStateProvider().Initialize();

    SendProgress(0.10f, "Initializing configuration...");
    await ConfigurationProvider.Instance.Initialize();

    SendProgress(0.15f, "Getting metadata...");   // DataProvider reports 15% -> 50%
    await new MetadataProvider().Initialize();

    SendProgress(0.50f, "Setting up downloads...");
    await new DownloadProvider().Initialize();
    await new DownloadQueueProvider().Initialize();

    // ... textures, navigation, scene composition ...
    AppSessionState.Instance.SetSessionReady();
}
```
## "Two World" stencil rendering

![Lorem ipsum](./assets/wildxr/portal-hub.png)

Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.

```hlsl
Shader "Custom/StencilGeometry"
{
    Properties { [IntRange] _StencilID ("Stencil ID", Range(0, 255)) = 0 }
    SubShader
    {
        Tags { "Queue"="Geometry" "RenderPipeline"="UniversalPipeline" }
        Pass
        {
            Blend Zero One   // no color output
            ZWrite Off       // don't occlude what's "inside" the window
            Stencil { Ref [_StencilID]  Comp Always  Pass Replace }
        }
    }
}

// Each "portal" is on its own layer. URP Render Objects pass per layer
// overrides the stencil test, so 3D environment only draws through its own portal:
//
//   StencilMask1Opaque : Layer = Habitat1, Stencil Ref = 1, Compare = Equal
//   StencilMask2Opaque : Layer = Habitat2, Stencil Ref = 2, Compare = Equal
//   ...
Stencil { Ref 0  Comp Equal  Pass Keep }
```

## My Other Parts of the App:
- **Video player UI:** lorem ipsum dolor sit amet.
- **Gallery:** lorem ipsum dolor sit amet.
- **Video info & menu tray:** lorem ipsum dolor sit amet.
- **Dialog system:** lorem ipsum dolor sit amet.
- **OpenXR headset state & build automation:** lorem ipsum dolor sit amet.
- **Admin/kiosk panel & spectator camera:** lorem ipsum dolor sit amet.
- **Tests:** lorem ipsum dolor sit amet.

**Stack:** Unity 2022.3, URP, OpenXR, UniRx, UniTask, DOTween, AVPro Video, Azure

*Code excerpts are simplified for this page and aren't the production source.*