-- After citeproc: keeps the reference list, or everything but it.
function Pandoc(doc)
  local keep = doc.meta['only-references'] == true
  local list = pandoc.List()
  local rest = pandoc.List()
  for _, block in ipairs(doc.blocks) do
    local isList = block.t == 'Div' and block.identifier == 'refs'
    local isTitle = block.t == 'Header' and block.identifier == 'references-title'
    if isList or isTitle then list:insert(block) else rest:insert(block) end
  end
  doc.blocks = keep and list or rest
  return doc
end
