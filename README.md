# Step Highlighter Extension

A VS Code extension that highlights parameters and shows error indicators for lines without step definitions.

## Features

- **Parameter Highlighting**: Automatically highlights parameters in your step files using configurable regex patterns
- **Step Validation**: Shows visual indicators for steps that don't have corresponding step definitions
- **Customizable Patterns**: Configure your own parameter patterns and step definition search paths
- **Customizable Colors**: Choose your own colors for parameter highlighting, error indicators, and valid step indicators

## Default Parameter Patterns

The extension recognizes these parameter patterns by default:
- Quoted strings: `"parameter"` and `'parameter'`
- Curly braces: `{parameter}`
- Angle brackets: `<parameter>`
- Numbers: `123`

## Default Step Definition Search Paths

- `**/step_definitions/**/*.js`
- `**/steps/**/*.js`
- `**/step_definitions/**/*.ts`
- `**/steps/**/*.ts`

## Configuration

You can customize the extension behavior in VS Code settings:

### `stepHighlighter.parameterPatterns`
Array of regex patterns to identify parameters in your steps.

Example:
```json
{
  "stepHighlighter.parameterPatterns": [
    "\"([^\"]+)\"",
    "'([^']+)'",
    "\\{([^}]+)\\}",
    "<([^>]+)>",
    "\\d+"
  ]
}
```

### `stepHighlighter.stepDefinitionPaths`
Array of glob patterns to search for step definition files.

Example:
```json
{
  "stepHighlighter.stepDefinitionPaths": [
    "**/step_definitions/**/*.js",
    "**/steps/**/*.js",
    "**/step_definitions/**/*.ts",
    "**/steps/**/*.ts"
  ]
}
```

### Color Customization

You can customize all highlight colors through VS Code settings:

```json
{
  "stepHighlighter.parameterHighlightColor": "rgba(255, 255, 0, 0.3)",
  "stepHighlighter.parameterBorderColor": "yellow",
  "stepHighlighter.errorHighlightColor": "rgba(255, 0, 0, 0.2)",
  "stepHighlighter.errorBorderColor": "red",
  "stepHighlighter.validStepHighlightColor": "rgba(0, 255, 0, 0.1)",
  "stepHighlighter.validStepBorderColor": "green"
}
```

**Color Options:**
- `parameterHighlightColor` & `parameterBorderColor`: Colors for parameter highlighting
- `errorHighlightColor` & `errorBorderColor`: Colors for steps without definitions
- `validStepHighlightColor` & `validStepBorderColor`: Colors for steps with valid definitions

## Commands

- **Validate Step Definitions**: Manually trigger validation of step definitions
  - Command ID: `stepHighlighter.validateSteps`
  - Default shortcut: Can be configured in VS Code

## Usage

1. Open a file containing steps (e.g., .feature files, test files)
2. The extension will automatically:
   - Highlight parameters with a yellow background
   - Show green indicators for steps with valid definitions
   - Show red error indicators for steps without definitions
3. Use the "Validate Step Definitions" command to manually refresh

## Supported Step Formats

The extension recognizes these step definition patterns:
- `Given("step pattern")`
- `When("step pattern")`
- `Then("step pattern")`
- `@Given("step pattern")`
- `@When("step pattern")`
- `@Then("step pattern")`
- `cucumber.defineStep("step pattern")`

## Installation

### Option 1: Install from VSIX (Recommended)
1. Download the `step-highlighter-0.0.1.vsix` file
2. In VS Code, go to Extensions view (Ctrl+Shift+X)
3. Click the "..." menu and select "Install from VSIX..."
4. Select the downloaded `.vsix` file
5. Reload VS Code when prompted

### Option 2: Development Installation  
1. Copy this extension folder to your VS Code extensions directory
2. Restart VS Code
3. The extension will activate automatically when opening supported files

## Development

To build and run the extension:

1. Install dependencies: `npm install`
2. Compile TypeScript: `npm run compile`
3. Press F5 to launch a new VS Code window with the extension loaded

## Contributing

Feel free to submit issues and enhancement requests!