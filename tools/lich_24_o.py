"""Chuyển CSV 24 câu lịch Giáng sinh sang SQL nạp vào bảng l24_cau (migration 0029).

Từ 01/12/2026 Lịch 24 ô tính sao nên câu hỏi và đáp án nằm trên máy chủ, không còn JSON công khai.
Tệp SQL có đáp án: ghi vào private/ (đã có trong .gitignore), chạy bằng execute_sql, không đưa vào kho.
Nạp lại thì cập nhật nội dung câu, giữ nguyên ngày mở và hạn đã sửa tay;
sửa đáp án khi đã có người trả lời thì không chấm lại.

Cách dùng:
  python -I lich_24_o.py [đường_dẫn_csv] [--nam 2026]
  python -I lich_24_o.py --kiem     (tự kiểm, không đụng tệp thật)
"""
import csv
import datetime
import json
import os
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


def kiem_tra(rows):
    """Trả về (danh sách câu, lỗi, cảnh báo). Số dòng là dòng Excel (tiêu đề là dòng 1)."""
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
            if not 1 <= o <= 24:
                loi_dong.append(f"o_ngay {o} ngoài 1..24")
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


def ra_sql(cau, nam):
    """Câu lệnh upsert: ô o mở và nhận trả lời đúng ngày o/12 của năm nam."""
    dong = []
    for c in cau:
        ngay = q(f"{nam}-12-{c['o']:02d}")
        dong.append(f"({c['o']}, {ngay}, {ngay}, {q(c['cau_hoi'])}, "
                    f"{q(json.dumps(c['lua_chon'], ensure_ascii=False))}::jsonb, {c['dung']}, "
                    f"{q(c['giai_thich'])}, {q(c['nguon'])})")
    return ("-- Sinh bằng tools/lich_24_o.py. CÓ ĐÁP ÁN: không đưa vào kho công khai.\n"
            "insert into public.l24_cau (o, ngay, han, cau_hoi, lua_chon, dung, giai_thich, nguon) values\n"
            + ",\n".join(dong)
            + "\non conflict (o) do update set cau_hoi = excluded.cau_hoi, lua_chon = excluded.lua_chon,"
              " dung = excluded.dung, giai_thich = excluded.giai_thich, nguon = excluded.nguon;\n")


def chuyen(duong_csv, duong_ra, nam=None):
    """Trả về mã thoát: 0 nếu xong hoặc không có câu, 1 nếu có lỗi (không ghi gì)."""
    try:
        rows = doc_csv(duong_csv)
    except FileNotFoundError:
        print(f"Không tìm thấy tệp: {duong_csv}")
        return 1
    cau, loi, canh = kiem_tra(rows)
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
        f.write(ra_sql(cau, nam or datetime.date.today().year))
    print(f"Đã ghi {len(cau)} câu vào {duong_ra}")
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
        assert ("(1, '2026-12-01', '2026-12-01', 'Câu một?', "
                "'[\"x1\", \"x2\", \"x3\", \"x4\"]'::jsonb, 1, 'Giải thích 1', 'Nguồn 1')") in sql, sql
        assert "(2, '2026-12-02', '2026-12-02', 'Câu hai?'" in sql and ", 3, 'Giải thích 2', '')" in sql, sql
        assert sql.index("(1, ") < sql.index("(2, ") and "on conflict (o) do update" in sql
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


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--kiem":
        sys.exit(kiem())
    ts, nam = sys.argv[1:], None
    if "--nam" in ts:
        k = ts.index("--nam")
        nam = int(ts[k + 1])
        del ts[k:k + 2]
    sys.exit(chuyen(ts[0] if ts else CSV_MAC_DINH, SQL_RA, nam))
