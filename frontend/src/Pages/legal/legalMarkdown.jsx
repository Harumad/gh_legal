import { useMemo } from "react";

const LEGAL_CONTEXT_RE =
  /\b(?:section|sections|article|articles|paragraph|paragraphs|clause|clauses|subsection|subsections|sub-section|sub-sections|order|orders|rule|rules|regulation|regulations|act|acts|cap\.?|p\.?|pp\.?|no\.?|page|pages|schedule|schedules|part|parts|division|divisions|exhibit|annex|constitution)\s*(?:\d+[A-Za-z]?(?:\s*\([^)]*\))*\s*)?$/i;

const isRoman = (value) =>
  /^m{0,3}(cm|cd|d?c{0,3})(xc|xl|l?x{0,3})(ix|iv|v?i{0,3})$/i.test(value);

const ROMAN_VALUES = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };

const romanValue = (value) => {
  const input = String(value || "").toLowerCase();
  let total = 0;
  for (let index = 0; index < input.length; index += 1) {
    const current = ROMAN_VALUES[input[index]] || 0;
    const next = ROMAN_VALUES[input[index + 1]] || 0;
    total += current < next ? -current : current;
  }
  return total;
};

const isLegalContextBefore = (line, index) => {
  const before = line.slice(Math.max(0, index - 70), index).trimEnd();
  return LEGAL_CONTEXT_RE.test(before);
};

const isInsideInlineCode = (line, index) => {
  let ticks = 0;
  for (let cursor = 0; cursor < index; cursor += 1) {
    if (line[cursor] === "`" && line[cursor - 1] !== "\\") ticks += 1;
  }
  return ticks % 2 === 1;
};

const parseListMarker = (line) => {
  const indentMatch = line.match(/^[ \t]*/);
  const rawIndent = indentMatch ? indentMatch[0] : "";
  const indent = rawIndent.replace(/\t/g, "  ").length;
  const rest = line.slice(rawIndent.length);
  let match;

  if ((match = rest.match(/^([-*+•])\s+(.*)$/u))) {
    return { kind: "ul", marker: match[1], text: match[2].trim(), indent };
  }

  if ((match = rest.match(/^(\d{1,3})([.)])\s+(.*)$/))) {
    return {
      kind: "ol",
      marker: `${match[1]}${match[2]}`,
      text: match[3].trim(),
      indent,
    };
  }

  if ((match = rest.match(/^\(([A-Za-z]+|\d+)\)\s+(.*)$/))) {
    const raw = match[1];
    const isSingleLetter = /^[A-Za-z]$/.test(raw);
    const isNumber = /^\d+$/.test(raw);
    if (!isSingleLetter && !isNumber && !isRoman(raw)) return null;
    return { kind: "ol", marker: `(${raw})`, text: match[2].trim(), indent };
  }

  if ((match = rest.match(/^([A-Za-z]{1,5})([.)])\s+(.*)$/))) {
    const raw = match[1];
    const isSingleLetter = /^[A-Za-z]$/.test(raw);
    if (!isSingleLetter && !isRoman(raw)) return null;
    return { kind: "ol", marker: `${raw}${match[2]}`, text: match[3].trim(), indent };
  }

  return null;
};

const isHorizontalRule = (line) => /^([-*_])(?:\s*\1){2,}$/.test(line.trim());

