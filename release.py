#!/usr/bin/env python3
# RPG 发版脚本：同步三份副本 + 刷新缓存版本号（根治 ?v 缓存不更新导致新功能不生效）
# 版本规则（2026-09-02 用户约定「到10就往前进一位」，v6.30.2 后恢复执行）：
#   三段十进制 a.b.c，每位满 10 进前一位：c 到 9 再 +1 → b+1,c=0；b 到 9 再 +1 → a+1,b=0,c=0
#   常规发版用 `python release.py --bump`（默认 patch 递增，满 10 自动进位并写回本文件）
#   显式跳变/补升大版本用 `python release.py --set 7.0.0`
#   不带参数 = 只同步副本 + 刷缓存符，VERSION 不变（可安全重复运行）
import os, shutil, re, datetime, argparse

ROOT = os.path.dirname(os.path.abspath(__file__))
VERSION = "7.0.5"  # 当前显示版本；由 --bump / --set 自动维护，勿手动改
CB = datetime.datetime.now().strftime("%Y%m%d-%H%M")  # 缓存破坏符：每次发版唯一，强制浏览器/CDN 拉新 JS

HTMLS = ["life-rpg.html", "deploy/life-rpg.html", "deploy/deploy/life-rpg.html",
          "deploy/index.html", "deploy/deploy/index.html"]

def bump_version(v, level='patch'):
    """三段十进制进位：返回递增后的版本字符串。"""
    m = re.fullmatch(r'(\d+)\.(\d+)\.(\d+)', str(v))
    if not m:
        raise ValueError('版本号必须是 a.b.c 三段数字：' + str(v))
    a, b, c = map(int, m.groups())
    if level == 'patch':
        c += 1
    elif level == 'minor':
        b += 1; c = 0
    elif level == 'major':
        a += 1; b = 0; c = 0
    else:
        raise ValueError('level 只能是 patch / minor / major')
    # 满 10 进前一位，连锁进位
    if c >= 10:
        b += c // 10; c %= 10
    if b >= 10:
        a += b // 10; b %= 10
    return f'{a}.{b}.{c}'

def write_version(new_version):
    """把新版本写回本脚本的 VERSION 行，避免手动改常量。"""
    path = os.path.join(ROOT, 'release.py')
    with open(path, 'r', encoding='utf-8') as f:
        src = f.read()
    out, n = re.subn(r'^(VERSION = ")[0-9.]+(")', lambda m: m.group(1) + new_version + m.group(2), src, count=1, flags=re.M)
    assert n == 1, 'release.py 中未找到 VERSION 行'
    with open(path, 'w', encoding='utf-8') as f:
        f.write(out)

def sync_assets(src, dst):
    if os.path.exists(dst):
        shutil.rmtree(dst)
    shutil.copytree(src, dst, ignore=shutil.ignore_patterns("garden_*"))

def bump_html(path):
    with open(path, "r", encoding="utf-8") as f:
        html = f.read()
    # 1) 缓存破坏符：任意 ?v=... -> ?v=<CB>（先处理，避免被第2步误改）
    html = re.sub(r"(\?v=)[0-9A-Za-z._-]+", r"\g<1>" + CB, html)
    # 2) 显示版本：title / brand 的 vX.Y.Z -> v<VERSION>
    html = re.sub(r"v\d+\.\d+\.\d+", "v" + VERSION, html)
    with open(path, "w", encoding="utf-8") as f:
        f.write(html)
    # 校验
    assert "?v=" + CB in html, f"{path} 缓存符未生效"
    assert "v" + VERSION in html, f"{path} 显示版本未生效"

def main():
    global VERSION
    ap = argparse.ArgumentParser(description='RPG 发版：同步三副本 + 刷缓存符 + 版本进位')
    ap.add_argument('--bump', nargs='?', const='patch', choices=['patch', 'minor', 'major'],
                    help='递增版本（默认 patch），每位满 10 自动进前一位')
    ap.add_argument('--set', dest='setv', metavar='A.B.C', help='显式设定版本号（如补升大版本）')
    args = ap.parse_args()

    if args.setv:
        assert re.fullmatch(r'\d+\.\d+\.\d+', args.setv), '--set 需要 a.b.c 三段数字'
        new_version = args.setv
    elif args.bump:
        new_version = bump_version(VERSION, args.bump)
    else:
        new_version = VERSION

    if new_version != VERSION:
        write_version(new_version)
        print(f'[version] {VERSION} → {new_version}（{"--set" if args.setv else "--bump " + args.bump}；满 10 进位已生效）')
        VERSION = new_version

    for lvl in ["deploy", "deploy/deploy"]:
        os.makedirs(lvl, exist_ok=True)
        shutil.copy2(os.path.join(ROOT, "life-rpg.html"), os.path.join(lvl, "life-rpg.html"))
        shutil.copy2(os.path.join(ROOT, "life-rpg.html"), os.path.join(lvl, "index.html"))
        sync_assets(os.path.join(ROOT, "assets"), os.path.join(lvl, "assets"))
    for p in HTMLS:
        bump_html(os.path.join(ROOT, p))
    print(f"[deploy] 完成：显示版本 v{VERSION} | 缓存符 ?v={CB} | 入口已统一(index+life-rpg)")

if __name__ == "__main__":
    main()
