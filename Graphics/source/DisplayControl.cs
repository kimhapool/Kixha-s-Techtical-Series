using System.Diagnostics;
using System.Management;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

sealed class DisplayControl : IDisposable
{
    [DllImport("user32.dll", CharSet=CharSet.Unicode)]
    static extern bool EnumDisplaySettingsW(string device,int index,[In,Out] byte[] dm);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)]
    static extern int ChangeDisplaySettingsExW(string device,byte[]? dm,nint window,uint flags,nint data);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)]
    static extern bool EnumDisplayDevicesW(string? device,int index,[In,Out] byte[] card,int flags);
    [DllImport("user32.dll")] static extern nint MonitorFromPoint(Point p,int flags);
    [DllImport("shcore.dll")] static extern int GetDpiForMonitor(nint screen,int type,out uint x,out uint y);
    [DllImport("dxgi.dll")] static extern int CreateDXGIFactory1(in Guid id,out nint factory);
    [UnmanagedFunctionPointer(CallingConvention.StdCall)] delegate int Enumerate(nint factory,uint index,out nint card);
    [UnmanagedFunctionPointer(CallingConvention.StdCall)] delegate int Describe(nint card,[Out] byte[] desc);
    static T Method<T>(nint o,int i) where T: Delegate =>
        Marshal.GetDelegateForFunctionPointer<T>(Marshal.ReadIntPtr(Marshal.ReadIntPtr(o),IntPtr.Size*i));
    static string Text(byte[] b,int offset,int count)=>Encoding.Unicode.GetString(b,offset,count).TrimEnd('\0',' ');
    static Dictionary<string,ulong> VideoRam(){
        Dictionary<string,ulong> result=new(StringComparer.OrdinalIgnoreCase);
        // IDXGIFactory1::EnumAdapters1 and IDXGIAdapter1::GetDesc1, x64.
        Guid id=new("770aae78-f26f-4dba-a829-253c83d1b387");
        if(CreateDXGIFactory1(id,out var f)!=0)return result;
        try {
            var list=Method<Enumerate>(f,12);
            for(uint i=0;i<64&&list(f,i,out var card)==0;i++){
                try {
                    byte[] data=new byte[352];
                    if(Method<Describe>(card,10)(card,data)==0)
                        result[Text(data,0,256)]=BitConverter.ToUInt64(data,272)/1048576;
                }finally{Marshal.Release(card);}
            }
        }finally{Marshal.Release(f);}
        return result;
    }
    public record Mode(int width,int height,int hz);
    public record Gpu(string name,string driver,string date,ulong memory);
    public record Panel(string id,string name,string adapter,bool primary,int scale,int bits,Mode current,Mode[] modes,int? brightness);
    public record Snapshot(Gpu[] cards,Panel[] panels);
    static int Value(byte[] dm,int pos)=>BitConverter.ToInt32(dm,pos);
    static byte[]? Settings(string id,int index){
        var b=new byte[220];b[68]=220;
        return EnumDisplaySettingsW(id,index,b)?b:null;
    }
    static Mode ReadMode(byte[] b)=>new(Value(b,172),Value(b,176),Value(b,184));
    static IEnumerable<(Mode mode,byte[] dm)> Modes(string id,byte[] now){
        for(int i=0;i<8192;i++){
            var b=Settings(id,i);if(b==null)yield break;
            if(Value(b,168)!=Value(now,168)||Value(b,84)!=Value(now,84)||(Value(b,180)&2)!=0)continue;
            var m=ReadMode(b);
            if(m.width>=800&&m.height>=600&&m.hz>=23)yield return (m,b);
        }
    }
    static string DisplayName(string id,bool output){
        for(int i=0;i<64;i++){
            var d=new byte[840];BitConverter.GetBytes(840).CopyTo(d,0);
            if(!EnumDisplayDevicesW(output?id:null,i,d,0))break;
            if(!output&&Text(d,4,64)==id)return Text(d,68,256);
            if(output&&(Value(d,324)&1)!=0)return Text(d,328,256).Split('\\').ElementAtOrDefault(1)??"";
        }
        return "";
    }
    static string Chars(object? o)=>o is ushort[] a?new string(a.Where(n=>n!=0).Select(n=>(char)n).ToArray()).Trim():"";
    static void Query(string scope,string query,Action<ManagementObject> visit){
        try {
            using var req=new ManagementObjectSearcher(scope,query);
            using var set=req.Get();
            foreach(ManagementObject x in set)using(x)visit(x);
        }catch(ManagementException){}catch(UnauthorizedAccessException){}
    }
    static bool Belongs(ManagementObject x,string code)=>code.Length>0&&x["InstanceName"]?.ToString()?.StartsWith("DISPLAY\\"+code+"\\",StringComparison.OrdinalIgnoreCase)==true;
    public static Snapshot Scan(){
        List<Gpu> cards=[];var ram=VideoRam();
        Query(@"root\CIMV2","SELECT Name,DriverVersion,DriverDate FROM Win32_VideoController",x=>{
            var name=x["Name"]?.ToString()??"";
            var date=x["DriverDate"]?.ToString()??"";
            if(date.Length>=8)date=date[..4]+"."+date.Substring(4,2)+"."+date.Substring(6,2);
            if(name.Length>0)cards.Add(new(name,x["DriverVersion"]?.ToString()??"",date,ram.GetValueOrDefault(name)));
        });
        List<Panel> panels=[];
        foreach(var screen in Screen.AllScreens){
            var id=screen.DeviceName;
            var now=Settings(id,-1);if(now==null)continue;
            var code=DisplayName(id,true);
            string name="";
            Query(@"root\WMI","SELECT * FROM WmiMonitorID WHERE Active=True",x=>{if(Belongs(x,code)){
                name=Chars(x["UserFriendlyName"]);
                var maker=Chars(x["ManufacturerName"]) switch{
                    "DEL"=>"Dell","GSM"=>"LG","SAM"=>"Samsung","BNQ"=>"BenQ","ACR"=>"Acer","HWP" or "HPN"=>"HP","LEN"=>"Lenovo","AUS"=>"ASUS","AOC"=>"AOC",_=>""};
                if(name.Length>0&&maker.Length>0&&!name.StartsWith(maker,StringComparison.OrdinalIgnoreCase))name=maker+" "+name;
            }});
            int? brightness=null;
            Query(@"root\WMI","SELECT * FROM WmiMonitorBrightness WHERE Active=True",x=>{if(Belongs(x,code))brightness=Convert.ToInt32(x["CurrentBrightness"]);});
            var modes=Modes(id,now).Select(m=>m.mode).Append(ReadMode(now)).Distinct().OrderByDescending(m=>m.width).ThenByDescending(m=>m.height).ThenByDescending(m=>m.hz).ToArray();
            var scale=100;
            if(GetDpiForMonitor(MonitorFromPoint(screen.Bounds.Location,2),0,out var dpi,out _)==0)scale=(int)Math.Round(dpi/96.0*100);
            panels.Add(new(id,name!=""?name:brightness!=null?"내장 디스플레이":code!=""?code:"디스플레이",DisplayName(id,false),screen.Primary,scale,Value(now,168),ReadMode(now),modes,brightness));
        }
        return new(cards.ToArray(),panels.ToArray());
    }

    static string Device(JsonElement request){
        var id=request.GetProperty("id").GetString();
        return Screen.AllScreens.FirstOrDefault(x=>x.DeviceName==id)?.DeviceName??throw new InvalidOperationException("디스플레이 연결을 확인하세요.");
    }
    public static void Brightness(JsonElement request){
        var id=Device(request);var code=DisplayName(id,true);
        int value=request.GetProperty("value").GetInt32();
        if(value<5||value>100||Screen.AllScreens.Count(x=>DisplayName(x.DeviceName,true)==code)!=1)
            throw new InvalidOperationException("밝기를 변경할 수 없는 장치입니다.");
        bool ok=false;
        Query(@"root\WMI","SELECT * FROM WmiMonitorBrightnessMethods WHERE Active=True",x=>{
            if(Belongs(x,code))ok=Convert.ToUInt32(x.InvokeMethod("WmiSetBrightness",new object[]{(uint)0,(byte)value}))==0;
        });
        if(!ok)throw new InvalidOperationException("이 화면에서는 Windows 밝기 설정을 사용하세요.");
    }
    readonly object sync=new();
    (string id,byte[] original,byte[] next,long expires)? pending;
    System.Threading.Timer? alarm;
    public Action? Expired;
    public static (string id, byte[] original, byte[] next) Validate(JsonElement request){
        var id=Device(request);
        var now=Settings(id,-1)??throw new InvalidOperationException("현재 화면 상태를 읽지 못했습니다.");
        var wanted=request.GetProperty("mode").Deserialize<Mode>();
        var chosen=Modes(id,now).FirstOrDefault(m=>m.mode==wanted).dm;
        if(chosen!=null){
            // Keep the desktop position and other fields of the active display.
            var next=(byte[])now.Clone();
            Array.Copy(chosen,172,next,172,8);
            Array.Copy(chosen,184,next,184,4);
            BitConverter.GetBytes(0x00580000).CopyTo(next,72);
            chosen=next;
        }
        if(chosen==null||ChangeDisplaySettingsExW(id,chosen,0,2,0)!=0)throw new InvalidOperationException("지원하지 않는 화면 모드입니다.");
        return(id,now,chosen);
    }
    public void Preview(JsonElement request){
        lock(sync){
            if(pending!=null)throw new InvalidOperationException("이전 화면 변경을 먼저 확인하세요.");
            var (id,old,next)=Validate(request);
            if(ChangeDisplaySettingsExW(id,next,0,0,0)!=0)throw new InvalidOperationException("화면 모드를 적용할 수 없습니다.");
            pending=(id,old,next,Environment.TickCount64+15000);
            alarm=new(_=>{
                lock(sync){
                    if(pending is {} p&&ReferenceEquals(p.next,next)&&Rollback())Expired?.Invoke();
                }
            },null,15000,Timeout.Infinite);
        }
    }
    public bool Rollback(){
        lock(sync){
            if(pending is not {} p)return false;
            pending=null;alarm?.Dispose();
            if(ChangeDisplaySettingsExW(p.id,p.original,0,0,0)!=0)
                ChangeDisplaySettingsExW(p.id,null,0,0,0);
            return true;
        }
    }
    public void Commit(){
        lock(sync){
            if(pending is not {} p||Environment.TickCount64>=p.expires||
                ChangeDisplaySettingsExW(p.id,p.next,0,1,0)!=0){
                Rollback();throw new InvalidOperationException("화면 설정을 저장하지 못했습니다. 기존 설정을 복원합니다.");
            }
            pending=null;alarm?.Dispose();
        }
    }
    public void Dispose(){Rollback();}
    public static void Open(string? panel){
        var target=panel switch{
            "display"=>"ms-settings:display","advanced"=>"ms-settings:display-advanced",
            "graphics"=>"ms-settings:display-advancedgraphics","night"=>"ms-settings:nightlight",
            "hdr"=>"ms-settings:display-advancedcolor","filters"=>"ms-settings:easeofaccess-colorfilter",
            "text"=>"ms-settings:easeofaccess-display","contrast"=>"ms-settings:easeofaccess-highcontrast",
            "project"=>"ms-settings:project","gaming"=>"ms-settings:gaming-gamemode",
            "color"=>Path.Combine(Environment.SystemDirectory,"colorcpl.exe"),
            "calibrate"=>Path.Combine(Environment.SystemDirectory,"dccw.exe"),
            "driver"=>Path.Combine(Environment.SystemDirectory,"devmgmt.msc"),
            _=>throw new InvalidOperationException("알 수 없는 설정입니다.")
        };
        Process.Start(new ProcessStartInfo(target){UseShellExecute=true});
    }
}
