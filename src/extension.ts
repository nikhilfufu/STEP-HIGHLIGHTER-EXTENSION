import * as vscode from 'vscode';
import * as fs from 'fs';

interface StepDefinition {
    pattern: RegExp;
    file: string;
    line: number;
}

interface ParameterMatch {
    range: vscode.Range;
    text: string;
}

interface StepMatch {
    range: vscode.Range;
    text: string;
    hasDefinition: boolean;
}

// Module-level decoration variables
let parameterDecoration: vscode.TextEditorDecorationType;
let errorDecoration: vscode.TextEditorDecorationType;
let validStepDecoration: vscode.TextEditorDecorationType;

export function activate(context: vscode.ExtensionContext) {
    let stepDefinitions: StepDefinition[] = [];

    // Function to create/update decoration types based on configuration
    function updateDecorationTypes() {
        const config = vscode.workspace.getConfiguration('stepHighlighter');

        // Dispose existing decorations
        if (parameterDecoration) parameterDecoration.dispose();
        if (errorDecoration) errorDecoration.dispose();
        if (validStepDecoration) validStepDecoration.dispose();

        // Create new decorations with configured colors
        parameterDecoration = vscode.window.createTextEditorDecorationType({
            backgroundColor: config.get<string>('parameterHighlightColor') || 'rgba(255, 255, 0, 0.3)',
            border: `1px solid ${config.get<string>('parameterBorderColor') || 'yellow'}`,
            borderRadius: '3px',
            fontWeight: 'bold'
        });

        errorDecoration = vscode.window.createTextEditorDecorationType({
            backgroundColor: config.get<string>('errorHighlightColor') || 'rgba(255, 0, 0, 0.2)',
            border: `1px solid ${config.get<string>('errorBorderColor') || 'red'}`,
            borderRadius: '3px',
            after: {
                contentText: ' ⚠ No step definition found',
                color: config.get<string>('errorBorderColor') || 'red',
                fontStyle: 'italic'
            }
        });

        validStepDecoration = vscode.window.createTextEditorDecorationType({
            backgroundColor: config.get<string>('validStepHighlightColor') || 'rgba(0, 255, 0, 0.1)',
            border: `1px solid ${config.get<string>('validStepBorderColor') || 'green'}`,
            borderRadius: '3px'
        });
    }

    // Load step definitions from workspace
    async function loadStepDefinitions() {
        stepDefinitions = [];
        const config = vscode.workspace.getConfiguration('stepHighlighter');
        const patterns = config.get<string[]>('stepDefinitionPaths') || [];

        for (const pattern of patterns) {
            const files = await vscode.workspace.findFiles(pattern);

            for (const file of files) {
                try {
                    const content = fs.readFileSync(file.fsPath, 'utf8');
                    const lines = content.split('\n');

                    lines.forEach((line: string, index: number) => {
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
                                } catch (e) {
                                    // Invalid regex, skip
                                    console.warn(`Invalid regex pattern: ${match[1]}`);
                                }
                            }
                        });
                    });
                } catch (error) {
                    console.error(`Error reading file ${file.fsPath}:`, error);
                }
            }
        }

        console.log(`Loaded ${stepDefinitions.length} step definitions`);
    }

    // Find parameters in text
    function findParameters(document: vscode.TextDocument, lineNumber: number): ParameterMatch[] {
        const line = document.lineAt(lineNumber);
        const config = vscode.workspace.getConfiguration('stepHighlighter');
        const patterns = config.get<string[]>('parameterPatterns') || [];
        const parameters: ParameterMatch[] = [];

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
            } catch (e) {
                console.warn(`Invalid parameter pattern: ${patternStr}`);
            }
        });

        return parameters;
    }

    // Check if step has definition
    function hasStepDefinition(stepText: string): boolean {
        const cleanStep = stepText.trim().replace(/^(Given|When|Then|And|But)\s+/i, '');

        return stepDefinitions.some(stepDef => {
            try {
                return stepDef.pattern.test(cleanStep);
            } catch (e) {
                return false;
            }
        });
    }

    // Find step lines in document
    function findSteps(document: vscode.TextDocument): StepMatch[] {
        const steps: StepMatch[] = [];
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
    function updateDecorations(editor: vscode.TextEditor) {
        if (!editor || !editor.document) {
            return;
        }

        const document = editor.document;
        const parameterRanges: vscode.DecorationOptions[] = [];
        const errorRanges: vscode.DecorationOptions[] = [];
        const validStepRanges: vscode.DecorationOptions[] = [];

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
            } else {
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
    context.subscriptions.push(
        validateCommand,
        onDidChangeActiveTextEditor,
        onDidChangeTextDocument,
        onDidChangeConfiguration
    );
}

export function deactivate() {
    // Cleanup decorations
    if (parameterDecoration) parameterDecoration.dispose();
    if (errorDecoration) errorDecoration.dispose();
    if (validStepDecoration) validStepDecoration.dispose();
}