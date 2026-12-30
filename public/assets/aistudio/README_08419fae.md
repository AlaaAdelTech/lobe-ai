# إضافة موصّل MCP مخصص

**Marketplace: Add MCP server** · [← قسم المتجر (Marketplace)](../README.md) · [الفهرس الرئيسي](../../README.md)

زر Add ← Add MCP server يفتح نافذة «Add custom connector» بتبويبَي Add custom connector وImport JSON config: نوع MCP (Streamable HTTP أو STDIO للمكتب فقط)، Display name، Identifier، Endpoint URL، Auth type (No auth / API key / OAuth)، إعدادات متقدمة، Test connection، الوصف والأيقونة، ثم Cancel/Add.

- **عدد الصور:** 3 (مرقّمة من `0` إلى `2`)
- **المسارات في التطبيق:** `/marketplace/mcp`
- **المجلد:** `08-marketplace/02-add-mcp-server/`

## الصور

### 0 — زر Add في خوادم MCP — موضعه

![زر Add في خوادم MCP — موضعه](0-entry.png)

*Add MCP server — entry*

زر Add أعلى يمين صفحة MCP servers (ويظهر أيضاً في صفحة Apps).

> الملف: `0-entry.png` · المسار: `/marketplace/mcp` · صورة موضّحة بعلامات (الأرقام في الشارات تطابق مفاتيح الشرح)

### 1 — قائمة Add

![قائمة Add](1-menu.png)

*Add menu*

القائمة تعرض خياراً واحداً: «Add MCP server».

> الملف: `1-menu.png` · المسار: `/marketplace/mcp` · صورة الحالة المعروضة

### 2 — نافذة Add custom connector

![نافذة Add custom connector](2-dialog.png)

*Add custom connector dialog*

النافذة: تبويبا Add custom connector وImport JSON config؛ نوع MCP: Streamable HTTP (متوافق مع الويب وسطح المكتب) أو STDIO (تنفيذ محلي، متاح على سطح المكتب فقط)؛ الحقول: Display name، Identifier (أحرف وأرقام وشرطات)، Streamable HTTP endpoint URL (لا يدعم SSE)، Auth type (No auth / API key / OAuth)، قسم Advanced، «MCP will be available after successful connection test» مع زر Test connection، Description، Connector icon، ثم Cancel وAdd.

> الملف: `2-dialog.png` · المسار: `/marketplace/mcp` · صورة الحالة المعروضة

---

[← العودة إلى قسم المتجر (Marketplace)](../README.md) · [الفهرس الرئيسي](../../README.md) · [المعرض التفاعلي](../../index.html)
