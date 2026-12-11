// Tiny, safe markdown renderer for resource pages: headings, lists, bold and links. No raw HTML is ever injected.
import type { ReactNode } from 'react'

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|\[[^\]]+\]\((https?:\/\/[^)\s]+)\))/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const t = m[0]
    if (t.startsWith('**')) out.push(<strong key={m.index}>{t.slice(2, -2)}</strong>)
    else {
      const label = t.slice(1, t.indexOf(']'))
      out.push(<a key={m.index} href={m[2]} target="_blank" rel="noreferrer">{label}</a>)
    }
    last = m.index + t.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Markdown({ source }: { source: string }) {
  const blocks: ReactNode[] = []
  let list: string[] = []
  const flush = () => {
    if (list.length) blocks.push(<ul key={`u${blocks.length}`}>{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>)
    list = []
  }
  source.split('\n').forEach((line, i) => {
    if (/^\s*[-*] /.test(line)) return void list.push(line.replace(/^\s*[-*] /, ''))
    flush()
    if (line.startsWith('### ')) blocks.push(<h3 key={i}>{inline(line.slice(4))}</h3>)
    else if (line.startsWith('## ')) blocks.push(<h2 key={i}>{inline(line.slice(3))}</h2>)
    else if (line.trim()) blocks.push(<p key={i}>{inline(line)}</p>)
  })
  flush()
  return <div className="prose-pf">{blocks}</div>
}
