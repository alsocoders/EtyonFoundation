import math
from PIL import Image, ImageDraw

def create_rounded_rect(size, radius, fill_color, border_color=None, border_width=0):
    w, h = size
    scale = 2
    sw, sh = w * scale, h * scale
    sr = radius * scale
    img = Image.new('RGBA', (sw, sh), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.rounded_rectangle([0, 0, sw - 1, sh - 1], radius=sr, fill=fill_color)
    if border_color and border_width > 0:
        draw.rounded_rectangle([0, 0, sw - 1, sh - 1], radius=sr, outline=border_color, width=border_width * scale)
    return img.resize((w, h), Image.Resampling.LANCZOS)

def draw_circle(draw, center, radius, fill, outline=None, width=1):
    cx, cy = center
    draw.ellipse([cx - radius, cy - radius, cx + radius, cy + radius], fill=fill, outline=outline, width=width)

def draw_gold_coin(draw, center, radius):
    cx, cy = center
    draw_circle(draw, (cx, cy + 4), radius, (180, 130, 20, 200))
    draw_circle(draw, (cx, cy), radius, (245, 180, 25, 255), outline=(215, 150, 15, 255), width=3)
    draw_circle(draw, (cx, cy), radius - 6, (255, 205, 50, 255), outline=(235, 170, 20, 255), width=2)
    rx, ry = cx, cy
    draw.line([rx - 10, ry - 10, rx + 10, ry - 10], fill=(160, 100, 10, 255), width=3)
    draw.line([rx - 10, ry - 4, rx + 6, ry - 4], fill=(160, 100, 10, 255), width=3)
    draw.arc([rx - 8, ry - 4, rx + 8, ry + 4], start=270, end=90, fill=(160, 100, 10, 255), width=3)
    draw.line([rx - 2, ry + 3, rx + 9, ry + 12], fill=(160, 100, 10, 255), width=3)

def generate_logo(output_path):
    w, h = 512, 512
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    for r in range(160, 120, -5):
        alpha = int(25 * (1 - (r - 120) / 40))
        draw_circle(draw, (256, 266), r, (37, 99, 235, alpha))
        
    shield = create_rounded_rect((260, 260), 60, (26, 86, 219, 255), border_color=(59, 130, 246, 255), border_width=4)
    img.paste(shield, (126, 126), shield)
    
    draw.pieslice([160, 160, 352, 352], 135, 315, fill=(16, 185, 129, 255))
    draw.pieslice([170, 170, 342, 342], 315, 135, fill=(30, 64, 175, 255))
    
    draw.rounded_rectangle([190, 200, 320, 222], radius=11, fill=(255, 255, 255, 255))
    draw.rounded_rectangle([190, 245, 290, 267], radius=11, fill=(255, 255, 255, 255))
    draw.rounded_rectangle([190, 290, 320, 312], radius=11, fill=(255, 255, 255, 255))
    draw.rounded_rectangle([190, 200, 218, 312], radius=11, fill=(255, 255, 255, 255))
    
    draw_circle(draw, (325, 185), 14, (255, 215, 0, 255))
    draw_circle(draw, (325, 185), 7, (255, 255, 255, 255))

    img.save(output_path, "PNG")
    print(f"Saved {output_path}")

def generate_onb1(output_path):
    w, h = 1200, 800
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    for r in range(320, 150, -15):
        alpha = int(14 * (1 - (r - 150) / 170))
        draw_circle(draw, (600, 420), r, (37, 99, 235, alpha))
        draw_circle(draw, (780, 340), int(r * 0.8), (16, 185, 129, alpha))

    cash_shadow = create_rounded_rect((240, 130), 16, (15, 23, 42, 35))
    img.paste(cash_shadow, (210, 490), cash_shadow)
    for i in range(4):
        offset_y = 480 - i * 14
        fill = (34, 197, 94, 255) if i == 3 else (22, 163, 74, 240)
        cash_note = create_rounded_rect((240, 125), 16, fill, border_color=(74, 222, 128, 255), border_width=3)
        img.paste(cash_note, (210, offset_y), cash_note)
    
    draw.rounded_rectangle([305, 420, 355, 560], radius=8, fill=(234, 179, 8, 240), outline=(202, 138, 4, 255), width=2)
    draw_circle(draw, (330, 450), 18, (255, 255, 255, 220))
    
    phone_w, phone_h = 320, 540
    px, py = 440, 130
    phone_body = create_rounded_rect((phone_w, phone_h), 46, (15, 23, 42, 255), border_color=(51, 65, 85, 255), border_width=5)
    img.paste(phone_body, (px, py), phone_body)

    screen_w, screen_h = phone_w - 24, phone_h - 30
    screen = create_rounded_rect((screen_w, screen_h), 36, (241, 245, 249, 255))
    img.paste(screen, (px + 12, py + 15), screen)

    draw.rounded_rectangle([px + phone_w // 2 - 40, py + 22, px + phone_w // 2 + 40, py + 34], radius=6, fill=(15, 23, 42, 255))

    s_header = create_rounded_rect((screen_w - 20, 95), 20, (37, 99, 235, 255))
    img.paste(s_header, (px + 22, py + 48), s_header)
    
    draw.rounded_rectangle([px + 40, py + 62, px + 140, py + 72], radius=4, fill=(255, 255, 255, 180))
    draw.rounded_rectangle([px + 40, py + 80, px + 220, py + 92], radius=4, fill=(255, 255, 255, 240))
    draw.rounded_rectangle([px + 40, py + 102, px + 170, py + 112], radius=4, fill=(255, 255, 255, 150))

    check_center = (px + phone_w // 2, py + 220)
    for cr in range(54, 40, -4):
        draw_circle(draw, check_center, cr, (16, 185, 129, int(25 * (54 - cr))))
    draw_circle(draw, check_center, 40, (16, 185, 129, 255), outline=(52, 211, 153, 255), width=3)
    cx, cy = check_center
    draw.line([cx - 16, cy, cx - 4, cy + 14], fill=(255, 255, 255, 255), width=6)
    draw.line([cx - 4, cy + 14, cx + 18, cy - 12], fill=(255, 255, 255, 255), width=6)

    amt_box = create_rounded_rect((screen_w - 36, 120), 18, (255, 255, 255, 255), border_color=(226, 232, 240, 255), border_width=2)
    img.paste(amt_box, (px + 30, py + 280), amt_box)
    
    draw.rounded_rectangle([px + 50, py + 298, px + 160, py + 308], radius=4, fill=(148, 163, 184, 255))
    draw.rounded_rectangle([px + 50, py + 322, px + 230, py + 348], radius=6, fill=(30, 41, 59, 255))
    draw.rounded_rectangle([px + 50, py + 364, px + 150, py + 382], radius=9, fill=(209, 250, 229, 255), outline=(16, 185, 129, 255), width=2)
    draw.rounded_rectangle([px + 62, py + 370, px + 138, py + 376], radius=3, fill=(5, 150, 105, 255))

    btn = create_rounded_rect((screen_w - 36, 48), 14, (37, 99, 235, 255))
    img.paste(btn, (px + 30, py + 420), btn)
    draw.rounded_rectangle([px + 100, py + 440, px + 200, py + 448], radius=4, fill=(255, 255, 255, 255))

    rec_w, rec_h = 240, 340
    rx, ry = 770, 210
    receipt_shadow = create_rounded_rect((rec_w, rec_h), 22, (15, 23, 42, 40))
    img.paste(receipt_shadow, (rx + 8, ry + 12), receipt_shadow)
    receipt = create_rounded_rect((rec_w, rec_h), 22, (255, 255, 255, 255), border_color=(203, 213, 225, 255), border_width=2)
    img.paste(receipt, (rx, ry), receipt)
    
    r_strip = create_rounded_rect((rec_w - 16, 12), 6, (16, 185, 129, 255))
    img.paste(r_strip, (rx + 8, ry + 12), r_strip)
    draw_circle(draw, (rx + rec_w // 2, ry + 48), 18, (238, 242, 255, 255), outline=(99, 102, 241, 255), width=2)
    draw.rounded_rectangle([rx + 30, ry + 80, rx + rec_w - 30, ry + 88], radius=4, fill=(71, 85, 105, 255))
    draw.rounded_rectangle([rx + 40, ry + 98, rx + rec_w - 40, ry + 104], radius=3, fill=(148, 163, 184, 255))
    
    for dx in range(rx + 25, rx + rec_w - 25, 12):
        draw.line([dx, ry + 124, dx + 6, ry + 124], fill=(203, 213, 225, 255), width=2)
        
    for row in range(3):
        y_pos = ry + 144 + row * 24
        draw.rounded_rectangle([rx + 28, y_pos, rx + 100, y_pos + 8], radius=3, fill=(100, 116, 139, 255))
        draw.rounded_rectangle([rx + rec_w - 70, y_pos, rx + rec_w - 28, y_pos + 8], radius=3, fill=(15, 23, 42, 255))
        
    draw.rounded_rectangle([rx + 45, ry + 240, rx + rec_w - 45, ry + 280], radius=8, outline=(16, 185, 129, 255), width=3)
    draw.rounded_rectangle([rx + 65, ry + 255, rx + rec_w - 65, ry + 265], radius=4, fill=(16, 185, 129, 255))

    draw_gold_coin(draw, (380, 220), 34)
    draw_gold_coin(draw, (820, 140), 28)
    draw_gold_coin(draw, (740, 580), 38)
    draw_gold_coin(draw, (410, 600), 24)

    img.save(output_path, "PNG")
    print(f"Saved {output_path}")

def generate_onb2(output_path):
    w, h = 1200, 800
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    for r in range(320, 150, -15):
        alpha = int(14 * (1 - (r - 150) / 170))
        draw_circle(draw, (600, 420), r, (99, 102, 241, alpha))
        draw_circle(draw, (400, 360), int(r * 0.8), (14, 165, 233, alpha))

    tab_w, tab_h = 580, 420
    tx, ty = 310, 180
    tab_shadow = create_rounded_rect((tab_w, tab_h), 32, (15, 23, 42, 40))
    img.paste(tab_shadow, (tx + 8, ty + 14), tab_shadow)
    tab_body = create_rounded_rect((tab_w, tab_h), 32, (30, 41, 59, 255), border_color=(71, 85, 105, 255), border_width=4)
    img.paste(tab_body, (tx, ty), tab_body)

    sc_w, sc_h = tab_w - 24, tab_h - 24
    sc = create_rounded_rect((sc_w, sc_h), 22, (248, 250, 252, 255))
    img.paste(sc, (tx + 12, ty + 12), sc)

    head = create_rounded_rect((sc_w - 28, 64), 16, (37, 99, 235, 255))
    img.paste(head, (tx + 26, ty + 26), head)
    draw.rounded_rectangle([tx + 48, ty + 42, tx + 240, ty + 56], radius=5, fill=(255, 255, 255, 255))
    draw.rounded_rectangle([tx + 48, ty + 64, tx + 160, ty + 74], radius=4, fill=(191, 219, 254, 255))
    draw.rounded_rectangle([tx + sc_w - 120, ty + 44, tx + sc_w - 44, ty + 72], radius=14, fill=(16, 185, 129, 255))
    draw.rounded_rectangle([tx + sc_w - 100, ty + 54, tx + sc_w - 60, ty + 62], radius=4, fill=(255, 255, 255, 255))

    for c in range(3):
        cx = tx + 32 + c * 175
        cy = ty + 110
        card = create_rounded_rect((165, 220), 16, (255, 255, 255, 255), border_color=(226, 232, 240, 255), border_width=2)
        img.paste(card, (cx, cy), card)
        
        avatar_col = [(244, 63, 94), (59, 130, 246), (16, 185, 129)][c]
        draw_circle(draw, (cx + 82, cy + 50), 28, avatar_col)
        draw_circle(draw, (cx + 82, cy + 44), 11, (255, 255, 255, 240))
        draw.pieslice([cx + 66, cy + 56, cx + 98, cy + 86], 180, 360, fill=(255, 255, 255, 240))
        draw_circle(draw, (cx + 102, cy + 66), 9, (16, 185, 129, 255), outline=(255, 255, 255, 255), width=2)

        draw.rounded_rectangle([cx + 25, cy + 96, cx + 140, cy + 108], radius=4, fill=(15, 23, 42, 255))
        draw.rounded_rectangle([cx + 35, cy + 118, cx + 130, cy + 128], radius=4, fill=(100, 116, 139, 255))
        
        draw.rounded_rectangle([cx + 20, cy + 144, cx + 145, cy + 172], radius=8, fill=(241, 245, 249, 255))
        draw.rounded_rectangle([cx + 35, cy + 154, cx + 130, cy + 162], radius=4, fill=(16, 185, 129, 255))
        
        draw.rounded_rectangle([cx + 20, cy + 180, cx + 145, cy + 206], radius=8, fill=(37, 99, 235, 255))
        draw.rounded_rectangle([cx + 45, cy + 190, cx + 120, cy + 196], radius=3, fill=(255, 255, 255, 255))

    att_w, att_h = 220, 200
    ax, ay = 130, 290
    att_shadow = create_rounded_rect((att_w, att_h), 20, (15, 23, 42, 35))
    img.paste(att_shadow, (ax + 6, ay + 10), att_shadow)
    att = create_rounded_rect((att_w, att_h), 20, (255, 255, 255, 255), border_color=(203, 213, 225, 255), border_width=2)
    img.paste(att, (ax, ay), att)
    
    draw_circle(draw, (ax + 42, ay + 42), 18, (219, 234, 254, 255), outline=(37, 99, 235, 255), width=2)
    draw.rounded_rectangle([ax + 72, ay + 34, ax + 185, ay + 46], radius=4, fill=(30, 41, 59, 255))
    draw.rounded_rectangle([ax + 72, ay + 52, ax + 140, ay + 60], radius=3, fill=(148, 163, 184, 255))
    for r in range(3):
        ry_pos = ay + 84 + r * 34
        draw_circle(draw, (ax + 42, ry_pos + 8), 10, (16, 185, 129, 255))
        draw.line([ax + 38, ry_pos + 8, ax + 41, ry_pos + 12], fill=(255, 255, 255, 255), width=2)
        draw.line([ax + 41, ry_pos + 12, ax + 47, ry_pos + 4], fill=(255, 255, 255, 255), width=2)
        draw.rounded_rectangle([ax + 62, ry_pos + 4, ax + 180, ry_pos + 14], radius=4, fill=(71, 85, 105, 255))

    pb_w, pb_h = 210, 240
    bx, by = 880, 260
    pb_shadow = create_rounded_rect((pb_w, pb_h), 20, (15, 23, 42, 35))
    img.paste(pb_shadow, (bx + 6, by + 10), pb_shadow)
    pb = create_rounded_rect((pb_w, pb_h), 20, (255, 255, 255, 255), border_color=(203, 213, 225, 255), border_width=2)
    img.paste(pb, (bx, by), pb)
    
    draw.rounded_rectangle([bx + 18, by + 18, bx + pb_w - 18, by + 75], radius=12, fill=(16, 185, 129, 255))
    draw.rounded_rectangle([bx + 35, by + 34, bx + pb_w - 35, by + 46], radius=4, fill=(255, 255, 255, 255))
    draw.rounded_rectangle([bx + 50, by + 52, bx + pb_w - 50, by + 60], radius=4, fill=(209, 250, 229, 255))
    
    for r in range(4):
        ry = by + 95 + r * 28
        draw.rounded_rectangle([bx + 25, ry, bx + 95, ry + 8], radius=3, fill=(148, 163, 184, 255))
        draw.rounded_rectangle([bx + pb_w - 75, ry, bx + pb_w - 25, ry + 8], radius=3, fill=(16, 185, 129, 255))

    draw_gold_coin(draw, (280, 160), 28)
    draw_gold_coin(draw, (930, 170), 32)
    draw_gold_coin(draw, (860, 560), 26)

    img.save(output_path, "PNG")
    print(f"Saved {output_path}")

def generate_onb3(output_path):
    w, h = 1200, 800
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    for r in range(320, 150, -15):
        alpha = int(14 * (1 - (r - 150) / 170))
        draw_circle(draw, (600, 420), r, (16, 185, 129, alpha))
        draw_circle(draw, (750, 360), int(r * 0.8), (37, 99, 235, alpha))

    v_w, v_h = 420, 460
    vx, vy = 390, 160
    v_shadow = create_rounded_rect((v_w, v_h), 34, (15, 23, 42, 40))
    img.paste(v_shadow, (vx + 8, vy + 14), v_shadow)
    v_body = create_rounded_rect((v_w, v_h), 34, (15, 23, 42, 255), border_color=(51, 65, 85, 255), border_width=4)
    img.paste(v_body, (vx, vy), v_body)

    center_vault = (vx + v_w // 2, vy + 210)
    for vr in range(120, 95, -4):
        draw_circle(draw, center_vault, vr, (30, 41, 59, 255), outline=(71, 85, 105, 255), width=2)
    draw_circle(draw, center_vault, 95, (37, 99, 235, 255), outline=(96, 165, 250, 255), width=4)
    
    vcx, vcy = center_vault
    for angle in range(0, 360, 45):
        rad = math.radians(angle)
        x1 = vcx + int(math.cos(rad) * 40)
        y1 = vcy + int(math.sin(rad) * 40)
        x2 = vcx + int(math.cos(rad) * 85)
        y2 = vcy + int(math.sin(rad) * 85)
        draw.line([x1, y1, x2, y2], fill=(255, 255, 255, 255), width=6)
    draw_circle(draw, center_vault, 40, (15, 23, 42, 255), outline=(255, 255, 255, 255), width=3)
    
    draw_gold_coin(draw, center_vault, 26)

    stat_panel = create_rounded_rect((v_w - 48, 90), 18, (30, 41, 59, 255), border_color=(16, 185, 129, 255), border_width=2)
    img.paste(stat_panel, (vx + 24, vy + 345), stat_panel)
    draw_circle(draw, (vx + 56, vy + 390), 16, (16, 185, 129, 255))
    draw.line([vx + 50, vy + 390, vx + 55, vy + 395], fill=(255, 255, 255, 255), width=3)
    draw.line([vx + 55, vy + 395, vx + 63, vy + 384], fill=(255, 255, 255, 255), width=3)
    draw.rounded_rectangle([vx + 85, vy + 372, vx + 260, vy + 386], radius=5, fill=(255, 255, 255, 255))
    draw.rounded_rectangle([vx + 85, vy + 394, vx + 200, vy + 404], radius=4, fill=(16, 185, 129, 255))

    dep_w, dep_h = 240, 310
    dx, dy = 130, 240
    dep_shadow = create_rounded_rect((dep_w, dep_h), 22, (15, 23, 42, 35))
    img.paste(dep_shadow, (dx + 6, dy + 10), dep_shadow)
    dep = create_rounded_rect((dep_w, dep_h), 22, (255, 255, 255, 255), border_color=(203, 213, 225, 255), border_width=2)
    img.paste(dep, (dx, dy), dep)
    
    draw.rounded_rectangle([dx + 16, dy + 16, dx + dep_w - 16, dy + 60], radius=10, fill=(37, 99, 235, 255))
    draw.rounded_rectangle([dx + 30, dy + 32, dx + dep_w - 60, dy + 44], radius=4, fill=(255, 255, 255, 255))
    draw.rounded_rectangle([dx + 25, dy + 80, dx + 130, dy + 90], radius=4, fill=(100, 116, 139, 255))
    draw.rounded_rectangle([dx + 25, dy + 102, dx + dep_w - 25, dy + 112], radius=4, fill=(15, 23, 42, 255))
    for r in range(3):
        ry = dy + 135 + r * 28
        draw.rounded_rectangle([dx + 25, ry, dx + 90, ry + 12], radius=4, fill=(241, 245, 249, 255))
        draw.rounded_rectangle([dx + dep_w - 80, ry, dx + dep_w - 25, ry + 12], radius=4, fill=(16, 185, 129, 255))
    draw.rounded_rectangle([dx + 35, dy + 245, dx + dep_w - 35, dy + 285], radius=10, fill=(209, 250, 229, 255), outline=(16, 185, 129, 255), width=2)
    draw.rounded_rectangle([dx + 55, dy + 260, dx + dep_w - 55, dy + 270], radius=4, fill=(5, 150, 105, 255))

    c_w, c_h = 240, 260
    cx, cy = 830, 270
    c_shadow = create_rounded_rect((c_w, c_h), 22, (15, 23, 42, 35))
    img.paste(c_shadow, (cx + 6, cy + 10), c_shadow)
    c_card = create_rounded_rect((c_w, c_h), 22, (255, 255, 255, 255), border_color=(203, 213, 225, 255), border_width=2)
    img.paste(c_card, (cx, cy), c_card)
    
    draw_circle(draw, (cx + c_w // 2, cy + 65), 32, (238, 242, 255, 255), outline=(99, 102, 241, 255), width=3)
    draw.arc([cx + c_w // 2 - 20, cy + 65 - 20, cx + c_w // 2 + 20, cy + 65 + 20], 30, 150, fill=(37, 99, 235, 255), width=5)
    draw.arc([cx + c_w // 2 - 20, cy + 65 - 20, cx + c_w // 2 + 20, cy + 65 + 20], 210, 330, fill=(16, 185, 129, 255), width=5)

    draw.rounded_rectangle([cx + 35, cy + 125, cx + c_w - 35, cy + 138], radius=5, fill=(15, 23, 42, 255))
    draw.rounded_rectangle([cx + 50, cy + 150, cx + c_w - 50, cy + 160], radius=4, fill=(100, 116, 139, 255))
    draw.rounded_rectangle([cx + 35, cy + 185, cx + c_w - 35, cy + 225], radius=12, fill=(16, 185, 129, 255))
    draw.rounded_rectangle([cx + 60, cy + 200, cx + c_w - 60, cy + 210], radius=4, fill=(255, 255, 255, 255))

    draw_gold_coin(draw, (290, 180), 32)
    draw_gold_coin(draw, (880, 170), 36)
    draw_gold_coin(draw, (820, 580), 28)
    draw_gold_coin(draw, (350, 620), 24)

    img.save(output_path, "PNG")
    print(f"Saved {output_path}")

if __name__ == "__main__":
    generate_logo("d:/Node js/EtyonFoundation/field_officer_app/assets/images/etyon_logo.png")
    generate_onb1("d:/Node js/EtyonFoundation/field_officer_app/assets/images/onb1.png")
    generate_onb2("d:/Node js/EtyonFoundation/field_officer_app/assets/images/onb2.png")
    generate_onb3("d:/Node js/EtyonFoundation/field_officer_app/assets/images/onb3.png")
