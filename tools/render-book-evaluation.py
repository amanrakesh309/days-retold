#!/usr/bin/env python3
"""Render a fictional local-model evaluation for reading; no network or model calls."""
import argparse
from html import escape
import json
from pathlib import Path


def render(report):
    chapters = report.get('chapters', [])
    paid = report.get('paidProviderRequests', 0)
    experiment = 'Live model reading experiment' if paid or report.get('model') == 'sarvam-105b' else 'Local model reading experiment'
    title = chapters[0]['simulatedApprovedMemory']['bookTitle'] if chapters else 'Local story evaluation'
    links, pages = [], []
    entries = sorted([*chapters, *report.get('rejectedEntries', [])], key=lambda chapter: chapter['number'])
    for chapter in entries:
        if 'response' not in chapter:
            number = chapter['number']
            links.append(f'<a href="#chapter-{number}">{number}. Response rejected</a>')
            pages.append(f'''<article id="chapter-{number}" class="rejected">
              <header class="chapter-header"><span>INPUT {number} · {escape(chapter['sourceDate'])}</span><a href="#contents">Contents ↑</a></header>
              <h2>Response rejected</h2><section class="diary"><h3>Fictional diary entry</h3><p>{escape(chapter['excerpt'])}</p></section>
              <p>No prose has been substituted for this rejected response.</p><p>{escape(chapter['failure'])}</p>
            </article>''')
            continue
        number, story, request = chapter['number'], chapter['response'], chapter['request']
        review = chapter.get('review', {})
        facts = request['context'].get('facts', [])
        memory = ''.join(f'<li><strong>{escape(fact["name"])}</strong> — {escape(fact["fact"])}</li>' for fact in facts)
        recap = request['context'].get('recap', 'No previous chapter.')
        thread = request['context'].get('thread', 'No previous thread.')
        openings = ''.join(f'<li><strong>{escape(row["title"])}</strong>: {escape(row["opening"])}</li>' for row in request['context'].get('recentChapters', []))
        closed = ''.join(f'<li>{escape(row)}</li>' for row in request['context'].get('resolvedThreads', []))
        history = (f'<p><strong>Recent accepted opening excerpts:</strong></p><ul>{openings}</ul>' if openings else '') + (f'<p><strong>Resolved questions:</strong></p><ul>{closed}</ul>' if closed else '')
        ending = request['context'].get('lastSceneEnding')
        if ending:
            history += f'<p><strong>Last accepted scene ending (exact excerpt):</strong> {escape(ending)}</p>'
        resolution = '<p><strong>Proposes resolving the previous question:</strong> Yes.</p>' if story['proposal'].get('resolvesPreviousThread') else ''
        links.append(f'<a href="#chapter-{number}">{number}. {escape(story.get("title", "Untitled"))}</a>')
        notes = f'<aside class="review"><h3>Editorial observation</h3><p>{escape(str(review["notes"]))}</p></aside>' if review.get('notes') else ''
        pages.append(f'''<article id="chapter-{number}">
          <header class="chapter-header"><span>CHAPTER {number} · {escape(chapter['sourceDate'])}</span><a href="#contents">Contents ↑</a></header>
          <h2>{escape(story.get('title', 'Untitled'))}</h2>
          <div class="pages"><section class="diary"><h3>Fictional diary entry</h3><p>{escape(request['excerpt'])}</p></section>
          <section class="story"><h3>Actual model output</h3><p>{escape(story['scene'])}</p></section></div>
          {notes}
          <details><summary>Continuity supplied to this chapter</summary><p><strong>Alias:</strong> {escape(request['context'].get('alias', 'Not established yet.'))}</p>
          <ul>{memory}</ul><p><strong>Previous recap/state:</strong> {escape(recap)}</p><p><strong>Previous thread:</strong> {escape(thread)}</p>{history}</details>
          <details><summary>What this chapter proposed remembering</summary><p>{escape(story['proposal']['recap'])}</p><p><strong>New thread:</strong> {escape(story['proposal'].get('thread') or 'None.')}</p>{resolution}</details>
        </article>''')
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light"><title>{escape(title)} · Days Retold evaluation</title>
    <style>
      * {{ box-sizing:border-box; }} html {{ scroll-behavior:smooth; }}
      body {{ margin:0; color:#2a221d; background:#f7f4e9; font:18px/1.7 Georgia,serif; }}
      a {{ color:#75482a; text-underline-offset:4px; }} a:focus-visible,summary:focus-visible {{ outline:3px solid #8a3d22; outline-offset:5px; }}
      .masthead {{ padding:20px max(20px,calc((100vw - 1080px)/2)); border-bottom:1px solid #d8d2bd; font:15px/1.6 system-ui,sans-serif; }}
      .masthead strong {{ display:block; font:27px/1.3 Georgia,serif; }} .masthead span {{ color:#6b6658; }}
      main {{ width:min(1080px,calc(100% - 40px)); margin:50px auto 80px; }}
      h1 {{ font-size:clamp(36px,6vw,64px); font-weight:400; line-height:1.13; margin:12px 0 24px; }}
      h2 {{ font-size:clamp(28px,4vw,38px); font-weight:400; line-height:1.25; margin:12px 0 28px; }}
      h3,.eyebrow,.chapter-header,summary {{ font:600 13px/1.6 system-ui,sans-serif; }}
      h3,.eyebrow {{ letter-spacing:.06em; text-transform:uppercase; color:#6d654e; }}
      .intro {{ max-width:760px; }} .status {{ padding:16px 20px; background:#e9eadc; border-left:3px solid #6d754e; font:14px/1.7 system-ui,sans-serif; }}
      nav {{ display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px 28px; margin:30px 0 48px; font:15px/1.6 system-ui,sans-serif; }}
      nav a {{ padding:10px 0; min-height:44px; }}
      article {{ background:#fffaf0; padding:32px; margin:28px 0; border:1px solid #ddd5bf; border-radius:5px; scroll-margin-top:20px; }}
      .rejected {{ border-style:dashed; }} .rejected p {{ overflow-wrap:anywhere; white-space:pre-wrap; }}
      .chapter-header {{ display:flex; justify-content:space-between; gap:16px; color:#766b54; }}
      .pages {{ display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.6fr); gap:36px; }}
      .pages p {{ white-space:pre-wrap; overflow-wrap:anywhere; }} .diary {{ color:#605847; }} .story {{ font-size:21px; line-height:1.8; }}
      .review {{ border-left:2px solid #a18854; padding-left:18px; margin:22px 0; font:15px/1.7 system-ui,sans-serif; }}
      details {{ margin-top:16px; padding-top:12px; border-top:1px solid #e7dfcd; font:14px/1.7 system-ui,sans-serif; }}
      summary {{ min-height:44px; padding:10px 0; cursor:pointer; }} footer {{ margin-top:44px; color:#6b6658; font:13px/1.7 system-ui,sans-serif; }}
      @media(max-width:700px) {{ main {{ width:calc(100% - 28px); margin-top:30px; }} article {{ padding:22px 18px; }} .pages,nav {{ grid-template-columns:minmax(0,1fr); gap:12px; }} .story {{ font-size:20px; }} }}
      @media(prefers-reduced-motion:reduce) {{ html {{ scroll-behavior:auto; }} }}
      @media print {{ body {{ background:white; }} article {{ break-inside:avoid; }} nav,details,.chapter-header a {{ display:none; }} main {{ width:100%; }} }}
    </style></head><body><header class="masthead"><strong>Days Retold</strong><span>Your days, another way.</span></header>
    <main><p class="eyebrow">{experiment} · fictional material only</p><h1>{escape(title)}</h1>
    <p class="intro">Read the original memory beside the exact generated scene. No prewritten fixture scene has been substituted. Continuity choices were simulated in an isolated evaluation; no personal diary was changed.</p>
    <p class="status">Model: <strong>{escape(report['model'])}</strong> · {len(chapters)} responses passing technical checks · {report['storyRequests']} story requests · {paid} paid provider requests.<br>Result: {escape(report['status'])}. Editorial notes are the assistant's subjective assessment, not independent human ratings.</p>
    <nav id="contents" aria-label="Chapters">{''.join(links)}</nav>{''.join(pages)}
    <footer>All entries are invented. Generated scenes are retained verbatim. Names and events belong only to this test. This file is self-contained and makes no network requests.</footer></main></body></html>'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('report', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    report = json.loads(args.report.read_text())
    if not report.get('fictionalOnly'):
        raise ValueError('This renderer is only for the explicitly fictional evaluation.')
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(render(report))
    print(json.dumps({'renderedChapters': len(report.get('chapters', [])), 'output': str(args.output)}))


if __name__ == '__main__':
    main()
