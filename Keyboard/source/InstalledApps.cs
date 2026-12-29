using Microsoft.Win32;
using System.Text;
using System.Text.RegularExpressions;
using Windows.Management.Deployment;

static class InstalledApps
{
    public record Entry(string name, string version, string publisher, string type);
    public record Snapshot(DateTime time, Entry[] apps, bool partial);
    const string Uninstall = @"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall";

    static string Clean(string? value) => Regex.Replace(value ?? "", @"[\s\p{Cc}\p{Cf}]+", " ").Trim();
    static string Field(RegistryKey key, string property) =>
        Clean(key.GetValue(property, null, RegistryValueOptions.DoNotExpandEnvironmentNames)?.ToString());

    public static async Task<Snapshot> Scan()
    {
        var rows = new List<Entry>();
        bool partial = false;
        foreach (var hive in new[] { RegistryHive.LocalMachine, RegistryHive.CurrentUser })
        foreach (var view in new[] { RegistryView.Registry64, RegistryView.Registry32 })
        {
            try
            {
                using var root = RegistryKey.OpenBaseKey(hive, view);
                using var list = root.OpenSubKey(Uninstall, false);
                if (list == null) continue;
                foreach (var id in list.GetSubKeyNames())
                {
                    try
                    {
                        using var app = list.OpenSubKey(id, false);
                        if (app == null || Field(app, "SystemComponent") == "1" ||
                            Field(app, "ParentKeyName") != "" ||
                            Regex.IsMatch(Field(app, "ReleaseType"), @"^(Update|Security Update|Hotfix|Update Rollup)$", RegexOptions.IgnoreCase))
                            continue;
                        string name = Field(app, "DisplayName");
                        if (name.Length > 0)
                            rows.Add(new(name, Field(app, "DisplayVersion"), Field(app, "Publisher"), "데스크톱"));
                    }
                    catch (Exception e) when (e is IOException or UnauthorizedAccessException or System.Security.SecurityException)
                    { partial = true; }
                }
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException or System.Security.SecurityException)
            { partial = true; }
        }

        try
        {
            var manager = new PackageManager();
            foreach (var package in manager.FindPackagesForUser(""))
            {
                try
                {
                    if (package.IsFramework || package.IsResourcePackage || package.IsBundle) continue;
                    var entries = await package.GetAppListEntriesAsync();
                    if (entries.Count == 0) continue;
                    var v = package.Id.Version;
                    string version = $"{v.Major}.{v.Minor}.{v.Build}.{v.Revision}";
                    string publisher = Clean(package.PublisherDisplayName);
                    foreach (var entry in entries)
                    {
                        string name = Clean(entry.DisplayInfo.DisplayName);
                        if (name == "" || name.StartsWith("ms-resource:", StringComparison.OrdinalIgnoreCase))
                            name = Clean(package.DisplayName);
                        if (name == "" || name.StartsWith("ms-resource:", StringComparison.OrdinalIgnoreCase))
                            name = Clean(package.Id.Name);
                        if (name.Length > 0) rows.Add(new(name, version, publisher, "패키지"));
                    }
                }
                catch (Exception ex) when (ex is not OutOfMemoryException) { partial = true; }
            }
        }
        catch (Exception ex) when (ex is not OutOfMemoryException) { partial = true; }

        var result = rows.DistinctBy(r => string.Join('\t', r.name, r.version, r.publisher), StringComparer.OrdinalIgnoreCase)
            .OrderBy(r => r.name, StringComparer.CurrentCultureIgnoreCase)
            .ThenBy(r => r.version).ThenBy(r => r.publisher).ToArray();
        return new(DateTime.Now, result, partial);
    }

    public static string Format(Snapshot snapshot)
    {
        var sb = new StringBuilder();
        sb.AppendLine("설치된 앱 목록");
        sb.AppendLine($"조회 일시\t{snapshot.time:yyyy-MM-dd HH:mm:ss}");
        sb.AppendLine($"앱 수\t{snapshot.apps.Length}");
        if (snapshot.partial) sb.AppendLine("일부 항목을 읽지 못했습니다.");
        sb.AppendLine();
        sb.AppendLine("앱 이름\t버전\t게시자\t유형");
        foreach (var item in snapshot.apps)
            sb.AppendLine(string.Join('\t', item.name, item.version, item.publisher, item.type));
        return sb.ToString();
    }

    public static void Write(Snapshot snapshot, string path)
    {
        if (!Path.GetExtension(path).Equals(".txt", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("확장자가 .txt인 파일을 선택하세요.");
        string temp = Path.Combine(Path.GetDirectoryName(path)!, "." + Guid.NewGuid().ToString("N") + ".tmp");
        try
        {
            using (var stream = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            using (var writer = new StreamWriter(stream, new UTF8Encoding(true)))
                writer.Write(Format(snapshot));
            File.Move(temp, path, true);
        }
        finally { try { File.Delete(temp); } catch (IOException) {} catch (UnauthorizedAccessException) {} }
    }

    public static string? ChoosePath(IWin32Window owner, Snapshot snapshot)
    {
        using var dialog = new SaveFileDialog {
            Title = "설치된 앱 목록 저장", Filter = "텍스트 파일 (*.txt)|*.txt", DefaultExt = "txt",
            FileName = $"설치된 앱 목록_{snapshot.time:yyyyMMdd_HHmmss}.txt",
            AddExtension = true, OverwritePrompt = true, RestoreDirectory = true,
            CheckPathExists = true, ValidateNames = true
        };
        return dialog.ShowDialog(owner) == DialogResult.OK ? dialog.FileName : null;
    }
}
