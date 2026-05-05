"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deactivate = exports.activate = void 0;
const vscode = require("vscode");
const fs = require("fs");
// Module-level decoration variables
let parameterDecoration;
let errorDecoration;
let validStepDecoration;
function activate(context) {
    let stepDefinitions = [];
    // Function to create/update decoration types based on configuration
    function updateDecorationTypes() {
        const config = vscode.workspace.getConfiguration('stepHighlighter');
        // Dispose existing decorations
        if (parameterDecoration)
            parameterDecoration.dispose();
        if (errorDecoration)
            errorDecoration.dispose();
        if (validStepDecoration)
            validStepDecoration.dispose();
        // Create new decorations with configured colors
        parameterDecoration = vscode.window.createTextEditorDecorationType({
            backgroundColor: config.get('parameterHighlightColor') || 'rgba(255, 255, 0, 0.3)',
            border: `1px solid ${config.get('parameterBorderColor') || 'yellow'}`,
            borderRadius: '3px',
            fontWeight: 'bold'
        });
        errorDecoration = vscode.window.createTextEditorDecorationType({
            backgroundColor: config.get('errorHighlightColor') || 'rgba(255, 0, 0, 0.2)',
            border: `1px solid ${config.get('errorBorderColor') || 'red'}`,
            borderRadius: '3px',
            after: {
                contentText: ' ⚠ No step definition found',
                color: config.get('errorBorderColor') || 'red',
                fontStyle: 'italic'
            }
        });
        validStepDecoration = vscode.window.createTextEditorDecorationType({
            backgroundColor: config.get('validStepHighlightColor') || 'rgba(0, 255, 0, 0.1)',
            border: `1px solid ${config.get('validStepBorderColor') || 'green'}`,
            borderRadius: '3px'
        });
    }
    // Load step definitions from workspace
    async function loadStepDefinitions() {
        stepDefinitions = [];
        const config = vscode.workspace.getConfiguration('stepHighlighter');
        const patterns = config.get('stepDefinitionPaths') || [];
        for (const pattern of patterns) {
            const files = await vscode.workspace.findFiles(pattern);
            for (const file of files) {
                try {
                    const content = fs.readFileSync(file.fsPath, 'utf8');
                    const lines = content.split('\n');
                    lines.forEach((line, index) => {
                        // Look for step definitions (common patterns)
                        const stepDefPatterns = [
                            /Given\s*\(\s*['"`](.+?)['"`]/g,
                            /When\s*\(\s*['"`](.+?)['"`]/g,
                            /Then\s*\(\s*['"`](.+?)['"`]/g,
                            /@Given\s*\(\s*['"`](.+?)['"`]/g,
                            /@When\s*\(\s*['"`](.+?)['"`]/g,
                            /@Then\s*\(\s*['"`](.+?)['"`]/g,
                            /cucumber\.defineStep\s*\(\s*['"`](.+?)['"`]/g
                        ];
                        stepDefPatterns.forEach(pattern => {
                            let match;
                            while ((match = pattern.exec(line)) !== null) {
                                try {
                                    const regexPattern = new RegExp(match[1].replace(/\\\\/g, '\\'));
                                    stepDefinitions.push({
                                        pattern: regexPattern,
                                        file: file.fsPath,
                                        line: index + 1
                                    });
                                }
                                catch (e) {
                                    // Invalid regex, skip
                                    console.warn(`Invalid regex pattern: ${match[1]}`);
                                }
                            }
                        });
                    });
                }
                catch (error) {
                    console.error(`Error reading file ${file.fsPath}:`, error);
                }
            }
        }
        console.log(`Loaded ${stepDefinitions.length} step definitions`);
    }
    // Find parameters in text
    function findParameters(document, lineNumber) {
        const line = document.lineAt(lineNumber);
        const config = vscode.workspace.getConfiguration('stepHighlighter');
        const patterns = config.get('parameterPatterns') || [];
        const parameters = [];
        patterns.forEach(patternStr => {
            try {
                const pattern = new RegExp(patternStr, 'g');
                let match;
                while ((match = pattern.exec(line.text)) !== null) {
                    const startPos = new vscode.Position(lineNumber, match.index);
                    const endPos = new vscode.Position(lineNumber, match.index + match[0].length);
                    parameters.push({
                        range: new vscode.Range(startPos, endPos),
                        text: match[0]
                    });
                }
            }
            catch (e) {
                console.warn(`Invalid parameter pattern: ${patternStr}`);
            }
        });
        return parameters;
    }
    // Check if step has definition
    function hasStepDefinition(stepText) {
        const cleanStep = stepText.trim().replace(/^(Given|When|Then|And|But)\s+/i, '');
        return stepDefinitions.some(stepDef => {
            try {
                return stepDef.pattern.test(cleanStep);
            }
            catch (e) {
                return false;
            }
        });
    }
    // Find step lines in document
    function findSteps(document) {
        const steps = [];
        const stepKeywords = /^\s*(Given|When|Then|And|But)\s+(.+)/i;
        for (let i = 0; i < document.lineCount; i++) {
            const line = document.lineAt(i);
            const match = stepKeywords.exec(line.text);
            if (match) {
                const hasDefinition = hasStepDefinition(line.text);
                steps.push({
                    range: line.range,
                    text: line.text,
                    hasDefinition
                });
            }
        }
        return steps;
    }
    // Update decorations
    function updateDecorations(editor) {
        if (!editor || !editor.document) {
            return;
        }
        const document = editor.document;
        const parameterRanges = [];
        const errorRanges = [];
        const validStepRanges = [];
        // Find and highlight parameters
        for (let i = 0; i < document.lineCount; i++) {
            const parameters = findParameters(document, i);
            parameters.forEach(param => {
                parameterRanges.push({
                    range: param.range,
                    hoverMessage: `Parameter: ${param.text}`
                });
            });
        }
        // Find steps and check for definitions
        const steps = findSteps(document);
        steps.forEach(step => {
            if (step.hasDefinition) {
                validStepRanges.push({
                    range: step.range,
                    hoverMessage: 'Step definition found'
                });
            }
            else {
                errorRanges.push({
                    range: step.range,
                    hoverMessage: `No step definition found for: ${step.text.trim()}`
                });
            }
        });
        // Apply decorations
        editor.setDecorations(parameterDecoration, parameterRanges);
        editor.setDecorations(errorDecoration, errorRanges);
        editor.setDecorations(validStepDecoration, validStepRanges);
    }
    // Register command to validate steps
    const validateCommand = vscode.commands.registerCommand('stepHighlighter.validateSteps', async () => {
        await loadStepDefinitions();
        if (vscode.window.activeTextEditor) {
            updateDecorations(vscode.window.activeTextEditor);
        }
        vscode.window.showInformationMessage(`Validation complete. Found ${stepDefinitions.length} step definitions.`);
    });
    // Event listeners
    const onDidChangeActiveTextEditor = vscode.window.onDidChangeActiveTextEditor(editor => {
        if (editor) {
            updateDecorations(editor);
        }
    });
    const onDidChangeTextDocument = vscode.workspace.onDidChangeTextDocument(event => {
        const editor = vscode.window.activeTextEditor;
        if (editor && event.document === editor.document) {
            updateDecorations(editor);
        }
    });
    // Initialize decoration types
    updateDecorationTypes();
    // Listen for configuration changes
    const onDidChangeConfiguration = vscode.workspace.onDidChangeConfiguration(event => {
        if (event.affectsConfiguration('stepHighlighter')) {
            updateDecorationTypes();
            if (vscode.window.activeTextEditor) {
                updateDecorations(vscode.window.activeTextEditor);
            }
        }
    });
    // Initial load
    loadStepDefinitions().then(() => {
        if (vscode.window.activeTextEditor) {
            updateDecorations(vscode.window.activeTextEditor);
        }
    });
    // Register disposables (decorations will be disposed in the updateDecorationTypes function)
    context.subscriptions.push(validateCommand, onDidChangeActiveTextEditor, onDidChangeTextDocument, onDidChangeConfiguration);
}
exports.activate = activate;
function deactivate() {
    // Cleanup decorations
    if (parameterDecoration)
        parameterDecoration.dispose();
    if (errorDecoration)
        errorDecoration.dispose();
    if (validStepDecoration)
        validStepDecoration.dispose();
}
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map