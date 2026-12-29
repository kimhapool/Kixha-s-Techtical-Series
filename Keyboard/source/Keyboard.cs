using System.Runtime.InteropServices;
using System.Management;
using System.Text.RegularExpressions;

static class Keyboard
{
    [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW", SetLastError = true)]
    static extern bool Spi(int action, int size, [In, Out] int[] data, int flags);
    [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW", SetLastError = true)]
    static extern bool Set(int action, int size, nint value, int flags);
    [DllImport("user32.dll")] static extern void keybd_event(byte key, byte scan, int flags, nuint info);
    static readonly (int get, int length, string prefix)[] groups = [(0x3A, 2, "sticky"), (0x34, 2, "toggle"), (0x32, 6, "filter"), (0x36, 7, "mouse")];
    static readonly Dictionary<string, int> masks = new() { { "On", 1 }, { "Hot", 4 }, { "Ask", 8 }, { "Sound", 16 }, { "Icon", 32 }, { "Feedback", 64 }, { "Lock", 128 }, { "Pair", 256 } };
    static IEnumerable<(string name, int bit)> Fields(string prefix)
    {
        foreach (var (field, bit) in masks)
            if (bit <= 32 || prefix == "sticky" || bit == 64 && prefix is "filter" or "mouse" || bit == 128 && prefix == "mouse")
                yield return (prefix + field, bit);
    }
    static int[] Read(int action, int count = 1)
    {
        int[] data = new int[count]; int size = count == 1 ? 0 : count * 4; data[0] = size;
        if (!Spi(action, size, data, 0)) throw new InvalidOperationException("키보드 설정을 읽을 수 없습니다.");
        return data;
    }
    public static Dictionary<string, int> Snapshot()
    {
        Dictionary<string, int> values = new() { { "speed", Read(10)[0] }, { "delay", Read(22)[0] }, { "width", Read(0x2006)[0] } };
        foreach (var (get, count, prefix) in groups)
        {
            var arr = Read(get, count);
            foreach (var (name, bit) in Fields(prefix)) values[name] = (arr[1] & bit) != 0 ? 1 : 0;
        }
        return values;
    }
    public static void Apply(Dictionary<string, int> changes)
    {
        var before = Snapshot();
        foreach (var (name, v) in changes)
        {
            if (!before.ContainsKey(name) || v < (name == "width" ? 1 : 0) || v > (name switch { "speed" => 31, "delay" => 3, "width" => Math.Max(20, before["width"]), _ => 1 }))
                throw new ArgumentException("설정값 범위를 확인하세요.");
        }
        var undo = new Stack<Func<bool>>();
        void Try(Func<bool> write, Func<bool> revert)
        {
            if (!write()) throw new InvalidOperationException();
            undo.Push(revert);
        }
        try
        {
            foreach (var (name, action) in new[] { ("speed", 11), ("delay", 23), ("width", 0x2007) })
            {
                if (!changes.TryGetValue(name, out int v) || before[name] == v) continue;
                bool Write(int n) => Set(action, name == "width" ? 0 : n, name == "width" ? n : 0, 3);
                Try(() => Write(v), () => Write(before[name]));
            }
            foreach (var (get, count, prefix) in groups)
            {
                var arr = Read(get, count); var old = (int[])arr.Clone();
                foreach (var (name, bit) in Fields(prefix))
                    if (changes.TryGetValue(name, out int v)) arr[1] = v == 1 ? arr[1] | bit : arr[1] & ~bit;
                if (old[1] != arr[1]) Try(() => Spi(get + 1, count * 4, arr, 3), () => Spi(get + 1, count * 4, old, 3));
            }
            var verify = Snapshot();
            if (changes.Any(x => verify[x.Key] != x.Value)) throw new InvalidOperationException();
        }
        catch
        {
            bool ok = true; foreach (var action in undo) ok &= action();
            throw new InvalidOperationException(ok ? "Windows에서 적용하지 못했습니다. 설정을 다시 확인하세요." : "일부 설정을 복원하지 못했습니다. Windows 접근성 설정을 확인하세요.");
        }
    }
    public static bool[] Locks() => [Control.IsKeyLocked(Keys.CapsLock), Control.IsKeyLocked(Keys.NumLock), Control.IsKeyLocked(Keys.Scroll)];
    public static void Toggle(int index)
    {
        byte[] keys = [20, 144, 145]; byte[] scans = [58, 69, 70]; int ext = index == 1 ? 1 : 0;
        keybd_event(keys[index], scans[index], ext, 0); keybd_event(keys[index], scans[index], ext | 2, 0);
    }
}
static class Hardware
{
    static string[] Query(string table, string name)
    {
        try
        {
            using var q = new ManagementObjectSearcher($"SELECT {name} FROM {table}");
            using var results = q.Get();
            return results.Cast<ManagementObject>().SelectMany(x => x[name] is ushort[] arr ? arr.Select(v => v.ToString()) : new[] { x[name]?.ToString()?.Trim() ?? "" }).Where(s => s.Length > 0).ToArray();
        }
        catch { return []; }
    }

    public static object Info()
    {
        string One(string table, string field) => Query(table, field).FirstOrDefault() ?? "";
        string model = One("Win32_ComputerSystem", "Model"), maker = One("Win32_ComputerSystem", "Manufacturer");
        var chassis = Query("Win32_SystemEnclosure", "ChassisTypes");
        bool mobile = chassis.Any(x => x is "8" or "9" or "10" or "14" or "30" or "31" or "32") || One("Win32_ComputerSystem", "PCSystemType") == "2";
        if (Regex.IsMatch(model, "^$|System Product|To be filled|Default string|OEM|All Series", RegexOptions.IgnoreCase))
        {
            model = One("Win32_BaseBoard", "Product"); maker = One("Win32_BaseBoard", "Manufacturer");
        }
        if (maker.Contains("LENOVO", StringComparison.OrdinalIgnoreCase) && One("Win32_ComputerSystemProduct", "Version") is string v && Regex.IsMatch(v, "Think|Idea|Yoga|Legion", RegexOptions.IgnoreCase)) model = v;
        var cpu = Regex.Replace(One("Win32_Processor", "Name"), @"\((R|TM)\)|\s+with Radeon.*|\s+CPU @.*| \d+-Core Processor", "", RegexOptions.IgnoreCase);
        var video = Query("Win32_VideoController", "Name");
        var gpu = video.FirstOrDefault(s => Regex.IsMatch(s, @"NVIDIA|GeForce|Quadro|Radeon.*(RX\s*\d{3,4}\b|PRO\s+W\d|Vega\s+(56|64)|HD\s+[56789]\d{3}\b)|Arc.*\b[AB]\d{3}", RegexOptions.IgnoreCase)) ?? "";
        var sku=One("Win32_ComputerSystem","SystemSKUNumber").Split('#')[0];
        if(!Regex.IsMatch(sku,@"^[a-zA-Z0-9-]{4,18}$")||!sku.Any(char.IsDigit))sku="";
        return new { mobile, sku, model = string.IsNullOrWhiteSpace(model) ? (mobile ? "Laptop" : "Desktop") : model, maker, cpu, gpu, video, devices = Keyboards.Scan(mobile) };
    }
}
