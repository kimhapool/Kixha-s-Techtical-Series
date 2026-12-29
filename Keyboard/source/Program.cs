using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Text.Json;
using System.Runtime.InteropServices;
using System.Reflection;

class SeriesWindow : Form
{
    [STAThread]
    static void Main()
    {
        using var single = new Mutex(true, @"Local\KixhaTechticalSeries", out var first);
        if (!first) return;
        ApplicationConfiguration.Initialize();
        Application.Run(new SeriesWindow());
        Updates.InstallOnExit();
    }
    readonly WebView2 web = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(202, 227, 255) };
    string laptop = "";
    readonly DisplayControl displays=new();
    bool enumerating;
    Keyboards.Device[] mice = [];
    DateTime micRequest;
    Keyboards.Device[] lastDevices = [];
    readonly System.Windows.Forms.Timer scanTimer = new() { Interval = 1800 };
    async Task RefreshKeyboards(bool force = false)
    {
        if (enumerating || !scanTimer.Enabled) return;
        enumerating = true;
        try
        {
            var found = await Task.Run(() => Keyboards.Scan(laptop.Length > 0));
            if (!force && lastDevices.SequenceEqual(found)) return;
            lastDevices = found;
            Send(new { devices = found });
        }
        finally { enumerating = false; }
    }
    int meterSequence;
    readonly PointerMeter meter = new();
    readonly System.Windows.Forms.Timer meterTimer = new() { Interval = 120 };
    void FlushMeter()
    {
        if (meter.Drain() is { } mouseRaw) Send(new { mouseRaw, meterSequence });
    }
    protected override void WndProc(ref Message msg)
    {
        if (msg.Msg == 0xFF && msg.WParam == 0) meter.Receive(msg.LParam);
        base.WndProc(ref msg);
    }
    bool homeVisible;
    CancellationTokenSource? usageSession;
    InstalledApps.Snapshot? catalog;
    Task<InstalledApps.Snapshot>? scanning;
    int catalogId;
    bool exporting;

    void SyncMonitor()
    {
        bool active = homeVisible && WindowState != FormWindowState.Minimized && !IsDisposed;
        if (active == (usageSession != null)) return;
        if (!active)
        {
            usageSession?.Cancel();
            usageSession = null;
            return;
        }
        usageSession = new CancellationTokenSource();
        _ = ReadUsage(usageSession);
    }

    async Task ReadUsage(CancellationTokenSource session)
    {
        try
        {
            using var meter = new UsageMonitor();
            using var pulse = new PeriodicTimer(TimeSpan.FromSeconds(1));
            do
            {
                var usage = await Task.Run(meter.Read, session.Token);
                if (session.IsCancellationRequested) break;
                Send(new { usage });
            } while (await pulse.WaitForNextTickAsync(session.Token));
        }
        catch (OperationCanceledException) { }
        catch (Exception) { if (!session.IsCancellationRequested) Send(new { usageError = true }); }
        finally
        {
            if (session == usageSession) usageSession = null;
            session.Dispose();
        }
    }

    async Task LoadCatalog(int id)
    {
        catalog = null;
        catalogId = id;
        var task = scanning ??= Task.Run(InstalledApps.Scan);
        try
        {
            var result = await task;
            if (catalogId != id || IsDisposed) return;
            catalog = result;
            Send(new { catalog, catalogId });
        }
        catch (Exception) { if (catalogId == id) Send(new { catalogId, catalogError = true }); }
        finally { if (scanning == task) scanning = null; }
    }

    async Task ExportCatalog(int id)
    {
        var list = catalog;
        if (exporting || id != catalogId || list == null || list.apps.Length == 0)
        {
            Send(new { catalogId=id, exportState="unavailable" });
            return;
        }
        exporting = true;
        try
        {
            var file = InstalledApps.ChoosePath(this, list);
            if (file != null) await Task.Run(() => InstalledApps.Write(list, file));
            Send(new { catalogId=id, exportState=file == null ? "cancelled" : "saved" });
        }
        catch (Exception) { Send(new { catalogId=id, exportState="failed" }); }
        finally { exporting = false; }
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        homeVisible = false; SyncMonitor(); catalog = null; catalogId = 0;
        displays.Dispose(); meterTimer.Dispose(); timer.Dispose(); scanTimer.Dispose(); base.OnFormClosed(e);
    }
    const string Origin = "https://series.local/index.html";
    readonly System.Windows.Forms.Timer timer = new() { Interval = 4 * 60 * 60 * 1000 };
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(nint window, int attr, ref int value, int size);
    public SeriesWindow()
    {
        Text = "Kixha's Techtical Series";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        FormBorderStyle = FormBorderStyle.None;
        var area = Screen.PrimaryScreen!.WorkingArea;
        float scale = DeviceDpi / 96f;
        Size = new Size(Math.Min((int)(1210 * scale), area.Width), Math.Min((int)(820 * scale), area.Height));
        MinimumSize = new Size(Math.Min((int)(770 * scale), area.Width), Math.Min((int)(565 * scale), area.Height));
        MaximizedBounds = area; Controls.Add(web);
        scanTimer.Tick += async (_, _) => await RefreshKeyboards();
        meterTimer.Tick += (_, _) => FlushMeter();
        displays.Expired=()=>{try{BeginInvoke(()=>Send(new{reverted=true}));}catch(InvalidOperationException){}};
        Resize += (_, _) => SyncMonitor();
        Shown += Open;
    }
    async void Open(object? sender, EventArgs args)
    {
        try
        {
            int round = 2; DwmSetWindowAttribute(Handle, 33, ref round, 4);
            var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "KixhaSeries", "Browser"));
            await web.EnsureCoreWebView2Async(env);
            var core = web.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping("series.local", Path.Combine(AppContext.BaseDirectory, "ui"), CoreWebView2HostResourceAccessKind.Deny);
            var s = core.Settings;
            s.AreBrowserAcceleratorKeysEnabled = false; s.AreDefaultContextMenusEnabled = false; s.AreDevToolsEnabled = false;
            s.IsZoomControlEnabled = false; s.IsStatusBarEnabled = false; s.IsNonClientRegionSupportEnabled = true;
            s.AreHostObjectsAllowed = false; s.IsPasswordAutosaveEnabled = false; s.IsGeneralAutofillEnabled = false;
            core.NewWindowRequested += (_, e) => e.Handled = true;
            core.NavigationStarting += (_, e) => e.Cancel = e.Uri != Origin;
            core.PermissionRequested += (_, e) => {
                bool ok=e.PermissionKind==CoreWebView2PermissionKind.Microphone && (e.Uri==Origin||e.Uri=="https://series.local/") &&
                  core.Source==Origin && DateTime.UtcNow<micRequest && e.IsUserInitiated;
                e.SavesInProfile=false;
                e.State=ok ? CoreWebView2PermissionState.Allow : CoreWebView2PermissionState.Deny;
                micRequest=DateTime.MinValue;
            };
            Rectangle savedBounds=default;
            FormWindowState savedState=FormWindowState.Normal;
            core.ContainsFullScreenElementChanged += (_,_) => {
                if(core.ContainsFullScreenElement){
                    savedState=WindowState;
                    savedBounds=savedState==FormWindowState.Normal?Bounds:RestoreBounds;
                    var screen=Screen.FromControl(this);
                    WindowState=FormWindowState.Normal;
                    Bounds=screen.Bounds;
                    Send(new {surface=new {width=screen.Bounds.Width,height=screen.Bounds.Height}});
                } else if(!savedBounds.IsEmpty) {
                    Bounds=savedBounds;
                    WindowState=savedState;
                    savedBounds=default;
                    Send(new {surface=new {width=0,height=0}});
                }
            };
            core.WebMessageReceived += Dispatch;
            core.Navigate(Origin);
            timer.Tick += async (_, _) => await UpdateState(); timer.Start();
        }
        catch { MessageBox.Show("Microsoft Edge WebView2 런타임을 설치하거나 복구한 후 다시 실행하세요.", Text); Close(); }
    }
    void Send(object value)
    {
        if (!IsDisposed && !web.IsDisposed && web.CoreWebView2?.Source == Origin) web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(value));
    }
    async Task UpdateState() { Send(new { status = "확인 중" }); var status = await Updates.Check(); Send(new { status }); }
    async void Dispatch(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (e.Source != Origin) return;
        try
        {
            using var message = JsonDocument.Parse(e.WebMessageAsJson);
            var json = message.RootElement;
            switch (json.GetProperty("op").GetString())
            {
                case "monitor":
                    homeVisible = json.GetProperty("active").GetBoolean();
                    SyncMonitor();
                    break;
                case "inventory":
                    await LoadCatalog(json.GetProperty("id").GetInt32());
                    break;
                case "forgetInventory":
                    catalogId = 0;
                    catalog = null;
                    break;
                case "exportInventory":
                    await ExportCatalog(json.GetProperty("id").GetInt32());
                    break;
                case "close": Close(); break;
                case "min": WindowState = FormWindowState.Minimized; break;
                case "max":
                    MaximizedBounds = new Rectangle(Point.Empty, Screen.FromControl(this).WorkingArea.Size);
                    WindowState = WindowState == FormWindowState.Maximized ? FormWindowState.Normal : FormWindowState.Maximized; break;
                case "init":
                    Send(new { version = Updates.Current, locks = Keyboard.Locks() });
                    _ = UpdateState();
                    var pc = await Task.Run(Hardware.Info); var info = JsonSerializer.SerializeToElement(pc); laptop = info.GetProperty("mobile").GetBoolean() ? info.GetProperty("model").GetString() ?? "" : ""; lastDevices = info.GetProperty("devices").Deserialize<Keyboards.Device[]>() ?? [];
                    Send(new { pc }); scanTimer.Start();
                    goto case "sync";
                case "locks": Send(new { locks = Keyboard.Locks() }); break;
                case "graphics":
                    var graphics=await Task.Run(DisplayControl.Scan);
                    Send(new {graphics}); break;
                case "graphicsPanel": DisplayControl.Open(json.GetProperty("panel").GetString());break;
                case "brightness": DisplayControl.Brightness(json); goto case "graphics";
                case "preview": displays.Preview(json);Send(new {preview=true});break;
                case "retain": displays.Commit();Send(new {retained=true});break;
                case "rollback": displays.Rollback();Send(new {reverted=true});break;
                case "product":
                    var type=json.GetProperty("kind").GetString()??"";
                    var product=json.GetProperty("model").GetString()??"";
                    var tag=json.GetProperty("tag").GetInt32();
                    var asset=await ProductPhotos.Get(type,product);
                    Send(new {asset,tag});break;
                case "pointer":
                    Send(new { mouseSettings = PointerSettings.Snapshot() });
                    goto case "mice";
                case "mice":
                    mice=await Task.Run(()=>Keyboards.Scan(false,true));
                    Send(new { mice }); break;
                case "mousePhoto":
                    string model=json.GetProperty("model").GetString()??"";
                    if(!mice.Any(m=>m.name==model))break;
                    bool white=json.GetProperty("white").GetBoolean();
                    object? picture=MousePictures.R1(model)?await MousePictures.Get(model,white):await ProductPhotos.Get("mouse",model);
                    Send(new {mousePhoto=new {model,white,picture}}); break;
                case "audio":
                    Send(new {audio=SoundControl.Snapshot()});break;
                case "audioSet":
                    SoundControl.Apply(json);
                    Send(new {audio=SoundControl.Snapshot(),audioOk=true}); break;
                case "audioPanel":
                    SoundControl.Panel(json.GetProperty("panel").GetString());break;
                case "mic":
                    micRequest=json.GetProperty("active").GetBoolean()?DateTime.UtcNow.AddSeconds(3):DateTime.MinValue;break;
                case "mouseApply":
                    try
                    {
                        PointerSettings.Apply(json.GetProperty("values").Deserialize<Dictionary<string, int>>()!, json.GetProperty("expected").Deserialize<Dictionary<string, int>>()!);
                        Send(new { mouseSettings = PointerSettings.Snapshot(), mouseOk = true });
                    }
                    catch (InvalidOperationException)
                    {
                        Send(new { mouseSettings = PointerSettings.Snapshot() });
                        throw;
                    }
                    break;
                case "meter":
                    bool active = json.GetProperty("active").GetBoolean();
                    if (!active) FlushMeter();
                    if (active) meterSequence = json.GetProperty("sequence").GetInt32();
                    meter.Toggle(active ? Handle : 0);
                    meterTimer.Enabled = active;
                    break;
                case "sync": Send(new { settings = Keyboard.Snapshot(), locks = Keyboard.Locks() }); break;
                case "refresh": await RefreshKeyboards(true); break;
                case "update": await UpdateState(); break;
                case "toggle":
                    if (ContainsFocus) { Keyboard.Toggle(json.GetProperty("index").GetInt32()); await Task.Delay(90); }
                    Send(new { locks = Keyboard.Locks() }); break;
                case "apply":
                    var changes = json.GetProperty("values").Deserialize<Dictionary<string, int>>()!;
                    Keyboard.Apply(changes);
                    Send(new { settings = Keyboard.Snapshot(), ok = true }); break;
                case "resize":
                    if (WindowState == FormWindowState.Normal && Control.MouseButtons == MouseButtons.Left)
                    {
                        Capture = false; ReleaseCapture(); SendMessage(Handle, 0x112, 0xF008, 0);
                    }
                    break;
            }
        }
        catch (InvalidOperationException err) { Send(new { error = err.Message }); }
        catch { Send(new { error = "요청을 처리하지 못했습니다. 설정을 다시 확인하세요." }); }
    }
    [DllImport("user32.dll")] static extern bool ReleaseCapture();
    [DllImport("user32.dll")] static extern nint SendMessage(nint h, int msg, nint p, nint l);
}
