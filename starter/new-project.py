#!/usr/bin/env python3
"""Generate an isolated Telegram leads project from a local template checkout."""
import argparse
import json
import re
import shutil
import tempfile
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("config", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
c = json.loads(args.config.read_text())
slug = c["project"]
if not re.fullmatch(r"[a-z][a-z0-9-]{1,22}", slug):
    parser.error("project must be a short lowercase slug")
invite = c["invite"]
if not re.fullmatch(r"https://t\.me/\+[A-Za-z0-9_-]+", invite):
    parser.error("provide a new Telegram approval invite")
if urlsplit(c["logo"]).scheme != "https" or not urlsplit(c["logo"]).netloc:
    parser.error("provide an HTTPS logo")
if not c["brand"].strip() or not c["headline"].strip():
    parser.error("brand and headline are required")
out = args.output.resolve()
if out.exists():
    parser.error("output must be a new directory")
def swap(s, old, new):
    if old not in s:
        raise ValueError("Unexpected template version: " + old[:48])
    return s.replace(old, new)

paths = ["api/config.js","api/invite.js","api/telegram.js","api/test-invite.js","api/report.js","api/join-click.js","lib/core.js","lib/metrics.js","lib/telegram-test.js","index.html","vercel.json","package.json"]
with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
    dest = Path(tmp) / "project"
    for name in paths:
        s = (root / name).read_text()
        if name == "index.html":
            for old, new in [
                ("https://i.postimg.cc/L8tTKRXL/Dwg-Algo.jpg",escape(c["logo"],quote=True)),
                ("DWG Algo logo",escape(c["brand"])+" logo"),("Dwg Algo",escape(c["brand"])),
                ("🔥 DAILY MARKET UPDATES 🔥",escape(c["headline"])),
                ("Forex • Crypto • Algo",escape(c.get("subtitle",""))),
                ("https://t.me/+jS40Zq1jppdjOWNl",invite),
                ("🇮🇳 Market Updates &amp; Education",escape(c.get("badge",""))),
                ("🔥 Powered by Ads By Kuldeep",escape(c.get("footer",""))),
                ("⚠️ Trading involves risk of loss. No profits or returns are guaranteed.",escape(c["risk_notice"]))]:
                s = swap(s,old,new)
            s = re.sub(r'(<ul class="points">).*?(</ul>)', lambda m: m[1]+''.join('<li>'+escape(x)+'</li>' for x in c.get("points",[]))+m[2],s,flags=re.S)
        if name == "api/telegram.js":
            s = swap(s,"    const originalPixel = '1511242807555598';","")
            s = swap(s,"(record.pixelId || originalPixel)", "record.pixelId")
            s = swap(s,"pixelId === originalPixel ? '' : pixelId + ':'","pixelId + ':'")
        s = s.replace("dec500",slug).replace("DWG-500-shared",slug+"-shared").replace("test500Lifetime","campaignLifetime").replace("dwg_test","campaign").replace("dwg:",slug+":").replace("'dwg-'","'"+slug+"-'")
        if name == "package.json":
            pkg = json.loads(s)
            pkg["name"] = slug
            pkg["scripts"]["webhook"] = "node scripts/setup-webhook.mjs"
            s = json.dumps(pkg,indent=2)+"\n"
        target = dest / name
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_text(s)
    (dest/"scripts").mkdir()
    shutil.copyfile(root/"starter"/"register-bot.mjs",dest/"scripts/setup-webhook.mjs")
    (dest/".gitignore").write_text(".env\n.env.*\n!.env.example\n.vercel/\nnode_modules/\n")
    (dest/".env.example").write_text("\n".join(k+"=" for k in ["SITE_URL","META_PIXEL_ID","META_ACCESS_TOKEN","TELEGRAM_CHAT_ID","TELEGRAM_BOT_TOKEN","TELEGRAM_WEBHOOK_SECRET","TRACKING_SECRET","DWG_REPORT_TOKEN","UPSTASH_REDIS_REST_URL","UPSTASH_REDIS_REST_TOKEN"])+"\n")
    shutil.copyfile(root/"starter"/"START-HERE-HI.md",dest/"README.md")
    dest.rename(out)
print("Created",out,"— ad landing URL suffix: /?campaign="+slug)
