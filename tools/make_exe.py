# 做出 exe 資料夾（只有換圖示、改 app/ 裡的視窗程式、或 exe 不見時才需要跑；平常改內容用 更新.bat）
# python tools/make_exe.py <electron 的 dist 資料夾>
import ctypes, io, os, shutil, struct, sys
from ctypes import wintypes as w
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = sys.argv[1]; out = os.path.join(root, 'exe'); NAME = '大肥魚的客廳'; VER = (0, 3, 0, 0)
exe = os.path.join(out, NAME + '.exe')
if os.path.exists(out) and not os.path.exists(exe): sys.exit('exe 資料夾裡有別的東西，先不動它：' + out)
keep = {'zh-TW.pak', 'en-US.pak'}
shutil.copytree(src, out, dirs_exist_ok=True, ignore=lambda d, names: [n for n in names if n == 'default_app.asar' or (os.path.basename(d) == 'locales' and n not in keep)])
os.replace(os.path.join(out, 'electron.exe'), exe)
app = os.path.join(out, 'resources', 'app'); os.makedirs(app, exist_ok=True)
for f in ('app/main.js', 'app/preload.js', 'app/brain.js', 'app/package.json', 'app/icon.png', 'live.html', 'live.bundle.js'): shutil.copy2(os.path.join(root, f), app)
open(os.path.join(out, '授權說明.txt'), 'w', encoding='utf-8-sig').write('角色「大肥魚」：OC 溟月，作者 上善無形，授權 CC BY-NC-SA 4.0，不可商用；分享時要保留這份說明，改過的圖也要用同樣的授權。\nhttps://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hant\n\n使用的軟體：Electron（MIT，見 LICENSE 與 LICENSES.chromium.html）、three.js（MIT）\n')

# 換圖示和名稱：直接寫進 exe 的資源
k = ctypes.WinDLL('kernel32', use_last_error=True)
k.BeginUpdateResourceW.restype = w.HANDLE; k.BeginUpdateResourceW.argtypes = [w.LPCWSTR, w.BOOL]
k.UpdateResourceW.argtypes = [w.HANDLE, ctypes.c_void_p, ctypes.c_void_p, w.WORD, ctypes.c_void_p, w.DWORD]; k.EndUpdateResourceW.argtypes = [w.HANDLE, w.BOOL]
k.LoadLibraryExW.restype = w.HMODULE; k.LoadLibraryExW.argtypes = [w.LPCWSTR, w.HANDLE, w.DWORD]
CB = ctypes.WINFUNCTYPE(w.BOOL, w.HMODULE, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p); LB = ctypes.WINFUNCTYPE(w.BOOL, w.HMODULE, ctypes.c_void_p, ctypes.c_void_p, w.WORD, ctypes.c_void_p)
k.EnumResourceNamesW.argtypes = [w.HMODULE, ctypes.c_void_p, CB, ctypes.c_void_p]; k.EnumResourceLanguagesW.argtypes = [w.HMODULE, ctypes.c_void_p, ctypes.c_void_p, LB, ctypes.c_void_p]; k.FreeLibrary.argtypes = [w.HMODULE]
old = []; mod = k.LoadLibraryExW(exe, None, 2)
for t in (14, 16):
    names = []; k.EnumResourceNamesW(mod, t, CB(lambda m, ty, n, p: names.append(n if n < 65536 else ctypes.wstring_at(n)) or True), None)
    for n in names:
        buf = ctypes.create_unicode_buffer(n) if isinstance(n, str) else None; ptr = ctypes.cast(buf, ctypes.c_void_p) if buf else n
        k.EnumResourceLanguagesW(mod, t, ptr, LB(lambda m, ty, nn, lang, p, n=n: old.append((t, n, lang)) or True), None)
k.FreeLibrary(mod)
ico = open(os.path.join(root, 'app', 'icon.ico'), 'rb').read(); count = struct.unpack('<H', ico[4:6])[0]; pics = [struct.unpack('<BBBBHHII', ico[6 + i * 16:22 + i * 16]) for i in range(count)]
group = struct.pack('<HHH', 0, 1, count) + b''.join(struct.pack('<BBBBHHIH', *p[:7], 900 + i) for i, p in enumerate(pics))
def block(key, value=b'', kids=b'', text=False):
    pad = lambda b: b + b'\0' * (-len(b) % 4); head = pad(b'\0' * 6 + (key + '\0').encode('utf-16le')); body = pad(head + value) + kids if kids else head + value
    return struct.pack('<HHH', len(body), len(value) // 2 if text else len(value), int(text)) + body[6:]
def join(items):
    o = b''
    for b in items: o += b'\0' * (-len(o) % 4) + b
    return o
ms, ls = VER[0] << 16 | VER[1], VER[2] << 16 | VER[3]; txt = '.'.join(map(str, VER)); fixed = struct.pack('<13I', 0xFEEF04BD, 0x10000, ms, ls, ms, ls, 0x3F, 0, 0x40004, 1, 0, 0, 0)
strings = join(block(a, (b + '\0').encode('utf-16le'), text=True) for a, b in {'FileDescription': NAME, 'ProductName': NAME, 'FileVersion': txt, 'ProductVersion': txt, 'OriginalFilename': NAME + '.exe', 'InternalName': 'AIRoom'}.items())
version = block('VS_VERSION_INFO', fixed, join([block('StringFileInfo', kids=block('040404B0', kids=strings, text=True), text=True), block('VarFileInfo', kids=block('Translation', struct.pack('<HH', 0x404, 0x4B0)), text=True)]))
h = k.BeginUpdateResourceW(exe, False); assert h, ctypes.get_last_error()
def put(t, n, lang, data):
    b = ctypes.create_unicode_buffer(n) if isinstance(n, str) else None
    assert k.UpdateResourceW(h, t, ctypes.cast(b, ctypes.c_void_p) if b else n, lang, data, len(data) if data else 0), ctypes.get_last_error()
for t, n, lang in old: put(t, n, lang, group if t == 14 else None)
for i, p in enumerate(pics): put(3, 900 + i, 1033, ico[p[7]:p[7] + p[6]])
put(16, 1, 1028, version); assert k.EndUpdateResourceW(h, False), ctypes.get_last_error()
print('EXE_OK', exe, round(sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(out) for f in fs) / 1048576), 'MB')
