"""Chuyển CSV câu hỏi Lịch ô (Giáng sinh 24 câu, Tết 10 câu) sang SQL nạp vào bảng l24_cau (migration 0029, nhiều đợt từ 0030).

Từ 01/12/2026 Lịch ô tính sao nên câu hỏi và đáp án nằm trên máy chủ, không còn JSON công khai.
Tệp SQL có đáp án: ghi vào private/ (đã có trong .gitignore), chạy bằng execute_sql, không đưa vào kho.
Nạp lại thì cập nhật nội dung câu, giữ nguyên ngày mở và hạn đã sửa tay;
sửa đáp án khi đã có người trả lời thì không chấm lại.
Đợt phải có sẵn trong bảng l24_dot (migration 0030 đã thêm giang-sinh-2026 và tet-2027).

Cách dùng:
  python -I lich_24_o.py [đường_dẫn_csv] [--nam 2026]     (Giáng sinh: ô k mở ngày k/12, ghi private/lich_24_o.sql)
  python -I lich_24_o.py <csv> --dot tet-2027 --bat-dau 2027-01-30     (ô k mở ngày bat_dau + k - 1, ghi private/lich_tet-2027.sql)
  python -I lich_24_o.py --kiem     (tự kiểm, không đụng tệp thật)
"""
import csv
import datetime
import json
import os
import re
import shutil
import sys
import tempfile

CSV_MAC_DINH = (r"K:\CLB NGOẠI KHOA\KẾ HOẠCH NĂM 2026\KẾ HOẠCH NỘI BỘ"
                r"\TAI_LIEU_APP_THANH_VIEN\GIAO_DIEN_GIANG_SINH_2026-11-25"
                r"\LICH_24_O\MAU_24_CAU.csv")
SQL_RA = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                      "..", "private", "lich_24_o.sql")
COT = ["o_ngay", "van_de_128", "cau_hoi", "a", "b", "c", "d", "dap_an",
       "giai_thich", "nguon", "nguoi_soan", "nguoi_duyet"]


