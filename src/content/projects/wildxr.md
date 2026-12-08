---
title: WildXR
slug: wildxr
summary: "Shipped as a Unity XR developer: data-driven spatial UI, offline downloads, and automated builds for Quest, Pico and visionOS."
coverImage: "[[cover.png]]"
gallery:
  - "[[iucn-status.png]]"
  - "[[stream-warning.png]]"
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
audience: [games, software]
softwareFeatured: true
softwareOrder: 1
softwareSummary:
---
WildXR is a conservation VR experience from Wildlife Protection Solutions, built to connect zoo and aquarium visitors with the reserves their support helps protect. Visitors explore a library of stereoscopic and 360° films that our team shot on location.

**Role:** Mid-level Unity XR Developer · **Team:** Wildlife Protection Solutions · **Platforms:** Meta Quest, Pico, Windows, visionOS


I loved working with an organization so closely tied to wildlife reserves and hearing the stories and all of the work behind each film. The most rewarding part was watching zoo and aquarium visitors try VR for the first time and seeing their reactions as they came face to face with real wildlife footage.

## My Work
- Built a data-driven UI framework that let non-technical staff and partners customize interface elements for different environments.
- Refactored a legacy codebase into a more maintainable, modular system using an event-driven framework.
- Implemented automated cloud builds for Windows, Meta Quest, Pico, and visionOS.
- Built the backend video encoding pipeline that turns uploaded 360° footage into adaptive streams using Bitmovin.
- Worked with QA and hardware teams to resolve issues affecting zoo installations and home users, including issues introduced by operating-system updates.

## Slot-based spatial UI + ModuleBaker

![Video info module docked in a slot beside the video gallery](./assets/wildxr/slot-ui.png)

**Problem:** Each zoo and aquarium wanted the app flow to fit its own exhibit. Some wanted an intro video that leads into a curated gallery. Others used the default hub → globe → region route, or globe → map markers → a specific experience → somewhere else. Each flow also changed which parts of the UI appeared:

- The menu bar shown, hidden, or turned off entirely, depending on context.
- Video info shown in the gallery or in the globe browser.
- Video controls shown or hidden, depending on context.

We didn't have the people to build and test a near-duplicate scene for every customer, so I built one navigation system that could be configured for each of them:

- **Slots:** each screen lists its modules, and each module has docking slots for the modules that fit there. A new module fills an empty slot first. If none is free, it replaces the module in an occupied slot, and the displaced module closes. Everything tweens into place.
- **Navigation manager:** queues navigation requests, keeps a back stack, and routes each video to the right player for its format.
- **ModuleBaker (editor tool):** designers lay a module out in the scene, and ModuleBaker saves its position and its slot positions into a data asset, so nobody types coordinates or rotations by hand.

**Result:** adding a new screen or customer flow came down to arranging a few slot transforms in the editor.

```csharp
// NavigationProvider: decide where each newly opened module goes
// based on other modules' slots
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

![Download queue beside the video gallery, with a video at 7%](./assets/wildxr/downloads.png)

**Problem:** kiosk headsets rely on unreliable venue Wi-Fi, and each video is several gigabytes.

**Approach:**

- **Resumable downloads:** an interrupted download picks up where it stopped instead of starting over. Stalled downloads are cut off, downloads can be cancelled at any point, and each file's size is checked before it's moved into place.
- **Persistent queue:** the download queue is saved to disk, so it survives restarts, and it re-checks the network after a failure. Kiosk mode can download the whole library automatically.
- **Offline metadata:** the cached catalogue loads first. The app then tries the live API with a timeout and falls back to the cache if the request fails.

**Result:** the app starts and plays downloaded videos with no connection at all. Automated tests cover the whole download lifecycle.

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

![Boot loading screen showing texture loading progress](./assets/wildxr/architecture.png)

**Problem:** many features (downloads, playback, navigation, dialogs) need to react to each other without depending on each other directly.

**Approach:** I connected the app's systems through game events on a message bus. Events can also be ScriptableObject assets, so who sends and who listens can be set up in the editor. Services ("providers") hold the logic, and the views stay thin.

Use cases:

- **Boot:** services start in a fixed order, and each stage updates the loading screen's progress bar.
- **Dialogs:** code can wait for a yes/no answer with `await` instead of nesting callbacks.
- **Video:** the player publishes status events for buffering, stalls and errors, so the app can pause or exit playback as needed. The video controls UI listens to the same events, which keeps it separate from the player and lets it change with context.

**Result:** features can be added or tested in isolation, and the edit-mode and play-mode tests rely on that. New features are mostly built from parts the app already has.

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

![Explore Earth portal panel, the jungle habitat behind the stencil window, and the Into the Jungle portal as seen from the front](./assets/wildxr/portal-hub.png)

**Problem:** the hub needed panels that look like windows into 3D habitats, while staying within a standalone headset's performance budget.

**Approach:** each panel's frame writes its own stencil ID, and each habitat draws only where its ID was written, with one URP render pass per layer.

- **Why it matters:** no extra cameras or render textures, so it's cheap enough for Quest and Pico.
- **Data-driven:** panels are built from API data, and I added new portal types over time: a simple image, an Earth view, a jungle with a jaguar, and more. The panel's data also sets its text and where its start button leads. The goal was a catalogue of options each zoo or aquarium could choose from.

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

## Other Parts I Built

![Explore Earth globe with map markers for Asia, Australia, and Oceans and Rivers](./assets/wildxr/interaction.png)

- **Interaction & gameplay:** a tool belt of grabbable tools that snap back to their holsters when let go, and a globe you spin to browse experiences by location. Interactions work with gaze, controllers, or voice.
- **Video player UI:** holds the video until the first frame is ready and 5 seconds are buffered, recovers from stalls and errors, resumes when the headset is put back on, and plays a local file or a stream. Each video format (360°, 180°, stereo, 2D) has its own player UI.
- **Video info & menu tray:** shows conservation status (IUCN), favourites and live download state. The tray shows only the buttons that fit the current screen and whether the user is a zoo visitor or a home player.
- **OpenXR headset state & build automation:** a custom OpenXR feature detects when the headset is taken off or put on. Cloud Build switches between the Meta, Pico and visionOS setups for each platform.
- **Admin/kiosk panel & spectator camera:** venue staff can control the app, and a spectator camera gives onlookers a mirrored view with headset jitter smoothed out.
- **Video encoding backend:** an ASP.NET Core service that encodes uploads into H.265 DASH/HLS streams (up to 8K) plus a download file through Bitmovin. It handles MOV uploads and stops the encoding when a job fails.
- **Tests:** edit-mode and play-mode tests, including the full download lifecycle.

**Stack:** Unity 2022.3, URP, OpenXR, UniRx, UniTask, DOTween, AVPro Video, Azure, ASP.NET Core, Bitmovin

I also built a hand-tracking prototype during this project: see [Native Garden](/projects/native-garden/).

*Code excerpts are simplified for this page and aren't the production source.*