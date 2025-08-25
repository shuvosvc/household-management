USE household_manager;

-- Create meal participation table to track who will eat which meals
CREATE TABLE IF NOT EXISTS meal_participation (
    id VARCHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    household_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(255) NOT NULL,
    meal_date DATE NOT NULL,
    meal_type ENUM('breakfast', 'lunch', 'dinner') NOT NULL,
    participating BOOLEAN DEFAULT TRUE,
    reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_participation (household_id, user_id, meal_date, meal_type),
    FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_household_date_type (household_id, meal_date, meal_type)
);

-- Add cost_per_person to meals table to track individual meal costs
ALTER TABLE meals ADD COLUMN cost_per_person DECIMAL(10,2) DEFAULT 0.00 AFTER cost;
ALTER TABLE meals ADD COLUMN participants_count INT DEFAULT 1 AFTER cost_per_person;
