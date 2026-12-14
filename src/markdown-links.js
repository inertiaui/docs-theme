import fs from 'node:fs'
import path from 'node:path'

const FENCE = /^\s*(`{3,}|~{3,})/

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// VitePress adds the base to a root-relative link like [Options](/toasts/options) when it renders a page,
// but the Markdown copies of the pages and llms-full.txt keep the link as written, so it points at the
// root of the domain. This adds the base to those links, and leaves code blocks and inline code alone.
export function prefixMarkdownLinks(markdown, base) {
    const link = new RegExp(`(\`+).*?\\1|(\\]\\()/(?!/|${escapeRegExp(base.slice(1))})`, 'g')
    let fence = null

    return markdown
        .split('\n')
        .map((line) => {
            if (fence) {
                const closing = line.trim()

                if (closing.length >= fence.length && closing === fence[0].repeat(closing.length)) {
                    fence = null
                }

                return line
            }

            const marker = line.match(FENCE)?.[1]

            if (marker) {
                fence = marker

                return line
            }

            return line.replace(link, (match, code, opener) => (opener ? `${opener}${base}` : match))
        })
        .join('\n')
}

export function prefixMarkdownLinksInDirectory(directory, base) {
    if (base === '/') {
        return
    }

    for (const file of fs.readdirSync(directory, { recursive: true })) {
        if (!file.endsWith('.md') && file !== 'llms.txt' && file !== 'llms-full.txt') {
            continue
        }

        const filePath = path.join(directory, file)
        const markdown = fs.readFileSync(filePath, 'utf8')
        const prefixed = prefixMarkdownLinks(markdown, base)

        if (prefixed !== markdown) {
            fs.writeFileSync(filePath, prefixed)
        }
    }
}