const splitTableRow = (line) => {
  let value = line.trim();
  if (value.startsWith("|")) value = value.slice(1);
  if (value.endsWith("|") && !value.endsWith("\\|")) value = value.slice(0, -1);

  const cells = [];
  let current = "";
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    if (char === "\\" && value[index + 1] === "|") {
      current += "|";
      index += 1;
    } else if (char === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
};

const parseTableAlignments = (line) => {
  const cells = splitTableRow(line);
  if (!cells.length || !cells.every((cell) => /^:?-{3,}:?$/.test(cell))) return null;
  return cells.map((cell) => {
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    if (left && right) return "center";
    if (right) return "right";
    return "left";
  });
};

const readTableStart = (lines, index) => {
  const headerLine = lines[index];
  const separatorLine = lines[index + 1];
  if (!headerLine || !separatorLine || !headerLine.includes("|")) return null;
  const alignments = parseTableAlignments(separatorLine);
  if (!alignments) return null;
  const headers = splitTableRow(headerLine);
  if (headers.length !== alignments.length) return null;
  return { headers, alignments };
};

const parseList = (lines, startIndex, baseIndent) => {
  const firstMarker = parseListMarker(lines[startIndex]);
  if (!firstMarker) return { node: null, next: startIndex };
  const listKind = firstMarker.kind;
  const items = [];
  let index = startIndex;

  while (index < lines.length) {
    const marker = parseListMarker(lines[index]);
    if (!marker || marker.indent !== baseIndent || marker.kind !== listKind) break;

    const item = {
      marker: marker.marker,
      textParts: marker.text ? [marker.text] : [],
      children: [],
    };
    index += 1;

    while (index < lines.length) {
      const raw = lines[index];
      if (!raw.trim()) {
        let nextIndex = index + 1;
        while (nextIndex < lines.length && !lines[nextIndex].trim()) nextIndex += 1;
        const nextMarker = nextIndex < lines.length ? parseListMarker(lines[nextIndex]) : null;
        if (nextMarker && nextMarker.indent > baseIndent) {
          index = nextIndex;
          continue;
        }
        break;
      }

      const nestedMarker = parseListMarker(raw);
      if (nestedMarker) {
        if (nestedMarker.indent > baseIndent) {
          const nested = parseList(lines, index, nestedMarker.indent);
          if (nested.node) item.children.push(nested.node);
          index = nested.next;
          continue;
        }
        break;
      }

      const leading = raw.match(/^[ \t]*/)?.[0] || "";
      const indent = leading.replace(/\t/g, "  ").length;
      if (indent > baseIndent) {
        item.textParts.push(raw.trim());
        index += 1;
        continue;
      }
      break;
    }

    items.push(item);

    let nextIndex = index;
    while (nextIndex < lines.length && !lines[nextIndex].trim()) nextIndex += 1;
    if (nextIndex > index) {
      const nextMarker = nextIndex < lines.length ? parseListMarker(lines[nextIndex]) : null;
      if (nextMarker && nextMarker.indent === baseIndent && nextMarker.kind === listKind) {
        index = nextIndex;
        continue;
      }
      break;
    }
  }

  return {
    node: { kind: "list", listKind, items },
    next: index,
  };
};

const isBlockStart = (lines, index) => {
  const raw = lines[index];
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (/^\s{0,3}(?:#{1,6}\s|```|~~~)/.test(raw)) return true;
  if (/^\s{0,3}>\s?/.test(raw)) return true;
  if (parseListMarker(raw)) return true;
  if (isHorizontalRule(trimmed)) return true;
  if (readTableStart(lines, index)) return true;
  return false;
};

const parseBlocks = (lines) => {
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const raw = lines[index];
    const trimmed = raw.trim();
    if (!trimmed) {
      index += 1;
      continue;
    }

    const fence = raw.match(/^\s*(`{3,}|~{3,})\s*([\w+-]*)\s*$/);
    if (fence) {
      const opener = fence[1];
      const codeLines = [];
      index += 1;
      while (index < lines.length) {
        const closing = lines[index].match(/^\s*(`{3,}|~{3,})\s*$/);
        if (
          closing &&
          closing[1][0] === opener[0] &&
          closing[1].length >= opener.length
        ) {
          index += 1;
          break;
        }
        codeLines.push(lines[index]);
        index += 1;
      }
      blocks.push({ kind: "code", lang: fence[2] || "", text: codeLines.join("\n") });
      continue;
    }

    const heading = raw.match(/^\s{0,3}(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/);
    if (heading) {
      blocks.push({ kind: "heading", level: heading[1].length, text: heading[2] });
      index += 1;
      continue;
    }

    const tableStart = readTableStart(lines, index);
    if (tableStart) {
      const rows = [];
      index += 2;
      while (index < lines.length) {
        const line = lines[index];
        if (!line.trim() || !line.includes("|")) break;
        const cells = splitTableRow(line);
        rows.push(tableStart.headers.map((_, cellIndex) => cells[cellIndex] || ""));
        index += 1;
      }
      blocks.push({
        kind: "table",
        headers: tableStart.headers,
        alignments: tableStart.alignments,
        rows,
      });
      continue;
    }

    if (isHorizontalRule(trimmed)) {
      blocks.push({ kind: "hr" });
      index += 1;
      continue;
    }

    if (/^\s{0,3}>\s?/.test(raw)) {
      const quoteLines = [];
      while (index < lines.length && /^\s{0,3}>\s?/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^\s{0,3}>\s?/, ""));
        index += 1;
      }
      blocks.push({ kind: "quote", blocks: parseBlocks(quoteLines) });
      continue;
    }

    const listMarker = parseListMarker(raw);
    if (listMarker) {
      const parsedList = parseList(lines, index, listMarker.indent);
      if (parsedList.node && parsedList.node.items.length) {
        blocks.push(parsedList.node);
        index = parsedList.next;
        continue;
      }
    }

    const paragraph = [trimmed];
    index += 1;
    while (index < lines.length) {
      const next = lines[index];
      if (!next.trim() || isBlockStart(lines, index)) break;
      paragraph.push(next.trim());
      index += 1;
    }
    blocks.push({ kind: "p", text: paragraph.join(" ") });
  }

  return blocks;
};

