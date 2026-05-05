Feature: User Authentication
  As a user
  I want to be able to login
  So that I can access my account

  Scenario: Valid login
    Given I am on the login page
    When I enter "john.doe@example.com" as username
    And I enter "password123" as password
    And I click the login button
    Then I should see the dashboard
    And I should see "Welcome, John!" message

  Scenario: Invalid login
    Given I am on the login page
    When I enter "invalid@example.com" as username
    And I enter "wrongpassword" as password
    And I click the login button
    Then I should see an error message "Invalid credentials"
    And I should remain on the login page

  Scenario: Missing step definition example
    Given I perform an undefined action with {parameter}
    When I trigger something that has no definition
    Then the result should be <expected_value>