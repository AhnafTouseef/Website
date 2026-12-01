/* Skillwaves admin code editor: a thin wrapper around CodeMirror 6 (MIT, https://codemirror.net).
 * It turns a <textarea data-code> into an editor with syntax colours and VS Code style shortcuts, and keeps the
 * textarea in step (value, input events, focus, setSelectionRange, scrollTop), so the page code that already
 * talks to the textarea does not change. Without this file the plain textarea simply stays. */
import { EditorState, Compartment, Prec } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, dropCursor,
         rectangularSelection, crosshairCursor, highlightSpecialChars, placeholder } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab, selectLine } from "@codemirror/commands";
import { searchKeymap, highlightSelectionMatches, openSearchPanel, gotoLine, selectSelectionMatches } from "@codemirror/search";
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from "@codemirror/autocomplete";
import { syntaxHighlighting, HighlightStyle, indentOnInput, bracketMatching, foldGutter, foldKeymap, indentUnit } from "@codemirror/language";
import { linter, lintGutter } from "@codemirror/lint";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { json, jsonParseLinter } from "@codemirror/lang-json";
import { html } from "@codemirror/lang-html";
import { markdown } from "@codemirror/lang-markdown";
import { python } from "@codemirror/lang-python";
import { xml } from "@codemirror/lang-xml";
import { tags as t } from "@lezer/highlight";

var MAC = /Mac|iPhone|iPad/.test(navigator.platform || "");

/* ---------- languages ---------- */
var LANGS = {
    css: { label: "CSS", ext: function () { return css(); } },
    javascript: { label: "JavaScript", ext: function () { return javascript(); } },
    typescript: { label: "TypeScript", ext: function () { return javascript({ typescript: true, jsx: true }); } },
    json: { label: "JSON", ext: function () { return [json(), linter(function (view) { return view.state.doc.length ? jsonParseLinter()(view) : []; }), lintGutter()]; } },
    html: { label: "HTML", ext: function () { return html(); } },
    xml: { label: "XML", ext: function () { return xml(); } },
    markdown: { label: "Markdown", ext: function () { return markdown(); } },
    python: { label: "Python", ext: function () { return python(); } },
    text: { label: "Plain text", ext: function () { return []; } }
};
var BY_EXT = { css: "css", js: "javascript", mjs: "javascript", cjs: "javascript", jsx: "typescript", ts: "typescript", tsx: "typescript",
    json: "json", webmanifest: "json", html: "html", htm: "html", xml: "xml", svg: "xml", md: "markdown", markdown: "markdown", py: "python", pyw: "python" };
function langFor(name) {
    var m = /\.([A-Za-z0-9]+)$/.exec(name || "");
    return (m && BY_EXT[m[1].toLowerCase()]) || "text";
}

/* ---------- look (matches the console's dark panels; colours follow VS Code Dark+) ---------- */
var theme = EditorView.theme({
    "&": { height: "100%", backgroundColor: "#0b1118", color: "#d4d4d4", fontSize: "0.86rem" },
    ".cm-scroller": { fontFamily: "ui-monospace, Menlo, Consolas, monospace", lineHeight: "1.5", overflow: "auto" },
    ".cm-content": { caretColor: "#e6edf3", padding: "0.5rem 0" },
    ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#e6edf3" },
    "&.cm-focused": { outline: "none" },
    ".cm-gutters": { backgroundColor: "#0d141c", color: "#586574", border: "none", borderRight: "1px solid #1c2a38" },
    ".cm-activeLine": { backgroundColor: "#111b26" },
    ".cm-activeLineGutter": { backgroundColor: "#111b26", color: "#c6d1dc" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: "#264f78 !important" },
    ".cm-selectionMatch": { backgroundColor: "#3a3d4166" },
    "&.cm-focused .cm-matchingBracket": { backgroundColor: "#0064001a", outline: "1px solid #888" },
    "&.cm-focused .cm-nonmatchingBracket": { backgroundColor: "#7a2a3366" },
    ".cm-foldPlaceholder": { backgroundColor: "#1c2a38", border: "none", color: "#8aa" },
    ".cm-tooltip": { backgroundColor: "#14202d", border: "1px solid #2b3f55", color: "#d4d4d4" },
    ".cm-tooltip-autocomplete ul li[aria-selected]": { backgroundColor: "#264f78", color: "#fff" },
    ".cm-panels": { backgroundColor: "#14202d", color: "#c6d1dc", borderColor: "#2b3f55" },
    ".cm-panels input, .cm-panels button": { font: "inherit", fontSize: "0.8rem" },
    ".cm-panels input": { backgroundColor: "#0b1118", color: "#e6edf3", border: "1px solid #2b3f55", padding: "0.15rem 0.4rem" },
    ".cm-panels button": { backgroundColor: "#1c2a38", color: "#c6d1dc", border: "1px solid #2b3f55", backgroundImage: "none", padding: "0.1rem 0.5rem", cursor: "pointer" },
    ".cm-searchMatch": { backgroundColor: "#515c6a99" },
    ".cm-searchMatch.cm-searchMatch-selected": { backgroundColor: "#ea5c0055" },
    ".cm-placeholder": { color: "#586574" }
}, { dark: true });

