using System.Runtime.InteropServices;

sealed class UsageMonitor : IDisposable
{
    public record Sample(double? cpu, double? ram, double? gpu, double? used, double? total);

    [DllImport("kernel32.dll")]
    static extern bool GetSystemTimes(out ulong idle, out ulong kernel, out ulong user);

    [StructLayout(LayoutKind.Sequential)]
    struct Memory
    {
        public uint length, load;
        public ulong total, free, page, pageFree, address, addressFree, extended;
    }

    [DllImport("kernel32.dll")]
    static extern bool GlobalMemoryStatusEx(ref Memory status);

    ulong lastIdle, lastTime;
    readonly GpuCounters engine = new();
    public void Dispose() => engine.Dispose();

    public Sample Read()
    {
        double? cpu = null, ram = null, used = null, total = null;
        if (GetSystemTimes(out ulong idle, out ulong kernel, out ulong user))
        {
            ulong now = kernel + user; // Kernel time includes idle time.
            if (lastTime != 0 && now > lastTime && idle >= lastIdle)
                cpu = Math.Clamp(100 * (1 - (idle - lastIdle) / (double)(now - lastTime)), 0, 100);
            lastIdle = idle;
            lastTime = now;
        }
        var m = new Memory { length = (uint)Marshal.SizeOf<Memory>() };
        if (GlobalMemoryStatusEx(ref m) && m.total > 0 && m.free <= m.total)
        {
            ram = 100.0 * (m.total - m.free) / m.total;
            used = (m.total - m.free) / 1073741824.0;
            total = m.total / 1073741824.0;
        }
        return new(cpu, ram, engine.Read(), used, total);
    }

    sealed class GpuCounters : IDisposable
    {
        [DllImport("pdh.dll", CharSet = CharSet.Unicode)]
        static extern uint PdhOpenQueryW(string? source, nuint data, out nint query);
        [DllImport("pdh.dll", CharSet = CharSet.Unicode)]
        static extern uint PdhAddEnglishCounterW(nint query, string path, nuint data, out nint counter);
        [DllImport("pdh.dll")] static extern uint PdhCollectQueryData(nint query);
        [DllImport("pdh.dll")] static extern uint PdhCloseQuery(nint query);
        [DllImport("pdh.dll")]
        static extern uint PdhGetFormattedCounterArrayW(nint counter, uint format, ref uint size, out uint count, nint buffer);

        [StructLayout(LayoutKind.Sequential)]
        struct Item { public nint name; public uint status; public double value; }
        const uint More = 0x800007D2, Double = 0x200;
        nint query, counter, buffer;
        uint capacity;
        long retryAfter;
        bool primed;

        public void Dispose()
        {
            if (query != 0) PdhCloseQuery(query);
            if (buffer != 0) Marshal.FreeHGlobal(buffer);
            query = counter = buffer = 0;
            capacity = 0;
            primed = false;
        }
        double? Retry()
        {
            Dispose();
            retryAfter = Environment.TickCount64 + 15000;
            return null;
        }
        public double? Read()
        {
            if (Environment.TickCount64 < retryAfter) return null;
            try
            {
                if (query == 0 && (PdhOpenQueryW(null, 0, out query) != 0 ||
                    PdhAddEnglishCounterW(query, @"\GPU Engine(*)\Utilization Percentage", 0, out counter) != 0))
                    return Retry();
                if (PdhCollectQueryData(query) != 0) return Retry();
                if (!primed) { primed = true; return null; }

                for (int attempt = 0; attempt < 3; attempt++)
                {
                    uint bytes = capacity;
                    uint code = PdhGetFormattedCounterArrayW(counter, Double, ref bytes, out uint count, buffer);
                    if (code == More)
                    {
                        bytes = 0;
                        if (PdhGetFormattedCounterArrayW(counter, Double, ref bytes, out _, 0) != More ||
                            bytes == 0 || bytes > 32 * 1024 * 1024) return Retry();
                        capacity = bytes + 4096;
                        buffer = Marshal.ReAllocHGlobal(buffer, (nint)capacity);
                        continue;
                    }
                    int stride = Marshal.SizeOf<Item>();
                    if (code != 0 || count > capacity / stride) return Retry();

                    // Share one physical engine between its PID counters. Do not add
                    // percentages from different engines or different adapters.
                    var loads = new Dictionary<string,double>(StringComparer.OrdinalIgnoreCase);
                    for (int i = 0; i < count; i++)
                    {
                        var item = Marshal.PtrToStructure<Item>(buffer + stride * i);
                        if (item.status > 1 || !double.IsFinite(item.value) || item.value < 0) continue;
                        string name = Marshal.PtrToStringUni(item.name) ?? "";
                        int start = name.IndexOf("luid_", StringComparison.OrdinalIgnoreCase);
                        int end = name.IndexOf("_engtype_", StringComparison.OrdinalIgnoreCase);
                        if (start < 0 || end <= start) continue;
                        string key = name[start..end];
                        loads[key] = loads.GetValueOrDefault(key) + item.value;
                    }
                    return loads.Count > 0 ? Math.Min(100, loads.Values.Max()) : null;
                }
                return null;
            }
            catch (Exception e) when (e is DllNotFoundException or EntryPointNotFoundException)
            {
                return Retry();
            }
        }
    }
}
