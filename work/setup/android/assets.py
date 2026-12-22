from pathlib import Path
import shutil
web=Path('../plus/mobile/bundle')
src=next((web/'_expo/static/js/web').glob('*.js')).read_text(encoding='utf8')
out=Path('build/android/assets')
out.mkdir(exist_ok=True,parents=True)
for item,name in [('500Medium','regular.ttf'),('700Bold','bold.ttf')]:
    srcfont=next((web/'assets').rglob('Manrope_'+item+'.*.ttf'))
    url='/'+srcfont.relative_to(web).as_posix()
    assert url in src
    src=src.replace(url,'/'+name)
    shutil.copyfile(srcfont,out/name)
for file in ('index.html','mobile.js'):shutil.copyfile('android/'+file,out/file)
(out/'app.js').write_text(src,encoding='utf8',newline='\n')
Path('android/res/drawable-xxxhdpi').mkdir(exist_ok=True,parents=True)
shutil.copyfile('build/icon192.png','android/res/drawable-xxxhdpi/forma.png')
shutil.copyfile('build/desktop/NOTICES.txt',out/'NOTICES.txt')
assert 'plus-gym-100' in src
print('PASS Expo offline payload, both font weights, Gym 100, icon.')
