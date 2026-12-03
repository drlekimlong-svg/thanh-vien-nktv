#!/usr/bin/env python3
"""Điền danh sách tệp đệm sẵn + số phiên vào sw.js, và các dòng modulepreload vào index.html.

Chạy sau MỖI lần sửa tệp của app, trước khi đẩy:  python tools/dong_goi_sw.py
  sửa lỗi, chỉnh nhỏ: tự tăng số cuối (V1.0.0 → V1.0.1), mỗi lần commit một lần
  thêm tính năng, công cụ mới:                    python tools/dong_goi_sw.py --tinh-nang   (V1.0.3 → V1.1.0)
  thay đổi lớn (giao diện mới, đổi cách đăng nhập): python tools/dong_goi_sw.py --lon      (V1.4.2 → V2.0.0)
Kiểm không ghi (thoát 1 nếu lệch):               python tools/dong_goi_sw.py --kiem
Tự kiểm hàm dò import và cách tăng số:            python tools/dong_goi_sw.py --tu-kiem
"""
import hashlib
import re
import subprocess
import sys
from datetime import date
from pathlib import Path

GOC = Path(__file__).resolve().parent.parent
SW = GOC / 'sw.js'
INDEX = GOC / 'index.html'

RE_KHOI_SW = re.compile(r'(// <tu-dong>[^\n]*\n)(.*?)(// </tu-dong>)', re.S)
RE_KHOI_HTML = re.compile(r'(<!-- tu-dong:tai-truoc -->\n)(.*?)(<!-- /tu-dong:tai-truoc -->)', re.S)
# import tĩnh: `import x from './a.js'`, `import {\n a } from './a.js'`, `import './a.js'`, `export ... from './a.js'`.
# Phải nằm đầu dòng; import(...) động không khớp vì sau `import` không có chuỗi hay `from`.
RE_IMPORT = re.compile(r'^[ \t]*(?:import|export)\s*(?:[^\'"();]*?\s+from\s*)?[\'"](\.{1,2}/[^\'"]+)[\'"]', re.M)


def dich_import(ma):
    """Các đường dẫn tương đối trong mệnh đề import/export-from tĩnh của một tệp js."""
    ma = re.sub(r'/\*.*?\*/', '', ma, flags=re.S)
    return RE_IMPORT.findall(ma)


def tep_can_dem():
    ra = subprocess.run(['git', 'ls-files', '--cached', '--others', '--exclude-standard'],
                        cwd=GOC, capture_output=True, text=True, encoding='utf-8', check=True).stdout
    # core.quotepath có thể bọc đường dẫn có dấu trong "..."; tên tệp app đều ASCII nên chỉ bỏ ngoặc cho chắc.
    ds = [d.strip().strip('"') for d in ra.splitlines() if d.strip()]
    ok = []
    for d in set(ds):
        if not (GOC / d).is_file():
            continue
        if (d in ('index.html', 'config.js', 'icon-180.png', 'icon-192.png')
                or (d.startswith('lib/') and d.count('/') == 1)
                or (re.fullmatch(r'js/[^/]+\.js', d) and not d.startswith('js/demo'))
                or re.fullmatch(r'css/[^/]+\.css', d)
                or re.fullmatch(r'fonts/[^/]+\.woff2?', d)):
            ok.append(d)
    return sorted(ok)


def ban_bam(d):
    """Nội dung đem băm: tệp chữ bỏ CRLF (git trên Windows tự đổi), bỏ khối tu-dong (do chính script ghi, không thì băm đuổi theo chính nó)."""
    b = (GOC / d).read_bytes()
    if d.endswith(('.html', '.js', '.css')):
        b = b.replace(b'\r\n', b'\n')
        rx = RE_KHOI_HTML if d.endswith('.html') else RE_KHOI_SW
        b = rx.sub(lambda m: m.group(1) + m.group(3), b.decode('utf-8')).encode('utf-8')
    return b


def phien(ds):
    s = hashlib.sha256()
    for d in ds + ['sw.js']:   # sw.js (ngoài khối tu-dong) cũng tính: sửa logic sw.js thì PHIEN đổi
        s.update(d.encode('utf-8') + b'\0' + ban_bam(d) + b'\0')
    return 'nktv-' + s.hexdigest()[:10]


def do_thi_tinh(goc_js='js/app.js'):
    thay, xong, cho = [], set(), [goc_js]
    while cho:
        d = cho.pop(0)
        if d in xong:
            continue
        xong.add(d)
        thay.append(d)
        for r in dich_import((GOC / d).read_text(encoding='utf-8')):
            con = (GOC / d).parent.joinpath(r).resolve().relative_to(GOC).as_posix()
            if con not in xong:
                cho.append(con)
    return sorted(thay)


RE_META = re.compile(r'<meta name="phien-ban" content="([^"]+)" data-so="(\d+)\.(\d+)\.(\d+)" data-ngay="([^"]+)">')


def doc_meta(html):
    """(PHIEN, (a, b, c), ngày) từ index.html, hoặc None."""
    m = RE_META.search(html or '')
    return (m.group(1), tuple(int(m.group(i)) for i in (2, 3, 4)), m.group(5)) if m else None


