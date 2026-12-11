"""Render the App state flowchart used by Zhiye document 921.

Run: python3 prototype-prd/921-app-停用校验.py
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


OUT = Path(__file__).with_suffix('.png')
FONT = '/System/Library/Fonts/STHeiti Medium.ttc'
W, H = 2400, 1510
image = Image.new('RGB', (W, H), '#f4f7fb')
draw = ImageDraw.Draw(image)


def font(size):
    return ImageFont.truetype(FONT, size)


def box(x0, y0, x1, y1, fill, outline='#b9c7d8', radius=18, width=3):
    draw.rounded_rectangle((x0, y0, x1, y1), radius=radius, fill=fill, outline=outline, width=width)


def centered(lines, rect, size, color='#263c59', spacing=8, bold=False):
    f = font(size)
    parts = lines.split('\n')
    heights = [draw.textbbox((0, 0), line, font=f)[3] - draw.textbbox((0, 0), line, font=f)[1] for line in parts]
    total = sum(heights) + spacing * (len(parts) - 1)
    y = (rect[1] + rect[3] - total) / 2
    for line, height in zip(parts, heights):
        left, top, right, bottom = draw.textbbox((0, 0), line, font=f)
        x = (rect[0] + rect[2] - (right - left)) / 2
        draw.text((x - left, y - top), line, font=f, fill=color, stroke_width=1 if bold else 0)
        y += height + spacing


def down_arrow(x, y0, y1):
    draw.line((x, y0, x, y1 - 12), fill='#70839f', width=4)
    draw.polygon([(x - 10, y1 - 16), (x + 10, y1 - 16), (x, y1)], fill='#70839f')


draw.rectangle((0, 0, W, 132), fill='#193657')
draw.text((82, 26), 'BD、门店、仓库与供应商 App 页面流转', font=font(49), fill='white')
draw.text((84, 88), '读取最新实际状态；待审、驳回或执行失败时沿用原状态，不提前施加限制', font=font(27), fill='#cad7e6')

decision = (790, 180, 1610, 296)
box(*decision, fill='white')
centered('读取最新实际状态\n只有停用生效后才进入限制逻辑', decision, 33)

cols = [80, 670, 1260, 1850]
cw = 470
top = 426
rows = [(426, 546), (616, 808), (878, 1150), (1220, 1420)]
data = [
    ('BD App', '工作台 → 门店管理\n停用标、筛选与沉底', '切入停用门店后\n新业务仍按门店规则限制', '门店资料与历史经营数据\n保留原权限查询'),
    ('门店 App', '门店工作台\n停用标与业务限制说明', '开直播、进货、推广拦截\n用户不可经本店新下单', '历史订单、履约、核销\n合法售后与钱包路径保留'),
    ('仓库 App', '仓库工作台 / 切仓\n展示停用状态及限制', '停用前复检无商品库存\n无占用、在途与未完成作业\n停用后禁盘点、生产日期更正\n及出入库、调拨、库存变更', '库存与历史记录只读查询\n旧页面提交再次校验'),
    ('供应商 App', '供应商工作台\n停用标与新供货限制', '禁止承接新供货业务\n加购、采购及下单再校验', '历史订单与责任内售后\n结算、退款及合同查询'),
]

draw.line((1200, 296, 1200, 366), fill='#70839f', width=4)
draw.line((cols[0] + cw / 2, 366, cols[-1] + cw / 2, 366), fill='#70839f', width=4)

for idx, (x, labels) in enumerate(zip(cols, data)):
    center = x + cw / 2
    down_arrow(center, 366, top)
    title, state, blocked, retained = labels
    accent = '#e29a47' if idx == 2 else '#7fa4d8'
    title_fill = '#fff1e3' if idx == 2 else '#e8f0fb'
    rect = (x, rows[0][0], x + cw, rows[0][1])
    box(*rect, fill=title_fill, outline=accent)
    centered(title, rect, 38, bold=True)
    down_arrow(center, rows[0][1], rows[1][0])

    rect = (x, rows[1][0], x + cw, rows[1][1])
    box(*rect, fill='white')
    centered(state, rect, 30)
    down_arrow(center, rows[1][1], rows[2][0])

    rect = (x, rows[2][0], x + cw, rows[2][1])
    box(*rect, fill='#fff0eb', outline='#e78a77')
    centered(blocked, rect, 28 if idx == 2 else 30, color='#74473e', spacing=7)
    down_arrow(center, rows[2][1], rows[3][0])

    rect = (x, rows[3][0], x + cw, rows[3][1])
    box(*rect, fill='white')
    centered(retained, rect, 30)

image.save(OUT, optimize=True)
print(OUT)
