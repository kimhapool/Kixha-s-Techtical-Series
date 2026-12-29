using NAudio.CoreAudioApi;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

static class SoundControl
{
    record Channel(string id,string name,int level,bool muted,bool active);
    record Endpoint(string id,string name,bool input,bool primary,bool calls,int rate,int bits,int count,int level,bool muted,int[] levels, List<Channel> apps);
    static int Percent(float x) => (int)Math.Round(100*Math.Clamp(x,0f,1f));
    static string Key(string id)=>Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(id)))[..24];
    static string Default(MMDeviceEnumerator all,DataFlow flow,Role role)
    {
        try{using var d=all.GetDefaultAudioEndpoint(flow,role);return d.ID;}catch{return "";}
    }
    static string Label(AudioSessionControl s)
    {
        if(s.IsSystemSoundsSession)return "시스템 소리";
        try {using var p=Process.GetProcessById((int)s.GetProcessID);return p.ProcessName;}
        catch {return "오디오 앱";}
    }
    static void Sessions(MMDevice d,Action<AudioSessionControl> run)
    {
        var list=d.AudioSessionManager.Sessions;
        for(int i=0;i<list.Count;i++)
        {
            using var s=list[i];
            if(s!=null&&(int)s.State!=2) run(s);
        }
    }
    public static object Snapshot()
    {
        List<Endpoint> result=[];
        using var all=new MMDeviceEnumerator();
        foreach(var flow in new[]{DataFlow.Render,DataFlow.Capture}){
            bool input=flow==DataFlow.Capture;
            var primary=Default(all,flow,Role.Multimedia);var calls=Default(all,flow,Role.Communications);
            foreach(var d in all.EnumerateAudioEndPoints(flow,DeviceState.Active)){
                using(d)try{
                    var v=d.AudioEndpointVolume;
                    int rate=0,bits=0,count=0;
                    try{using var client=d.AudioClient;var format=client.MixFormat;rate=format.SampleRate;bits=format.BitsPerSample;count=format.Channels;}catch{}
                    List<Channel> apps=[];
                    if(!input)try{
                        Sessions(d,s=>{
                            var volume=s.SimpleAudioVolume;
                            apps.Add(new(Key(s.GetSessionInstanceIdentifier),Label(s),Percent(volume.Volume),volume.Mute,(int)s.State==1));
                        });
                    }catch{ /* Sources can disappear at any time. */ }
                    int[] levels=[];
                    if(!input)try{levels=Enumerable.Range(0,Math.Min(8,v.Channels.Count)).Select(i=>Percent(v.Channels[i].VolumeLevelScalar)).ToArray();}catch{}
                    result.Add(new(Key(d.ID),d.FriendlyName,input,d.ID==primary,d.ID==calls,rate,bits,count,Percent(v.MasterVolumeLevelScalar),v.Mute,levels,apps));
                }catch{ /* Unplugged or unavailable endpoint. */ }
            }
        }
        return result.OrderByDescending(d=>d.primary).ToArray();
    }
    public static void Apply(JsonElement message)
    {
        var id=message.GetProperty("device").GetString();
        var field=message.GetProperty("field").GetString();
        var value=message.GetProperty("value").GetInt32();
        var session=message.TryGetProperty("session",out var entry)?entry.GetString():"";
        if(field is not ("volume" or "mute" or "channel")||value<0||value>100||field=="mute"&&value>1)
            throw new InvalidOperationException("음량 설정 범위를 확인하세요.");
        using var all=new MMDeviceEnumerator();
        foreach(var d in all.EnumerateAudioEndPoints(DataFlow.All,DeviceState.Active)){
            using(d){
                if(Key(d.ID)!=id)continue;
                if(!string.IsNullOrEmpty(session)){
                    if(d.DataFlow!=DataFlow.Render||field=="channel")break;
                    bool found=false;
                    Sessions(d,s=>{
                        if(Key(s.GetSessionInstanceIdentifier)!=session)return;
                        var vol=s.SimpleAudioVolume;
                        if(field=="volume")vol.Volume=value/100f;
                        else vol.Mute=value==1;
                        found=true;
                    });
                    if(!found)break;
                }else{
                    var volume=d.AudioEndpointVolume;
                    if(field=="channel"){
                        int channel=message.GetProperty("channel").GetInt32();
                        if(d.DataFlow!=DataFlow.Render||channel<0||channel>=Math.Min(8,volume.Channels.Count))
                            throw new InvalidOperationException("사용할 수 없는 채널입니다.");
                        volume.Channels[channel].VolumeLevelScalar=value/100f;
                    }else if(field=="volume")volume.MasterVolumeLevelScalar=value/100f;
                    else volume.Mute=value==1;
                }
                return;
            }
        }
        throw new InvalidOperationException("오디오 장치나 앱 연결을 확인하세요.");
    }
    public static void Panel(string? id)
    {
        var uri=id switch{
            "devices"=>"ms-settings:sound",
            "mixer"=>"ms-settings:apps-volume",
            "privacy"=>"ms-settings:privacy-microphone",
            "bluetooth"=>"ms-settings:bluetooth",
            "mono"=>"ms-settings:easeofaccess-audio",
            _=>throw new InvalidOperationException("지원하지 않는 오디오 설정입니다.")
        };
        Process.Start(new ProcessStartInfo(uri){ UseShellExecute=true });
    }
}
