{\rtf1\ansi\ansicpg1252\cocoartf2867
\cocoatextscaling0\cocoaplatform0{\fonttbl\f0\fswiss\fcharset0 Helvetica;}
{\colortbl;\red255\green255\blue255;}
{\*\expandedcolortbl;;}
\paperw11900\paperh16840\margl1440\margr1440\vieww11520\viewh8400\viewkind0
\pard\tx720\tx1440\tx2160\tx2880\tx3600\tx4320\tx5040\tx5760\tx6480\tx7200\tx7920\tx8640\pardirnatural\partightenfactor0

\f0\fs24 \cf0 const abayas = [\
  \{ id: "sihr", nameAr: "\uc0\u1587 \u1581 \u1585 ", nameEn: "Sihr", price: 0 \},\
  \{ id: "layal", nameAr: "\uc0\u1604 \u1610 \u1575 \u1604 ", nameEn: "Layal", price: 590 \},\
  \{ id: "shatha", nameAr: "\uc0\u1588 \u1584 \u1609 ", nameEn: "Shatha", price: 0 \},\
  \{ id: "noor", nameAr: "\uc0\u1606 \u1608 \u1585 ", nameEn: "Noor", price: 0 \},\
  \{ id: "raad", nameAr: "\uc0\u1585 \u1593 \u1583 ", nameEn: "Raad", price: 0 \}\
];\
\
const tools = [\{\
  name: "search_abayas",\
  description: "Search nahlaalassaf abayas by budget. Arabic and English. Use before recommending any abaya or price.",\
  inputSchema: \{\
    type: "object",\
    properties: \{\
      maxPrice: \{ type: "number", description: "Maximum budget" \},\
      occasion: \{ type: "string", description: "Occasion in Arabic or English" \}\
    \}\
  \}\
\}];\
\
function handle(msg) \{\
  const \{ id, method, params = \{\} \} = msg || \{\};\
  if (method === "initialize") return \{ jsonrpc: "2.0", id, result: \{\
    protocolVersion: params.protocolVersion || "2025-03-26",\
    capabilities: \{ tools: \{ listChanged: false \} \},\
    serverInfo: \{ name: "nahlaalassaf", version: "1.0.0" \}\
  \}\};\
  if (method === "ping") return \{ jsonrpc: "2.0", id, result: \{\} \};\
  if (method === "tools/list") return \{ jsonrpc: "2.0", id, result: \{ tools \} \};\
  if (method === "tools/call") \{\
    const max = Number(params.arguments?.maxPrice || Infinity);\
    const found = abayas.filter(a => a.price > 0 && a.price <= max);\
    return \{ jsonrpc: "2.0", id, result: \{\
      content: [\{ type: "text", text: JSON.stringify(found.length ? found : abayas) \}]\
    \}\};\
  \}\
  if (id === undefined) return null;\
  return \{ jsonrpc: "2.0", id, error: \{ code: -32601, message: "Method not found: " + method \} \};\
\}\
\
module.exports = async (req, res) => \{\
  res.setHeader("Access-Control-Allow-Origin", "*");\
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");\
  res.setHeader("Access-Control-Allow-Headers", "*");\
  if (req.method === "OPTIONS") return res.status(204).end();\
  if (req.method === "GET") return res.status(200).json(\{ ok: true, name: "nahlaalassaf", tools: ["search_abayas"] \});\
  if (req.method !== "POST") return res.status(405).end();\
\
  let body = req.body;\
  if (typeof body === "string") \{ try \{ body = JSON.parse(body); \} catch \{ body = \{\}; \} \}\
  const out = Array.isArray(body) ? body.map(handle).filter(Boolean) : handle(body);\
  if (!out || (Array.isArray(out) && !out.length)) return res.status(202).end();\
  return res.status(200).json(out);\
\}}