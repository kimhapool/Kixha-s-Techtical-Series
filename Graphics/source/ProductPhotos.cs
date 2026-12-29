using System.Collections.Concurrent;
using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Security.Cryptography;

static class ProductPhotos
{
    public record Photo(string picture,string source,string artist,string license,string model);
    static readonly HttpClient web = new(new HttpClientHandler{ AllowAutoRedirect=false, AutomaticDecompression=DecompressionMethods.All })
        { Timeout=TimeSpan.FromSeconds(10),MaxResponseContentBufferSize=9_000_000 };
    static ProductPhotos()=>web.DefaultRequestHeaders.UserAgent.ParseAdd("KixhaTechticalSeries/1.7 (+https://github.com/kimhapool/Kixha-s-Techtical-Series)");
    static readonly string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"KixhaSeries","Models");
    static readonly ConcurrentDictionary<string,Lazy<Task<Photo?>>> jobs=new();
    static readonly SemaphoreSlim limiter=new(3);
    static readonly SemaphoreSlim indexLock=new(1);
    static string[]? pages;
    static DateTime nextIndex;
    static readonly Dictionary<string,string[]> categories=new(){
        ["laptop"]=["laptop"],["cpu"]=[],["gpu"]=[],["screen"]=["monitor","tv","projector"],
        ["keyboard"]=["keyboard"],["mouse"]=["mouse"],["audio"]=["headphones","speaker","soundbar"]
    };
    static string Clean(string value)=>Regex.Replace(value.ToLowerInvariant().Replace("+","plus").Replace("®","").Replace("™",""),@"[^a-z0-9가-힣]","");
    static async Task<string[]> Pages(){
        await indexLock.WaitAsync();
        try{
            if(pages!=null&&DateTime.UtcNow<nextIndex)return pages;
            string path=Path.Combine(root,"catalog.txt");
            string[] old=[];
            if(File.Exists(path)&&new FileInfo(path).Length<4_000_000)old=await File.ReadAllLinesAsync(path);
            if(old.Length>0&&File.GetLastWriteTimeUtc(path)>DateTime.UtcNow.AddDays(-7)){
                nextIndex=DateTime.UtcNow.AddDays(1);return pages=old;
            }
            try{
                var map=await web.GetStringAsync("https://www.rtings.com/sitemap.xml");
                var matches=Regex.Matches(map,@"<loc>https://www\.rtings\.com/([a-z-]+/reviews/[a-z0-9-]+/[a-z0-9-]+)</loc>");
                var paths=matches.Select(m=>m.Groups[1].Value).Where(s=>!s.Contains("/by-")&&categories.Values.Any(a=>a.Contains(s.Split('/')[0]))).Distinct().ToArray();
                if(paths.Length>50){
                    try{await File.WriteAllLinesAsync(path,paths);}catch(IOException){}
                    nextIndex=DateTime.UtcNow.AddDays(1);return pages=paths;
                }
            }catch(HttpRequestException){}catch(OperationCanceledException){}
            nextIndex=DateTime.UtcNow.AddMinutes(10);return pages=old;
        }finally{indexLock.Release();}
    }
    public static string? Match(string kind,string name,IEnumerable<string> paths){
        if(!categories.TryGetValue(kind,out var groups))return null;
        var alias=Regex.Replace(name,@"^(?:Headphones|Speakers?|Headset|Microphone|헤드폰|헤드셋|스피커|이어폰|마이크)\s*\((.+)\)$","$1",RegexOptions.IgnoreCase);
        alias=Regex.Replace(alias,@"(^\d+ - | Hands-Free AG Audio$| Stereo$| \(Bluetooth\)$| Gaming Mouse$| Gaming Keyboard$| Mechanical Keyboard$)","",RegexOptions.IgnoreCase);
        alias=Regex.Replace(alias,@"^logi\b","Logitech",RegexOptions.IgnoreCase);
        alias=Regex.Replace(alias,@"^DELL\s+DELL\s+","Dell ",RegexOptions.IgnoreCase);
        alias=Regex.Replace(alias,@"^(?:Logitech )?G502 HERO(?: Gaming Mouse)?$","Logitech G502 HERO",RegexOptions.IgnoreCase);
        string norm=Clean(alias);
        var hits=new List<(int score,string path)>();
        foreach(var path in paths){
            if(!Regex.IsMatch(path,@"^[a-z-]+/reviews/[a-z0-9-]+/[a-z0-9-]+$"))continue;
            var part=path.Split('/');if(!groups.Contains(part[0]))continue;
            var brand=Clean(part[2]);var model=Clean(part[3]);
            var tail=Regex.Replace(model,@"(?:truly)?wireless$","");
            if(model.Length<2)continue;
            // Never accept a product solely because its name contains the query.
            if(norm==brand+model)hits.Add((4,path));
            else if(norm==brand+tail&&tail.Length>=3)hits.Add((3,path));
            else if(norm.Length>=5&&(norm.Any(char.IsDigit)||norm.Length>=6)&&(norm==model||norm==tail))
                hits.Add((norm==model?2:1,path));
        }
        var top=hits.OrderByDescending(x=>x.score).Take(2).ToArray();
        return top.Length==0||top.Length>1&&top[0].score==top[1].score?null:top[0].path;
    }
    static async Task<Photo?> Load(string url,string page,string artist,string model){
        var uri=new Uri(url);
        if(uri.Scheme!="https"||!uri.IsDefaultPort||!string.IsNullOrEmpty(uri.UserInfo)||!new[]{"i.rtings.com","www.nvidia.com","www.amd.com","www.atk.store","cdn.shopify.com","img.danuri.io"}.Contains(uri.Host))return null;
        byte[] data=await web.GetByteArrayAsync(uri);
        if(data.Length<12000)return null;
        string type=data[0]==255&&data[1]==216?"jpeg":data[0]==137&&data[1]==80?"png":Encoding.ASCII.GetString(data,8,4)=="WEBP"?"webp":"";
        if(type=="")return null;
        if(type!="webp"){
            using var stream=new MemoryStream(data);
            using var im=Image.FromStream(stream,false,false);
            if(Math.Max(im.Width,im.Height)<(uri.Host=="img.danuri.io"?500:960)||im.Width*(long)im.Height>30000000)return null;
        }
        return new("data:image/"+type+";base64,"+Convert.ToBase64String(data),page,artist,"제품 사진",model);
    }
    static async Task<Photo?> Review(string path,string name,string? code=null){
        string url="https://www.rtings.com/"+path;
        var html=await web.GetStringAsync(url);
        if(code!=null){
            string summary=Regex.Match(html,"<meta (?:name=\"description\"|property=\"og:description\") content=\"([^\"]+)\"",RegexOptions.IgnoreCase).Groups[1].Value;
            if(!Regex.IsMatch(summary,@"(?:\bThis |\()"+Regex.Escape(code)+@"(?: model\b|\))",RegexOptions.IgnoreCase))return null;
        }
        var m=Regex.Match(html,@"https://i\.rtings\.com/assets/products/[a-z0-9_-]+/[a-z0-9_-]+/design-medium\.jpg",RegexOptions.IgnoreCase);
        if(!m.Success)return null;
        var title=WebUtility.HtmlDecode(Regex.Match(html,"<title>([^<]+?) Review",RegexOptions.IgnoreCase).Groups[1].Value);
        if(title.Length==0)return null;
        foreach(string size in new[]{"large","medium"}){
            try{
                if(await Load(m.Value.Replace("medium.jpg",size+".jpg"),url,"RTINGS.com",title) is {} image)return image;
            }catch(HttpRequestException){}
        }
        return null;
    }
    static async Task<Photo?> Catalog(string kind,string name){
        var q=name;
        if(kind=="cpu"){
            var code=Regex.Match(name,@"(?:i[3579]-\d{4,5}[A-Z]{0,3}|(?<=Ryzen [3579] )\d{4}[A-Z0-9]{0,6}|(?<=Core Ultra [579] )\d{3}[A-Z]{0,3})\b",RegexOptions.IgnoreCase);
            if(!code.Success)return null;
            q=code.Value;
        }
        var html=await web.GetStringAsync("https://search.danawa.com/?query="+Uri.EscapeDataString(q));
        foreach(Match item in Regex.Matches(html,@"<img alt=""([^""]{1,250})""[^>]{0,1500}?src=""(https://img\.danuri\.io/catalog-image/[a-zA-Z0-9/._-]+)")){
            var title=Regex.Replace(WebUtility.HtmlDecode(item.Groups[1].Value),"<[^>]+>","").Trim();
            if(kind=="cpu"){
                if(!Regex.IsMatch(title,@"^(AMD\s+라이젠|인텔\s+코어).{0,35}(?<![A-Za-z0-9])"+Regex.Escape(q)+@"(?:\s*\([^)]{1,20}\))*$",RegexOptions.IgnoreCase))continue;
            }else{
                var canonical=title.Replace("로지텍","Logitech").Replace("커세어","Corsair").Replace("키크론","Keychron").Replace("오멘","OMEN").Replace("레이저","Razer").Replace("지포스","GeForce").Replace("라데온","Radeon").Replace("소니","Sony").Replace("삼성전자","Samsung");
                if(Clean(Regex.Replace(canonical,@"\s*\(정품\)$",""))!=Clean(name))continue;
            }
            var source="https://search.danawa.com/?query="+Uri.EscapeDataString(q);
            return await Load(item.Groups[2].Value,source,"다나와",title);
        }
        return null;
    }
    static async Task<Photo?> Find(string kind,string name){
        if(kind=="gpu"&&Regex.Match(name,@"^(?:NVIDIA )?GeForce RTX ([345]0)([6789]0)$",RegexOptions.IgnoreCase) is {Success:true} n){
            string series=n.Groups[1].Value,model=series+n.Groups[2].Value;
            string page="https://www.nvidia.com/en-us/geforce/graphics-cards/"+series+"-series/rtx-"+model+"/";
            try{
                var html=await web.GetStringAsync(page);
                var image=Regex.Match(html,@"https://www\.nvidia\.com/content/dam/[^""'\s<>]+?"+model+@"[^""'\s<>]*?og[^""'\s<>]*?\.jpg",RegexOptions.IgnoreCase);
                if(image.Success&&!image.Value.Contains("ti-",StringComparison.OrdinalIgnoreCase)&&await Load(image.Value,page,"NVIDIA",name) is {} gpu)return gpu;
            }catch(Exception e) when(e is HttpRequestException or TaskCanceledException or ArgumentException){}
        }
        if(categories[kind].Length!=0&&Match(kind,name,await Pages()) is {} path){
            try{if(await Review(path,name) is {} p)return p;}catch(Exception e) when(e is HttpRequestException or TaskCanceledException or ArgumentException){}
        }
        if(kind=="laptop"&&Regex.Match(name,@"^(?:Dell )?(XPS (?:13|14|15|16)(?: Plus)?) (\d{4})$",RegexOptions.IgnoreCase) is {Success:true} pc){
            var stem="laptop/reviews/dell/"+pc.Groups[1].Value.Replace(' ','-').ToLowerInvariant()+"-";
            foreach(var candidate in (await Pages()).Where(s=>s.StartsWith(stem)&&Regex.IsMatch(s[stem.Length..],@"^20\d\d$")).OrderDescending().Take(4)){
                try{if(await Review(candidate,name,pc.Groups[2].Value) is {} laptop)return laptop;}catch(HttpRequestException){}
            }
        }
        // No raw PnP IDs, user-assigned audio names or serials in search queries.
        if(!Regex.IsMatch(name,@"^(AMD |Intel |NVIDIA |GeForce |Dell |HP |Apple |Lenovo |ASUS |MSI |LG |Samsung |Acer |BenQ |Gigabyte |Logitech |Razer |VXE |Keychron |Sony |JBL |Bose |Corsair |HyperX |SteelSeries |Sennheiser |Audio-Technica |Shure |AKG |Anker |Microsoft )",RegexOptions.IgnoreCase)||!name.Any(char.IsDigit)||Regex.IsMatch(name,@"\d{8}|[a-z\d]{14,}|\b(?:HID|Serial|SN|Bluetooth Device|Audio Device)\b",RegexOptions.IgnoreCase))return null;
        if(kind=="keyboard"&&name.StartsWith("Keychron ",StringComparison.OrdinalIgnoreCase)){
            try{
                var json=await web.GetStringAsync("https://www.keychron.com/search/suggest.json?q="+Uri.EscapeDataString(name)+"&resources%5Btype%5D=product");
                using var d=JsonDocument.Parse(json);
                foreach(var item in d.RootElement.GetProperty("resources").GetProperty("results").GetProperty("products").EnumerateArray()){
                    var title=item.GetProperty("title").GetString()??"";
                    var baseName=Regex.Replace(title,@" (QMK|Wireless|Mechanical|Custom|Wired|Aluminum|Ultra-Slim|RGB|Keyboard)\b.*$","",RegexOptions.IgnoreCase);
                    if(Clean(baseName)!=Clean(name)||Regex.IsMatch(title,@"version|keycaps|case|plate|palm rest",RegexOptions.IgnoreCase))continue;
                    if(await Load(item.GetProperty("image").GetString()??"","https://www.keychron.com"+item.GetProperty("url").GetString()?.Split('?')[0],"Keychron",title) is {} k)return k;
                }
            }catch{}
        }
        if(kind!="audio"&&await Photos.Lookup(name,kind=="mouse") is {} p2){
            var match=JsonSerializer.SerializeToElement(p2);
            string Get(string x)=>match.GetProperty(x).GetString()??"";
            return new(Get("picture"),Get("source"),Get("artist"),Get("license"),name);
        }
        return kind=="audio"&&!Regex.IsMatch(name,@"^[a-zA-Z-]+ [a-zA-Z0-9+.-]{2,24}$")?null:await Catalog(kind,name);
    }
    static async Task<Photo?> Cached(string key,string kind,string name){
        await limiter.WaitAsync();
        Photo? saved=null;
        try{
            Directory.CreateDirectory(root);
            string file=Path.Combine(root,key+".json");
            if(File.Exists(file)&&new FileInfo(file).Length<12500000){
                try{saved=JsonSerializer.Deserialize<Photo>(await File.ReadAllTextAsync(file));}catch(JsonException){}
                if(saved!=null&&File.GetLastWriteTimeUtc(file)>DateTime.UtcNow.AddDays(-30))return saved;
            }
            var hit=await Find(kind,name);
            if(hit==null)return saved;
            try{
                await File.WriteAllTextAsync(file+".part",JsonSerializer.Serialize(hit));
                File.Move(file+".part",file,true);
                foreach(var stale in new DirectoryInfo(root).GetFiles("*.json").OrderByDescending(x=>x.LastWriteTimeUtc).Skip(40))stale.Delete();
            }catch(IOException){}catch(UnauthorizedAccessException){}
            return hit;
        }catch{return saved;}finally{limiter.Release();}
    }
    public static async Task<Photo?> Get(string kind,string name){
        name=Regex.Replace(name.Trim(),@"\s+"," ");
        name=Regex.Replace(name,@"\((?:R|TM)\)|[®™]","",RegexOptions.IgnoreCase).Trim();
        if(!categories.ContainsKey(kind)||!Regex.IsMatch(name,@"^[\p{L}\d ()._+\-]{3,90}$")||
           Regex.IsMatch(name,@"(receiver|dongle|virtual|touchpad|trackpad|HID-compliant|^USB Mouse$|^USB Keyboard$|\d{9,})",RegexOptions.IgnoreCase))return null;
        string key=Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(kind+"|"+name)));
        var job=jobs.GetOrAdd(key,_=>new Lazy<Task<Photo?>>(()=>Cached(key,kind,name)));
        try{return await job.Value;}finally{jobs.TryRemove(new KeyValuePair<string,Lazy<Task<Photo?>>>(key,job));}
    }
}
