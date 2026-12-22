using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;
using System.Windows.Forms;
[assembly:AssemblyTitle("Forma for iPhone")]
[assembly:AssemblyProduct("Forma Home")]
[assembly:AssemblyVersion("1.0.0.0")]
internal class OpenPhone {
    static bool Same(string path,ZipArchiveEntry file){
        if (!File.Exists(path) || new FileInfo(path).Length != file.Length) return false;
        using(var sha=SHA256.Create())
        using(var input=File.OpenRead(path))
        using(var zip=file.Open()) return Convert.ToBase64String(sha.ComputeHash(input))==Convert.ToBase64String(sha.ComputeHash(zip));
    }
    [STAThread] static int Main(string[] args){
        bool trial=args.Length==1 && args[0]=="--check";
        string dir=trial ? Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"check") :
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Forma Home","iPhone","1.0.0");
        try{
            Directory.CreateDirectory(dir);
            using(var src=Assembly.GetExecutingAssembly().GetManifestResourceStream("payload"))
            using(var pack=new ZipArchive(src,ZipArchiveMode.Read)){
                foreach(var f in pack.Entries){
                    var to=Path.GetFullPath(Path.Combine(dir,f.FullName));
                    if(!to.StartsWith(dir+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase)) throw new IOException("Invalid program archive.");
                    Directory.CreateDirectory(Path.GetDirectoryName(to));
                    if(Same(to,f))continue;
                    var staged=to+"."+Guid.NewGuid().ToString("N")+".tmp";
                    using(var input=f.Open())
                    using(var output=new FileStream(staged,FileMode.CreateNew,FileAccess.Write))input.CopyTo(output);
                    if(File.Exists(to))File.Replace(staged,to,null);else File.Move(staged,to);
                }
            }
            var launch=new ProcessStartInfo(Path.Combine(dir,"node.exe"),"host.cjs"+(trial?" --trial":""));
            launch.WorkingDirectory=dir;
            launch.UseShellExecute=false;
            launch.RedirectStandardOutput=true;launch.RedirectStandardError=true;launch.CreateNoWindow=true;
            launch.EnvironmentVariables.Remove("NODE_OPTIONS");launch.EnvironmentVariables.Remove("NODE_PATH");
            using(var p=Process.Start(launch)){
                var url=trial?"http://127.0.0.1:43982/":"http://127.0.0.1:43822/";
                if(!p.WaitForExit(24000)||p.ExitCode!=0||p.StandardOutput.ReadToEnd().Trim()!=url)
                    throw new IOException("تعذر تشغيل Forma. تحقق من المنفذ المحلي 43822 ثم أعد المحاولة.");
                if(!trial)Process.Start(new ProcessStartInfo(url){UseShellExecute=true});
            }
            return 0;
        }catch(Exception e){
            if(trial)File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"launch-error.txt"),e.Message);
            else MessageBox.Show(e.Message,"Forma Home",MessageBoxButtons.OK,MessageBoxIcon.Warning);
            return 1;
        }
    }
}
