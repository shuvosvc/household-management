USE household_manager;

-- Create contributions table to track when members pay their share
CREATE TABLE IF NOT EXISTS contributions (
    id VARCHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    household_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(255) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    description TEXT,
    contribution_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_household_user_date (household_id, user_id, contribution_date)
);