var highlight = HighlightStyle.define([
    { tag: [t.keyword, t.operatorKeyword, t.modifier, t.definitionKeyword, t.self], color: "#569cd6" },
    { tag: [t.controlKeyword, t.moduleKeyword], color: "#c586c0" },
    { tag: [t.string, t.regexp, t.special(t.string), t.docString], color: "#ce9178" },
    { tag: [t.number, t.unit, t.color], color: "#b5cea8" },
    { tag: [t.bool, t.null, t.atom], color: "#569cd6" },
    { tag: [t.comment, t.lineComment, t.blockComment], color: "#6a9955", fontStyle: "italic" },
    { tag: [t.function(t.variableName), t.function(t.propertyName), t.definition(t.function(t.variableName))], color: "#dcdcaa" },
    { tag: [t.typeName, t.className, t.namespace], color: "#4ec9b0" },
    { tag: [t.propertyName, t.attributeName, t.variableName, t.definition(t.variableName), t.labelName], color: "#9cdcfe" },
    { tag: [t.constant(t.variableName), t.standard(t.variableName)], color: "#4fc1ff" },
    { tag: [t.tagName], color: "#569cd6" },
    { tag: [t.angleBracket, t.bracket, t.punctuation, t.separator, t.operator, t.derefOperator], color: "#c6cdd5" },
    { tag: [t.meta, t.processingInstruction, t.documentMeta], color: "#c586c0" },
    { tag: [t.heading], color: "#569cd6", fontWeight: "bold" },
    { tag: [t.strong], fontWeight: "bold" },
    { tag: [t.emphasis], fontStyle: "italic" },
    { tag: [t.link, t.url], color: "#3794ff", textDecoration: "underline" },
    { tag: [t.quote], color: "#6a9955" },
    { tag: [t.invalid], color: "#f48771" }
]);

/* ---------- VS Code style extras ---------- */
function insertLineAboveIndented(view) {
    var line = view.state.doc.lineAt(view.state.selection.main.head), indent = (/^\s*/.exec(line.text) || [""])[0];
    view.dispatch({ changes: { from: line.from, insert: indent + "\n" }, selection: { anchor: line.from + indent.length }, userEvent: "input" });
    return true;
}
var wrapCompartment = new Compartment();

var SHORTCUTS = [
    ["Find / replace", "Ctrl+F · Ctrl+H"], ["Next / previous match", "F3 · Shift+F3"], ["Go to line", "Ctrl+G"],
    ["Select next occurrence", "Ctrl+D"], ["Select all occurrences", "Ctrl+Shift+L"], ["Add cursor", "Alt+Click · Ctrl+Alt+↑/↓"],
    ["Select line", "Ctrl+L"], ["Move line", "Alt+↑/↓"], ["Copy line", "Shift+Alt+↑/↓"],
    ["Delete line", "Ctrl+Shift+K"], ["Insert line below / above", "Ctrl+Enter · Ctrl+Shift+Enter"],
    ["Comment line", "Ctrl+/"], ["Block comment", "Shift+Alt+A"], ["Indent / outdent", "Tab · Shift+Tab · Ctrl+] · Ctrl+["],
    ["Fold / unfold", "Ctrl+Shift+[ · Ctrl+Shift+]"], ["Jump to matching bracket", "Ctrl+Shift+\\"],
    ["Suggestions", "Ctrl+Space"], ["Word wrap", "Alt+Z"], ["Undo / redo", "Ctrl+Z · Ctrl+Y"], ["Save", "Ctrl+S (file editor)"]
];