def chon_so(p, head, cur, muc, hom_nay):
    """Số phiên bản người đọc (V1.0.3) và ngày phát hành.
    head: meta của bản đã commit (HEAD), cur: meta trong tệp đang sửa, muc: 'lon' | 'tinh-nang' | None.
    Chỉ tăng một lần cho mỗi lần commit, nên chạy lại hay --kiem hôm khác vẫn ra cùng số, cùng ngày."""
    if muc:
        a, b, _ = head[1] if head else (1, 0, 0)
        so = (a + 1, 0, 0) if muc == 'lon' else (a, b + 1, 0)
        return so, (cur[2] if cur and cur[0] == p and cur[1] == so else hom_nay)
    if head and head[0] == p:
        return head[1], head[2]
    if cur and (not head or cur[1] != head[1]):       # đã tăng trong lần sửa này: giữ số
        return cur[1], (cur[2] if cur[0] == p else hom_nay)
    if head:
        return (head[1][0], head[1][1], head[1][2] + 1), hom_nay
    return (1, 0, 0), hom_nay


def noi_dung_moi(muc=None):
    ds = tep_can_dem()
    p = phien(ds)
    tep = ['./'] + ['./' + d for d in ds if d != 'index.html']
    khoi_sw = f"const PHIEN = '{p}';\nconst TEP = [\n" + ''.join(f"  '{t}',\n" for t in tep) + '];\n'
    try:
        html_head = subprocess.run(['git', 'show', 'HEAD:index.html'], cwd=GOC, capture_output=True,
                                   text=True, encoding='utf-8', check=True).stdout
    except subprocess.CalledProcessError:
        html_head = ''
    so, ngay = chon_so(p, doc_meta(html_head), doc_meta(INDEX.read_text(encoding='utf-8')), muc, date.today().isoformat())
    so = '.'.join(map(str, so))
    # số phiên, số phiên bản và ngày phát hành ghi vào index.html để app hiện bản đang chạy (khối tu-dong không tính vào băm)
    pre = f'<meta name="phien-ban" content="{p}" data-so="{so}" data-ngay="{ngay}">\n' + ''.join(f'<link rel="modulepreload" href="{d}">\n' for d in do_thi_tinh())
    sw = RE_KHOI_SW.sub(lambda m: m.group(1) + khoi_sw + m.group(3), SW.read_text(encoding='utf-8'))
    html = RE_KHOI_HTML.sub(lambda m: m.group(1) + pre + m.group(3), INDEX.read_text(encoding='utf-8'))
    return f'{p} V{so} ({ngay})', len(tep), pre.count('modulepreload'), sw, html


def tu_kiem():
    mau = """// import { khong } from './chu-thich.js';
/* import './khoi-chu-thich.js'; */
import { S, donDep } from './state.js';
import {
  a, b,
  c
} from './nhieu-dong.js';
import './chi-nap.js';
import * as K from '../lib/k.js';
export { x } from './lai-xuat.js';
const dong = () => import('./dong.js');
const url = 'https://x.y/import z from "./gia.js"';
"""
    assert dich_import(mau) == ['./state.js', './nhieu-dong.js', './chi-nap.js', '../lib/k.js', './lai-xuat.js'], dich_import(mau)
    N = '2026-12-03'
    assert chon_so('p1', None, None, None, N) == ((1, 0, 0), N)                                   # lần đầu
    assert chon_so('p1', None, ('p1', (1, 0, 0), '2026-12-01'), None, N) == ((1, 0, 0), '2026-12-01')  # chạy lại trước commit đầu
    h = ('p1', (1, 0, 0), '2026-12-01')
    assert chon_so('p1', h, h, None, N) == ((1, 0, 0), '2026-12-01')                               # không sửa gì
    assert chon_so('p2', h, h, None, N) == ((1, 0, 1), N)                                          # sửa nhỏ: tăng số cuối
    assert chon_so('p3', h, ('p2', (1, 0, 1), N), None, '2026-12-04') == ((1, 0, 1), '2026-12-04')  # sửa tiếp chưa commit: giữ số
    assert chon_so('p2', h, ('p2', (1, 0, 1), N), None, '2026-12-05') == ((1, 0, 1), N)           # --kiem hôm khác: khớp
    assert chon_so('p2', h, ('p2', (1, 0, 1), N), 'tinh-nang', N) == ((1, 1, 0), N)               # tính năng mới
    assert chon_so('p3', h, ('p2', (1, 1, 0), N), None, N) == ((1, 1, 0), N)                      # sửa tiếp: không mất 1.1.0
    assert chon_so('p2', h, h, 'lon', N) == ((2, 0, 0), N)                                         # thay đổi lớn
    assert chon_so('p1', h, ('p2', (1, 0, 1), N), None, N) == ((1, 0, 0), '2026-12-01')           # sửa rồi hoàn lại: về số cũ
    print('Tự kiểm đạt.')


def main():
    if '--tu-kiem' in sys.argv:
        return tu_kiem()
    muc = 'lon' if '--lon' in sys.argv else 'tinh-nang' if '--tinh-nang' in sys.argv else None
    p, n, np_, sw, html = noi_dung_moi(muc)
    if '--kiem' in sys.argv:
        lech = [t for t, f, m in (('sw.js', SW, sw), ('index.html', INDEX, html)) if f.read_text(encoding='utf-8') != m]
        if lech:
            print('Lệch, chạy lại python tools/dong_goi_sw.py:', ', '.join(lech))
            sys.exit(1)
        print(f'Khớp ({p}).')
        return
    SW.write_text(sw, encoding='utf-8', newline='\n')
    INDEX.write_text(html, encoding='utf-8', newline='\n')
    print(f'{p}: {n} tệp đệm sẵn, {np_} dòng modulepreload.')


if __name__ == '__main__':
    main()
