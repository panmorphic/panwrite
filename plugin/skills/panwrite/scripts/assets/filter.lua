-- Numbers figures, tables and equations and resolves @fig:x, @tbl:x and @eq:x,
-- the same way in every output format. In a LaTeX export for a venue the class
-- numbers them itself, so there the references become \ref.
local native = false
local numbers = {}
local count = { fig = 0, tbl = 0, eq = 0 }
local label = { fig = 'Figure', tbl = 'Table', eq = 'Equation' }

local function numbered(id)
  local kind = id:match('^(%a+):')
  if not label[kind] then return nil end
  if not numbers[id] then
    count[kind] = count[kind] + 1
    numbers[id] = count[kind]
  end
  return numbers[id], kind
end

local function lead(id)
  local number, kind = numbered(id)
  return pandoc.Strong { pandoc.Str(label[kind] .. '\u{a0}' .. number .. '.') }
end

local function caption(blocks, id)
  if native or #blocks == 0 then return blocks end
  local first = blocks[1]
  first.content:insert(1, pandoc.Space())
  first.content:insert(1, lead(id))
  return blocks
end

-- `: Caption {#tbl:x}` leaves the id as text at the end of the caption.
local function takeId(inlines)
  local last = inlines[#inlines]
  local id = last and last.t == 'Str' and last.text:match('^{#(%a+:[%w_-]+)}$')
  if not id then return nil end
  inlines:remove()
  if inlines[#inlines] and inlines[#inlines].t == 'Space' then inlines:remove() end
  return id
end

local function figure(fig)
  if fig.identifier:match('^fig:') then
    fig.caption.long = caption(fig.caption.long, fig.identifier)
    return fig
  end
end

local function tbl(t)
  local first = t.caption.long[1]
  local id = first and takeId(first.content) or t.identifier
  if not id or not id:match('^tbl:') then return nil end
  t.identifier = id
  if native then
    first.content:insert(pandoc.RawInline('latex', '\\label{' .. id .. '}'))
  else
    t.caption.long = caption(t.caption.long, id)
  end
  return t
end

local function para(p)
  local id = takeId(p.content)
  if not id or not id:match('^eq:') then return nil end
  local number = numbered(id)
  for _, item in ipairs(p.content) do
    if item.t == 'Math' then
      if native then item.text = item.text .. ' \\label{' .. id .. '}'
      elseif FORMAT:match('latex') then item.text = item.text .. ' \\tag{' .. number .. '}'
      else item.text = item.text .. ' \\qquad (' .. number .. ')' end
    end
  end
  return p
end

local function cite(c)
  local out = pandoc.List()
  for _, citation in ipairs(c.citations) do
    local kind = citation.id:match('^(%a+):')
    if not label[kind] then return nil end
    if #out > 0 then out:insert(pandoc.Str(', ')) end
    if native then
      out:insert(pandoc.RawInline('latex', label[kind] .. '~\\ref{' .. citation.id .. '}'))
    elseif numbers[citation.id] then
      out:insert(pandoc.Str(label[kind] .. '\u{a0}' .. numbers[citation.id]))
    else
      out:insert(pandoc.Strong { pandoc.Str('[' .. label[kind]:upper() .. ' ' .. citation.id .. ' MISSING]') })
    end
  end
  return out
end

local BREAK = {
  latex = '\\clearpage',
  openxml = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>',
  html = '<div class="new-page"></div>'
}

local function div(d)
  if d.classes:includes('new-page') then
    local format = FORMAT:match('docx') and 'openxml' or FORMAT:match('html') and 'html' or FORMAT:match('latex') and 'latex'
    return format and pandoc.RawBlock(format, BREAK[format]) or {}
  end
end

return {
  { Meta = function(meta) native = meta['native-numbers'] == true end },
  { Figure = figure, Table = tbl, Para = para, Plain = para },
  { Cite = cite, Div = div }
}
