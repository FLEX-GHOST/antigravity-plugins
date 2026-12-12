(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[3022],{12866:(e,t,i)=>{"use strict";i.r(t),i.d(t,{default:()=>V});var s=i(95155),r=i(12115),l=i(13439),n=i(97992),o=i(43561),a=i(55987),c=i(83694),d=i(59265),h=i(14198),u=i(48434),m=i(44695),g=i(62831),x=i(35125),p=i(89589),f=i(35205),k=i(39055),j=i(66609),b=i(95112),v=i(67357),y=i(50109),A=i(38332),z=i(29165),N=i(93670),C=i(10175),L=i(31935),w=i(32827),T=i(68588),H=i(243),B=i(58309),R=i(5497),S=i(16420),I=i(91161),U=i(92782),E=i(36565),Z=i(71485),M=i(26636),W=i(15330),q=i(60976),O=i(36483),P=i(14929),$=i(47421),_=i(6923),D=i(50825),F=i(99314),G=i(84794);let K=`
<h2>Welcome to the Rich Text Editor</h2>
<p>This editor is powered by <strong>Tiptap</strong>, a headless, framework-agnostic rich text editor built on ProseMirror. It supports a wide range of formatting options that you can explore using the toolbar above.</p>

<h3>Key Features</h3>
<ul>
  <li>Full <strong>bold</strong>, <em>italic</em>, <u>underline</u>, and <s>strikethrough</s> support</li>
  <li>Three heading levels for document structure</li>
  <li>Text alignment: left, center, right, and justify</li>
  <li>Bullet lists, ordered lists, and interactive task lists</li>
  <li>Inline <code>code</code> and fenced code blocks</li>
  <li><mark>Highlighted text</mark> for emphasis</li>
</ul>

<h3>Task List Example</h3>
<ul data-type="taskList">
  <li data-type="taskItem" data-checked="true">Set up the Tiptap editor</li>
  <li data-type="taskItem" data-checked="true">Add toolbar with formatting controls</li>
  <li data-type="taskItem" data-checked="false">Write documentation for the team</li>
  <li data-type="taskItem" data-checked="false">Review and ship the feature</li>
</ul>

<blockquote><p>The best way to predict the future is to invent it. &mdash; Alan Kay</p></blockquote>

<pre><code>function greet(name: string): string {
  return \`Hello, \${name}! Welcome to Zenith.\`;
}</code></pre>

<p>Try editing this content, applying different formatting options, and exporting the result using the sidebar controls.</p>
`;function Y({onClick:e,isActive:t=!1,disabled:i=!1,title:r,children:l}){return(0,s.jsx)("button",{type:"button",onClick:e,disabled:i,title:r,className:(0,k.cn)("inline-flex h-8 w-8 items-center justify-center rounded-md text-sm transition-colors","hover:bg-accent hover:text-accent-foreground","disabled:pointer-events-none disabled:opacity-50","focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",t&&"bg-accent text-accent-foreground"),children:l})}function J(){return(0,s.jsx)("div",{className:"mx-1 h-6 w-px shrink-0 bg-border","aria-hidden":"true"})}function X({editor:e}){let t=(0,r.useCallback)(()=>{if(!e)return;let t=e.getAttributes("link").href,i=window.prompt("Enter URL",t??"https://");if(null!==i){if(""===i)return void e.chain().focus().extendMarkRange("link").unsetLink().run();e.chain().focus().extendMarkRange("link").setLink({href:i}).run()}},[e]);return e?(0,s.jsxs)("div",{className:"flex flex-wrap items-center gap-0.5 border-b border-border px-3 py-2",children:[(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleBold().run(),isActive:e.isActive("bold"),title:"Bold (Ctrl+B)",children:(0,s.jsx)(b.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleItalic().run(),isActive:e.isActive("italic"),title:"Italic (Ctrl+I)",children:(0,s.jsx)(v.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleUnderline().run(),isActive:e.isActive("underline"),title:"Underline (Ctrl+U)",children:(0,s.jsx)(y.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleStrike().run(),isActive:e.isActive("strike"),title:"Strikethrough",children:(0,s.jsx)(A.A,{className:"size-4"})}),(0,s.jsx)(J,{}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleHeading({level:1}).run(),isActive:e.isActive("heading",{level:1}),title:"Heading 1",children:(0,s.jsx)(z.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleHeading({level:2}).run(),isActive:e.isActive("heading",{level:2}),title:"Heading 2",children:(0,s.jsx)(N.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleHeading({level:3}).run(),isActive:e.isActive("heading",{level:3}),title:"Heading 3",children:(0,s.jsx)(C.A,{className:"size-4"})}),(0,s.jsx)(J,{}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().setTextAlign("left").run(),isActive:e.isActive({textAlign:"left"}),title:"Align Left",children:(0,s.jsx)(L.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().setTextAlign("center").run(),isActive:e.isActive({textAlign:"center"}),title:"Align Center",children:(0,s.jsx)(w.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().setTextAlign("right").run(),isActive:e.isActive({textAlign:"right"}),title:"Align Right",children:(0,s.jsx)(T.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().setTextAlign("justify").run(),isActive:e.isActive({textAlign:"justify"}),title:"Justify",children:(0,s.jsx)(H.A,{className:"size-4"})}),(0,s.jsx)(J,{}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleBulletList().run(),isActive:e.isActive("bulletList"),title:"Bullet List",children:(0,s.jsx)(B.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleOrderedList().run(),isActive:e.isActive("orderedList"),title:"Ordered List",children:(0,s.jsx)(R.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleTaskList().run(),isActive:e.isActive("taskList"),title:"Task List",children:(0,s.jsx)(S.A,{className:"size-4"})}),(0,s.jsx)(J,{}),(0,s.jsx)(Y,{onClick:t,isActive:e.isActive("link"),title:"Insert Link",children:(0,s.jsx)(I.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleCodeBlock().run(),isActive:e.isActive("codeBlock"),title:"Code Block",children:(0,s.jsx)(U.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().setHorizontalRule().run(),title:"Horizontal Rule",children:(0,s.jsx)(E.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleBlockquote().run(),isActive:e.isActive("blockquote"),title:"Blockquote",children:(0,s.jsx)(Z.A,{className:"size-4"})}),(0,s.jsx)(J,{}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().toggleHighlight().run(),isActive:e.isActive("highlight"),title:"Highlight",children:(0,s.jsx)(M.A,{className:"size-4"})}),(0,s.jsx)(J,{}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().undo().run(),disabled:!e.can().undo(),title:"Undo (Ctrl+Z)",children:(0,s.jsx)(W.A,{className:"size-4"})}),(0,s.jsx)(Y,{onClick:()=>e.chain().focus().redo().run(),disabled:!e.can().redo(),title:"Redo (Ctrl+Shift+Z)",children:(0,s.jsx)(q.A,{className:"size-4"})})]}):null}function Q(e){let t=e.trim();return t?t.split(/\s+/).length:0}function V(){let e,[t,i]=(0,r.useState)(0),[k,b]=(0,r.useState)(0),v=(0,l.hG)({extensions:[n.A.configure({heading:{levels:[1,2,3]}}),o.A.configure({placeholder:"Start writing..."}),a.A.configure({types:["heading","paragraph"]}),c.A,d.Ay.configure({openOnClick:!1,HTMLAttributes:{class:"text-primary underline underline-offset-2 cursor-pointer"}}),h.Ay.configure({multicolor:!1}),u.A,m.A.configure({nested:!0})],content:K,editorProps:{attributes:{class:"zenith-editor min-h-[400px] px-6 py-4 outline-none focus:outline-none"}},onCreate:({editor:e})=>{let t=e.getText();i(Q(t)),b(t.length)},onUpdate:({editor:e})=>{let t=e.getText();i(Q(t)),b(t.length)}}),y=(0,r.useCallback)(()=>{v&&navigator.clipboard.writeText(v.getHTML()).then(()=>{j.toast.success("HTML copied to clipboard")})},[v]),A=(0,r.useCallback)(()=>{v&&navigator.clipboard.writeText(v.getText()).then(()=>{j.toast.success("Plain text copied to clipboard")})},[v]),z=(0,r.useCallback)(()=>{if(!v)return;let e=new Blob([`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Document Export</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 720px; margin: 2rem auto; padding: 0 1rem; line-height: 1.6; color: #1a1a1a; }
    pre { background: #f4f4f5; padding: 1rem; border-radius: 0.5rem; overflow-x: auto; }
    code { font-family: ui-monospace, monospace; font-size: 0.9em; }
    blockquote { border-left: 3px solid #d4d4d8; margin-left: 0; padding-left: 1rem; color: #52525b; }
    mark { background-color: #fef08a; padding: 0.125rem 0.25rem; border-radius: 0.125rem; }
    ul[data-type="taskList"] { list-style: none; padding-left: 0; }
    ul[data-type="taskList"] li { display: flex; align-items: flex-start; gap: 0.5rem; }
    ul[data-type="taskList"] li::before { content: none; }
  </style>
</head>
<body>
${v.getHTML()}
</body>
</html>`],{type:"text/html"}),t=URL.createObjectURL(e),i=document.createElement("a");i.href=t,i.download="document.html",i.click(),URL.revokeObjectURL(t),j.toast.success("HTML file downloaded")},[v]);return(0,s.jsxs)(s.Fragment,{children:[(0,s.jsx)("div",{className:"mb-6",children:(0,s.jsx)(f.z,{title:"Rich Text Editor",description:"WYSIWYG editor powered by Tiptap.",breadcrumbs:[{label:"Dashboard",href:"/dashboard"},{label:"Editor"}]})}),(0,s.jsxs)("div",{className:"grid grid-cols-1 gap-6 xl:grid-cols-12",children:[(0,s.jsx)("div",{className:"xl:col-span-8",children:(0,s.jsxs)(g.Zp,{children:[(0,s.jsx)(X,{editor:v}),(0,s.jsx)(g.Wu,{className:"p-0",children:(0,s.jsx)(l.$Z,{editor:v})})]})}),(0,s.jsxs)("div",{className:"space-y-6 xl:col-span-4",children:[(0,s.jsxs)(g.Zp,{children:[(0,s.jsx)(g.aR,{className:"pb-3",children:(0,s.jsxs)(g.ZB,{className:"flex items-center gap-2 text-base",children:[(0,s.jsx)(O.A,{className:"size-4 text-muted-foreground"}),"Document Stats"]})}),(0,s.jsx)(g.Wu,{children:(0,s.jsxs)("div",{className:"grid grid-cols-3 gap-4",children:[(0,s.jsxs)("div",{className:"space-y-1 text-center",children:[(0,s.jsx)("div",{className:"flex items-center justify-center gap-1.5 text-muted-foreground",children:(0,s.jsx)(P.A,{className:"size-3.5"})}),(0,s.jsx)("p",{className:"text-2xl font-bold tracking-tight",children:t.toLocaleString()}),(0,s.jsx)("p",{className:"text-xs text-muted-foreground",children:"Words"})]}),(0,s.jsxs)("div",{className:"space-y-1 text-center",children:[(0,s.jsx)("div",{className:"flex items-center justify-center gap-1.5 text-muted-foreground",children:(0,s.jsx)($.A,{className:"size-3.5"})}),(0,s.jsx)("p",{className:"text-2xl font-bold tracking-tight",children:k.toLocaleString()}),(0,s.jsx)("p",{className:"text-xs text-muted-foreground",children:"Characters"})]}),(0,s.jsxs)("div",{className:"space-y-1 text-center",children:[(0,s.jsx)("div",{className:"flex items-center justify-center gap-1.5 text-muted-foreground",children:(0,s.jsx)(_.A,{className:"size-3.5"})}),(0,s.jsx)("p",{className:"text-2xl font-bold tracking-tight",children:(e=Math.max(1,Math.ceil(t/200)),`${e} min read`).replace(" read","")}),(0,s.jsx)("p",{className:"text-xs text-muted-foreground",children:"Read time"})]})]})})]}),(0,s.jsxs)(g.Zp,{children:[(0,s.jsxs)(g.aR,{className:"pb-3",children:[(0,s.jsxs)(g.ZB,{className:"flex items-center gap-2 text-base",children:[(0,s.jsx)(D.A,{className:"size-4 text-muted-foreground"}),"Export"]}),(0,s.jsx)(g.BT,{children:"Copy or download the editor content."})]}),(0,s.jsx)(g.Wu,{children:(0,s.jsxs)("div",{className:"flex flex-col gap-2",children:[(0,s.jsxs)(x.$,{variant:"outline",size:"sm",className:"w-full justify-start",onClick:y,children:[(0,s.jsx)(F.A,{className:"size-4"}),"Copy HTML"]}),(0,s.jsxs)(x.$,{variant:"outline",size:"sm",className:"w-full justify-start",onClick:A,children:[(0,s.jsx)(F.A,{className:"size-4"}),"Copy Text"]}),(0,s.jsx)(p.w,{className:"my-1"}),(0,s.jsxs)(x.$,{variant:"outline",size:"sm",className:"w-full justify-start",onClick:z,children:[(0,s.jsx)(D.A,{className:"size-4"}),"Download HTML"]})]})})]}),(0,s.jsxs)(g.Zp,{children:[(0,s.jsx)(g.aR,{className:"pb-3",children:(0,s.jsxs)(g.ZB,{className:"flex items-center gap-2 text-base",children:[(0,s.jsx)(G.A,{className:"size-4 text-muted-foreground"}),"Keyboard Shortcuts"]})}),(0,s.jsx)(g.Wu,{children:(0,s.jsx)("div",{className:"space-y-2.5 text-sm",children:[{keys:"Ctrl + B",action:"Bold"},{keys:"Ctrl + I",action:"Italic"},{keys:"Ctrl + U",action:"Underline"},{keys:"Ctrl + Shift + X",action:"Strikethrough"},{keys:"Ctrl + Shift + H",action:"Highlight"},{keys:"Ctrl + Z",action:"Undo"},{keys:"Ctrl + Shift + Z",action:"Redo"}].map(e=>(0,s.jsxs)("div",{className:"flex items-center justify-between",children:[(0,s.jsx)("span",{className:"text-muted-foreground",children:e.action}),(0,s.jsx)("kbd",{className:"rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground",children:e.keys})]},e.keys))})})]})]})]}),(0,s.jsx)("style",{children:`
        /* ---- General editor typography ---- */
        .zenith-editor {
          font-size: 1rem;
          line-height: 1.75;
          color: var(--foreground);
        }

        .zenith-editor > *:first-child {
          margin-top: 0;
        }

        /* ---- Headings ---- */
        .zenith-editor h1 {
          font-size: 1.875rem;
          font-weight: 700;
          line-height: 1.3;
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
          letter-spacing: -0.025em;
        }
        .zenith-editor h2 {
          font-size: 1.5rem;
          font-weight: 700;
          line-height: 1.35;
          margin-top: 1.25rem;
          margin-bottom: 0.5rem;
          letter-spacing: -0.02em;
        }
        .zenith-editor h3 {
          font-size: 1.25rem;
          font-weight: 600;
          line-height: 1.4;
          margin-top: 1rem;
          margin-bottom: 0.5rem;
        }

        /* ---- Paragraphs ---- */
        .zenith-editor p {
          margin-bottom: 0.75rem;
        }
        .zenith-editor p:last-child {
          margin-bottom: 0;
        }

        /* ---- Lists ---- */
        .zenith-editor ul,
        .zenith-editor ol {
          padding-left: 1.5rem;
          margin-bottom: 0.75rem;
        }
        .zenith-editor ul {
          list-style-type: disc;
        }
        .zenith-editor ol {
          list-style-type: decimal;
        }
        .zenith-editor li {
          margin-bottom: 0.25rem;
        }
        .zenith-editor li p {
          margin-bottom: 0.25rem;
        }

        /* ---- Task list ---- */
        .zenith-editor ul[data-type="taskList"] {
          list-style: none;
          padding-left: 0;
        }
        .zenith-editor ul[data-type="taskList"] li {
          display: flex;
          align-items: flex-start;
          gap: 0.5rem;
        }
        .zenith-editor ul[data-type="taskList"] li > label {
          flex: 0 0 auto;
          margin-top: 0.25rem;
          user-select: none;
        }
        .zenith-editor ul[data-type="taskList"] li > label input[type="checkbox"] {
          width: 1rem;
          height: 1rem;
          accent-color: var(--primary);
          cursor: pointer;
          border-radius: 0.25rem;
        }
        .zenith-editor ul[data-type="taskList"] li > div {
          flex: 1 1 auto;
        }
        .zenith-editor ul[data-type="taskList"] li[data-checked="true"] > div {
          text-decoration: line-through;
          opacity: 0.6;
        }

        /* ---- Blockquote ---- */
        .zenith-editor blockquote {
          border-left: 3px solid var(--border);
          padding-left: 1rem;
          margin-left: 0;
          margin-bottom: 0.75rem;
          color: var(--muted-foreground);
          font-style: italic;
        }

        /* ---- Code (inline) ---- */
        .zenith-editor code {
          font-family: var(--font-mono), ui-monospace, monospace;
          font-size: 0.875em;
          background-color: var(--muted);
          padding: 0.15rem 0.35rem;
          border-radius: 0.25rem;
        }

        /* ---- Code block ---- */
        .zenith-editor pre {
          background-color: var(--muted);
          border: 1px solid var(--border);
          border-radius: 0.5rem;
          padding: 1rem;
          margin-bottom: 0.75rem;
          overflow-x: auto;
        }
        .zenith-editor pre code {
          background: none;
          padding: 0;
          font-size: 0.85rem;
          line-height: 1.6;
        }

        /* ---- Horizontal rule ---- */
        .zenith-editor hr {
          border: none;
          border-top: 1px solid var(--border);
          margin: 1.5rem 0;
        }

        /* ---- Highlight ---- */
        .zenith-editor mark {
          background-color: oklch(0.93 0.14 100);
          padding: 0.1rem 0.2rem;
          border-radius: 0.15rem;
        }
        :is(.dark) .zenith-editor mark {
          background-color: oklch(0.55 0.14 100);
          color: oklch(0.98 0 0);
        }

        /* ---- Link ---- */
        .zenith-editor a {
          color: var(--primary);
          text-decoration: underline;
          text-underline-offset: 2px;
          cursor: pointer;
        }
        .zenith-editor a:hover {
          opacity: 0.8;
        }

        /* ---- Placeholder ---- */
        .zenith-editor p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: var(--muted-foreground);
          pointer-events: none;
          height: 0;
        }

        /* ---- Selection ---- */
        .zenith-editor ::selection {
          background-color: var(--primary);
          color: var(--primary-foreground);
        }

        /* ---- Images ---- */
        .zenith-editor img {
          max-width: 100%;
          height: auto;
          border-radius: 0.5rem;
        }

        /* ---- Strong / Emphasis ---- */
        .zenith-editor strong {
          font-weight: 700;
        }
        .zenith-editor em {
          font-style: italic;
        }
        .zenith-editor s {
          text-decoration: line-through;
        }
        .zenith-editor u {
          text-decoration: underline;
          text-underline-offset: 2px;
        }
      `})]})}},36256:(e,t,i)=>{Promise.resolve().then(i.bind(i,12866))}},e=>{e.O(0,[5004,277,8500,9055,6609,6490,8441,3794,7358],()=>e(e.s=36256)),_N_E=e.O()}]);