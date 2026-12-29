using System.Runtime.InteropServices;
using System.Diagnostics;

static class PointerSettings
{
    [DllImport("user32.dll", EntryPoint="SystemParametersInfoW")]
    static extern bool Spi(int action, int ui, nint value, int flags);
    [DllImport("user32.dll", EntryPoint="SystemParametersInfoW")]
    static extern bool Buffer(int action, int ui, [In,Out] int[] values, int flags);
    [DllImport("user32.dll")] static extern int GetDoubleClickTime();
    [DllImport("user32.dll")] static extern int GetSystemMetricsForDpi(int index, uint dpi);
    enum Mode { Ui, Value, Reference, Acceleration }
    record Entry(int get, int set, int min, int max, Mode mode = Mode.Ui);
    // Negative get identifiers refer to 96 dpi system metrics.
    static readonly Dictionary<string,Entry> fields = new()
    {
        ["speed"]=new(0x70,0x71,1,20,Mode.Value),
        ["precision"]=new(3,4,0,2,Mode.Acceleration),
        ["swap"]=new(-23,0x21,0,1),
        ["doubleTime"]=new(0,0x20,100,1000),
        ["doubleX"]=new(-36,0x1D,1,64),
        ["doubleY"]=new(-37,0x1E,1,64),
        ["dragX"]=new(-68,0x4C,1,64),
        ["dragY"]=new(-69,0x4D,1,64),
        ["hoverX"]=new(0x62,0x63,1,64),
        ["hoverY"]=new(0x64,0x65,1,64),
        ["hoverTime"]=new(0x66,0x67,1,3000),
        ["lines"]=new(0x68,0x69,-1,100),
        ["chars"]=new(0x6C,0x6D,0,100),
        ["routing"]=new(0x201C,0x201D,0,2,Mode.Reference),
        ["trails"]=new(0x5E,0x5D,0,7),
        ["snap"]=new(0x5F,0x60,0,1),
        ["shadow"]=new(0x101A,0x101B,0,1,Mode.Value),
        ["sonar"]=new(0x101C,0x101D,0,1,Mode.Value),
        ["lock"]=new(0x101E,0x101F,0,1,Mode.Value),
        ["vanish"]=new(0x1020,0x1021,0,1,Mode.Value),
        ["lockTime"]=new(0x2008,0x2009,200,2200,Mode.Reference)
    };
    static int[] Read(Entry e)
    {
        if(e.get==0) return [GetDoubleClickTime()];
        if(e.get<0) return [GetSystemMetricsForDpi(-e.get,96)];
        int[] data=new int[e.mode==Mode.Acceleration ? 3:1];
        if(!Buffer(e.get,0,data,0)) throw new InvalidOperationException("마우스 설정을 읽지 못했습니다.");
        if(e.get==0x5E && data[0]==1) data[0]=0;
        return data;
    }
    public static Dictionary<string,int> Snapshot()
    {
        var values=new Dictionary<string,int>();
        foreach(var (key,e) in fields)
            try { values[key]=Read(e)[^1]; } catch(InvalidOperationException) { /* Unsupported on this OS */ }
        return values;
    }
    static bool Set(Entry e,int[] data) => e.mode switch {
        Mode.Ui => Spi(e.set,data[0],0,3),
        Mode.Value => Spi(e.set,0,data[0],3),
        _ => Buffer(e.set,0,data,3)
    };
    public static void Apply(Dictionary<string,int> values,Dictionary<string,int> expected)
    {
        var before=new Dictionary<string,int[]>();
        foreach(var (key,x) in values)
        {
            if(!fields.TryGetValue(key,out var e)||x<e.min||x>e.max||key=="trails"&&x==1)
                throw new InvalidOperationException("마우스 설정 범위를 확인하세요.");
            var old=Read(e);
            if(!expected.TryGetValue(key,out int v)||old[^1]!=v)
                throw new InvalidOperationException("Windows 설정이 변경됐습니다. 값을 다시 확인하세요.");
            before[key]=old;
        }
        var changed=new Stack<string>();
        try {
            foreach(var (key,x) in values)
            {
                var e=fields[key];
                int[] data=(int[])before[key].Clone();
                data[^1]=x;
                if(!Set(e,data)) throw new InvalidOperationException();
                changed.Push(key);
                if(Read(e)[^1]!=x) throw new InvalidOperationException();
            }
        } catch {
            bool ok=true;
            foreach(var key in changed) {
                var e=fields[key];
                try { ok &= Set(e,before[key]) && Read(e).SequenceEqual(before[key]); }
                catch { ok=false; }
            }
            throw new InvalidOperationException(ok?"적용에 실패하여 기존 설정을 유지했습니다.":"일부 값을 복원하지 못했습니다. Windows의 마우스 설정을 확인하세요.");
        }
    }
}

// Foreground-only relative motion. No global hook or button capture.
sealed class PointerMeter
{
    [StructLayout(LayoutKind.Sequential)] struct Device { public ushort page,usage; public uint flags; public nint target; }
    [StructLayout(LayoutKind.Explicit,Size=48)] struct Packet {
        [FieldOffset(0)] public uint type;
        [FieldOffset(8)] public nint device;
        [FieldOffset(24)] public ushort flags;
        [FieldOffset(36)] public int x;
        [FieldOffset(40)] public int y;
    }
    [DllImport("user32.dll")] static extern bool RegisterRawInputDevices(in Device list,uint count,int size);
    [DllImport("user32.dll")] static extern uint GetRawInputData(nint handle,uint command,out Packet packet,ref uint size,uint header);
    nint source;
    bool enabled;
    long dx,dy,first,last;
    int samples;
    public void Toggle(nint target)
    {
        if(enabled==(target!=0)) return;
        Device device=new(){page=1,usage=2,flags=target==0?1u:0u,target=target};
        if(!RegisterRawInputDevices(in device,1,Marshal.SizeOf<Device>()))
            throw new InvalidOperationException("원시 입력을 사용할 수 없습니다.");
        enabled=target!=0; source=0; samples=0; dx=dy=first=last=0;
    }
    public void Receive(nint handle)
    {
        uint size=48;
        if(!enabled||GetRawInputData(handle,0x10000003,out var p,ref size,24)!=48||p.type!=0||(p.flags&1)!=0||(p.x==0&&p.y==0)) return;
        if(source!=0&&source!=p.device) return;
        source=p.device;
        var now=Stopwatch.GetTimestamp();
        if(samples++==0) first=now;
        last=now;
        dx+=p.x;dy+=p.y;
    }
    public object? Drain()
    {
        if(samples==0) return null;
        var result=new {samples,dx,dy,ms=Stopwatch.GetElapsedTime(first,last).TotalMilliseconds};
        samples=0; dx=dy=0;
        return result;
    }
}
