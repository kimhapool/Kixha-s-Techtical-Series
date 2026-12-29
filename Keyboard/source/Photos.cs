using System.Text.Json;
using System.Text.RegularExpressions;

static class Photos
{
    static readonly HttpClient fetch = new(new HttpClientHandler { AllowAutoRedirect = false }) { Timeout = TimeSpan.FromSeconds(9), MaxResponseContentBufferSize = 6_000_000 };
    static Photos() => fetch.DefaultRequestHeaders.UserAgent.ParseAdd("KixhaTechticalSeries/1.0 (+https://github.com/kimhapool/Kixha-s-Techtical-Series)");
    public static async Task<object?> Lookup(string model, bool mouse = false)
    {
        if (!Regex.IsMatch(model, @"^[\p{L}\d ()_.+-]{4,80}$") || !model.Any(char.IsDigit) || Regex.IsMatch(model, @"\d{10,}")) return null;
        try
        {
            var query = Uri.EscapeDataString("\"" + model + "\" filetype:bitmap");
            var url = "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url%7Csize%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName&gsrsearch=" + query;
            using var doc = JsonDocument.Parse(await fetch.GetStringAsync(url));
            foreach (var entry in doc.RootElement.GetProperty("query").GetProperty("pages").EnumerateObject())
            {
                var title = entry.Value.GetProperty("title").GetString()!;
                var label=Regex.Replace(title,@"^File:|\.(jpe?g|png)$","",RegexOptions.IgnoreCase);
                label=Regex.Replace(label,@"( (?:front|top|view|mouse|headphones|keyboard|laptop|monitor|cpu|gpu|[0-9]{1,2}))+$","",RegexOptions.IgnoreCase);
                if (!label.Equals(model,StringComparison.OrdinalIgnoreCase) || Regex.IsMatch(title, "bottom|disassembl|repair|motherboard|internals|hinge|charger|adapter|manual|battery", RegexOptions.IgnoreCase)) continue;
                if(mouse && (!Regex.IsMatch(title,@"(?<![\p{L}\d])"+Regex.Escape(model)+@"(?![\p{L}\d+])",RegexOptions.IgnoreCase) || Regex.IsMatch(title,"receiver|switch|dongle|teardown|pcb|box|package",RegexOptions.IgnoreCase))) continue;
                var item = entry.Value.GetProperty("imageinfo")[0];
                if (item.GetProperty("width").GetInt32() < 950 || item.GetProperty("width").GetInt32() > 6000 || item.GetProperty("height").GetInt32() > 5000 || item.GetProperty("size").GetInt32() > 5_000_000) continue;
                var uri = new Uri(item.GetProperty("url").GetString()!);
                if (uri.Scheme != "https" || uri.Host != "upload.wikimedia.org" || !uri.IsDefaultPort) continue;
                var meta = item.GetProperty("extmetadata");
                string Field(string key) => Regex.Replace(meta.GetProperty(key).GetProperty("value").GetString() ?? "", "<[^>]+>", "");
                string license = Field("LicenseShortName"), artist = Field("Artist");
                if (!Regex.IsMatch(license, @"^CC (BY|BY-SA) [234]\.0$|^CC0$|^Public domain$")) continue;
                var bytes = await fetch.GetByteArrayAsync(uri);
                string type = bytes.Length > 10 && bytes[0] == 255 && bytes[1] == 216 ? "jpeg" : bytes.Length > 10 && bytes[0] == 137 && bytes[1] == 80 ? "png" : "";
                if (type != "") return new { picture = $"data:image/{type};base64," + Convert.ToBase64String(bytes), source = item.GetProperty("descriptionurl").GetString(), license, artist };
            }
        }
        catch { /* The local model label and photo picker remain usable offline. */ }
        return null;
    }
}
