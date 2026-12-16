"""Public tracker configuration and bilingual privacy controls. Never embed a dashboard key."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE_ID = json.loads((ROOT/'content/analytics.json').read_text(encoding='utf-8-sig'))['websiteId']
if SITE_ID and not re.fullmatch(r'[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}', SITE_ID):
    raise ValueError('Expected a public Umami website UUID in content/analytics.json')


def privacy_control(t):
    label = t('Privacy', '隐私设置')
    return f'<button type="button" id="open-privacy" aria-haspopup="dialog" aria-controls="privacy-panel">{label}</button>'


def privacy_panel(t):
    intro = (t('I use Umami Cloud to see which studies people read, which previews they watch and which resource links they follow. The dashboard is private.','我使用 Umami Cloud 了解哪些研究受到关注、哪些预览被播放，以及哪些资源链接被点击。统计面板不公开。')
             if SITE_ID else t('Analytics are currently off. You can set your preference now for when analytics are enabled.','本站暂未启用访问统计。你可以提前选择将来是否参与。'))
    return f"""<dialog id="privacy-panel" aria-labelledby="privacy-heading">
<form method="dialog"><h2 id="privacy-heading">{t('Privacy and analytics','隐私与访问统计')}</h2>
<button value="close" aria-label="{t('Close','关闭')}" autofocus>×</button></form>
<p>{intro}</p>
<p>{t('When enabled, Umami Cloud receives page paths, language, selected referral sources, time milestones and interactions such as email copy and CV clicks. It briefly processes IP addresses to estimate location and count visitors. Analytics use no cookies, screen recordings or search text.','启用后，Umami Cloud 会收到页面路径、语言、部分来源渠道、停留时长区间及交互事件，包括复制邮箱和点击简历链接。它会短暂处理 IP 地址，用于估算地区和访客数。访问统计不使用 Cookie，不录屏，也不收集搜索内容。')}</p>
<p>{t('The analytics retention period is six months. GitHub Pages hosts this site and keeps separate security logs.','访问统计的保留期为六个月。网站由 GitHub Pages 托管，平台另行记录安全日志。')}</p>
<div class="privacy-prefs"><label for="allow-metrics">{t('Allow analytics in this browser','允许此浏览器参与统计')}</label>
<input type="checkbox" id="allow-metrics" role="switch" aria-describedby="metrics-state"></div>
<p id="metrics-state" role="status"></p>
<div class="privacy-policies"><a href="https://umami.is/privacy" rel="noreferrer">{t("Umami privacy policy","Umami 隐私政策")} ↗</a>
<a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection" rel="noreferrer">{t('GitHub Pages data collection','GitHub Pages 数据收集')} ↗</a></div>
</dialog>"""
