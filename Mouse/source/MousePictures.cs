using System.Text.Json;
using System.Text.RegularExpressions;
using System.Security.Cryptography;
using System.Text;

static class MousePictures
{
    static readonly HttpClient web=new(new HttpClientHandler { AllowAutoRedirect=false })
        { Timeout=TimeSpan.FromSeconds(9), MaxResponseContentBufferSize=5_000_000 };
    const string Atk="https://www.atk.store/products/vxe-dragonfly-r1-series-wireless-mouse";
    const string Cdn="https://www.atk.store/cdn/shop/files/";
    static readonly string cache=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"KixhaSeries","MousePhotos");
    public record Picture(string picture,string source,string artist,string license);
    public static bool R1(string name)=>Regex.IsMatch(name,@"\bVXE\s*(DRAGONFLY\s*)?R1(\s*(SE\+?|S|N|PRO(\s*MAX)?))?\s*$",RegexOptions.IgnoreCase);
    static bool Supported(string name) => Regex.IsMatch(name,@"^[\p{L}\d ()_.+-]{4,76}$") && name.Any(char.IsDigit)
        && !Regex.IsMatch(name,@"\d{9,}|receiver|touchpad|trackpad|hid-compliant|input device|포인팅 장치|터치패드|virtual|dongle",RegexOptions.IgnoreCase);
    public static async Task<Picture?> Get(string name,bool white)
    {
        if(!Supported(name))return null;
        string key=Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(name+(white?"-white":"-black"))));
        string file=Path.Combine(cache,key+".json");
        Picture? saved=null;
        try
        {
            if(File.Exists(file)&&new FileInfo(file).Length<=7_000_000){
                saved=JsonSerializer.Deserialize<Picture>(await File.ReadAllTextAsync(file));
                if(saved!=null&&File.GetLastWriteTimeUtc(file)>DateTime.UtcNow.AddDays(-30))return saved;
            }
        }catch{ }
        try{
            Picture? result=null;
            if(R1(name)){
                var color=white?"White":"Black";
                var bytes=await web.GetByteArrayAsync(Cdn+"R1_"+color+".jpg?v=1756979095&width=1200");
                if(bytes.Length>1024&&bytes[0]==255&&bytes[1]==216)
                    result=new("data:image/jpeg;base64,"+Convert.ToBase64String(bytes),Atk,"ATK · VXE Dragonfly R1 Series","제품 사진");
            }else if(await Photos.Lookup(name,true) is {} photo){
                result=JsonSerializer.Deserialize<Picture>(JsonSerializer.Serialize(photo));
            }
            if(result==null)return saved;
            try{
                Directory.CreateDirectory(cache);
                await File.WriteAllTextAsync(file,JsonSerializer.Serialize(result));
            }catch{ }
            return result;
        }catch{return saved;}
    }
}
