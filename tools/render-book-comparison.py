#!/usr/bin/env python3
"""Self-contained, read-only comparison of exact fictional Muse and Sarvam outputs."""
import argparse
from html import escape
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def render(muse, sarvam):
    if not all(report.get('fictionalOnly') for report in [muse, sarvam]):
        raise ValueError('Only explicitly fictional reports are supported.')
    fixture = json.loads((ROOT / 'fixtures/ten-day-book.json').read_text())
    reports = [('muse', 'Muse Glimmer', muse), ('sarvam', 'Sarvam 105B', sarvam)]
    links, articles = [], []
    for number, row in enumerate(fixture['entries'], 1):
        versions = []
        for key, label, report in reports:
            chapter = next((c for c in report['chapters'] if c['number'] == number), None)
            if chapter:
                if chapter['request']['excerpt'] != row['original'] or chapter['sourceDate'] != row['date']:
                    raise ValueError('The source inputs must match exactly.')
                story = chapter['response']; note = chapter.get('review', {}).get('notes')
                versions.append(f'''<section class="version version--{key}"><h3>{label}</h3><h4>{escape(story['title'])}</h4>
                  <div class="story" data-model="{escape(report['model'])}"><p>{escape(story['scene'])}</p></div>
                  {f'<aside>{escape(note)}</aside>' if note else ''}
                  <details><summary>Reviewed context and proposed memory</summary>
                  <p><strong>State supplied:</strong> {escape(chapter['request']['context'].get('recap', 'No earlier state.'))}</p>
                  <p><strong>Proposed state:</strong> {escape(story['proposal']['recap'])}</p>
                  <p><strong>Next question:</strong> {escape(story['proposal'].get('thread') or 'None.')}</p>
                  <p><strong>Proposes resolving the prior question:</strong> {'Yes' if story['proposal'].get('resolvesPreviousThread') else 'No'}</p></details></section>''')
            else:
                rejected = next((c for c in report.get('rejectedEntries', []) if c['number'] == number), None)
                if not rejected or rejected['excerpt'] != row['original'] or rejected['sourceDate'] != row['date']:
                    raise ValueError('Every missing scene must have an exact recorded rejection.')
                versions.append(f'''<section class="version version--{key} rejected"><h3>{label}</h3><h4>Response rejected</h4>
                  <p>The response repeated the previous recap and did not become an accepted take. No rejected scene was retained.</p>
                  <p class="failure">{escape(rejected['failure'])}</p>
                  <p>The next tested date uses the last accepted story state. This gap remains visible.</p></section>''')
        links.append(f'<a href="#chapter-{number}">Day {number}</a>')
        articles.append(f'''<article id="chapter-{number}"><header><h2>Day {number} · {escape(row['date'])}</h2><a href="#contents">Contents ↑</a></header>
          <section class="diary"><h3>Same fictional diary entry</h3><p>{escape(row['original'])}</p></section>
          <div class="versions">{''.join(versions)}</div></article>''')
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Muse and Sarvam · Days Retold</title><style>
      *{{box-sizing:border-box}} body{{margin:0;background:#f7f4e9;color:#2a221d;font:18px/1.7 Georgia,serif}}
      main{{width:min(1200px,calc(100% - 40px));margin:40px auto 80px}} a{{color:#75482a;text-underline-offset:4px}}
      .masthead{{padding:18px max(20px,calc((100vw - 1200px)/2));border-bottom:1px solid #d8d2bd;font:14px/1.6 system-ui,sans-serif}}
      .masthead strong{{display:block;font:28px/1.4 Georgia,serif}} h1{{font-size:clamp(36px,6vw,60px);font-weight:400;line-height:1.15}}
      h2{{font-size:26px;font-weight:400;margin:0}} h3,summary,.eyebrow{{font:600 13px/1.6 system-ui,sans-serif}}
      h3,.eyebrow{{text-transform:uppercase;letter-spacing:.06em;color:#6d654e}} h4{{font-size:26px;font-weight:400;line-height:1.3;margin:12px 0 22px}}
      .intro{{max-width:850px}} .status{{padding:18px 22px;background:#e9eadc;border-left:3px solid #6d754e;font:14px/1.7 system-ui,sans-serif}}
      nav{{display:flex;flex-wrap:wrap;gap:8px 24px;margin:26px 0}} nav a{{min-height:44px;padding:10px 0}}
      fieldset{{display:flex;flex-wrap:wrap;gap:12px 24px;border:1px solid #d8d2bd;margin:28px 0;padding:12px 18px;font:15px/1.6 system-ui,sans-serif}}
      fieldset label{{min-height:44px;display:flex;align-items:center;gap:8px;cursor:pointer}}
      article{{background:#fffaf0;padding:30px;margin:30px 0;border:1px solid #ddd5bf;border-radius:5px;scroll-margin-top:20px}}
      article header{{display:flex;justify-content:space-between;align-items:baseline;gap:20px}} article header a{{font:14px/1.6 system-ui,sans-serif}}
      .diary{{border-bottom:1px solid #e3dcc8;padding-bottom:16px;margin-bottom:24px;color:#605847}} .diary p{{margin-bottom:6px}}
      .versions{{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:38px}} .version{{min-width:0}}
      .story p{{font-size:21px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere}}
      aside{{margin:24px 0;padding-left:16px;border-left:2px solid #a18854;font:14px/1.7 system-ui,sans-serif}}
      details{{border-top:1px solid #e7dfcd;padding-top:10px;font:14px/1.7 system-ui,sans-serif}} summary{{min-height:44px;padding:10px 0;cursor:pointer}}
      .rejected{{background:#f3ebe0;padding:18px;border:1px dashed #a18854}} .failure{{font:13px/1.7 system-ui,sans-serif;overflow-wrap:anywhere}}
      footer{{font:13px/1.7 system-ui,sans-serif;color:#6b6658;margin-top:36px}}
      a:focus-visible,summary:focus-visible,input:focus-visible{{outline:3px solid #8a3d22;outline-offset:4px}}
      body:has(#view-muse:checked) .version--sarvam,body:has(#view-sarvam:checked) .version--muse{{display:none}}
      body:has(#view-muse:checked) .versions,body:has(#view-sarvam:checked) .versions{{grid-template-columns:minmax(0,1fr)}}
      @media(max-width:760px){{main{{width:calc(100% - 28px)}} article{{padding:22px 18px}} .versions{{grid-template-columns:minmax(0,1fr);gap:30px}} article header{{display:block}} .story p{{font-size:20px}}}}
    </style></head><body><div class="masthead"><strong>Days Retold</strong>Your days, another way.</div><main>
    <p class="eyebrow">Same ten fictional days · actual model responses</p><h1>Muse and Sarvam, read together.</h1>
    <p class="intro">Each day uses the same diary input and memory-selection rules. Each model develops its own state and story. Scenes are reproduced verbatim; memory acceptance was simulated. Notes are the assistant's editorial assessment, with independent human review pending.</p>
    <p class="status">Muse: {len(muse['chapters'])} usable scenes. Sarvam: {len(sarvam['chapters'])} usable scenes from {sarvam['storyRequests']} tested inputs, with {len(sarvam.get('rejectedEntries', []))} visible rejection.<br>
    Controlled sampling: temperature 0.2, reasoning disabled, 768-token completion cap. Local and hosted hardware differ. Earlier Sarvam probes and all retained spending holds are recorded in the <a href="../Sarvam-ten-day.md">full report</a>.</p>
    <fieldset><legend>Show</legend><label><input id="view-both" type="radio" name="view" checked>Both models</label><label><input id="view-muse" type="radio" name="view">Muse only</label><label><input id="view-sarvam" type="radio" name="view">Sarvam only</label></fieldset>
    <nav id="contents" aria-label="Days">{''.join(links)}</nav>{''.join(articles)}
    <footer>Fictional material only. Opening this self-contained page makes no network or provider request. A rejected response is not replaced with authored prose.</footer>
    </main></body></html>'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('muse', type=Path); parser.add_argument('sarvam', type=Path); parser.add_argument('output', type=Path)
    args = parser.parse_args(); args.output.write_text(render(json.loads(args.muse.read_text()), json.loads(args.sarvam.read_text())))
    print(json.dumps({'days': 10, 'output': str(args.output)}))


if __name__ == '__main__': main()
