// Sample step definitions for testing the extension

Given("I am on the login page", () => {
    // Navigate to login page
});

When("I enter {string} as username", (username) => {
    // Enter username in the username field
});

When("I enter {string} as password", (password) => {
    // Enter password in the password field
});

When("I click the login button", () => {
    // Click the login button
});

Then("I should see the dashboard", () => {
    // Verify dashboard is displayed
});

Then("I should see {string} message", (message) => {
    // Verify specific message is displayed
});

Then("I should see an error message {string}", (errorMessage) => {
    // Verify error message is displayed
});

Then("I should remain on the login page", () => {
    // Verify still on login page
});

// Note: Some steps from the feature file are intentionally missing
// to demonstrate the error highlighting functionality:
// - "I perform an undefined action with {parameter}"
// - "I trigger something that has no definition"
// - "the result should be <expected_value>"