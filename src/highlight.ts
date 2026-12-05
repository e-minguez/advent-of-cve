export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const KEYWORDS =
  /\b(def|return|if|else|elif|for|in|import|from|as|try|except|raise|const|let|var|function|async|await|export|func|package|struct|if|then|fi|done|do|case|esac|ENV|RUN|FROM|COPY|USER|WORKDIR|CMD)\b/g;

export function highlightLine(line: string, language: string): string {
  const escaped = escapeHtml(line);
  const lang = language.toLowerCase();

  // Comments
  if (/^\s*(#|\/\/)/.test(line)) {
    return `<span class="tok-cm">${escaped}</span>`;
  }

  // YAML key: value
  if (lang === 'yaml' || lang === 'yml') {
    return escaped.replace(
      /^(\s*-?\s*)([\w.-]+)(:)(.*)$/,
      (_, indent: string, key: string, colon: string, rest: string) =>
        `${indent}<span class="tok-fn">${key}</span>${colon}<span class="tok-str">${rest}</span>`,
    );
  }

  // HTTP headers / traces
  if (lang === 'http') {
    if (/^(GET|POST|PUT|DELETE|PATCH|HEAD)\s/.test(line)) {
      return escaped.replace(/^([A-Z]+)(\s+\S+)(.*)$/, '<span class="tok-kw">$1</span><span class="tok-fn">$2</span>$3');
    }
    return escaped.replace(/^([\w-]+)(:)(.*)$/, '<span class="tok-dec">$1</span>$2<span class="tok-str">$3</span>');
  }

  // General code (Python, Bash, Go, C, JS, Dockerfile)
  return escaped
    .replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g, '<span class="tok-str">$1</span>')
    .replace(/^(\s*)(@[\w.]+)/, '$1<span class="tok-dec">$2</span>')
    .replace(KEYWORDS, '<span class="tok-kw">$1</span>');
}

export function highlightDiffCode(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      const esc = escapeHtml(line);
      if (line.startsWith('+')) {
        return `<span class="diff-add">${esc}</span>`;
      }
      if (line.startsWith('-')) {
        return `<span class="diff-del">${esc}</span>`;
      }
      return esc;
    })
    .join('\n');
}

/** Escape prose and render `backtick` spans as inline code. */
export function richText(str: string): string {
  return escapeHtml(str).replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>');
}