def doc_csv(duong_dan):
    # utf-8-sig để bỏ BOM mà Excel thêm vào
    with open(duong_dan, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def kiem_tra(rows, toi_da=24):
    """Trả về (danh sách câu, lỗi, cảnh báo). Số dòng là dòng Excel (tiêu đề là dòng 1). toi_da: số ô lớn nhất của đợt."""
    cau, loi, canh = [], [], []
    da_co = {}
    for so_dong, dong in enumerate(rows, start=2):
        r = {(k or "").strip(): (v or "").strip() for k, v in dong.items() if k}
        if not r.get("cau_hoi"):
            continue  # dòng chưa có câu hỏi: bỏ qua
        loi_dong = []
        o_txt = r.get("o_ngay", "")
        o = None
        try:
            o = int(o_txt)
            if not 1 <= o <= toi_da:
                loi_dong.append(f"o_ngay {o} ngoài 1..{toi_da}")
            elif o in da_co:
                loi_dong.append(f"o_ngay {o} trùng với dòng {da_co[o]}")
        except ValueError:
            loi_dong.append(f"o_ngay '{o_txt}' không phải số nguyên")
        for k in "abcd":
            if not r.get(k):
                loi_dong.append(f"thiếu đáp án {k}")
        dap = r.get("dap_an", "").lower()
        if dap not in ("a", "b", "c", "d"):
            loi_dong.append(f"dap_an '{r.get('dap_an', '')}' phải là a, b, c hoặc d")
        if not r.get("giai_thich"):
            loi_dong.append("thiếu giai_thich")
        if loi_dong:
            loi += [f"dòng {so_dong}: {x}" for x in loi_dong]
            continue
        da_co[o] = so_dong
        if len(r["cau_hoi"].split()) > 45:
            canh.append(f"dòng {so_dong}: cau_hoi trên 45 từ")
        if len(r["giai_thich"].split()) > 60:
            canh.append(f"dòng {so_dong}: giai_thich trên 60 từ")
        cau.append({
            "o": o,
            "cau_hoi": r["cau_hoi"],
            "lua_chon": [r["a"], r["b"], r["c"], r["d"]],
            "dung": "abcd".index(dap),
            "giai_thich": r["giai_thich"],
            "nguon": r.get("nguon", ""),
        })
    cau.sort(key=lambda c: c["o"])
    return cau, loi, canh


def q(s):
    return "'" + str(s).replace("'", "''") + "'"


def ngay_o(o, dot, nam, bat_dau=None):
    """Ngày mở và hạn của ô o: có bat_dau thì bat_dau + o - 1, không thì ngày o/12 của năm nam (đợt Giáng sinh)."""
    if bat_dau:
        return (datetime.date.fromisoformat(bat_dau) + datetime.timedelta(days=o - 1)).isoformat()
    return f"{nam}-12-{o:02d}"


def ra_sql(cau, dot, nam, bat_dau=None):
    """Câu lệnh upsert: ô o của đợt dot mở và nhận trả lời đúng ngày của ô."""
    dong = []
    for c in cau:
        ngay = q(ngay_o(c["o"], dot, nam, bat_dau))
        dong.append(f"({q(dot)}, {c['o']}, {ngay}, {ngay}, {q(c['cau_hoi'])}, "
                    f"{q(json.dumps(c['lua_chon'], ensure_ascii=False))}::jsonb, {c['dung']}, "
                    f"{q(c['giai_thich'])}, {q(c['nguon'])})")
    return ("-- Sinh bằng tools/lich_24_o.py. CÓ ĐÁP ÁN: không đưa vào kho công khai.\n"
            "insert into public.l24_cau (dot, o, ngay, han, cau_hoi, lua_chon, dung, giai_thich, nguon) values\n"
            + ",\n".join(dong)
            + "\non conflict (dot, o) do update set cau_hoi = excluded.cau_hoi, lua_chon = excluded.lua_chon,"
              " dung = excluded.dung, giai_thich = excluded.giai_thich, nguon = excluded.nguon;\n")


def chuyen(duong_csv, duong_ra, nam=None, dot=None, bat_dau=None):
    """Trả về mã thoát: 0 nếu xong hoặc không có câu, 1 nếu có lỗi (không ghi gì)."""
    nam = nam or datetime.date.today().year
    dot = dot or f"giang-sinh-{nam}"
    if not re.fullmatch(r"[a-z0-9-]+", dot):
        print(f"Mã đợt '{dot}' chỉ gồm a-z, 0-9 và dấu gạch ngang.")
        return 1
    if bat_dau:
        try:
            datetime.date.fromisoformat(bat_dau)
        except ValueError:
            print(f"--bat-dau '{bat_dau}' phải có dạng YYYY-MM-DD.")
            return 1
    elif not dot.startswith("giang-sinh-"):
        print("Đợt không phải Giáng sinh cần --bat-dau YYYY-MM-DD (ngày mở ô 1).")
        return 1
    try:
        rows = doc_csv(duong_csv)
    except FileNotFoundError:
        print(f"Không tìm thấy tệp: {duong_csv}")
        return 1
    cau, loi, canh = kiem_tra(rows, 10 if dot.startswith("tet-") else 24)
    for x in canh:
        print("CẢNH BÁO:", x)
    if loi:
        for x in loi:
            print("LỖI:", x)
        print(f"Có {len(loi)} lỗi. Không ghi tệp nào.")
        return 1
    if not cau:
        print("Chưa có câu hỏi nào (cột cau_hoi đang trống). Không ghi tệp nào.")
        return 0
    os.makedirs(os.path.dirname(os.path.abspath(duong_ra)), exist_ok=True)
    with open(duong_ra, "w", encoding="utf-8") as f:
        f.write(ra_sql(cau, dot, nam, bat_dau))
    print(f"Đã ghi {len(cau)} câu của đợt {dot} vào {duong_ra}")
    return 0


def kiem():
    """Tự kiểm: dùng thư mục tạm, không đụng tệp thật."""
    tmp = tempfile.mkdtemp()
    try:
        def viet_csv(ten, dong):
            p = os.path.join(tmp, ten)
            with open(p, "w", encoding="utf-8-sig", newline="") as f:
                w = csv.writer(f)
                w.writerow(COT)
                for d in dong:
                    w.writerow(d)
            return p

        tot = ["1", "NB-01", "Câu một?", "x1", "x2", "x3", "x4", " B ", "Giải thích 1", "Nguồn 1", "", ""]
        tot2 = ["2", "", "Câu hai?", "y1", "y2", "y3", "y4", "d", "Giải thích 2", "", "", ""]
        trong = ["3", "", "", "", "", "", "", "", "", "", "", ""]
        sql_ra = os.path.join(tmp, "out.sql")

        p = viet_csv("ok.csv", [tot2, trong, tot])
        assert chuyen(p, sql_ra, 2026) == 0
        with open(sql_ra, encoding="utf-8") as f:
            sql = f.read()
        assert ("('giang-sinh-2026', 1, '2026-12-01', '2026-12-01', 'Câu một?', "
                "'[\"x1\", \"x2\", \"x3\", \"x4\"]'::jsonb, 1, 'Giải thích 1', 'Nguồn 1')") in sql, sql
        assert "('giang-sinh-2026', 2, '2026-12-02', '2026-12-02', 'Câu hai?'" in sql and ", 3, 'Giải thích 2', '')" in sql, sql
        assert sql.index("'giang-sinh-2026', 1,") < sql.index("'giang-sinh-2026', 2,") and "on conflict (dot, o) do update" in sql
        assert "insert into public.l24_cau (dot, o, ngay, han," in sql

        # đợt Tết: ô k mở ngày bat_dau + k - 1 (qua tháng, qua năm đều đúng)
        sql_tet = os.path.join(tmp, "tet.sql")
        o10 = ["10", "", "Câu mười?", "a1", "a2", "a3", "a4", "a", "Giải thích 10", "", "", ""]
        assert chuyen(viet_csv("tet.csv", [tot, o10]), sql_tet, dot="tet-2027", bat_dau="2027-01-30") == 0
        with open(sql_tet, encoding="utf-8") as f:
            sql = f.read()
        assert "('tet-2027', 1, '2027-01-30', '2027-01-30', 'Câu một?'" in sql, sql
        assert "('tet-2027', 10, '2027-02-08', '2027-02-08', 'Câu mười?'" in sql, sql
        # đợt khác Giáng sinh thiếu --bat-dau, ô vượt số ô của đợt, mã đợt sai: bị từ chối, không ghi tệp
        loi_tet = os.path.join(tmp, "loi_tet.sql")
        assert chuyen(viet_csv("t1.csv", [tot]), loi_tet, dot="tet-2027") == 1
        o11 = ["11", "", "Câu mười một?", "a", "b", "c", "d", "a", "Giải thích", "", "", ""]
        assert chuyen(viet_csv("t2.csv", [o11]), loi_tet, dot="tet-2027", bat_dau="2027-01-30") == 1
        assert chuyen(viet_csv("t3.csv", [tot]), loi_tet, dot="Tet 2027", bat_dau="2027-01-30") == 1
        assert chuyen(viet_csv("t4.csv", [tot]), loi_tet, dot="tet-2027", bat_dau="30/01/2027") == 1
        assert not os.path.exists(loi_tet)
        assert q("Ô 'mở'") == "'Ô ''mở'''"  # nháy đơn trong câu hỏi không làm vỡ câu lệnh

        # đáp án sai phải bị từ chối, không ghi tệp
        json_loi = os.path.join(tmp, "loi.sql")
        bad = ["5", "", "Câu sai?", "a", "b", "c", "d", "e", "Giải thích", "", "", ""]
        p2 = viet_csv("loi.csv", [bad])
        assert chuyen(p2, json_loi) == 1
        assert not os.path.exists(json_loi)

        # không có câu hỏi nào: không tạo tệp rỗng
        json_trong = os.path.join(tmp, "trong.sql")
        p3 = viet_csv("trong.csv", [trong])
        assert chuyen(p3, json_trong) == 0
        assert not os.path.exists(json_trong)
        print("KIỂM OK")
        return 0
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def lay_tham_so(ts, ten):
    """Lấy giá trị sau --ten rồi bỏ cả hai khỏi danh sách; không có thì None."""
    if ten not in ts:
        return None
    k = ts.index(ten)
    if k + 1 >= len(ts):
        sys.exit(f"Thiếu giá trị sau {ten}")
    v = ts[k + 1]
    del ts[k:k + 2]
    return v


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--kiem":
        sys.exit(kiem())
    ts = sys.argv[1:]
    nam = lay_tham_so(ts, "--nam")
    dot = lay_tham_so(ts, "--dot")
    bat_dau = lay_tham_so(ts, "--bat-dau")
    nam = int(nam) if nam else None
    mac_dinh = dot is None or dot == f"giang-sinh-{nam or datetime.date.today().year}"
    ra = SQL_RA if mac_dinh else os.path.join(os.path.dirname(SQL_RA), f"lich_{dot}.sql")
    sys.exit(chuyen(ts[0] if ts else CSV_MAC_DINH, ra, nam, dot, bat_dau))
