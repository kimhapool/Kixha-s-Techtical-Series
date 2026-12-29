using System.Text;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Security.Cryptography;

// Only device metadata is queried. No keyboard input hook or background capture.
static class Keyboards
{
    public record Device(string id, string name, string transport, bool external, int keys, string usb, bool sharedMouse);
    [StructLayout(LayoutKind.Sequential)] struct Raw { public nint handle; public uint type; }
    [StructLayout(LayoutKind.Sequential)]
    readonly struct Prop(Guid id, uint number)
    {
        public readonly Guid id = id;
        public readonly uint number = number;
    }
    [DllImport("user32.dll")] static extern uint GetRawInputDeviceList([Out] Raw[]? list, ref uint count, int size);
    [DllImport("user32.dll", EntryPoint = "GetRawInputDeviceInfoW")] static extern uint ReadRaw(nint device, uint cmd, [In, Out] byte[]? data, ref uint size);
    [DllImport("cfgmgr32.dll", CharSet = CharSet.Unicode)] static extern int CM_Locate_DevNodeW(out uint node, string path, uint flags);
    [DllImport("cfgmgr32.dll")] static extern int CM_Get_Parent(out uint parent, uint child, uint flags);
    [DllImport("cfgmgr32.dll", CharSet = CharSet.Unicode)] static extern int CM_Get_Device_IDW(uint node, StringBuilder text, int length, uint flags);
    [DllImport("cfgmgr32.dll")] static extern int CM_Get_DevNode_PropertyW(uint node, in Prop key, out int type, [Out] byte[] buffer, ref int size, uint flags);
    static readonly Prop Friendly = new(new("A45C254E-DF1C-4EFD-8020-67D146A850E0"), 14);
    static readonly Prop BusName = new(new("540B947E-8B40-45BC-A8A2-6A0B894CBDA2"), 4);
    static readonly Prop Removal = new(new("A45C254E-DF1C-4EFD-8020-67D146A850E0"), 33);
    static readonly Prop Container = new(new("8C7ED206-3F8A-4827-B3AB-AE9E1FAEFC6C"), 2);
    static byte[] Property(uint node, Prop key)
    {
        byte[] bytes = new byte[1024]; int n = bytes.Length;
        return CM_Get_DevNode_PropertyW(node, key, out _, bytes, ref n, 0) == 0 ? bytes[..n] : [];
    }
    static string Id(uint node)
    {
        var text = new StringBuilder(512);
        return CM_Get_Device_IDW(node, text, text.Capacity, 0) == 0 ? text.ToString().ToUpperInvariant() : "";
    }
    static IEnumerable<(string path, int count, bool mouse)> Interfaces()
    {
        uint n = 0; int size = Marshal.SizeOf<Raw>();
        if (GetRawInputDeviceList(null, ref n, size) == uint.MaxValue || n > 4096) yield break;
        var list = new Raw[n]; uint got = GetRawInputDeviceList(list, ref n, size);
        if (got == uint.MaxValue) yield break;
        foreach (var device in list.Take((int)got))
        {
            if (device.type > 1) continue;
            uint len = 1024; var name = new byte[2048];
            if (ReadRaw(device.handle, 0x20000007, name, ref len) == uint.MaxValue) continue;
            var path = Encoding.Unicode.GetString(name).TrimEnd('\0').ToUpperInvariant();
            if (!path.StartsWith(@"\\?\")) continue;
            path = path.Substring(4).Split("#{")[0].Replace('#', '\\');
            uint bytes = 32; byte[] info = new byte[bytes]; info[0] = 32;
            int keys = ReadRaw(device.handle, 0x2000000B, info, ref bytes) == uint.MaxValue ? 0 : BitConverter.ToInt32(info, device.type == 0 ? 12 : 28);
            yield return (path, keys, device.type == 0);
        }
    }
    static bool Has(string value, string pattern) => Regex.IsMatch(value, pattern, RegexOptions.IgnoreCase);
    static string Token(string key) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(key)))[..20];
    static string ContainerId(uint node) => Convert.ToHexString(Property(node, Container));
    public static Device[] Scan(bool mobile, bool mice = false)
    {
        var items = Interfaces().ToList();
        var mouseIds = new HashSet<string>();
        foreach (var item in items.Where(i => i.mouse))
            if (CM_Locate_DevNodeW(out var m, item.path, 0) == 0 && ContainerId(m) is { Length: > 0 } c) mouseIds.Add(c);
        var result = new Dictionary<string, Device>();
        foreach (var item in items.Where(i => i.mouse == mice))
        {
            if (CM_Locate_DevNodeW(out var node, item.path, 0) != 0) continue;
            var container = ContainerId(node);
            string name = "", transport = "", usb = "", identity = item.path;
            bool removable = false, virtualDevice = false;
            for (int i = 0; i < 9; i++)
            {
                var path = Id(node);
                if (Has(path, @"^(LGHUBDEVICE|VIRTUAL|SWD|VMBUS|RDP|BUTTONCONVERTER|ROOT)\\|^HID\\CONVERTEDDEVICE")) { virtualDevice = true; break; }
                if (Has(path, @"^(PCI|ACPI_HAL)\\|^USB\\(ROOT|HUB)")) break;
                var label = Encoding.Unicode.GetString(Property(node, BusName)).Trim('\0', ' ');
                if(label.Length==0&&Has(path,@"^(BTH|BLUETOOTH)"))label=Encoding.Unicode.GetString(Property(node,Friendly)).Trim('\0',' ');
                if (label.Length>0&&(name.Length==0||Has(name,@"^(HID|USB|Bluetooth|Wireless) (Keyboard|Mouse|Input Device)$")))name=label;
                var policy = Property(node, Removal);
                if (policy.Length == 4 && BitConverter.ToUInt32(policy) is 2 or 3) removable = true;
                var ids = Regex.Match(path, @"VID_(?:000[12])?([0-9A-F]{4}).*?PID_([0-9A-F]{4})");
                if (ids.Success && usb == "") usb = ids.Groups[1].Value + ids.Groups[2].Value;
                if (Has(path, @"^(BTH|BLUETOOTH)")) { transport = "Bluetooth"; identity = path; break; }
                if (path.StartsWith(@"USB\"))
                {
                    transport = "USB"; identity = path;
                    if (!path.Contains("&MI_")) break;
                }
                if (path.StartsWith(@"ACPI\")) { transport = "ACPI"; break; }
                if (CM_Get_Parent(out var parent, node, 0) != 0) break;
                node = parent;
            }
            if (virtualDevice || transport.Length == 0) continue;
            bool namedKeyboard = Has(name, @"keyboard|kbd|키보드|tkl|keychron|wooting|ducky|leopold|huntsman|blackwidow|g915|g913|g pro x tkl");
            if (mice)
            {
                if (namedKeyboard && !Has(name, "mouse|receiver|터치패드")) continue;
                var type = transport == "ACPI" ? "내장" : transport;
                var key = container.Length == 32 && !container.StartsWith("00000000") ? container : identity;
                if (!result.TryGetValue(key, out var existing) || existing.keys < item.count)
                    result[key] = new Device("", name.Length > 0 ? name : type + " 포인팅 장치", type, transport != "ACPI", item.count, usb, false);
                continue;
            }
            if (usb == "3554F58F" || Has(name, @"mouse|gaming mice|마우스|trackpad|touchpad|headset|controller|gamepad|vxe r1|virhid")) continue;
            bool shared = !namedKeyboard && mouseIds.Contains(container) && transport == "USB" && removable && !Has(name, "receiver|dongle|wireless|2.4g");
            bool builtIn = mobile && (transport == "ACPI" || transport == "USB" && (!removable || usb == "0C457D1C"));
            string id = builtIn ? "internal" : Token(container.Length == 32 && !container.StartsWith("00000000") ? container : identity);
            string labelText = name.Length > 0 ? name : builtIn ? "내장 키보드" : transport + " 키보드";
            if (result.TryGetValue(id, out var old) && (old.transport == "USB" || transport == "ACPI")) continue;
            result[id] = new Device(id, labelText, transport, !builtIn, item.count, usb, shared);
        }
        if (!mice && mobile && !result.ContainsKey("internal")) result["internal"] = new("internal", "내장 키보드", "ACPI", false, 0, "", false);
        return result.Values.OrderByDescending(d => d.external).ThenBy(d => d.id).ToArray();
    }
}