const classifyParenthesizedMarker = (raw) => {
  if (/^\d+$/.test(raw)) return { value: Number(raw), kind: "num", raw };
  if (raw.length === 1) return { value: raw.toLowerCase().charCodeAt(0) - 96, kind: "alpha", raw };
  if (isRoman(raw)) return { value: romanValue(raw), kind: "roman", raw };
  return null;
};

const markerFollows = (previous, next) => {
  if (!previous || !next) return false;
  if (previous.kind === "num" || next.kind === "num") {
    return (
      previous.kind === "num" &&
      next.kind === "num" &&
      next.value === previous.value + 1
    );
  }
  if (next.kind === "roman") {
    if (previous.kind === "roman") return next.value === previous.value + 1;
    if (previous.kind === "alpha" && previous.raw.length === 1 && isRoman(previous.raw)) {
      return next.value === romanValue(previous.raw) + 1;
    }
    return false;
  }
  if (previous.kind === "roman" && next.kind === "alpha" && isRoman(next.raw)) {
    return romanValue(next.raw) === previous.value + 1;
  }
  return (
    previous.kind === "alpha" &&
    next.kind === "alpha" &&
    next.value === previous.value + 1
  );
};

const findSequentialRun = (line, candidates) => {
  for (let start = 0; start < candidates.length - 1; start += 1) {
    if (!markerFollows(candidates[start], candidates[start + 1])) continue;
    let end = start + 1;
    while (end + 1 < candidates.length && markerFollows(candidates[end], candidates[end + 1])) {
      end += 1;
    }
    if (!isLegalContextBefore(line, candidates[start].start)) return [start, end];
    start = end;
  }
  return null;
};

const splitByMarkers = (line, candidates, start, end, markerFor) => {
  const output = [];
  const prefix = line.slice(0, candidates[start].start).trim();
  if (prefix) output.push(prefix);
  for (let index = start; index <= end; index += 1) {
    const contentEnd = index < end ? candidates[index + 1].start : line.length;
    const body = line.slice(candidates[index].end, contentEnd).trim();
    output.push(`${markerFor(candidates[index])} ${body}`.trimEnd());
  }
  return output;
};

const expandNumberedLine = (line) => {
  const candidates = [];
  const pattern = /(^|\s)(\d{1,3})([.)])\s+(?=\S)/g;
  let match;
  while ((match = pattern.exec(line))) {
    const start = match.index + match[1].length;
    if (isInsideInlineCode(line, start)) continue;
    candidates.push({
      start,
      end: match.index + match[0].length,
      value: Number(match[2]),
      kind: "num",
      marker: `${match[2]}${match[3]}`,
    });
  }
  const run = findSequentialRun(line, candidates);
  if (!run) return [line];
  return splitByMarkers(line, candidates, run[0], run[1], (candidate) => candidate.marker);
};

