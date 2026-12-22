using System;
using System.IO;
using System.IO.Compression;
using System.Drawing;
using System.Diagnostics;
using System.Windows.Forms;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using Microsoft.Win32;
[assembly:AssemblyTitle("Forma Home")]
[assembly:AssemblyProduct("Forma Home")]
[assembly:AssemblyVersion("1.1.0.0")]

internal static class Forma {
    static readonly string Local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    static readonly string Dir=Path.Combine(Local,"Programs","Forma Home");
    static readonly string Exe=Path.Combine(Dir,"Forma.exe");
    static readonly string Data=Path.Combine(Local,"Forma Home","Data");
    static readonly string Key=@"Software\Microsoft\Windows\CurrentVersion\Uninstall\FormaHome";
    static readonly string[] links={
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"Forma Home.lnk"),
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),"Forma Home.lnk")
    };
    static string Q(string str){return "\""+str+"\"";}
    static void Shortcut(string file){
        var shellType=Type.GetTypeFromProgID("WScript.Shell");
        dynamic shell=Activator.CreateInstance(shellType);
        dynamic link=shell.CreateShortcut(file);
        link.TargetPath=Exe;link.WorkingDirectory=Dir;link.Description="Forma Home";link.IconLocation=Exe+",0";link.Save();
        Marshal.FinalReleaseComObject(link);Marshal.FinalReleaseComObject(shell);
    }
    static void Register(){
        foreach(string path in links) {try {Shortcut(path);} catch(Exception){}}
        using(var k=Registry.CurrentUser.CreateSubKey(Key)){
            k.SetValue("DisplayName","Forma Home");
            k.SetValue("DisplayVersion","1.1.0");
            k.SetValue("DisplayIcon",Exe);
            k.SetValue("InstallLocation",Dir);
            k.SetValue("UninstallString",Q(Exe)+" --uninstall");
            k.SetValue("NoModify",1);k.SetValue("NoRepair",1);
        }
    }
    static void Stop(){
        try{
            var req=(System.Net.HttpWebRequest)System.Net.WebRequest.Create("http://127.0.0.1:43821/desktop/control");
            req.Method="POST";req.ContentType="application/json";req.Timeout=3000;req.AllowAutoRedirect=false;req.Proxy=null;
            req.Headers.Add("X-Forma-Desktop","1");req.Headers.Add("Origin","http://127.0.0.1:43821");
            byte[] body=System.Text.Encoding.UTF8.GetBytes("{\"event\":\"quit\"}");
            req.ContentLength=body.Length;
            using(var dest=req.GetRequestStream()){dest.Write(body,0,body.Length);}
            req.GetResponse().Close();Thread.Sleep(650);
        }catch{}
    }
    static void Remove(){
        Thread.Sleep(700);
        Stop();
        foreach(var l in links)if(File.Exists(l))File.Delete(l);
        foreach(var name in new string[]{"desktop/THIRD-PARTY-NOTICES.txt","desktop/Addon.js","desktop/Forma.html","desktop/index.html","launch.cjs","server.cjs","node.exe","LICENSE.txt","NOTICES.txt","Forma.exe"}){
            var file=Path.Combine(Dir,name);
            if(File.Exists(file))File.Delete(file);
        }
        foreach(var path in new[]{Path.Combine(Dir,"desktop"),Dir})
            if(Directory.Exists(path)&&Directory.GetFileSystemEntries(path).Length==0)Directory.Delete(path);
        Registry.CurrentUser.DeleteSubKey(Key,false);
        MessageBox.Show("Forma Home was removed. Your saved records were kept.","Forma Home");
    }
    static void Launch(string root,string data,int port,bool test){
        var cfg=new ProcessStartInfo(Path.Combine(root,"node.exe"),Q(Path.Combine(root,"launch.cjs"))+" "+Q(data)+" "+port);
        cfg.WorkingDirectory=root;cfg.CreateNoWindow=true;cfg.UseShellExecute=false;cfg.RedirectStandardError=true;cfg.RedirectStandardOutput=true;
        cfg.EnvironmentVariables.Remove("NODE_OPTIONS");cfg.EnvironmentVariables.Remove("NODE_PATH");
        using(var p=Process.Start(cfg)){
            if(!p.WaitForExit(24000))throw new Exception("Forma is taking too long to open. Check the local address and try again.");
            if(p.ExitCode!=0)throw new Exception(p.StandardError.ReadToEnd());
            var addr=p.StandardOutput.ReadToEnd().Trim();
            if(addr!="http://127.0.0.1:"+port+"/")throw new Exception("Unexpected local address.");
            if(!test)Process.Start(new ProcessStartInfo(addr){UseShellExecute=true});
        }
    }
