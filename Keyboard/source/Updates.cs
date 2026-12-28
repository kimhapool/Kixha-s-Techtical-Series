using System.Diagnostics;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text;

static class Updates
{
    public static readonly string Current = typeof(Updates).Assembly.GetName().Version!.ToString(3);
    const string Feed = "https://raw.githubusercontent.com/kimhapool/Kixha-s-Techtical-Series/main/Keyboard/";
    const string PublicKey = "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEbceRdPiERFw08nrcQfo+q18dHvyfS8w3WhWsRUG7fUaYsTlk3YemvHX3hJczi7PX7imy8cj9CDVemNQbuX9qLA==";
    static readonly string Dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "KixhaSeries", "Updates");
    public record Manifest(string version, string sha256, string signature);
    static Manifest? ready;
    static readonly HttpClient http = new() { Timeout = TimeSpan.FromMinutes(3), MaxResponseContentBufferSize = 95_000_000 };
    public static string Name(Manifest m) => "Kixha-Techtical-Series-" + m.version + ".msi";
    public static bool Valid(Manifest m)
    {
        using var key = ECDsa.Create();
        key.ImportSubjectPublicKeyInfo(Convert.FromBase64String(PublicKey), out _);
        return Version.TryParse(m.version, out var v) && v.ToString(3) == m.version && m.sha256.Length == 64 && key.VerifyData(Encoding.UTF8.GetBytes(m.version + "\n" + m.sha256), Convert.FromBase64String(m.signature), HashAlgorithmName.SHA256);
    }
    public static bool Match(Manifest m, string path)
    {
        using var file = File.OpenRead(path);
        return Valid(m) && Convert.ToHexString(SHA256.HashData(file)) == m.sha256;
    }
    static bool busy;
    public static async Task<string> Check()
    {
        if (busy) return "확인 중";
        busy = true;
        try
        {
            Directory.CreateDirectory(Dir);
            var cache = Path.Combine(Dir, "ready.json");
            if (File.Exists(cache))
            {
                try
                {
                    var last = JsonSerializer.Deserialize<Manifest>(File.ReadAllText(cache))!;
                    if (Valid(last) && Version.Parse(last.version) > Version.Parse(Current) && Match(last, Path.Combine(Dir, Name(last)))) ready = last;
                    else File.Delete(cache);
                }
                catch { File.Delete(cache); }
            }
            var m = JsonSerializer.Deserialize<Manifest>(await http.GetStringAsync(Feed + "update.json?ts=" + DateTimeOffset.Now.ToUnixTimeSeconds()))!;
            if (!Valid(m)) return "업데이트 서명 확인 실패";
            if (Version.Parse(m.version) <= Version.Parse(Current)) return "최신 버전";
            if (ready != m)
            {
                var bytes = await http.GetByteArrayAsync(Feed + Name(m));
                if (Convert.ToHexString(SHA256.HashData(bytes)) != m.sha256) return "설치 파일 검증 실패";
                await File.WriteAllBytesAsync(Path.Combine(Dir, Name(m)), bytes);
                File.WriteAllText(cache, JsonSerializer.Serialize(m)); ready = m;
            }
            return $"종료 시 {m.version} 설치";
        }
        catch { return ready != null ? "종료 시 업데이트" : "연결 실패 · 자동 재시도 예정"; }
        finally { busy = false; }
    }
    public static void InstallOnExit()
    {
        try
        {
            if (ready == null) return;
            var path = Path.Combine(Dir, Name(ready));
            if (!Match(ready, path)) return;
            var installer = new ProcessStartInfo(Path.Combine(Environment.SystemDirectory, "msiexec.exe")) { UseShellExecute = false };
            foreach (var a in new[] { "/i", path, "/passive", "/norestart", "/L*v", Path.Combine(Dir, "update.log") }) installer.ArgumentList.Add(a);
            Process.Start(installer);
        }
        catch { MessageBox.Show("업데이트를 시작할 수 없습니다. 다음 실행 시 다시 시도합니다."); }
    }
}