const expandLetteredLine = (line) => {
  const candidates = [];

  const parenthesized = /(^|\s)\(([A-Za-z]+|\d+)\)\s+(?=\S)/g;
  let match;
  while ((match = parenthesized.exec(line))) {
    const start = match.index + match[1].length;
    if (isInsideInlineCode(line, start)) continue;
    const info = classifyParenthesizedMarker(match[2]);
    if (!info) continue;
    candidates.push({
      start,
      end: match.index + match[0].length,
      value: info.value,
      kind: info.kind,
      raw: info.raw,
      marker: `(${match[2]})`,
    });
  }

  const bare = /(^|\s)([a-z])[.)]\s+(?=\S)/g;
  while ((match = bare.exec(line))) {
    const start = match.index + match[1].length;
    if (isInsideInlineCode(line, start)) continue;
    candidates.push({
      start,
      end: match.index + match[0].length,
      value: match[2].charCodeAt(0) - 96,
      kind: "alpha",
      raw: match[2],
      marker: `${match[2]}${line[start + 1]}`,
    });
  }

  if (candidates.length < 2) return [line];
  candidates.sort((left, right) => left.start - right.start);
  const run = findSequentialRun(line, candidates);
  if (!run) return [line];
  return splitByMarkers(line, candidates, run[0], run[1], (candidate) => candidate.marker);
};

const expandBulletLine = (line) => {
  const candidates = [];
  const pattern = /(^|\s)([•*+-])\s+(?=\S)/gu;
  let match;
  while ((match = pattern.exec(line))) {
    const start = match.index + match[1].length;
    if (isInsideInlineCode(line, start)) continue;
    const marker = match[2];
    if (marker === "*" && (line[start - 1] === "*" || line[start + 1] === "*")) continue;
    if (marker === "-" && line[start + 1] === "-") continue;
    candidates.push({
      start,
      end: match.index + match[0].length,
      marker,
    });
  }
  if (!candidates.length) return [line];

  const prefix = line.slice(0, candidates[0].start).trim();
  const hasExplicitBullet = candidates.some((candidate) => candidate.marker === "•");
  const startsAsList = prefix.length === 0 && candidates.length >= 2;
  const introducedList = /[:.]$/.test(prefix) && candidates.length >= 2;
  if (!hasExplicitBullet && !startsAsList && !introducedList) return [line];

  return splitByMarkers(
    line,
    candidates,
    0,
    candidates.length - 1,
    (candidate) => candidate.marker
  );
};

const expandFlattenedLine = (line) => {
  if (!line.trim() || line.includes("|")) return [line];
  let lines = expandNumberedLine(line);
  lines = lines.flatMap(expandLetteredLine);
  lines = lines.flatMap(expandBulletLine);
  return lines;
};

const normalizeInput = (text) => {
  const rawLines = String(text || "")
    .replace(/\r\n?/g, "\n")
    .replace(/\\n/g, "\n")
    .split("\n");
  const lines = [];
  let fence = "";

  for (const line of rawLines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!fence) {
        fence = marker;
        lines.push(line);
        continue;
      }
      if (marker[0] === fence[0] && marker.length >= fence.length) {
        fence = "";
        lines.push(line);
        continue;
      }
    }
    if (fence) {
      lines.push(line);
      continue;
    }
    lines.push(...expandFlattenedLine(line));
  }

  return lines;
};

const parseLegalMarkdown = (text) => parseBlocks(normalizeInput(text));