function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

var nativeValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");

function attach(ta, opts) {
    opts = opts || {};
    if (ta.codeEdit) return ta.codeEdit;
    var lang = opts.lang && LANGS[opts.lang] ? opts.lang : "text";
    var wrapOn = false;
    var langCompartment = new Compartment();

    var wrap = el("div", "ce-wrap");
    if (opts.height) wrap.style.height = opts.height;
    if (opts.resize !== false) wrap.classList.add("ce-resizable");
    var host = el("div", "ce-host");
    var status = el("div", "ce-status");
    var pos = el("span", "ce-pos", "Ln 1, Col 1"), langLabel = el("span", "ce-lang"), wrapLabel = el("button", "ce-btn", "wrap: off"), helpBtn = el("button", "ce-btn", "shortcuts");
    wrapLabel.type = helpBtn.type = "button";
    status.appendChild(pos); status.appendChild(el("span", "ce-sp")); status.appendChild(langLabel); status.appendChild(wrapLabel); status.appendChild(helpBtn);
    var help = el("div", "ce-help"); help.hidden = true;
    var table = el("table"); help.appendChild(el("div", "ce-help-h", MAC ? "Shortcuts (use ⌘ for Ctrl, ⌥ for Alt)" : "Shortcuts"));
    SHORTCUTS.forEach(function (r) { var tr = el("tr"); tr.appendChild(el("td", null, r[0])); tr.appendChild(el("td", "k", r[1])); table.appendChild(tr); });
    help.appendChild(table);
    wrap.appendChild(host); wrap.appendChild(help); wrap.appendChild(status);
    ta.parentNode.insertBefore(wrap, ta.nextSibling);
    ta.style.display = "none";

    var syncing = false;
    function extensions() {
        return [
            lineNumbers(), highlightActiveLineGutter(), highlightSpecialChars(), history(), foldGutter(), drawSelection(), dropCursor(),
            EditorState.allowMultipleSelections.of(true), indentOnInput(), indentUnit.of("    "), EditorState.tabSize.of(4),
            syntaxHighlighting(highlight), bracketMatching(), closeBrackets(), autocompletion(), rectangularSelection({ eventFilter: function (e) { return e.altKey && e.shiftKey && e.button == 0; } }), crosshairCursor({ key: "Shift" }),
            EditorView.clickAddsSelectionRange.of(function (e) { return (e.altKey && !e.shiftKey) || (MAC ? e.metaKey : e.ctrlKey); }),
            highlightActiveLine(), highlightSelectionMatches(),
            Prec.high(keymap.of([
                { key: "Mod-Shift-l", run: selectSelectionMatches, preventDefault: true },      // must come before Mod-l: the key matcher would otherwise treat it as Mod-l
                { key: "Mod-l", run: selectLine, preventDefault: true },
                { key: "Mod-h", run: openSearchPanel, preventDefault: true },
                { key: "Mod-g", run: gotoLine, preventDefault: true },
                { key: "Mod-Shift-Enter", run: insertLineAboveIndented, preventDefault: true },
                { key: "Alt-z", run: function () { setWrap(!wrapOn); return true; }, preventDefault: true }
            ])),
            keymap.of([].concat(closeBracketsKeymap, defaultKeymap, searchKeymap, historyKeymap, foldKeymap, completionKeymap, [indentWithTab])),
            /* typing over a selection that spans a line break (Ctrl+L, Shift+Down, then a letter): Chromium's own edit of such a
               selection leaves a stray line break behind, so do the replacement ourselves */
            EditorView.domEventHandlers({ beforeinput: function (e, v) {
                if (e.inputType !== "insertText" || !e.data || e.isComposing || /^[(\[{"'`]$/.test(e.data)) return false;
                var multi = v.state.selection.ranges.some(function (r) { return !r.empty && v.state.sliceDoc(r.from, r.to).indexOf("\n") >= 0; });
                if (!multi) return false;
                e.preventDefault();
                v.dispatch(v.state.update(v.state.replaceSelection(e.data), { userEvent: "input.type", scrollIntoView: true }));
                return true;
            } }),
            theme, wrapCompartment.of(wrapOn ? EditorView.lineWrapping : []), langCompartment.of(LANGS[lang].ext()),
            ta.placeholder ? placeholder(ta.placeholder) : [],
            EditorView.contentAttributes.of({ "aria-label": ta.getAttribute("aria-label") || "code editor", spellcheck: "false", autocapitalize: "off", autocorrect: "off" }),
            EditorView.updateListener.of(function (u) {
                if (u.docChanged && !syncing) {
                    nativeValue.set.call(ta, u.state.doc.toString());
                    ta.dispatchEvent(new Event("input", { bubbles: true }));
                }
                if (u.docChanged || u.selectionSet) updatePos(u.state);
            })
        ];
    }
    function updatePos(state) {
        var sel = state.selection.main, line = state.doc.lineAt(sel.head), n = state.selection.ranges.length;
        var text = "Ln " + line.number + ", Col " + (sel.head - line.from + 1);
        if (!sel.empty) text += " (" + Math.abs(sel.to - sel.from) + " selected)";
        if (n > 1) text += " · " + n + " cursors";
        pos.textContent = text;
    }
    function makeState(doc) { return EditorState.create({ doc: doc, extensions: extensions() }); }

    var initial = nativeValue.get.call(ta).replace(/\r\n?/g, "\n");
    var view = new EditorView({ state: makeState(initial), parent: host });
    nativeValue.set.call(ta, initial);
    langLabel.textContent = LANGS[lang].label; updatePos(view.state);

    function setWrap(on) {
        wrapOn = !!on;
        view.dispatch({ effects: wrapCompartment.reconfigure(wrapOn ? EditorView.lineWrapping : []) });
        wrapLabel.textContent = "wrap: " + (wrapOn ? "on" : "off");
    }
    function setLang(name) {
        lang = LANGS[name] ? name : "text";
        view.dispatch({ effects: langCompartment.reconfigure(LANGS[lang].ext()) });
        langLabel.textContent = LANGS[lang].label;
    }
    wrapLabel.addEventListener("click", function () { setWrap(!wrapOn); view.focus(); });
    helpBtn.addEventListener("click", function () { help.hidden = !help.hidden; });
    help.addEventListener("keydown", function (e) { if (e.key === "Escape") { help.hidden = true; view.focus(); e.stopPropagation(); } });

    /* the textarea keeps behaving like a textarea for code that already uses it */
    Object.defineProperty(ta, "value", {
        configurable: true,
        get: function () { return view.state.doc.toString(); },
        set: function (v) {
            var text = String(v == null ? "" : v).replace(/\r\n?/g, "\n");
            syncing = true;
            try { view.setState(makeState(text)); } finally { syncing = false; }          // a new document: no undo history from the old one
            nativeValue.set.call(ta, text); updatePos(view.state);
        }
    });
    ta.focus = function () { view.focus(); };
    ta.setSelectionRange = function (a, b) {
        var n = view.state.doc.length;
        view.dispatch({ selection: { anchor: Math.min(a, n), head: Math.min(b == null ? a : b, n) }, scrollIntoView: true });
    };
    Object.defineProperty(ta, "scrollTop", { configurable: true, get: function () { return view.scrollDOM.scrollTop; }, set: function (v) { view.scrollDOM.scrollTop = v; } });

    var api = { view: view, wrap: wrap, setLang: setLang, setWrap: setWrap, get lang() { return lang; },
                destroy: function () { view.destroy(); wrap.remove(); ta.style.display = ""; delete ta.codeEdit; } };
    ta.codeEdit = api;
    return api;
}

window.CodeEdit = { attach: attach, langFor: langFor, languages: Object.keys(LANGS) };
function auto() {
    Array.prototype.forEach.call(document.querySelectorAll("textarea[data-code]"), function (ta) {
        attach(ta, { lang: ta.getAttribute("data-code") || "text", height: ta.getAttribute("data-height") || "", resize: ta.getAttribute("data-resize") !== "no" });
    });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto); else auto();
