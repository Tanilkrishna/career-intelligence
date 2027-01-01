// Streaming readers for bounded job-board HTML and news RSS. No selectors or DOM tree.
const { Parser } = require('htmlparser2');

const hidden = new Set(['head', 'script', 'style', 'iframe']);
const blocks = new Set(['li', 'p', 'h1', 'h2', 'h3', 'h4', 'br', 'div']);
function plain(html) {
  const parts = [];
  let skip = 0;
  new Parser({
    onopentag(name) {
      if (hidden.has(name)) skip++;
    },
    ontext(text) {
      if (!skip) parts.push(text);
    },
    onclosetag(name) {
      if (hidden.has(name)) skip--;
      if (!skip && blocks.has(name)) parts.push('\n');
    },
  }).end(html || '');
  return parts
    .join('')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

const fields = new Set(['title', 'link', 'pubDate', 'source']);
function rssItems(xml) {
  const items = [];
  let item, field;
  new Parser(
    {
      onopentag(name) {
        if (name === 'item') item = {};
        if (item && fields.has(name)) field = name;
      },
      ontext(text) {
        if (item && field) item[field] = (item[field] || '') + text;
      },
      onclosetag(name) {
        if (name === field) field = undefined;
        if (name === 'item' && item) {
          items.push(item);
          item = field = undefined;
        }
      },
    },
    { xmlMode: true },
  ).end(xml);
  return items;
}
module.exports = { plain, rssItems };