const safeHref = (url) => {
  const value = String(url || "").trim();
  if (!value) return "";
  if (/^(?:javascript|data|vbscript|file):/i.test(value)) return "";
  if (/^\/\//.test(value)) return "";
  return value;
};

const trimUrlTrailingPunctuation = (url) => {
  let value = url;
  while (/[.,;:!?]$/.test(value)) value = value.slice(0, -1);
  while (value.endsWith(")")) {
    const opens = (value.match(/\(/g) || []).length;
    const closes = (value.match(/\)/g) || []).length;
    if (closes <= opens) break;
    value = value.slice(0, -1);
  }
  return value;
};

const isWordChar = (char) => !!char && /[A-Za-z0-9]/.test(char);

const renderExternalLink = (href, label, key, depth, keyPrefix, literalLabel = false) => {
  const external = /^https?:/i.test(href);
  return (
    <a
      className="legal-md-link"
      href={href}
      key={key}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      {literalLabel ? label : renderInline(label, `${keyPrefix}-label`, depth + 1)}
    </a>
  );
};

const renderInline = (value, keyPrefix, depth = 0) => {
  const text = String(value || "");
  if (!text) return null;
  if (depth > 5) return text;

  const nodes = [];
  let plain = "";
  let nodeIndex = 0;
  let cursor = 0;
  const nextKey = () => `${keyPrefix}-${nodeIndex++}`;
  const flushPlain = () => {
    if (plain) {
      nodes.push(plain);
      plain = "";
    }
  };
  const pushNode = (node) => {
    flushPlain();
    nodes.push(node);
  };

  while (cursor < text.length) {
    const char = text[cursor];
    const rest = text.slice(cursor);

    if (char === "\\" && cursor + 1 < text.length && /[\\`*_{}[\]()#+\-.!_>~|]/.test(text[cursor + 1])) {
      plain += text[cursor + 1];
      cursor += 2;
      continue;
    }

    if (char === "`") {
      const codeMatch = rest.match(/^(`+)([\s\S]+?)\1(?!`)/);
      if (codeMatch) {
        pushNode(<code key={nextKey()}>{codeMatch[2]}</code>);
        cursor += codeMatch[0].length;
        continue;
      }
    }

    if (char === "[") {
      const linkMatch = rest.match(
        /^\[((?:\\.|[^\]])+)\]\(\s*([^\s)]+)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/
      );
      if (linkMatch) {
        const href = safeHref(linkMatch[2]);
        const label = linkMatch[1];
        if (href) {
          pushNode(renderExternalLink(href, label, nextKey(), depth, keyPrefix));
        } else {
          pushNode(renderInline(label, nextKey(), depth + 1));
        }
        cursor += linkMatch[0].length;
        continue;
      }
    }

    if (char === "<") {
      const autoMatch = rest.match(/^<((?:https?:\/\/|mailto:)[^\s<>]+)>/i);
      if (autoMatch) {
        const href = safeHref(autoMatch[1]);
        if (href) {
          pushNode(renderExternalLink(href, autoMatch[1], nextKey(), depth, keyPrefix, true));
          cursor += autoMatch[0].length;
          continue;
        }
      }
    }

    if ((char === "h" || char === "H") && !isWordChar(text[cursor - 1]) && /^https?:\/\//i.test(rest)) {
      const rawUrl = rest.match(/^https?:\/\/[^\s<>"']+/i)?.[0] || "";
      const cleanUrl = trimUrlTrailingPunctuation(rawUrl);
      const href = safeHref(cleanUrl);
      if (href) {
        pushNode(renderExternalLink(href, cleanUrl, nextKey(), depth, keyPrefix, true));
        cursor += cleanUrl.length;
        continue;
      }
    }

    const strongEmStar = rest.match(/^\*\*\*([\s\S]+?)\*\*\*/);
    if (strongEmStar && strongEmStar[1].trim() === strongEmStar[1]) {
      pushNode(
        <strong key={nextKey()}>
          <em>{renderInline(strongEmStar[1], `${keyPrefix}-strong-em`, depth + 1)}</em>
        </strong>
      );
      cursor += strongEmStar[0].length;
      continue;
    }

    const strongEmUnderscore = rest.match(/^___([\s\S]+?)___/);
    if (
      strongEmUnderscore &&
      strongEmUnderscore[1].trim() === strongEmUnderscore[1] &&
      !isWordChar(text[cursor - 1]) &&
      !isWordChar(text[cursor + strongEmUnderscore[0].length])
    ) {
      pushNode(
        <strong key={nextKey()}>
          <em>{renderInline(strongEmUnderscore[1], `${keyPrefix}-strong-em`, depth + 1)}</em>
        </strong>
      );
      cursor += strongEmUnderscore[0].length;
      continue;
    }

    const strongStar = rest.match(/^\*\*([\s\S]+?)\*\*/);
    if (strongStar && strongStar[1].trim() === strongStar[1]) {
      pushNode(
        <strong key={nextKey()}>
          {renderInline(strongStar[1], `${keyPrefix}-strong`, depth + 1)}
        </strong>
      );
      cursor += strongStar[0].length;
      continue;
    }

    const strongUnderscore = rest.match(/^__([\s\S]+?)__/);
    if (
      strongUnderscore &&
      strongUnderscore[1].trim() === strongUnderscore[1] &&
      !isWordChar(text[cursor - 1]) &&
      !isWordChar(text[cursor + strongUnderscore[0].length])
    ) {
      pushNode(
        <strong key={nextKey()}>
          {renderInline(strongUnderscore[1], `${keyPrefix}-strong`, depth + 1)}
        </strong>
      );
      cursor += strongUnderscore[0].length;
      continue;
    }

    if (char === "*") {
      const italicStar = rest.match(/^\*([^*]+?)\*/);
      if (italicStar && italicStar[1].trim() === italicStar[1] && italicStar[1].length > 0) {
        pushNode(
          <em key={nextKey()}>{renderInline(italicStar[1], `${keyPrefix}-em`, depth + 1)}</em>
        );
        cursor += italicStar[0].length;
        continue;
      }
    }

    if (char === "_") {
      const italicUnderscore = rest.match(/^_([^_]+?)_/);
      if (
        italicUnderscore &&
        italicUnderscore[1].trim() === italicUnderscore[1] &&
        italicUnderscore[1].length > 0 &&
        !isWordChar(text[cursor - 1]) &&
        !isWordChar(text[cursor + italicUnderscore[0].length])
      ) {
        pushNode(
          <em key={nextKey()}>
            {renderInline(italicUnderscore[1], `${keyPrefix}-em`, depth + 1)}
          </em>
        );
        cursor += italicUnderscore[0].length;
        continue;
      }
    }

    plain += char;
    cursor += 1;
  }

  flushPlain();
  return nodes;
};

const renderList = (node, keyPrefix) => {
  const ListTag = node.listKind === "ul" ? "ul" : "ol";
  return (
    <ListTag
      className={`legal-answer-list legal-answer-${node.listKind}`}
      key={keyPrefix}
    >
      {node.items.map((item, itemIndex) => {
        const body = item.textParts.join(" ").trim();
        const itemKey = `${keyPrefix}-item-${itemIndex}`;
        return (
          <li className="legal-answer-item" key={itemKey}>
            <div className="legal-answer-item-row">
              <span className="legal-list-marker" aria-hidden="true">
                {item.marker}
              </span>
              {body ? (
                <span className="legal-answer-item-body">
                  {renderInline(body, `${itemKey}-text`)}
                </span>
              ) : null}
            </div>
            {item.children.map((child, childIndex) =>
              renderList(child, `${itemKey}-child-${childIndex}`)
            )}
          </li>
        );
      })}
    </ListTag>
  );
};

const renderBlocks = (blocks, keyPrefix) =>
  blocks.map((block, index) => {
    const key = `${keyPrefix}-block-${index}`;

    if (block.kind === "heading") {
      const Heading = `h${block.level}`;
      return <Heading key={key}>{renderInline(block.text, `${key}-heading`)}</Heading>;
    }

    if (block.kind === "quote") {
      if (!block.blocks.length) return null;
      return (
        <blockquote key={key}>{renderBlocks(block.blocks, `${key}-quote`)}</blockquote>
      );
    }

    if (block.kind === "list") return renderList(block, key);

    if (block.kind === "table") {
      return (
        <div className="legal-table-wrap" key={key} role="region" aria-label="Table" tabIndex={0}>
          <table className="legal-table">
            <thead>
              <tr>
                {block.headers.map((header, columnIndex) => (
                  <th
                    key={`${key}-head-${columnIndex}`}
                    scope="col"
                    style={block.alignments[columnIndex] ? { textAlign: block.alignments[columnIndex] } : undefined}
                  >
                    {renderInline(header, `${key}-head-${columnIndex}`)}
                  </th>
                ))}
              </tr>
            </thead>
            {block.rows.length > 0 && (
              <tbody>
                {block.rows.map((row, rowIndex) => (
                  <tr key={`${key}-row-${rowIndex}`}>
                    {row.map((cell, columnIndex) => (
                      <td
                        key={`${key}-cell-${rowIndex}-${columnIndex}`}
                        style={
                          block.alignments[columnIndex]
                            ? { textAlign: block.alignments[columnIndex] }
                            : undefined
                        }
                      >
                        {renderInline(cell, `${key}-cell-${rowIndex}-${columnIndex}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      );
    }

    if (block.kind === "code") {
      return (
        <pre className="legal-code-block" key={key}>
          <code className={block.lang ? `language-${block.lang}` : undefined}>{block.text}</code>
        </pre>
      );
    }

    if (block.kind === "hr") return <hr key={key} />;

    return <p key={key}>{renderInline(block.text, `${key}-p`)}</p>;
  });

export const FormattedLegalText = ({ text }) => {
  const blocks = useMemo(() => parseLegalMarkdown(text), [text]);
  if (!blocks.length) return null;
  return <div className="legal-formatted-text">{renderBlocks(blocks, "legal")}</div>;
};