#if SETUP
    static void Extract(string dest,Action<int> progress){
        Directory.CreateDirectory(dest);
        using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("payload"))
        using(var zip=new ZipArchive(stream,ZipArchiveMode.Read)){
            var i=0;
            foreach(var entry in zip.Entries){
                var target=Path.GetFullPath(Path.Combine(dest,entry.FullName));
                if(!target.StartsWith(dest+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new Exception("Invalid installer entry.");
                Directory.CreateDirectory(Path.GetDirectoryName(target));
                if(File.Exists(target) && Same(target,entry)){progress(++i); continue;}
                var stage=target+"."+Guid.NewGuid().ToString("N")+".tmp";
                using(var src=entry.Open())
                using(var dst=new FileStream(stage,FileMode.CreateNew,FileAccess.Write)){src.CopyTo(dst);}
                if(File.Exists(target))File.Replace(stage,target,null);else File.Move(stage,target);
                progress(++i);
            }
        }
    }
    static bool Same(string file,ZipArchiveEntry entry){
        if(new FileInfo(file).Length!=entry.Length)return false;
        using(var sha=System.Security.Cryptography.SHA256.Create())
        using(var f=File.OpenRead(file))
        using(var s=entry.Open())return Convert.ToBase64String(sha.ComputeHash(f))==Convert.ToBase64String(sha.ComputeHash(s));
    }
    static void Setup(){
        using(var w=new Form()){
            w.Text="Forma Home";w.BackColor=Color.FromArgb(11,16,24);w.ClientSize=new Size(455,175);
            w.StartPosition=FormStartPosition.CenterScreen;w.FormBorderStyle=FormBorderStyle.FixedDialog;
            w.Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);w.ControlBox=false;
            var logo=new PictureBox{Image=w.Icon.ToBitmap(),Left=28,Top=29,Width=44,Height=44,SizeMode=PictureBoxSizeMode.Zoom};
            var h=new Label{Left=88,Top=32,Text="Forma Home",Font=new Font("Segoe UI",18,FontStyle.Bold),Width=320,Height=46,ForeColor=Color.White};
            var s=new Label{Left=30,Top=91,Text="Installing on this computer…",Font=new Font("Segoe UI",10),Width=395,Height=27,ForeColor=Color.FromArgb(198,222,229)};
            var bg=new Panel{Left=32,Top=130,Width=391,Height=5,BackColor=Color.FromArgb(49,68,77)};
            var fg=new Panel{Left=0,Top=0,Width=14,Height=5,BackColor=Color.FromArgb(95,245,205)};
            bg.Controls.Add(fg);w.Controls.AddRange(new Control[]{logo,h,s,bg});w.Show();Application.DoEvents();
            Extract(Dir,delegate(int i){fg.Width=Math.Min(353,30+31*i);Application.DoEvents();});
            Register();s.Text="Opening your planner…";fg.Width=391;Application.DoEvents();
            Process.Start(new ProcessStartInfo(Exe){WorkingDirectory=Dir,UseShellExecute=true});
        }
    }
#endif
    [STAThread] static int Main(string[] args){
        bool test=args.Length==1 && args[0]=="--verify-package";
        try{
            Application.EnableVisualStyles();
            string local=AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar);
#if SETUP
            if(test){Extract(Path.Combine(local,"test-install"),delegate(int i){});return 0;}
            Setup();
#else
            if(test){Launch(local,Path.Combine(local,"test-data"),43981,true);return 0;}
            if(args.Length==1&&args[0]=="--uninstall"){
                if(MessageBox.Show("Remove Forma Home? Your records will be kept.","Forma Home",MessageBoxButtons.YesNo)!=DialogResult.Yes)return 0;
                var temp=Path.Combine(Path.GetTempPath(),"FormaRemove-"+Guid.NewGuid().ToString("N")+".exe");
                File.Copy(Exe,temp);Process.Start(new ProcessStartInfo(temp,"--finish-removal"){WorkingDirectory=Path.GetTempPath()});return 0;
            }
            if(args.Length==1&&args[0]=="--finish-removal"){Remove();return 0;}
            Launch(local,Data,43821,false);
#endif
            return 0;
        }catch(Exception e){
            if(test)File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"test-failure.txt"),e.Message);
            else MessageBox.Show(e.Message,"Forma Home",MessageBoxButtons.OK,MessageBoxIcon.Warning);
            return 1;
        }
    }
}
